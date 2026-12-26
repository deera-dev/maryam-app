insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, 'order_return', 'RP' from public.brands
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = 'RP'
);

select private.add_cash_source('order_refund', 'Uang kembali pesanan', 'money_out');

create table public.order_returns (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  sales_order_id uuid not null,
  location_id uuid not null,
  document_number text not null,
  total bigint not null check (total >= 0),
  reason text not null check (length(reason) between 1 and 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (sales_order_id, brand_id) references public.sales_orders (id, brand_id),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index order_returns_brand_id_created_at_idx on public.order_returns (brand_id, created_at desc);
create index order_returns_sales_order_id_idx on public.order_returns (sales_order_id, brand_id);
create index order_returns_location_id_idx on public.order_returns (location_id, brand_id);
create index order_returns_created_by_idx on public.order_returns (created_by);
create index order_returns_voided_by_idx on public.order_returns (voided_by);

alter table public.sales_order_items add unique (id, brand_id);

create table public.order_return_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  order_return_id uuid not null,
  sales_order_item_id uuid not null,
  quantity integer not null check (quantity > 0),
  unique (order_return_id, sales_order_item_id),
  foreign key (order_return_id, brand_id) references public.order_returns (id, brand_id),
  foreign key (sales_order_item_id, brand_id) references public.sales_order_items (id, brand_id)
);

create index order_return_items_brand_id_idx on public.order_return_items (brand_id);
create index order_return_items_order_return_id_idx on public.order_return_items (order_return_id, brand_id);
create index order_return_items_sales_order_item_id_idx on public.order_return_items (sales_order_item_id, brand_id);

alter table public.sales_order_payments
  alter column cash_account_id drop not null,
  drop constraint sales_order_payments_amount_check,
  add constraint sales_order_payments_amount_check check (amount <> 0),
  add column order_return_id uuid,
  add column credit_id uuid,
  add foreign key (order_return_id, brand_id) references public.order_returns (id, brand_id),
  add check ((cash_account_id is null) = (credit_id is not null)),
  add check (order_return_id is null or amount < 0);

create index sales_order_payments_order_return_id_idx on public.sales_order_payments (order_return_id, brand_id);
create index sales_order_payments_credit_id_idx on public.sales_order_payments (credit_id);

alter table public.order_returns enable row level security;
alter table public.order_return_items enable row level security;

grant select on public.order_returns, public.order_return_items to authenticated;

create policy "order staff read order returns of their brands" on public.order_returns for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,finance}')));
create policy "order staff read returned order items of their brands" on public.order_return_items
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,finance}')));

create trigger write_audit_log after insert or update or delete on public.order_returns
for each row execute function private.write_audit_log('sales_order_id');
create trigger write_audit_log after insert or update or delete on public.order_return_items
for each row execute function private.write_audit_log('order_return_id');

insert into private.draft_forms (form_name, roles) values ('order_return', '{distribution}');

create function private.returned_order_quantity(sales_order_item_id uuid) returns integer
language sql stable set search_path = ''
as $$
  select coalesce(sum(lines.quantity), 0)::integer
  from public.order_return_items as lines
  join public.order_returns as returned on returned.id = lines.order_return_id
  where lines.sales_order_item_id = returned_order_quantity.sales_order_item_id and returned.voided_at is null
$$;

create or replace view private.sales_order_totals as
  select
    orders.id,
    orders.brand_id,
    orders.reseller_id,
    orders.voided_at,
    goods.quantity,
    goods.price as goods_price,
    goods.price - orders.discount + orders.shipping_fee - returned.price as total_price,
    paid.amount as paid,
    returned.quantity as returned_quantity,
    returned.price as returned_price
  from public.sales_orders as orders
  cross join lateral (
    select
      coalesce(sum(items.quantity), 0)::integer as quantity,
      coalesce(sum(items.quantity * items.price), 0)::bigint as price
    from public.sales_order_items as items
    where items.sales_order_id = orders.id
  ) as goods
  cross join lateral (
    select coalesce(sum(payments.amount), 0)::bigint as amount
    from public.sales_order_payments as payments
    where payments.sales_order_id = orders.id and payments.voided_at is null
  ) as paid
  cross join lateral (
    select
      coalesce(sum(returns.total), 0)::bigint as price,
      coalesce(sum((
        select sum(lines.quantity) from public.order_return_items as lines
        where lines.order_return_id = returns.id
      )), 0)::integer as quantity
    from public.order_returns as returns
    where returns.sales_order_id = orders.id and returns.voided_at is null
  ) as returned;

create function private.keep_returned_order() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from public.order_returns as returned
    where returned.sales_order_id = new.id and returned.voided_at is null
  ) then
    raise exception 'Goods of this order came back already' using errcode = 'OR009';
  end if;
  return new;
end
$$;

create trigger keep_returned_order before update of sent_at, voided_at on public.sales_orders
for each row when (
  (old.sent_at is not null and new.sent_at is null) or (old.voided_at is null and new.voided_at is not null)
) execute function private.keep_returned_order();

create or replace function private.end_order_payments(payment_ids uuid[], reason text) returns void
language plpgsql set search_path = ''
as $$
declare
  ended_ids uuid[];
  payment public.sales_order_payments;
begin
  ended_ids := array(
    select payments.id from public.sales_order_payments as payments
    where payments.voided_at is null
      and (
        payments.id = any (end_order_payments.payment_ids)
        or payments.credit_id in (
          select given.credit_id from public.sales_order_payments as given
          where given.id = any (end_order_payments.payment_ids)
        )
      )
    order by payments.id
    for update
  );
  for payment in select * from public.sales_order_payments as payments where payments.id = any (ended_ids) loop
    if payment.cash_account_id is not null then
      perform private.reverse_cash(
        (case when payment.amount < 0 then 'order_refund' else 'sales_order' end)::public.money_source, payment.id
      );
    end if;
  end loop;
  update public.sales_order_payments as payments set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = end_order_payments.reason
  where payments.id = any (ended_ids);
  if exists (
    select from private.sales_order_totals as totals
    where totals.paid < 0 and totals.id in (
      select payments.sales_order_id from public.sales_order_payments as payments
      where payments.id = any (ended_ids)
    )
  ) then
    raise exception 'More was given back than this order holds' using errcode = 'OR011';
  end if;
end
$$;

create function private.give_order_money_back(
  payment_id uuid,
  ordered public.sales_orders,
  cash_account_id uuid,
  paid_on date,
  most bigint default null,
  returned public.order_returns default null
) returns void
language plpgsql set search_path = ''
as $$
declare
  back bigint;
begin
  perform private.require_past(give_order_money_back.paid_on);
  select least(totals.paid - totals.total_price, give_order_money_back.most) into back
  from private.sales_order_totals as totals
  where totals.id = give_order_money_back.ordered.id;
  if back <= 0 then
    raise exception 'Nothing was paid too much' using errcode = 'OR012';
  end if;
  insert into public.sales_order_payments (
    id, brand_id, sales_order_id, cash_account_id, amount, paid_on, order_return_id
  ) values (
    give_order_money_back.payment_id,
    give_order_money_back.ordered.brand_id,
    give_order_money_back.ordered.id,
    give_order_money_back.cash_account_id,
    -back,
    give_order_money_back.paid_on,
    give_order_money_back.returned.id
  );
  perform private.move_cash(
    give_order_money_back.ordered.brand_id,
    give_order_money_back.cash_account_id,
    -back,
    give_order_money_back.paid_on,
    coalesce(give_order_money_back.returned.document_number, give_order_money_back.ordered.document_number),
    'order_refund',
    give_order_money_back.payment_id
  );
end
$$;

create function public.record_order_refund(
  payment_id uuid,
  sales_order_id uuid,
  cash_account_id uuid,
  paid_on date
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.give_order_money_back(
    record_order_refund.payment_id,
    private.lock_sales_order(
      record_order_refund.sales_order_id, '{distribution,finance}', '{new,packed,sent,received}'
    ),
    record_order_refund.cash_account_id,
    record_order_refund.paid_on
  );
end
$$;

create function private.order_return_worth(ordered public.sales_orders, items jsonb) returns bigint
language plpgsql stable set search_path = ''
as $$
#variable_conflict use_column
declare
  totals private.sales_order_totals;
  coming_back bigint;
  came_back bigint;
begin
  if coalesce(jsonb_array_length(order_return_worth.items), 0) = 0 or exists (
    select from jsonb_to_recordset(order_return_worth.items) as line (sales_order_item_id uuid, quantity integer)
    left join public.sales_order_items as sold
      on sold.id = line.sales_order_item_id and sold.sales_order_id = ordered.id
    where sold.id is null
      or line.quantity is null
      or line.quantity <= 0
      or line.quantity > sold.quantity - private.returned_order_quantity(sold.id)
  ) then
    raise exception 'Only goods of this order come back, and only once' using errcode = 'SR001';
  end if;

  select * into totals from private.sales_order_totals as current_totals where current_totals.id = ordered.id;
  select sum(line.quantity * sold.price) into coming_back
  from jsonb_to_recordset(order_return_worth.items) as line (sales_order_item_id uuid, quantity integer)
  join public.sales_order_items as sold on sold.id = line.sales_order_item_id;
  select coalesce(sum(private.returned_order_quantity(sold.id) * sold.price), 0) into came_back
  from public.sales_order_items as sold
  where sold.sales_order_id = ordered.id;

  return greatest(
    round(
      greatest(totals.goods_price - ordered.discount, 0)::numeric * (came_back + coming_back) / totals.goods_price
    )::bigint - totals.returned_price,
    0
  );
end
$$;

create function public.preview_order_return(sales_order_id uuid, items jsonb) returns table (
  total bigint,
  money_back bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  ordered public.sales_orders;
  worth bigint;
begin
  select * into ordered from public.sales_orders where sales_orders.id = preview_order_return.sales_order_id;
  perform private.require_brand(ordered.brand_id, '{distribution}');
  worth := private.order_return_worth(ordered, preview_order_return.items);
  return query
  select worth, least(greatest(totals.paid - totals.total_price + worth, 0), worth)
  from private.sales_order_totals as totals
  where totals.id = ordered.id;
end
$$;

create function public.record_order_return(
  order_return_id uuid,
  sales_order_id uuid,
  location_id uuid,
  items jsonb,
  reason text,
  refund_from uuid default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  ordered public.sales_orders := private.lock_sales_order(
    record_order_return.sales_order_id, '{distribution}', '{sent,received}'
  );
  returned public.order_returns;
  totals private.sales_order_totals;
begin
  perform private.require_stock_location(ordered.brand_id, record_order_return.location_id);
  insert into public.order_returns (id, brand_id, sales_order_id, location_id, document_number, total, reason)
  values (
    record_order_return.order_return_id,
    ordered.brand_id,
    ordered.id,
    record_order_return.location_id,
    private.next_document_number(ordered.brand_id, 'order_return'),
    private.order_return_worth(ordered, record_order_return.items),
    private.require_reason(record_order_return.reason)
  )
  returning * into returned;
  insert into public.order_return_items (brand_id, order_return_id, sales_order_item_id, quantity)
  select ordered.brand_id, returned.id, line.sales_order_item_id, line.quantity
  from jsonb_to_recordset(record_order_return.items) as line (sales_order_item_id uuid, quantity integer);

  perform private.add_stock_movements(
    ordered.brand_id,
    'order_return',
    returned.id,
    returned.document_number,
    (
      select jsonb_agg(jsonb_build_object(
        'product_item_id', sold.product_item_id,
        'location_id', returned.location_id,
        'quantity', lines.quantity
      ))
      from public.order_return_items as lines
      join public.sales_order_items as sold on sold.id = lines.sales_order_item_id
      where lines.order_return_id = returned.id
    )
  );

  select * into totals from private.sales_order_totals as current_totals where current_totals.id = ordered.id;
  if record_order_return.refund_from is not null and returned.total > 0 and totals.paid > totals.total_price then
    perform private.give_order_money_back(
      gen_random_uuid(),
      ordered,
      record_order_return.refund_from,
      (now() at time zone 'Asia/Jakarta')::date,
      returned.total,
      returned
    );
  end if;
  perform private.finish_draft(record_order_return.draft_id, record_order_return.editing_key);
end
$$;

create function public.void_order_return(order_return_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  returned public.order_returns;
  given_reason text;
begin
  perform private.lock_sales_order(
    (
      select order_returns.sales_order_id from public.order_returns
      where order_returns.id = void_order_return.order_return_id
    ),
    '{distribution}',
    '{sent,received}'
  );
  select * into returned from public.order_returns
  where order_returns.id = void_order_return.order_return_id
  for no key update;
  if returned.voided_at is not null then
    raise exception 'This return was already voided' using errcode = 'SR002';
  end if;
  given_reason := private.require_void(
    returned.brand_id, returned.created_by, returned.created_at, void_order_return.reason
  );
  perform private.reverse_stock_movements('order_return', returned.id);
  perform private.end_order_payments(
    array(
      select payments.id from public.sales_order_payments as payments
      where payments.order_return_id = returned.id and payments.voided_at is null
    ),
    given_reason
  );
  update public.order_returns as current_return set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_return.id = returned.id;
end
$$;

create function private.reseller_credit(reseller_id uuid, other_than uuid default null) returns bigint
language sql stable set search_path = ''
as $$
  select coalesce(sum(totals.paid - totals.total_price), 0)::bigint
  from private.sales_order_totals as totals
  where totals.reseller_id = reseller_credit.reseller_id
    and totals.voided_at is null
    and totals.paid > totals.total_price
    and totals.id is distinct from reseller_credit.other_than
$$;

create function public.use_reseller_credit(sales_order_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  buyer_id uuid;
  ordered public.sales_orders;
  overpaid record;
  still_open bigint;
  used bigint;
  credit_id uuid;
  given_on date := (now() at time zone 'Asia/Jakarta')::date;
begin
  select orders.reseller_id into buyer_id from public.sales_orders as orders
  where orders.id = use_reseller_credit.sales_order_id;
  perform from public.sales_orders as orders
  where orders.reseller_id = buyer_id and orders.voided_at is null
  order by orders.id
  for no key update;
  ordered := private.lock_sales_order(
    use_reseller_credit.sales_order_id, '{distribution,finance}', '{new,packed,sent,received}'
  );
  select totals.total_price - totals.paid into still_open
  from private.sales_order_totals as totals where totals.id = ordered.id;
  if still_open <= 0 or private.reseller_credit(ordered.reseller_id, ordered.id) = 0 then
    raise exception 'There is no credit to use here' using errcode = 'OR013';
  end if;

  for overpaid in
    select orders.id, totals.paid - totals.total_price as amount
    from private.sales_order_totals as totals
    join public.sales_orders as orders on orders.id = totals.id
    where totals.reseller_id = ordered.reseller_id
      and totals.voided_at is null
      and totals.paid > totals.total_price
    order by orders.ordered_on, orders.created_at, orders.id
  loop
    used := least(still_open, overpaid.amount);
    exit when used = 0;
    credit_id := gen_random_uuid();
    insert into public.sales_order_payments (brand_id, sales_order_id, amount, paid_on, credit_id)
    values
      (ordered.brand_id, overpaid.id, -used, given_on, credit_id),
      (ordered.brand_id, ordered.id, used, given_on, credit_id);
    still_open := still_open - used;
  end loop;
end
$$;

create or replace function private.order_payments(sales_order_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', payments.id,
        'amount', payments.amount,
        'paid_on', payments.paid_on,
        'cash_account_name', accounts.name,
        'credit_order_number', (
          select orders.document_number
          from public.sales_order_payments as other
          join public.sales_orders as orders on orders.id = other.sales_order_id
          where other.credit_id = payments.credit_id and other.id <> payments.id
        ),
        'created_by_name', private.staff_name(payments.created_by),
        'can_void', private.own_void_until(payments.created_by, payments.created_at) is not null
          or private.holds_permission(payments.brand_id, 'void_transaction'),
        'own_void_until', private.own_void_until(payments.created_by, payments.created_at)
      )
      order by payments.paid_on, payments.created_at
    ),
    '[]'
  )
  from public.sales_order_payments as payments
  left join public.cash_accounts as accounts on accounts.id = payments.cash_account_id
  where payments.sales_order_id = order_payments.sales_order_id and payments.voided_at is null
$$;

create function private.order_lines(sales_order_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(line.value order by line.code, line.size_order, line.size_name, line.unit), '[]')
  from (
    select
      models.code, names.size_order, names.size_name, sold.unit,
      jsonb_build_object(
        'id', min(sold.id::text),
        'code', models.code,
        'period_label', private.period_label(models.id),
        'size_name', names.size_name,
        'unit', sold.unit,
        'price', sold.price,
        'items', jsonb_agg(
          jsonb_build_object(
            'id', sold.id,
            'color_name', names.color_name,
            'quantity', sold.quantity,
            'returned', private.returned_order_quantity(sold.id)
          )
          order by names.color_order
        )
      ) as value
    from public.sales_order_items as sold
    join private.product_item_names as names on names.id = sold.product_item_id
    join public.product_models as models on models.id = names.product_model_id
    where sold.sales_order_id = order_lines.sales_order_id
    group by models.id, names.size_order, names.size_name, sold.unit, sold.price
  ) as line
$$;

create function private.order_returns_of(sales_order_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', returned.id,
        'document_number', returned.document_number,
        'total', returned.total,
        'reason', returned.reason,
        'created_at', returned.created_at,
        'pieces', (
          select sum(lines.quantity) from public.order_return_items as lines
          where lines.order_return_id = returned.id
        )
      )
      order by returned.created_at
    ),
    '[]'
  )
  from public.order_returns as returned
  where returned.sales_order_id = order_returns_of.sales_order_id and returned.voided_at is null
$$;

create function public.list_order_returns(
  brand_id uuid,
  search text default '',
  only_kinds public.sales_order_kind[] default '{}',
  only_location_ids uuid[] default '{}',
  only_statuses public.transaction_status[] default '{}',
  returned_from date default null,
  returned_until date default null,
  sort public.sale_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  order_number text,
  customer_name text,
  location_name text,
  reason text,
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
  pattern text := private.search_pattern(list_order_returns.search);
begin
  perform private.require_brand(list_order_returns.brand_id, '{distribution,finance}');

  return query
  with shown as (
    select
      returned.*,
      orders.document_number as order_number,
      orders.customer_name,
      case sort when 'total' then -returned.total else 0 end as number_key,
      case sort when 'oldest' then 1 else -1 end * extract(epoch from returned.created_at) as time_key
    from public.order_returns as returned
    join public.sales_orders as orders on orders.id = returned.sales_order_id
    where returned.brand_id = list_order_returns.brand_id
      and (cardinality(only_kinds) = 0 or orders.kind = any (only_kinds))
      and (cardinality(only_location_ids) = 0 or returned.location_id = any (only_location_ids))
      and case
        when cardinality(only_statuses) = 0 then returned.voided_at is null
        else (case when returned.voided_at is null then 'recorded' else 'voided' end)::public.transaction_status
          = any (only_statuses)
      end
      and (returned_from is null or returned.created_at >= returned_from::timestamp at time zone 'Asia/Jakarta')
      and (returned_until is null or returned.created_at < (returned_until + 1)::timestamp at time zone 'Asia/Jakarta')
      and (
        returned.document_number ilike pattern
        or orders.document_number ilike pattern
        or orders.customer_name ilike pattern
        or exists (
          select from public.order_return_items as lines
          join public.sales_order_items as sold on sold.id = lines.sales_order_item_id
          join public.product_items as items on items.id = sold.product_item_id
          join public.product_models as models on models.id = items.product_model_id
          where lines.order_return_id = returned.id and models.code ilike pattern
        )
      )
  )
  select
    shown.id,
    shown.document_number,
    shown.order_number,
    shown.customer_name,
    (select locations.name from public.locations where locations.id = shown.location_id),
    shown.reason,
    (
      select sum(lines.quantity)::integer from public.order_return_items as lines
      where lines.order_return_id = shown.id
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

create function public.get_order_return(order_return_id uuid) returns table (
  id uuid,
  document_number text,
  sales_order_id uuid,
  order_number text,
  customer_name text,
  location_name text,
  total bigint,
  reason text,
  refunded bigint,
  refund_account_name text,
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
  returned public.order_returns;
  own_until timestamptz;
begin
  select * into returned from public.order_returns where order_returns.id = get_order_return.order_return_id;
  if returned.id is null then
    return;
  end if;
  perform private.require_brand(returned.brand_id, '{distribution,finance}');
  own_until := private.own_void_until(returned.created_by, returned.created_at);

  return query select
    returned.id,
    returned.document_number,
    orders.id,
    orders.document_number,
    orders.customer_name,
    (select locations.name from public.locations where locations.id = returned.location_id),
    returned.total,
    returned.reason,
    coalesce(-refund.amount, 0),
    (select accounts.name from public.cash_accounts as accounts where accounts.id = refund.cash_account_id),
    returned.created_at,
    private.staff_name(returned.created_by),
    returned.voided_at,
    private.staff_name(returned.voided_by),
    returned.void_reason,
    returned.voided_at is null
      and returned.brand_id in (select private.brand_ids_with_role('{distribution}'))
      and (own_until is not null or private.holds_permission(returned.brand_id, 'void_transaction')),
    case when returned.voided_at is null then own_until end,
    (
      select jsonb_agg(line.value order by line.code, line.size_order, line.size_name)
      from (
        select
          models.code, names.size_order, names.size_name,
          jsonb_build_object(
            'id', min(back.id::text),
            'code', models.code,
            'period_label', private.period_label(models.id),
            'size_name', names.size_name,
            'price', sold.price,
            'quantity', sum(back.quantity),
            'amount', sum(back.quantity * sold.price),
            'items', jsonb_agg(
              jsonb_build_object('id', back.id, 'color_name', names.color_name, 'quantity', back.quantity)
              order by names.color_order
            )
          ) as value
        from public.order_return_items as back
        join public.sales_order_items as sold on sold.id = back.sales_order_item_id
        join private.product_item_names as names on names.id = sold.product_item_id
        join public.product_models as models on models.id = names.product_model_id
        where back.order_return_id = returned.id
        group by models.id, names.size_order, names.size_name, sold.price
      ) as line
    )
  from public.sales_orders as orders
  left join public.sales_order_payments as refund
    on refund.order_return_id = returned.id and refund.voided_at is not distinct from returned.voided_at
  where orders.id = returned.sales_order_id;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.record_order_refund(uuid, uuid, uuid, date),
  public.preview_order_return(uuid, jsonb),
  public.record_order_return(uuid, uuid, uuid, jsonb, text, uuid, uuid, uuid),
  public.void_order_return(uuid, text),
  public.use_reseller_credit(uuid),
  public.list_order_returns(
    uuid, text, public.sales_order_kind[], uuid[], public.transaction_status[], date, date, public.sale_sort, uuid, integer
  ),
  public.get_order_return(uuid)
to authenticated;
