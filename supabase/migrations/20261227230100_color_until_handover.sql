create function private.is_handed_over(product_model_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.product_items as items
    where items.product_model_id = is_handed_over.product_model_id
      and (
        exists (
          select from public.finishing_batch_items as lines
          join public.finishing_batches as batches on batches.id = lines.finishing_batch_id
          where lines.product_item_id = items.id and batches.voided_at is null
        )
        or exists (select from public.stock_movements as moved where moved.product_item_id = items.id)
        or exists (select from public.sales_order_items as ordered where ordered.product_item_id = items.id)
      )
  )
$$;

create function private.split_checked_pieces(model public.product_models, checked jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  line record;
  card_id uuid;
  inspection_id uuid;
  card_left jsonb;
  round_left jsonb;
  shares jsonb;
begin
  for line in
    select kept.*
    from jsonb_array_elements(split_checked_pieces.checked) with ordinality as entry (value, place)
    cross join jsonb_to_record(entry.value) as kept (
      card_id uuid, inspection_id uuid, is_voided boolean, outcome public.inspection_outcome,
      reject_reason_id uuid, quantity integer, created_at timestamptz, created_by uuid
    )
    order by entry.place
  loop
    if line.card_id is distinct from card_id then
      card_id := line.card_id;
      select jsonb_agg(jsonb_build_object('colorway_id', results.fabric_colorway_id, 'quantity', items.quantity))
      into card_left
      from public.sewing_card_items as items
      join public.cutting_results as results on results.id = items.cutting_result_id
      where items.sewing_card_id = line.card_id;
    end if;
    if line.inspection_id is distinct from inspection_id then
      inspection_id := line.inspection_id;
      round_left := card_left;
    end if;

    select coalesce(jsonb_agg(to_jsonb(shared)), '[]') into shares
    from private.share_pieces(round_left, line.quantity) as shared;
    insert into public.inspection_items (
      brand_id, inspection_id, sewing_card_item_id, outcome, reject_reason_id, quantity, created_at, created_by
    )
    select
      model.brand_id, line.inspection_id, items.id, line.outcome, line.reject_reason_id, shared.quantity,
      line.created_at, line.created_by
    from jsonb_to_recordset(shares) as shared (colorway_id uuid, quantity integer)
    join public.cutting_results as results on results.fabric_colorway_id = shared.colorway_id
    join public.sewing_card_items as items
      on items.cutting_result_id = results.id and items.sewing_card_id = line.card_id;

    round_left := private.without_pieces(round_left, shares);
    if not line.is_voided and line.outcome <> 'repair' then
      card_left := private.without_pieces(card_left, shares);
    end if;
  end loop;
end
$$;

create function private.without_pieces(weights jsonb, taken jsonb) returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_agg(jsonb_build_object(
    'colorway_id', entry.colorway_id, 'quantity', entry.quantity - coalesce(used.quantity, 0)
  ))
  from jsonb_to_recordset(without_pieces.weights) as entry (colorway_id uuid, quantity integer)
  left join jsonb_to_recordset(without_pieces.taken) as used (colorway_id uuid, quantity integer)
    on used.colorway_id = entry.colorway_id
$$;

create function private.place_defects(model public.product_models, defect_ids uuid[]) returns void
language plpgsql set search_path = ''
as $$
declare
  defect record;
  placed uuid[] := '{}';
  chosen record;
begin
  for defect in
    select
      defects.id, defects.sewing_card_id, defects.quantity, items.size_id,
      defects.voided_at is null and defects.returned_on is null as is_open
    from public.finishing_defects as defects
    join public.product_items as items on items.id = defects.product_item_id
    where defects.id = any (place_defects.defect_ids)
    order by (defects.voided_at is null and defects.returned_on is null) desc, defects.quantity desc, defects.id
  loop
    select items.id, least(room.of_model, room.of_card) as pieces into chosen
    from public.product_items as items
    join public.cutting_results as results
      on results.product_model_id = items.product_model_id
      and results.fabric_colorway_id = items.fabric_colorway_id
      and results.size_id = items.size_id
    cross join lateral (
      select
        coalesce(sum(checked.passed), 0) - coalesce((
          select sum(earlier.quantity) from public.finishing_defects as earlier
          where earlier.id = any (placed) and earlier.product_item_id = items.id
        ), 0) as of_model,
        case when defect.sewing_card_id is not null then
          coalesce(sum(checked.passed) filter (where checked.sewing_card_id = defect.sewing_card_id), 0) - coalesce((
            select sum(earlier.quantity) from public.finishing_defects as earlier
            where earlier.id = any (placed)
              and earlier.product_item_id = items.id
              and earlier.sewing_card_id = defect.sewing_card_id
          ), 0)
        end as of_card
      from private.inspected_items as checked
      where checked.cutting_result_id = results.id
    ) as room
    where items.product_model_id = model.id and items.size_id = defect.size_id and results.quantity > 0
    order by 2 desc, items.id
    limit 1;

    if defect.is_open then
      if chosen.pieces < defect.quantity then
        raise exception 'No color holds these broken pieces' using errcode = 'CT008';
      end if;
      placed := placed || defect.id;
    end if;
    update public.finishing_defects as defects set product_item_id = chosen.id where defects.id = defect.id;
  end loop;
end
$$;

create function private.split_voided_batches(model public.product_models) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.finishing_batch_items (brand_id, finishing_batch_id, product_item_id, quantity)
  select lines.brand_id, lines.finishing_batch_id, colored.id, shared.quantity
  from public.finishing_batch_items as lines
  join public.product_items as items on items.id = lines.product_item_id
  join public.fabric_colorways as colorways on colorways.id = items.fabric_colorway_id
  join public.colors on colors.id = colorways.color_id and private.is_unknown_color(colors.name)
  cross join lateral private.share_pieces((
    select jsonb_agg(jsonb_build_object('colorway_id', results.fabric_colorway_id, 'quantity', results.quantity))
    from public.cutting_results as results
    where results.product_model_id = model.id
      and results.size_id = items.size_id
      and results.fabric_colorway_id <> items.fabric_colorway_id
  ), lines.quantity) as shared
  join public.product_items as colored
    on colored.product_model_id = model.id
    and colored.size_id = items.size_id
    and colored.fabric_colorway_id = shared.colorway_id
  where items.product_model_id = model.id;

  delete from public.finishing_batch_items as lines
  using public.product_items as items, public.fabric_colorways as colorways, public.colors
  where items.id = lines.product_item_id
    and items.product_model_id = model.id
    and colorways.id = items.fabric_colorway_id
    and colors.id = colorways.color_id
    and private.is_unknown_color(colors.name);
end
$$;

create or replace function private.split_cut_colors(model public.product_models, colors uuid[], pieces jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  cut jsonb;
  kept_items jsonb;
  checked jsonb;
  defect_ids uuid[];
  unknown_ids uuid[];
  item record;
  size record;
begin
  select jsonb_agg(jsonb_build_object('size_id', results.size_id, 'quantity', results.quantity)) into cut
  from public.cutting_results as results
  where results.product_model_id = model.id and results.quantity > 0;

  if (
    select array_agg(entered.colorway_id order by entered.colorway_id) is distinct from colors
      or bool_or(entered.quantity is null or entered.quantity < 1)
      or sum(entered.quantity) is distinct from (
        select sum(results.quantity) from jsonb_to_recordset(cut) as results (quantity integer)
      )
    from jsonb_to_recordset(split_cut_colors.pieces) as entered (colorway_id uuid, quantity integer)
  ) then
    raise exception 'The pieces of every color add up to the cut' using errcode = 'CT010';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object('card_id', cards.id, 'size_id', cards.size_id, 'quantity', items.quantity) order by cards.number
  ), '[]') into kept_items
  from public.sewing_card_items as items
  join public.sewing_cards as cards on cards.id = items.sewing_card_id
  where cards.product_model_id = model.id and cards.voided_at is null;
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'card_id', cards.id, 'inspection_id', inspections.id, 'is_voided', inspections.voided_at is not null,
      'outcome', lines.outcome, 'reject_reason_id', lines.reject_reason_id, 'quantity', lines.quantity,
      'created_at', lines.created_at, 'created_by', lines.created_by
    )
    order by cards.id, inspections.voided_at is not null, inspections.round, inspections.id, lines.outcome, lines.id
  ), '[]') into checked
  from public.inspection_items as lines
  join public.inspections on inspections.id = lines.inspection_id
  join public.sewing_cards as cards on cards.id = inspections.sewing_card_id
  where cards.product_model_id = model.id and cards.voided_at is null;
  delete from public.inspection_items as lines
  using public.inspections, public.sewing_cards as cards
  where inspections.id = lines.inspection_id
    and cards.id = inspections.sewing_card_id
    and cards.product_model_id = model.id
    and cards.voided_at is null;
  delete from public.sewing_card_items as items
  using public.sewing_cards as cards
  where cards.id = items.sewing_card_id and cards.product_model_id = model.id and cards.voided_at is null;
  unknown_ids := array(
    select results.fabric_colorway_id from public.cutting_results as results
    where results.product_model_id = model.id and results.quantity > 0
  );

  for size in
    select entered.size_id, entered.quantity
    from jsonb_to_recordset(cut) as entered (size_id uuid, quantity integer)
    order by entered.size_id
  loop
    insert into public.cutting_results as results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
    select model.brand_id, model.id, shared.colorway_id, size.size_id, shared.quantity
    from private.share_pieces((
      select jsonb_agg(jsonb_build_object('colorway_id', entered.colorway_id, 'quantity', entered.quantity - coalesce((
        select sum(done.quantity) from public.cutting_results as done
        where done.product_model_id = model.id and done.fabric_colorway_id = entered.colorway_id
      ), 0)))
      from jsonb_to_recordset(split_cut_colors.pieces) as entered (colorway_id uuid, quantity integer)
    ), size.quantity) as shared
    on conflict (product_model_id, fabric_colorway_id, size_id) do update set quantity = excluded.quantity;
  end loop;

  defect_ids := array(
    select defects.id from public.finishing_defects as defects
    join public.product_items as items on items.id = defects.product_item_id
    where items.product_model_id = model.id
  );
  update public.finishing_defects as defects set product_item_id = (
    select colored.id from public.product_items as colored
    where colored.product_model_id = model.id
      and colored.size_id = items.size_id
      and colored.fabric_colorway_id = any (split_cut_colors.colors)
    order by colored.id
    limit 1
  )
  from public.product_items as items
  where items.id = defects.product_item_id and defects.id = any (defect_ids);
  perform private.split_voided_batches(model);
  update public.cutting_results as results set quantity = 0
  where results.product_model_id = model.id and results.fabric_colorway_id = any (unknown_ids);

  for item in
    select kept.*
    from jsonb_array_elements(kept_items) with ordinality as entry (value, place)
    cross join jsonb_to_record(entry.value) as kept (card_id uuid, size_id uuid, quantity integer)
    order by entry.place
  loop
    insert into public.sewing_card_items (brand_id, sewing_card_id, cutting_result_id, quantity)
    select model.brand_id, item.card_id, split.cutting_result_id, split.share
    from private.split_card_colors(model.id, item.size_id, null, item.quantity) as split;
  end loop;
  perform private.split_checked_pieces(model, checked);
  perform private.place_defects(model, defect_ids);
end
$$;

create or replace function private.color_cut(model public.product_models, pieces jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  used uuid[] := array(
    select distinct lots.fabric_colorway_id
    from public.fabric_usages as usages
    join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
    where usages.product_model_id = model.id and lots.fabric_id = model.main_fabric_id
    order by lots.fabric_colorway_id
  );
begin
  case
    when cardinality(used) = 0 then
      raise exception 'Every color of the main fabric needs its pieces' using errcode = 'CT004';
    when cardinality(used) = 1 then
      update public.product_items as items set fabric_colorway_id = used[1]
      where items.product_model_id = model.id and items.fabric_colorway_id <> used[1];
      update public.cutting_results as results set fabric_colorway_id = used[1]
      where results.product_model_id = model.id and results.fabric_colorway_id <> used[1];
    when not private.is_handed_over(model.id) then
      begin
        perform private.split_cut_colors(model, used, color_cut.pieces);
      exception when sqlstate 'CT008' then
        null;
      end;
    else null;
  end case;
end
$$;

do $$
declare
  definition text := pg_get_functiondef('public.record_cut_fabrics'::regproc);
  locked text := '  perform from public.product_models as models
  where models.id in (';
begin
  if strpos(definition, locked) = 0 then
    raise exception 'record_cut_fabrics changed';
  end if;
  execute replace(definition, locked, '  perform from public.sewing_cards as cards
  where cards.product_model_id in (
    select cut.product_model_id from jsonb_to_recordset(record_cut_fabrics.cuts) as cut (product_model_id uuid)
  )
  order by cards.id
  for update;
' || locked);

  definition := pg_get_functiondef('public.list_unfilled_cuts'::regproc);
  if strpos(definition, '''was_inspected'', private.was_inspected(cuts.id)') = 0 then
    raise exception 'list_unfilled_cuts changed';
  end if;
  execute replace(
    definition, '''was_inspected'', private.was_inspected(cuts.id)', '''is_handed_over'', private.is_handed_over(cuts.id)'
  );
end
$$;

drop function private.was_inspected(uuid);
