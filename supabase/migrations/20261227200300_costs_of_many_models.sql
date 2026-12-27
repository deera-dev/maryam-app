create view private.typed_cost_parts as
  select
    items.product_model_id,
    items.part,
    sum(round(items.quantity * items.unit_price / items.for_pieces))::bigint as amount,
    count(*) > 1 or bool_or(items.quantity <> 1 or items.for_pieces <> 1) as is_detailed
  from public.product_model_cost_items as items
  where items.part not in ('supply', 'other')
  group by items.product_model_id, items.part;

create function private.recorded_cost_parts(product_model_id uuid) returns public.cost_part[]
language sql stable set search_path = ''
as $$
  select array_remove(array[
    case when exists (
      select from public.fabric_usages as usages where usages.product_model_id = outcomes.product_model_id
    ) then 'fabric' end,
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

create or replace function public.get_cost_sheet(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(get_cost_sheet.brand_id, '{}');
  perform private.require_permission(get_cost_sheet.brand_id, 'view_cost');

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', models.id,
        'code', models.code,
        'period_label', private.period_label(models.id),
        'fabric_name', fabrics.name,
        'known_cost', kept.known_cost,
        'typed', typed.amounts,
        'detailed', typed.detailed,
        'recorded', private.recorded_cost_parts(models.id),
        'without_supplies', costs.without_supplies,
        'without_finishing', costs.without_finishing,
        'is_missing', array_remove(costs.gaps, 'fixed_cost') <> '{}'
      )
      order by models.cut_on desc, models.code
    )
    from public.product_models as models
    join public.fabrics on fabrics.id = models.main_fabric_id
    left join public.product_model_costs as kept on kept.product_model_id = models.id
    join (
      select fuller.product_model_id, fuller.gaps, plain.without_supplies, plain.without_finishing
      from private.full_model_costs as fuller
      join private.product_model_costs as plain on plain.product_model_id = fuller.product_model_id
      where fuller.brand_id = get_cost_sheet.brand_id
    ) as costs on costs.product_model_id = models.id
    cross join lateral (
      select
        coalesce(jsonb_object_agg(parts.part, parts.amount), '{}') as amounts,
        coalesce(jsonb_agg(parts.part) filter (where parts.is_detailed), '[]') as detailed
      from private.typed_cost_parts as parts
      where parts.product_model_id = models.id
    ) as typed
    where models.brand_id = get_cost_sheet.brand_id and models.voided_at is null and models.archived_at is null
  ), '[]');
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
      product_model_id uuid, known_cost bigint, typed jsonb, without_supplies boolean, without_finishing boolean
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
  end loop;

  perform private.finish_draft(save_cost_sheet.draft_id, save_cost_sheet.editing_key);
end
$$;

create function public.copy_product_costs(from_id uuid, to_ids uuid[]) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  source public.product_models;
  target public.product_models;
  target_id uuid;
  filled integer := 0;
begin
  select * into source from public.product_models as models where models.id = copy_product_costs.from_id;
  perform private.require_brand(source.brand_id, '{}');
  perform private.require_permission(source.brand_id, 'view_cost');

  for target_id in
    select distinct chosen.id from unnest(copy_product_costs.to_ids) as chosen (id)
    where chosen.id <> source.id order by chosen.id
  loop
    target := private.lock_kept_model(source.brand_id, target_id);

    insert into public.product_model_cost_items (
      brand_id, product_model_id, part, name, quantity, unit_price, for_pieces, sort_order
    )
    select
      target.brand_id, target.id, items.part, items.name, items.quantity, items.unit_price, items.for_pieces, items.sort_order
    from public.product_model_cost_items as items
    where items.product_model_id = source.id
      and items.part <> 'other'
      and (items.part <> 'fabric' or target.main_fabric_id = source.main_fabric_id)
      and items.part <> all (private.recorded_cost_parts(target.id))
      and not exists (
        select from public.product_model_costs as kept
        where kept.product_model_id = target.id and (
          (items.part = 'supply' and kept.without_supplies) or (items.part = 'finishing' and kept.without_finishing)
        )
      )
      and not exists (
        select from public.product_model_cost_items as own
        where own.product_model_id = target.id and own.part = items.part
          and (items.part <> 'supply' or lower(own.name) = lower(items.name))
      );
    if found then
      filled := filled + 1;
    end if;
  end loop;
  return filled;
end
$$;

revoke execute on function public.copy_product_costs from public, anon;
grant execute on function public.copy_product_costs to authenticated;
