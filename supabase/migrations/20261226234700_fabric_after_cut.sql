alter table public.product_models add column is_counted_by_cards boolean not null default false;

insert into private.draft_forms (form_name, roles) values ('cut_fabrics', '{fabric_warehouse}');

create view private.unfilled_cuts with (security_invoker = true) as
  select models.*
  from public.product_models as models
  where models.is_counted_by_cards
    and models.voided_at is null
    and not exists (select from public.fabric_usages as usages where usages.product_model_id = models.id);

create function private.is_uncolored(model public.product_models) returns boolean
language sql stable set search_path = ''
as $$
  select model.is_counted_by_cards and coalesce(bool_and(private.is_unknown_color(colors.name)), false)
  from public.cutting_results as results
  join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
  join public.colors on colors.id = colorways.color_id
  where results.product_model_id = model.id and results.quantity > 0
$$;

create function private.was_inspected(product_model_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.inspection_items as checked
    join public.sewing_card_items as items on items.id = checked.sewing_card_item_id
    join public.sewing_cards as cards on cards.id = items.sewing_card_id
    where cards.product_model_id = was_inspected.product_model_id
  )
$$;

create function private.share_pieces(weights jsonb, pieces integer) returns table (colorway_id uuid, quantity integer)
language sql immutable set search_path = ''
as $$
  with fair as (
    select entry.colorway_id, entry.quantity,
      share_pieces.pieces::numeric * entry.quantity / sum(entry.quantity) over () as share
    from jsonb_to_recordset(share_pieces.weights) as entry (colorway_id uuid, quantity integer)
    where entry.quantity > 0
  ), ranked as (
    select
      fair.*,
      row_number() over (order by fair.share - floor(fair.share) desc, fair.quantity desc, fair.colorway_id) as place,
      share_pieces.pieces - sum(floor(fair.share)) over () as left_over
    from fair
  ), shared as (
    select
      ranked.colorway_id,
      floor(ranked.share)::integer + case when ranked.place <= ranked.left_over then 1 else 0 end as quantity
    from ranked
  )
  select shared.colorway_id, shared.quantity from shared where shared.quantity > 0
$$;

create or replace function private.start_doubleco_cut(ordered private.doubleco_orders, cut_on date) returns uuid
language plpgsql set search_path = ''
as $$
declare
  new_id uuid := gen_random_uuid();
begin
  perform private.require_brand(ordered.brand_id, '{cutting,fabric_warehouse}');
  if start_doubleco_cut.cut_on is null
    or start_doubleco_cut.cut_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Sewing starts between the cut and today' using errcode = 'KJ004';
  end if;
  insert into public.product_models (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, repeat_number, main_fabric_id, short_code, code, cut_on,
    work_order_id, photo_path, is_counted_by_cards
  )
  select
    new_id, orders.brand_id, orders.fiscal_period_id, orders.cutter_id, orders.sequence_number, orders.repeat_number,
    orders.main_fabric_id, orders.short_code, orders.code, start_doubleco_cut.cut_on, orders.id, orders.photo_path, true
  from public.work_orders as orders where orders.id = ordered.work_order_id;
  return new_id;
end
$$;

create or replace function private.add_doubleco_pieces(model public.product_models, bundles jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  weights jsonb;
begin
  if not model.is_counted_by_cards
    and exists (select from public.fabric_usages as usages where usages.product_model_id = model.id) then
    return;
  end if;

  select jsonb_agg(jsonb_build_object('colorway_id', cut.colorway_id, 'quantity', cut.quantity)) into weights
  from (
    select results.fabric_colorway_id as colorway_id, sum(results.quantity) as quantity
    from public.cutting_results as results
    where results.product_model_id = model.id and results.quantity > 0
    group by results.fabric_colorway_id
  ) as cut;
  if weights is null or not model.is_counted_by_cards then
    weights := jsonb_build_array(jsonb_build_object(
      'colorway_id', private.find_or_add_colorway(model.brand_id, model.main_fabric_id, null, 'Belum dicatat'),
      'quantity', 1
    ));
  end if;

  insert into public.cutting_results as results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
  select model.brand_id, model.id, shared.colorway_id, missing.size_id, shared.quantity
  from (
    select bundle.size_id, (sum(bundle.quantity) - coalesce((
      select sum(uncarded.remaining) from private.uncarded_results as uncarded
      where uncarded.product_model_id = model.id and uncarded.size_id = bundle.size_id
    ), 0))::integer as quantity
    from jsonb_to_recordset(add_doubleco_pieces.bundles) as bundle (size_id uuid, quantity integer)
    group by bundle.size_id
  ) as missing
  cross join lateral private.share_pieces(weights, missing.quantity) as shared
  where missing.quantity > 0
  on conflict (product_model_id, fabric_colorway_id, size_id)
    do update set quantity = results.quantity + excluded.quantity;
end
$$;

create function private.split_cut_colors(model public.product_models, colors uuid[], pieces jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  cut jsonb;
  kept_items jsonb;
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
  delete from public.sewing_card_items as items
  using public.sewing_cards as cards
  where cards.id = items.sewing_card_id and cards.product_model_id = model.id and cards.voided_at is null;
  update public.cutting_results as results set quantity = 0
  where results.product_model_id = model.id and results.quantity > 0;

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
end
$$;

create function private.color_cut(model public.product_models, pieces jsonb) returns void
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
    when not private.was_inspected(model.id) then
      perform private.split_cut_colors(model, used, color_cut.pieces);
    else null;
  end case;
end
$$;

create function public.record_cut_fabrics(
  brand_id uuid,
  cuts jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  entered record;
  model public.product_models;
begin
  perform private.require_brand(record_cut_fabrics.brand_id, '{fabric_warehouse}');
  if coalesce(jsonb_array_length(record_cut_fabrics.cuts), 0) not between 1 and 300 then
    raise exception 'A cut needs fabric' using errcode = 'CT003';
  end if;

  perform from public.product_models as models
  where models.id in (
    select cut.product_model_id from jsonb_to_recordset(record_cut_fabrics.cuts) as cut (product_model_id uuid)
  )
  order by models.id
  for update;
  perform private.lock_fabric_lots((
    select coalesce(jsonb_agg(usage.value), '[]')
    from jsonb_to_recordset(record_cut_fabrics.cuts) as cut (usages jsonb)
    cross join jsonb_array_elements(cut.usages) as usage (value)
  ));

  for entered in
    select cut.*
    from jsonb_array_elements(record_cut_fabrics.cuts) with ordinality as entry (value, place)
    cross join jsonb_to_record(entry.value) as cut (product_model_id uuid, usages jsonb, pieces jsonb)
    order by entry.place
  loop
    select * into model from public.product_models as models where models.id = entered.product_model_id;
    if model.brand_id is distinct from record_cut_fabrics.brand_id then
      raise exception 'This cut belongs to another brand' using errcode = '42501';
    end if;
    if model.voided_at is not null then
      raise exception 'This cut was already voided' using errcode = 'CT005';
    end if;
    if not exists (select from private.unfilled_cuts as cuts where cuts.id = model.id) then
      raise exception 'The fabric of this cut is already recorded' using errcode = 'CT009';
    end if;
    perform private.check_cutting(model.brand_id, model.cut_on, entered.usages, model.id);
    perform private.correct_fabric_usages(model, entered.usages);
    perform private.color_cut(model, coalesce(entered.pieces, '[]'));
  end loop;

  perform private.finish_draft(record_cut_fabrics.draft_id, record_cut_fabrics.editing_key);
  return jsonb_array_length(record_cut_fabrics.cuts);
end
$$;

create function public.list_unfilled_cuts(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(list_unfilled_cuts.brand_id, '{fabric_warehouse}');
  return jsonb_build_object(
    'cuts', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', cuts.id,
          'code', cuts.code,
          'period_label', private.period_label(cuts.id),
          'cut_on', cuts.cut_on,
          'cutter_name', cutters.name,
          'fabric_name', fabrics.name,
          'main_fabric_id', cuts.main_fabric_id,
          'combination_ids', (
            select coalesce(jsonb_agg(chosen.fabric_id order by combined.name), '[]')
            from public.work_order_combinations as chosen
            join public.fabrics as combined on combined.id = chosen.fabric_id
            where chosen.work_order_id = cuts.work_order_id
          ),
          'pieces', (
            select coalesce(sum(results.quantity), 0) from public.cutting_results as results
            where results.product_model_id = cuts.id
          ),
          'was_inspected', private.was_inspected(cuts.id)
        )
        order by cuts.cut_on, cuts.code
      )
      from private.unfilled_cuts as cuts
      join public.fabrics on fabrics.id = cuts.main_fabric_id
      join public.cutters on cutters.id = cuts.cutter_id
      where cuts.brand_id = list_unfilled_cuts.brand_id
    ), '[]'),
    'stock', coalesce((
      select jsonb_agg(jsonb_build_object('colorway_id', left_over.fabric_colorway_id, 'remaining', left_over.remaining))
      from (
        select stock.fabric_colorway_id, sum(stock.remaining) as remaining
        from private.fabric_stock as stock
        where stock.brand_id = list_unfilled_cuts.brand_id and stock.remaining > 0
        group by stock.fabric_colorway_id
      ) as left_over
    ), '[]')
  );
end
$$;

create function private.count_unfilled_cuts(brand_id uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer
  from private.unfilled_cuts as cuts
  where cuts.brand_id = count_unfilled_cuts.brand_id
    and cuts.brand_id in (select private.brand_ids_with_role('{fabric_warehouse}'))
$$;

create function private.own_cut_until(model public.product_models) returns timestamptz
language sql stable set search_path = ''
as $$
  select coalesce(private.own_void_until(model.created_by, model.created_at), (
    select max(private.own_void_until(usages.created_by, usages.created_at))
    from public.fabric_usages as usages
    where usages.product_model_id = model.id and model.is_counted_by_cards
  ))
$$;

create function private.require_cut_correction(model public.product_models, reason text) returns void
language plpgsql set search_path = ''
as $$
declare
  is_own boolean := private.own_cut_until(model) is not null;
begin
  perform private.require_void(
    model.brand_id,
    case when is_own then private.current_staff_id() end,
    case when is_own then now() end,
    require_cut_correction.reason
  );
end
$$;

create or replace function public.get_cutting(product_model_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models where product_models.id = get_cutting.product_model_id;
  if model.id is null then
    return null;
  end if;
  perform private.require_brand(model.brand_id, '{cutting,fabric_warehouse}');

  return jsonb_build_object(
    'id', model.id,
    'code', model.code,
    'cutter_id', model.cutter_id,
    'main_fabric_id', model.main_fabric_id,
    'cut_on', model.cut_on,
    'note', model.note,
    'is_voided', model.voided_at is not null,
    'is_uncolored', private.is_uncolored(model),
    'usages', (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'fabric_id', lots.fabric_id,
          'unit', fabrics.unit,
          'colorway_id', lots.fabric_colorway_id,
          'lot_id', lots.id,
          'quantity', usages.quantity
        )
        order by lots.fabric_id <> model.main_fabric_id, fabrics.name, lots.code
      ), '[]')
      from public.fabric_usages as usages
      join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
      join public.fabrics on fabrics.id = lots.fabric_id
      where usages.product_model_id = model.id
    ),
    'results', private.cutting_result_lines(model.id)
  );
end
$$;

create or replace function public.correct_cutting(
  product_model_id uuid,
  cut_on date,
  usages jsonb,
  results jsonb,
  reason text,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models;
  own_usages jsonb;
begin
  select * into model from public.product_models
  where product_models.id = correct_cutting.product_model_id
  for update;
  perform private.require_brand(model.brand_id, '{cutting,fabric_warehouse}');
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;
  perform private.require_cut_correction(model, correct_cutting.reason);

  select coalesce(jsonb_agg(jsonb_build_object('colorway_id', lots.fabric_colorway_id)), '[]') into own_usages
  from public.fabric_usages as own
  join public.fabric_lots as lots on lots.id = own.fabric_lot_id
  where own.product_model_id = model.id;

  if own_usages = '[]' and correct_cutting.usages = '[]' then
    if correct_cutting.cut_on > (now() at time zone 'Asia/Jakarta')::date then
      raise exception 'A cut cannot be in the future' using errcode = 'CT002';
    end if;
  else
    perform private.lock_fabric_lots(own_usages || correct_cutting.usages);
    perform private.check_cutting(model.brand_id, correct_cutting.cut_on, correct_cutting.usages, model.id);
  end if;
  if exists (
    select from public.sewing_cards as cards
    where cards.product_model_id = model.id and cards.voided_at is null and cards.taken_on < correct_cutting.cut_on
  ) then
    raise exception 'Sewing started before this day' using errcode = 'CT006';
  end if;

  perform private.correct_fabric_usages(model, correct_cutting.usages);
  perform private.correct_cutting_results(model, correct_cutting.results);
  if correct_cutting.usages <> '[]' and not private.is_uncolored(model) then
    perform private.require_cut_colors(model.id);
  end if;

  update public.product_models as current_model set
    cut_on = correct_cutting.cut_on,
    note = private.clean_text(correct_cutting.note)
  where current_model.id = model.id
    and (current_model.cut_on, current_model.note)
      is distinct from (correct_cutting.cut_on, private.clean_text(correct_cutting.note));

  perform private.finish_draft(correct_cutting.draft_id, correct_cutting.editing_key);
end
$$;

drop function public.get_product_model(uuid);

create function public.get_product_model(product_model_id uuid) returns table (
  id uuid,
  code text,
  period_name text,
  cutter_name text,
  main_fabric_name text,
  cut_on date,
  pieces integer,
  note text,
  created_at timestamptz,
  created_by_name text,
  archived_at timestamptz,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_void boolean,
  can_correct boolean,
  own_void_until timestamptz,
  results jsonb,
  usages jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models where product_models.id = get_product_model.product_model_id;
  if model.id is null then
    return;
  end if;
  perform private.require_brand(model.brand_id, '{cutting,fabric_warehouse,finance}');

  return query select
    model.id,
    model.code,
    (select periods.name from public.fiscal_periods as periods where periods.id = model.fiscal_period_id),
    (select cutters.name from public.cutters where cutters.id = model.cutter_id),
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = model.main_fabric_id),
    model.cut_on,
    (select costs.pieces from private.product_model_costs as costs where costs.product_model_id = model.id),
    model.note,
    model.created_at,
    private.staff_name(model.created_by),
    model.archived_at,
    model.voided_at,
    private.staff_name(model.voided_by),
    model.void_reason,
    model.voided_at is null and (
      private.own_void_until(model.created_by, model.created_at) is not null
      or private.holds_permission(model.brand_id, 'void_transaction')
    ),
    model.voided_at is null and (
      private.own_cut_until(model) is not null or private.holds_permission(model.brand_id, 'void_transaction')
    ),
    case when model.voided_at is null then private.own_void_until(model.created_by, model.created_at) end,
    private.cutting_result_lines(model.id),
    private.fabric_usage_lines(model.id, private.holds_permission(model.brand_id, 'view_cost'));
end
$$;

do $$
begin
  execute regexp_replace(
    pg_get_functiondef('public.my_waiting_work(uuid)'::regprocedure),
    '\s*\$function\$\s*$',
    $waiting$
  union all
  select 'unfilled_cut'::public.waiting_kind, cuts.amount
  from private.count_unfilled_cuts(my_waiting_work.brand_id) as cuts (amount)
  where cuts.amount > 0
$function$
$waiting$
  );
end
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.record_cut_fabrics, public.list_unfilled_cuts, public.get_product_model
from public, anon;
grant execute on function
  private.count_unfilled_cuts, public.record_cut_fabrics, public.list_unfilled_cuts, public.get_product_model
to authenticated;
