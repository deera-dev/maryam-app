create or replace function private.fabric_prices(fabric_id uuid)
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
  union all
  select colorways.id, null, null, true
  from public.fabric_colorways as colorways
  where colorways.fabric_id = fabric_prices.fabric_id
    and private.sees_price(colorways.brand_id, null)
    and not exists (select from bought where bought.fabric_colorway_id = colorways.id)
$$;
