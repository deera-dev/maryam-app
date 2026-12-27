create or replace function private.keep_cost_items(brand_id uuid, product_model_id uuid, items jsonb) returns void
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
declare
  cut_on date := (select models.cut_on from public.product_models as models where models.id = keep_cost_items.product_model_id);
begin
  if jsonb_array_length(keep_cost_items.items) > 100 then
    raise exception 'There are too many costs' using errcode = '23514';
  end if;

  delete from public.product_model_cost_items as kept
  where kept.product_model_id = keep_cost_items.product_model_id
    and not exists (
      select from jsonb_to_recordset(keep_cost_items.items) as typed (part public.cost_part, name text)
      where typed.part = kept.part and lower(trim(typed.name)) is not distinct from lower(kept.name)
    );

  delete from public.product_model_cost_items as kept
  using jsonb_to_recordset(keep_cost_items.items) as typed (part public.cost_part, name text, quantity numeric, unit_price bigint)
  where kept.product_model_id = keep_cost_items.product_model_id and kept.part = 'supply'
    and typed.part = 'supply' and lower(trim(typed.name)) = lower(kept.name)
    and exists (
      select from private.standard_costs_on(keep_cost_items.brand_id, cut_on) as standards
      where lower(standards.name) = lower(kept.name)
        and standards.quantity > 0 and standards.quantity = typed.quantity and standards.unit_price = typed.unit_price
    );

  insert into public.product_model_cost_items as kept (
    brand_id, product_model_id, part, name, quantity, unit, unit_price, for_pieces, sort_order
  )
  select
    keep_cost_items.brand_id, keep_cost_items.product_model_id, line.part, private.clean_text(line.name),
    coalesce(line.quantity, 1), line.unit, line.unit_price, coalesce(line.for_pieces, 1), entry.place::integer
  from jsonb_array_elements(keep_cost_items.items) with ordinality as entry (typed, place)
  cross join lateral jsonb_to_record(entry.typed) as line (
    part public.cost_part, name text, quantity numeric, unit public.quantity_unit, unit_price bigint, for_pieces integer
  )
  where not exists (
    select from private.standard_costs_on(keep_cost_items.brand_id, cut_on) as standards
    where line.part = 'supply' and lower(standards.name) = lower(trim(line.name))
      and standards.quantity > 0 and standards.quantity = line.quantity and standards.unit_price = line.unit_price
  )
  on conflict (product_model_id, part, lower(name)) do update set
    name = excluded.name,
    quantity = excluded.quantity,
    unit = excluded.unit,
    unit_price = excluded.unit_price,
    for_pieces = excluded.for_pieces,
    sort_order = excluded.sort_order
  where (kept.name, kept.quantity, kept.unit, kept.unit_price, kept.for_pieces, kept.sort_order)
    is distinct from (excluded.name, excluded.quantity, excluded.unit, excluded.unit_price, excluded.for_pieces, excluded.sort_order);
end
$$;

do $$
declare
  definition text := pg_get_functiondef('public.get_product_costs'::regproc);
  item text := '''quantity'', items.quantity, ''unit_price'', items.unit_price,';
  main_fabric text := 'jsonb_build_object(''name'', fabrics.name, ''unit'', fabrics.unit)';
begin
  if strpos(definition, item) = 0 or strpos(definition, main_fabric) = 0 then
    raise exception 'The costs of a model changed';
  end if;
  definition := replace(definition, item, '''quantity'', items.quantity, ''unit'', items.unit, ''unit_price'', items.unit_price,');
  execute replace(
    definition, main_fabric,
    'jsonb_build_object(''name'', fabrics.name, ''unit'', fabrics.unit, ''price'', private.last_fabric_price(fabrics.id))'
  );
end
$$;

create or replace function public.list_cost_names(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(list_cost_names.brand_id, '{}');
  perform private.require_permission(list_cost_names.brand_id, 'view_cost');

  return (
    select coalesce(jsonb_agg(
      jsonb_build_object('part', known.part, 'name', known.name, 'price', known.price, 'unit', known.unit, 'is_lining', known.is_lining)
      order by lower(known.name)
    ), '[]')
    from (
      select distinct on (named.part, lower(named.name))
        named.part, named.name, named.price, named.unit, named.is_lining
      from (
        select
          'supply'::public.cost_part as part, trim(left(supplies.name, 60)) as name, 1 as place, now() as priced_at,
          (
            select round(lots.total_price / lots.quantity / case supplies.unit when 'dozen' then 12 else 1 end)::bigint
            from public.supply_lots as lots
            join public.purchases on purchases.id = lots.purchase_id
            where lots.supply_id = supplies.id and purchases.voided_at is null and lots.total_price is not null
            order by purchases.purchased_on desc, lots.created_at desc
            limit 1
          ) as price,
          null::public.fabric_unit as unit,
          false as is_lining
        from public.supplies
        where supplies.brand_id = list_cost_names.brand_id and supplies.archived_at is null
        union all
        select
          'fabric', trim(left(fabrics.name, 60)), 1, fabrics.created_at, private.last_fabric_price(fabrics.id),
          fabrics.unit, private.is_lining(fabrics.id)
        from public.fabrics
        where fabrics.brand_id = list_cost_names.brand_id and fabrics.archived_at is null
        union all
        select items.part, items.name, 2, items.created_at, items.unit_price, null, items.part = 'fabric'
        from public.product_model_cost_items as items
        where items.brand_id = list_cost_names.brand_id and items.part in ('fabric', 'supply', 'other') and items.quantity > 0
      ) as named
      order by named.part, lower(named.name), named.price is null, named.place, named.priced_at desc
    ) as known
  );
end
$$;

