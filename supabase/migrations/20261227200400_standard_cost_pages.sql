create function private.first_standard_day() returns date
language sql immutable set search_path = ''
as $$ select date '2000-01-01' $$;

create function private.today() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;

create function public.get_standard_costs(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(get_standard_costs.brand_id, '{}');
  perform private.require_permission(get_standard_costs.brand_id, 'view_cost');

  return (
    select jsonb_build_object(
      'lines', (
        select coalesce(jsonb_agg(
          jsonb_build_object('name', lines.name, 'quantity', lines.quantity, 'unit_price', lines.unit_price)
          order by lines.sort_order, lines.name
        ), '[]')
        from private.standard_costs_on(get_standard_costs.brand_id, private.today()) as lines
      ),
      'changed_on', (
        select nullif(max(standards.starts_on), private.first_standard_day())
        from public.standard_costs as standards where standards.brand_id = get_standard_costs.brand_id
      ),
      'model_count', count(*),
      'final_count', count(*) filter (where costs.is_final and costs.known_cost is null)
    )
    from public.product_models as models
    join private.product_model_costs as costs on costs.product_model_id = models.id
    where models.brand_id = get_standard_costs.brand_id and models.voided_at is null and models.archived_at is null
  );
end
$$;

create function public.save_standard_costs(
  brand_id uuid, lines jsonb, starts_on date default null, draft_id uuid default null, editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(save_standard_costs.brand_id, '{}');
  perform private.require_permission(save_standard_costs.brand_id, 'view_cost');
  perform from public.brands where brands.id = save_standard_costs.brand_id for no key update;
  if jsonb_array_length(save_standard_costs.lines) > 100 then
    raise exception 'There are too many costs' using errcode = '23514';
  end if;
  if save_standard_costs.starts_on not between date '2020-01-01' and private.today() then
    raise exception 'This day is too far away' using errcode = 'PS001';
  end if;

  perform private.save_standard_costs(
    save_standard_costs.brand_id, save_standard_costs.lines,
    coalesce(save_standard_costs.starts_on, private.first_standard_day())
  );
  perform private.finish_draft(save_standard_costs.draft_id, save_standard_costs.editing_key);
end
$$;

create function public.list_cost_names(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(list_cost_names.brand_id, '{}');
  perform private.require_permission(list_cost_names.brand_id, 'view_cost');

  return (
    select coalesce(jsonb_agg(
      jsonb_build_object('part', known.part, 'name', known.name, 'price', known.price) order by lower(known.name)
    ), '[]')
    from (
      select distinct on (named.part, lower(named.name)) named.part, named.name, named.price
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
          ) as price
        from public.supplies
        where supplies.brand_id = list_cost_names.brand_id and supplies.archived_at is null
        union all
        select items.part, items.name, 2, items.created_at, items.unit_price
        from public.product_model_cost_items as items
        where items.brand_id = list_cost_names.brand_id and items.part in ('supply', 'other') and items.quantity > 0
      ) as named
      order by named.part, lower(named.name), named.price is null, named.place, named.priced_at desc
    ) as known
  );
end
$$;

revoke execute on function public.get_standard_costs, public.save_standard_costs, public.list_cost_names from public, anon;
grant execute on function public.get_standard_costs, public.save_standard_costs, public.list_cost_names to authenticated;
