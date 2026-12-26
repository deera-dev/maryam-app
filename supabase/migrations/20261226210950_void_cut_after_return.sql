create or replace function private.is_stocked(product_model_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.stock_movements as movements
    join public.product_items as items on items.id = movements.product_item_id
    where items.product_model_id = is_stocked.product_model_id
      and movements.source_type <> 'delivery_note'
      and movements.reversed_movement_id is null
      and not exists (
        select from public.stock_movements as reversals where reversals.reversed_movement_id = movements.id
      )
  ) or exists (
    select from private.stock_balances as balances
    join public.product_items as items on items.id = balances.product_item_id
    where items.product_model_id = is_stocked.product_model_id and balances.quantity <> 0
  )
$$;
