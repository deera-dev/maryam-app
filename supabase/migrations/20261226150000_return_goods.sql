create function private.returned_worth(sale_id uuid) returns bigint
language sql stable set search_path = ''
as $$
  select coalesce(sum(lines.quantity * sold.price), 0)::bigint
  from public.sales_returns as returned
  join public.sales_return_items as lines on lines.sales_return_id = returned.id
  join public.sale_items as sold on sold.id = lines.sale_item_id
  where returned.sale_id = returned_worth.sale_id and returned.voided_at is null
$$;

create function private.sale_refund(sale public.sales, items jsonb) returns bigint
language plpgsql stable set search_path = ''
as $$
#variable_conflict use_column
declare
  coming_back bigint;
  refunded bigint;
begin
  if jsonb_array_length(sale_refund.items) = 0 or exists (
    select from jsonb_to_recordset(sale_refund.items) as line (sale_item_id uuid, quantity integer)
    left join public.sale_items as sold on sold.id = line.sale_item_id and sold.sale_id = sale.id
    where sold.id is null
      or line.quantity is null
      or line.quantity <= 0
      or line.quantity > sold.quantity - private.returned_quantity(sold.id)
  ) then
    raise exception 'Only goods of this sale come back, and only once' using errcode = 'SR001';
  end if;

  select sum(line.quantity * sold.price) into coming_back
  from jsonb_to_recordset(sale_refund.items) as line (sale_item_id uuid, quantity integer)
  join public.sale_items as sold on sold.id = line.sale_item_id;
  select coalesce(sum(returned.total), 0) into refunded
  from public.sales_returns as returned
  where returned.sale_id = sale.id and returned.voided_at is null;

  return greatest(
    round(sale.total::numeric * (private.returned_worth(sale.id) + coming_back) / sale.subtotal)::bigint - refunded,
    0
  );
end
$$;

create function public.preview_sales_return(sale_id uuid, items jsonb) returns bigint
language plpgsql stable security definer set search_path = ''
as $$
declare
  sale public.sales;
begin
  select * into sale from public.sales where sales.id = preview_sales_return.sale_id;
  perform private.require_brand(sale.brand_id, '{cashier}');
  perform private.require_seller(sale.brand_id, sale.location_id);
  return private.sale_refund(sale, preview_sales_return.items);
end
$$;

create function public.record_sales_return(
  sales_return_id uuid,
  sale_id uuid,
  items jsonb,
  refund_method public.payment_method,
  reason text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  sale public.sales := private.lock_sale(record_sales_return.sale_id);
  refund bigint;
  account_id uuid;
  new_number text;
begin
  perform private.require_stock_location(sale.brand_id, sale.location_id);
  refund := private.sale_refund(sale, record_sales_return.items);
  account_id := private.require_payment_account(
    sale.brand_id, sale.location_id, record_sales_return.refund_method
  );
  new_number := private.next_document_number(sale.brand_id, 'sales_return');

  insert into public.sales_returns (
    id, brand_id, sale_id, location_id, document_number, refund_method, cash_account_id, total, reason
  ) values (
    record_sales_return.sales_return_id,
    sale.brand_id,
    sale.id,
    sale.location_id,
    new_number,
    record_sales_return.refund_method,
    account_id,
    refund,
    private.clean_text(record_sales_return.reason)
  );
  insert into public.sales_return_items (brand_id, sales_return_id, sale_item_id, quantity)
  select sale.brand_id, record_sales_return.sales_return_id, line.sale_item_id, line.quantity
  from jsonb_to_recordset(record_sales_return.items) as line (sale_item_id uuid, quantity integer);

  perform private.add_stock_movements(
    sale.brand_id,
    'sales_return',
    record_sales_return.sales_return_id,
    new_number,
    (
      select jsonb_agg(jsonb_build_object(
        'product_item_id', sold.product_item_id,
        'location_id', sale.location_id,
        'quantity', lines.quantity
      ))
      from public.sales_return_items as lines
      join public.sale_items as sold on sold.id = lines.sale_item_id
      where lines.sales_return_id = record_sales_return.sales_return_id
    )
  );
  if refund > 0 then
    perform private.move_cash(
      sale.brand_id, account_id, -refund, (now() at time zone 'Asia/Jakarta')::date,
      new_number, 'sales_return', record_sales_return.sales_return_id
    );
  end if;
  perform private.finish_draft(record_sales_return.draft_id, record_sales_return.editing_key);
end
$$;

create function public.void_sales_return(sales_return_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  returned public.sales_returns;
  given_reason text;
begin
  perform private.lock_sale((
    select sales_returns.sale_id from public.sales_returns
    where sales_returns.id = void_sales_return.sales_return_id
  ));
  select * into returned from public.sales_returns
  where sales_returns.id = void_sales_return.sales_return_id
  for no key update;
  if returned.voided_at is not null then
    raise exception 'This return was already voided' using errcode = 'SR002';
  end if;
  given_reason := private.require_void(
    returned.brand_id, returned.created_by, returned.created_at, void_sales_return.reason
  );
  perform private.reverse_stock_movements('sales_return', returned.id);
  perform private.reverse_cash('sales_return', returned.id);
  update public.sales_returns as current_return set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_return.id = returned.id;
end
$$;

create function public.list_sales_returns(
  brand_id uuid,
  search text default '',
  only_location_ids uuid[] default '{}',
  only_staff_ids uuid[] default '{}',
  only_statuses public.transaction_status[] default '{}',
  returned_from date default null,
  returned_until date default null,
  sort public.sale_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  sale_number text,
  location_name text,
  customer_name text,
  refund_method public.payment_method,
  pieces integer,
  total bigint,
  voided_at timestamptz,
  created_at timestamptz,
  created_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_sales_returns.search);
begin
  perform private.require_brand(list_sales_returns.brand_id, '{cashier,finance}');

  return query
  with shown as (
    select
      returned.*,
      sales.document_number as sale_number,
      sales.customer_name,
      case sort when 'total' then -returned.total else 0 end as number_key,
      case sort when 'oldest' then 1 else -1 end * extract(epoch from returned.created_at) as time_key
    from public.sales_returns as returned
    join public.sales on sales.id = returned.sale_id
    where returned.brand_id = list_sales_returns.brand_id
      and returned.location_id in (select private.sale_location_ids())
      and (cardinality(only_location_ids) = 0 or returned.location_id = any (only_location_ids))
      and (cardinality(only_staff_ids) = 0 or returned.created_by = any (only_staff_ids))
      and case
        when cardinality(only_statuses) = 0 then returned.voided_at is null
        else (case when returned.voided_at is null then 'recorded' else 'voided' end)::public.transaction_status
          = any (only_statuses)
      end
      and (returned_from is null or returned.created_at >= returned_from::timestamp at time zone 'Asia/Jakarta')
      and (returned_until is null or returned.created_at < (returned_until + 1)::timestamp at time zone 'Asia/Jakarta')
      and (
        returned.document_number ilike pattern
        or sales.document_number ilike pattern
        or sales.customer_name ilike pattern
        or exists (
          select from public.sales_return_items as lines
          join public.sale_items as sold on sold.id = lines.sale_item_id
          join public.product_items as items on items.id = sold.product_item_id
          join public.product_models as models on models.id = items.product_model_id
          where lines.sales_return_id = returned.id and models.code ilike pattern
        )
      )
  )
  select
    shown.id,
    shown.document_number,
    shown.sale_number,
    (select locations.name from public.locations where locations.id = shown.location_id),
    shown.customer_name,
    shown.refund_method,
    (
      select sum(lines.quantity)::integer from public.sales_return_items as lines
      where lines.sales_return_id = shown.id
    ),
    shown.total,
    shown.voided_at,
    shown.created_at,
    private.staff_name(shown.created_by)
  from shown
  where after_id is null
    or (shown.number_key, shown.time_key, shown.id) > (
      select last_seen.number_key, last_seen.time_key, last_seen.id
      from shown as last_seen where last_seen.id = after_id
    )
  order by shown.number_key, shown.time_key, shown.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.returned_lines(sales_return_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(line.value order by line.line_number), '[]')
  from (
    select
      sold.line_number,
      jsonb_build_object(
        'line_number', sold.line_number,
        'code', models.code,
        'period_label', (
          select right(periods.name, 2) from public.fiscal_periods as periods where periods.id = models.fiscal_period_id
        ),
        'size_name', names.size_name,
        'price', sold.price,
        'quantity', sum(lines.quantity),
        'amount', sum(lines.quantity * sold.price),
        'items', jsonb_agg(
          jsonb_build_object(
            'id', lines.id,
            'color_name', names.color_name,
            'plain_color_name', names.plain_color_name,
            'quantity', lines.quantity
          )
          order by names.color_order
        )
      ) as value
    from public.sales_return_items as lines
    join public.sale_items as sold on sold.id = lines.sale_item_id
    join private.product_item_names as names on names.id = sold.product_item_id
    join public.product_models as models on models.id = names.product_model_id
    where lines.sales_return_id = returned_lines.sales_return_id
    group by sold.line_number, models.id, names.size_name, sold.price
  ) as line
$$;

create function public.get_sales_return(sales_return_id uuid) returns table (
  id uuid,
  document_number text,
  sale_id uuid,
  sale_number text,
  location_id uuid,
  location_name text,
  location_address text,
  customer_name text,
  refund_method public.payment_method,
  account_name text,
  total bigint,
  reason text,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_void boolean,
  own_void_until timestamptz,
  lines jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  returned public.sales_returns;
  own_until timestamptz;
begin
  select * into returned from public.sales_returns
  where sales_returns.id = get_sales_return.sales_return_id
    and sales_returns.location_id in (select private.sale_location_ids());
  if returned.id is null then
    return;
  end if;
  own_until := private.own_void_until(returned.created_by, returned.created_at);

  return query select
    returned.id,
    returned.document_number,
    sales.id,
    sales.document_number,
    store.id,
    store.name,
    store.address,
    sales.customer_name,
    returned.refund_method,
    (select accounts.name from public.cash_accounts as accounts where accounts.id = returned.cash_account_id),
    returned.total,
    returned.reason,
    returned.created_at,
    private.staff_name(returned.created_by),
    returned.voided_at,
    private.staff_name(returned.voided_by),
    returned.void_reason,
    returned.voided_at is null
      and private.sells_at(returned.brand_id, returned.location_id)
      and (own_until is not null or private.holds_permission(returned.brand_id, 'void_transaction')),
    case when returned.voided_at is null then own_until end,
    private.returned_lines(returned.id)
  from public.sales
  cross join public.locations as store
  where sales.id = returned.sale_id and store.id = returned.location_id;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.preview_sales_return(uuid, jsonb),
  public.record_sales_return(uuid, uuid, jsonb, public.payment_method, text, uuid, uuid),
  public.void_sales_return(uuid, text),
  public.list_sales_returns(
    uuid, text, uuid[], uuid[], public.transaction_status[], date, date, public.sale_sort, uuid, integer
  ),
  public.get_sales_return(uuid)
to authenticated;
