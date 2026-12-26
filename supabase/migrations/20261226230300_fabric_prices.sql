create function private.fabric_prices(fabric_id uuid)
returns table (colorway_id uuid, lowest_price bigint, highest_price bigint, is_unpriced boolean)
language sql stable security definer set search_path = ''
as $$
  with bought as (
    select
      lots.fabric_colorway_id,
      stock.remaining,
      private.price_per_unit(lots.total_price, lots.quantity) as price,
      private.sees_price(purchases.brand_id, purchases.created_by) as is_seen,
      max(stock.remaining) over (partition by lots.fabric_colorway_id) as most_left,
      row_number() over (
        partition by lots.fabric_colorway_id
        order by purchases.purchased_on desc, purchases.created_at desc, lots.id
      ) as age
    from public.fabric_lots as lots
    join private.fabric_stock as stock on stock.lot_id = lots.id
    join public.purchases on purchases.id = lots.purchase_id
    where lots.fabric_id = fabric_prices.fabric_id and purchases.voided_at is null
  )
  select
    bought.fabric_colorway_id,
    min(bought.price),
    max(bought.price),
    bool_or(bought.price is null)
  from bought
  where bought.is_seen and (bought.remaining > 0 or bought.most_left <= 0 and bought.age = 1)
  group by bought.fabric_colorway_id
$$;

revoke all on function private.fabric_prices(uuid) from public, anon;
grant execute on function private.fabric_prices(uuid) to authenticated;

drop function public.get_fabric_stock(uuid);

create function public.get_fabric_stock(fabric_id uuid) returns table (
  colorway_id uuid,
  code text,
  color_name text,
  remaining numeric,
  archived_at timestamptz,
  lowest_price bigint,
  highest_price bigint,
  is_unpriced boolean
)
language sql stable security invoker set search_path = ''
as $$
  select
    colorways.id,
    colorways.code,
    colors.name,
    coalesce((
      select sum(lots.remaining) from private.fabric_stock as lots
      where lots.fabric_colorway_id = colorways.id
    ), 0),
    colorways.archived_at,
    prices.lowest_price,
    prices.highest_price,
    coalesce(prices.is_unpriced, false)
  from public.fabric_colorways as colorways
  join public.colors on colors.id = colorways.color_id
  left join private.fabric_prices(get_fabric_stock.fabric_id) as prices on prices.colorway_id = colorways.id
  where colorways.fabric_id = get_fabric_stock.fabric_id
  order by length(colorways.code), colorways.code, lower(colors.name), colorways.id
$$;

revoke all on function public.get_fabric_stock(uuid) from public, anon;
grant execute on function public.get_fabric_stock(uuid) to authenticated;

do $$
declare
  target oid := (
    select oid from pg_proc where proname = 'list_fabrics' and pronamespace = 'public'::regnamespace
  );
  definition text := pg_get_functiondef(target);
  last_fact text := '''remaining'', stock.remaining
';
begin
  if strpos(definition, last_fact) = 0 then
    raise exception 'list_fabrics no longer holds: %', last_fact;
  end if;
  execute replace(
    definition,
    last_fact,
    '''remaining'', stock.remaining,
        ''lowest_price'', stock.lowest_price,
        ''highest_price'', stock.highest_price,
        ''is_unpriced'', stock.is_unpriced
'
  );
end
$$;
