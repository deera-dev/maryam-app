create or replace function private.sale_facts(brand_id uuid, from_day date, until_day date) returns table (
  record_kind text,
  record_id uuid,
  document_number text,
  customer_name text,
  day date,
  location_id uuid,
  product_model_id uuid,
  quantity integer,
  gross bigint,
  amount bigint,
  shipping bigint
)
language sql stable set search_path = ''
as $$
  with documents as (
    select
      'sale' as record_kind, sales.id, sales.document_number, sales.customer_name,
      (sales.created_at at time zone 'Asia/Jakarta')::date as day, sales.location_id,
      sales.total as net, 0::bigint as discount, 0::bigint as shipping, 1 as direction
    from public.sales
    where sales.brand_id = sale_facts.brand_id and sales.voided_at is null
    union all
    select
      'sales_return', returned.id, returned.document_number, sales.customer_name,
      (returned.created_at at time zone 'Asia/Jakarta')::date, returned.location_id,
      returned.total, 0, 0, -1
    from public.sales_returns as returned
    join public.sales on sales.id = returned.sale_id
    where returned.brand_id = sale_facts.brand_id and returned.voided_at is null
    union all
    select
      'sales_order', orders.id, orders.document_number, orders.customer_name,
      (orders.sent_at at time zone 'Asia/Jakarta')::date, orders.location_id,
      null, orders.discount, orders.shipping_fee, 1
    from public.sales_orders as orders
    where orders.brand_id = sale_facts.brand_id and orders.voided_at is null and orders.sent_at is not null
    union all
    select
      'order_return', returned.id, returned.document_number, orders.customer_name,
      (returned.created_at at time zone 'Asia/Jakarta')::date, orders.location_id,
      returned.total, 0, 0, -1
    from public.order_returns as returned
    join public.sales_orders as orders on orders.id = returned.sales_order_id
    where returned.brand_id = sale_facts.brand_id and returned.voided_at is null
  ), kept as (
    select * from documents
    where private.is_day_within(documents.day, sale_facts.from_day, sale_facts.until_day)
  ), lines as (
    select kept.*, sold.id as line_id, sold.product_item_id, sold.quantity, sold.quantity * sold.price as gross
    from kept
    join public.sale_items as sold on sold.sale_id = kept.id
    where kept.record_kind = 'sale'
    union all
    select kept.*, back.id, sold.product_item_id, back.quantity, back.quantity * sold.price
    from kept
    join public.sales_return_items as back on back.sales_return_id = kept.id
    join public.sale_items as sold on sold.id = back.sale_item_id
    where kept.record_kind = 'sales_return'
    union all
    select kept.*, ordered.id, ordered.product_item_id, ordered.quantity, ordered.quantity * ordered.price
    from kept
    join public.sales_order_items as ordered on ordered.sales_order_id = kept.id
    where kept.record_kind = 'sales_order'
    union all
    select kept.*, back.id, sold.product_item_id, back.quantity, back.quantity * sold.price
    from kept
    join public.order_return_items as back on back.order_return_id = kept.id
    join public.sales_order_items as sold on sold.id = back.sales_order_item_id
    where kept.record_kind = 'order_return'
  ), running as (
    select
      lines.*,
      sum(lines.gross) over whole as whole_gross,
      sum(lines.gross) over (partition by lines.id order by lines.line_id) as gross_so_far,
      row_number() over (partition by lines.id order by lines.line_id) as place
    from lines
    window whole as (partition by lines.id)
  ), shared as (
    select running.*, coalesce(running.net, running.whole_gross - running.discount)::numeric as whole_net
    from running
  )
  select
    shared.record_kind,
    shared.id,
    shared.document_number,
    shared.customer_name,
    shared.day,
    shared.location_id,
    items.product_model_id,
    (shared.direction * shared.quantity)::integer,
    (shared.direction * shared.gross)::bigint,
    (shared.direction * (
      round(shared.whole_net * shared.gross_so_far / shared.whole_gross)
      - round(shared.whole_net * (shared.gross_so_far - shared.gross) / shared.whole_gross)
    ))::bigint,
    case when shared.place = 1 then shared.shipping else 0 end
  from shared
  join public.product_items as items on items.id = shared.product_item_id
$$;
