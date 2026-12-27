create or replace view private.typed_cost_parts as
  select
    items.product_model_id,
    items.part,
    sum(round(private.to_yards(items.quantity, items.unit) * items.unit_price / items.for_pieces))::bigint as amount,
    count(*) > 1 or bool_or(
      items.quantity <> 1 or items.for_pieces <> 1 or items.unit in ('meter', 'centimeter')
    ) as is_detailed
  from public.product_model_cost_items as items
  where items.part not in ('supply', 'other')
  group by items.product_model_id, items.part;

create or replace function private.recorded_cost_parts(product_model_id uuid) returns public.cost_part[]
language sql stable set search_path = ''
as $$
  select array_remove(array[
    case when exists (
      select from private.cut_fabrics as used
      where used.product_model_id = outcomes.product_model_id and not used.is_lining
    ) then 'fabric' end,
    case when exists (
      select from private.cut_fabrics as used
      where used.product_model_id = outcomes.product_model_id and used.is_lining
    ) then 'lining' end,
    case when exists (
      select from public.cutting_wages as wages
      where wages.product_model_id = outcomes.product_model_id and wages.rate is not null
    ) then 'cutting' end,
    case when outcomes.pieces > 0 and outcomes.pieces <= (
      select coalesce(sum(parts.quantity), 0)
      from public.sewing_cards as cards
      join public.sewing_card_items as parts on parts.sewing_card_id = cards.id
      where cards.product_model_id = outcomes.product_model_id and cards.voided_at is null
    ) then 'sewing' end
  ]::public.cost_part[], null)
  from private.model_outcomes as outcomes
  where outcomes.product_model_id = recorded_cost_parts.product_model_id
$$;

create function private.keep_fabric_lines(model public.product_models, lines jsonb) returns void
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
begin
  insert into public.product_model_cost_items as kept (
    brand_id, product_model_id, part, name, quantity, unit, unit_price, for_pieces, sort_order
  )
  select
    model.brand_id, model.id, line.part, private.clean_text(line.name), line.quantity, line.unit, line.unit_price,
    line.for_pieces, entry.place::integer
  from jsonb_array_elements(keep_fabric_lines.lines) with ordinality as entry (typed, place)
  cross join lateral jsonb_to_record(entry.typed) as line (
    part public.cost_part, name text, quantity numeric, unit public.quantity_unit, unit_price bigint, for_pieces integer
  )
  where line.part = 'fabric'
  on conflict (product_model_id, part, lower(name)) do update set
    name = excluded.name,
    quantity = excluded.quantity,
    unit = excluded.unit,
    unit_price = excluded.unit_price,
    for_pieces = excluded.for_pieces
  where (kept.name, kept.quantity, kept.unit, kept.unit_price, kept.for_pieces)
    is distinct from (excluded.name, excluded.quantity, excluded.unit, excluded.unit_price, excluded.for_pieces);
end
$$;

create or replace function public.save_cost_sheet(
  brand_id uuid, costs jsonb, draft_id uuid default null, editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  line record;
  model public.product_models;
  fabric_name text;
begin
  perform private.require_brand(save_cost_sheet.brand_id, '{}');
  perform private.require_permission(save_cost_sheet.brand_id, 'view_cost');
  if jsonb_array_length(save_cost_sheet.costs) = 0 then
    raise exception 'There is nothing to save' using errcode = '23514';
  end if;

  for line in
    select * from jsonb_to_recordset(save_cost_sheet.costs) as entered (
      product_model_id uuid, known_cost bigint, typed jsonb, lines jsonb, without_supplies boolean,
      without_finishing boolean
    )
    order by entered.product_model_id
  loop
    model := private.lock_kept_model(save_cost_sheet.brand_id, line.product_model_id);
    select trim(left(fabrics.name, 60)) into fabric_name from public.fabrics where fabrics.id = model.main_fabric_id;
    if exists (
      select from private.typed_cost_parts as parts
      where parts.product_model_id = model.id and parts.is_detailed and line.typed ? parts.part::text
    ) then
      raise exception 'This part of the model was typed in detail' using errcode = 'MC001';
    end if;

    insert into public.product_model_costs as kept (
      brand_id, product_model_id, known_cost, without_supplies, without_finishing
    )
    values (
      model.brand_id, model.id, line.known_cost, coalesce(line.without_supplies, false),
      coalesce(line.without_finishing, false)
    )
    on conflict on constraint product_model_costs_product_model_id_key do update set
      known_cost = coalesce(line.known_cost, kept.known_cost),
      without_supplies = coalesce(line.without_supplies, kept.without_supplies),
      without_finishing = coalesce(line.without_finishing, kept.without_finishing);

    delete from public.product_model_cost_items as items
    where items.product_model_id = model.id
      and line.typed ? items.part::text
      and ((line.typed ->> items.part::text)::bigint = 0 or lower(items.name) <> lower(fabric_name));

    insert into public.product_model_cost_items as items (brand_id, product_model_id, part, name, unit_price)
    select
      model.brand_id, model.id, amounts.key::public.cost_part,
      case amounts.key when 'fabric' then fabric_name end,
      amounts.value::bigint
    from jsonb_each_text(coalesce(line.typed, '{}')) as amounts
    where amounts.key not in ('supply', 'other') and amounts.value::bigint <> 0
    on conflict (product_model_id, part, lower(name)) do update set unit_price = excluded.unit_price
    where items.unit_price <> excluded.unit_price;

    perform private.keep_fabric_lines(model, line.lines);
  end loop;

  perform private.finish_draft(save_cost_sheet.draft_id, save_cost_sheet.editing_key);
end
$$;

create or replace function public.copy_product_costs(from_id uuid, to_ids uuid[]) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  source public.product_models;
  target public.product_models;
  target_id uuid;
  main_name text;
  filled integer := 0;
begin
  select * into source from public.product_models as models where models.id = copy_product_costs.from_id;
  select trim(left(fabrics.name, 60)) into main_name from public.fabrics where fabrics.id = source.main_fabric_id;
  perform private.require_brand(source.brand_id, '{}');
  perform private.require_permission(source.brand_id, 'view_cost');

  for target_id in
    select distinct chosen.id from unnest(copy_product_costs.to_ids) as chosen (id)
    where chosen.id <> source.id order by chosen.id
  loop
    target := private.lock_kept_model(source.brand_id, target_id);

    insert into public.product_model_cost_items (
      brand_id, product_model_id, part, name, quantity, unit, unit_price, for_pieces, sort_order
    )
    select
      target.brand_id, target.id, items.part, items.name, items.quantity, items.unit, items.unit_price,
      items.for_pieces, items.sort_order
    from public.product_model_cost_items as items
    where items.product_model_id = source.id
      and items.part <> 'other'
      and case when items.part = 'fabric' then
        not private.is_fabric_recorded(target.id, items.name)
        and (lower(items.name) <> lower(main_name) or target.main_fabric_id = source.main_fabric_id)
      else items.part <> all (private.recorded_cost_parts(target.id)) end
      and not exists (
        select from public.product_model_costs as kept
        where kept.product_model_id = target.id and (
          (items.part = 'supply' and kept.without_supplies) or (items.part = 'finishing' and kept.without_finishing)
        )
      )
      and not exists (
        select from public.product_model_cost_items as own
        where own.product_model_id = target.id and own.part = items.part and case items.part
          when 'supply' then lower(own.name) = lower(items.name)
          when 'fabric' then (lower(own.name) = lower(main_name)) = (lower(items.name) = lower(main_name))
          else true
        end
      );
    if found then
      filled := filled + 1;
    end if;
  end loop;
  return filled;
end
$$;
