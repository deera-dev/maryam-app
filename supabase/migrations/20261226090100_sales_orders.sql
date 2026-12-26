create type public.sale_unit as enum ('color_set', 'single_piece');
create type public.sales_order_kind as enum ('regional', 'online');
create type public.sales_order_status as enum ('new', 'packed', 'sent', 'received', 'voided');
create type public.order_payment_status as enum ('unpaid', 'partly_paid', 'paid');
create type public.sales_order_sort as enum ('newest', 'oldest', 'total', 'customer');
create type public.reseller_sort as enum ('name', 'newest', 'unpaid');

insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, 'sales_order', 'PS' from public.brands
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = 'PS'
);

create table public.resellers (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 100),
  region text not null check (length(trim(region)) between 1 and 60),
  phone text check (phone ~ '^[0-9+][0-9 -]{5,19}$'),
  address text check (length(address) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);

create unique index resellers_brand_id_name_key on public.resellers (brand_id, lower(name), lower(region))
where archived_at is null;
create index resellers_created_by_idx on public.resellers (created_by);

create table public.sales_orders (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  kind public.sales_order_kind not null,
  document_number text not null,
  reseller_id uuid,
  customer_name text not null check (length(customer_name) between 1 and 100),
  region text check (length(region) between 1 and 60),
  phone text check (phone ~ '^[0-9+][0-9 -]{5,19}$'),
  address text check (length(address) <= 500),
  location_id uuid not null,
  ordered_on date not null,
  discount bigint not null default 0 check (discount >= 0),
  shipping_fee bigint not null default 0 check (shipping_fee >= 0),
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  packed_at timestamptz,
  packed_by uuid references public.staff (id),
  sent_at timestamptz,
  sent_by uuid references public.staff (id),
  delivery_number text,
  courier text check (length(courier) <= 60),
  tracking_number text check (length(tracking_number) <= 60),
  received_at timestamptz,
  received_by uuid references public.staff (id),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  unique (brand_id, delivery_number),
  foreign key (reseller_id, brand_id) references public.resellers (id, brand_id),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  check ((kind = 'regional') = (reseller_id is not null)),
  check (num_nonnulls(voided_at, void_reason) in (0, 2)),
  check (sent_at is null or delivery_number is not null),
  check (received_at is null or sent_at is not null)
);

create index sales_orders_brand_id_ordered_on_idx on public.sales_orders (brand_id, ordered_on desc, created_at desc);
create index sales_orders_reseller_id_idx on public.sales_orders (reseller_id, brand_id);
create index sales_orders_location_id_idx on public.sales_orders (location_id, brand_id);
create index sales_orders_unsent_idx on public.sales_orders (brand_id) where sent_at is null and voided_at is null;
create index sales_orders_created_by_idx on public.sales_orders (created_by);
create index sales_orders_packed_by_idx on public.sales_orders (packed_by);
create index sales_orders_sent_by_idx on public.sales_orders (sent_by);
create index sales_orders_received_by_idx on public.sales_orders (received_by);
create index sales_orders_voided_by_idx on public.sales_orders (voided_by);

create table public.sales_order_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  sales_order_id uuid not null,
  product_item_id uuid not null,
  unit public.sale_unit not null,
  quantity integer not null check (quantity > 0),
  price bigint not null check (price > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (sales_order_id, product_item_id, unit),
  foreign key (sales_order_id, brand_id) references public.sales_orders (id, brand_id),
  foreign key (product_item_id, brand_id) references public.product_items (id, brand_id)
);

create index sales_order_items_brand_id_idx on public.sales_order_items (brand_id);
create index sales_order_items_sales_order_id_idx on public.sales_order_items (sales_order_id, brand_id);
create index sales_order_items_product_item_id_idx on public.sales_order_items (product_item_id, brand_id);
create index sales_order_items_created_by_idx on public.sales_order_items (created_by);

create table public.sales_order_payments (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  sales_order_id uuid not null,
  cash_account_id uuid not null,
  amount bigint not null check (amount > 0),
  paid_on date not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  foreign key (sales_order_id, brand_id) references public.sales_orders (id, brand_id),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index sales_order_payments_brand_id_paid_on_idx on public.sales_order_payments (brand_id, paid_on desc);
create index sales_order_payments_sales_order_id_idx on public.sales_order_payments (sales_order_id, brand_id);
create index sales_order_payments_cash_account_id_idx on public.sales_order_payments (cash_account_id, brand_id);
create index sales_order_payments_created_by_idx on public.sales_order_payments (created_by);
create index sales_order_payments_voided_by_idx on public.sales_order_payments (voided_by);

alter table public.resellers enable row level security;
alter table public.sales_orders enable row level security;
alter table public.sales_order_items enable row level security;
alter table public.sales_order_payments enable row level security;

grant select on
  public.resellers,
  public.sales_orders,
  public.sales_order_items,
  public.sales_order_payments
to authenticated;

create policy "order staff read resellers of their brands" on public.resellers for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,finance}')));
create policy "order staff read orders of their brands" on public.sales_orders for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,finance}')));
create policy "order staff read ordered items of their brands" on public.sales_order_items for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,finance}')));
create policy "order staff read order payments of their brands" on public.sales_order_payments for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,finance}')));

create trigger write_audit_log after insert or update or delete on public.resellers
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.sales_orders
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.sales_order_items
for each row execute function private.write_audit_log('sales_order_id', 'product_item_id');
create trigger write_audit_log after insert or update or delete on public.sales_order_payments
for each row execute function private.write_audit_log('sales_order_id');

insert into private.draft_forms (form_name, roles) values
  ('reseller', '{distribution}'),
  ('sales_order', '{distribution}');

create function public.save_reseller(
  reseller_id uuid,
  brand_id uuid,
  name text,
  region text,
  phone text default null,
  address text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(save_reseller.brand_id, '{distribution}');
  insert into public.resellers as current_reseller (id, brand_id, name, region, phone, address)
  values (
    save_reseller.reseller_id,
    save_reseller.brand_id,
    trim(save_reseller.name),
    trim(save_reseller.region),
    private.clean_text(save_reseller.phone),
    private.clean_text(save_reseller.address)
  )
  on conflict (id) do update set
    name = excluded.name, region = excluded.region, phone = excluded.phone, address = excluded.address
  where current_reseller.brand_id = excluded.brand_id;
  perform private.require_change(found);
  perform private.finish_draft(save_reseller.draft_id, save_reseller.editing_key);
end
$$;

create function public.set_reseller_archived(reseller_id uuid, archived boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.resellers as current_reseller
  set archived_at = case when archived then coalesce(current_reseller.archived_at, now()) end
  where current_reseller.id = set_reseller_archived.reseller_id
    and current_reseller.brand_id in (select private.brand_ids_with_role('{distribution}'));
  perform private.require_change(found);
end
$$;

create function public.list_reseller_regions(brand_id uuid) returns setof text
language sql stable set search_path = ''
as $$
  select min(resellers.region) from public.resellers
  where resellers.brand_id = list_reseller_regions.brand_id
  group by lower(resellers.region)
  order by lower(resellers.region)
$$;

create view private.sales_order_totals as
  select
    orders.id,
    orders.brand_id,
    orders.reseller_id,
    orders.voided_at,
    goods.quantity,
    goods.price as goods_price,
    goods.price - orders.discount + orders.shipping_fee as total_price,
    paid.amount as paid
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
  ) as paid;

create function public.list_resellers(
  brand_id uuid,
  search text default '',
  only_regions text[] default '{}',
  only_statuses public.master_status[] default '{}',
  only_unpaid boolean default false,
  sort public.reseller_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  region text,
  phone text,
  unpaid bigint,
  archived_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_resellers.search);
begin
  perform private.require_brand(list_resellers.brand_id, '{distribution,finance}');

  return query
  with sorted as (
    select
      resellers.*,
      owed.amount as unpaid,
      case sort
        when 'unpaid' then -owed.amount
        when 'newest' then -extract(epoch from resellers.created_at)
        else 0
      end as number_key,
      lower(resellers.name) as text_key
    from public.resellers
    cross join lateral (
      select coalesce(sum(totals.total_price - totals.paid), 0)::bigint as amount
      from private.sales_order_totals as totals
      where totals.reseller_id = resellers.id and totals.voided_at is null
    ) as owed
    where resellers.brand_id = list_resellers.brand_id
  )
  select sorted.id, sorted.name, sorted.region, sorted.phone, sorted.unpaid, sorted.archived_at
  from sorted
  where (sorted.name ilike pattern or sorted.region ilike pattern or sorted.phone ilike pattern)
    and (
      cardinality(only_regions) = 0
      or lower(sorted.region) in (select lower(wanted.region) from unnest(only_regions) as wanted (region))
    )
    and private.has_status(sorted.archived_at, only_statuses)
    and (not only_unpaid or sorted.unpaid > 0)
    and (
      after_id is null
      or (sorted.number_key, sorted.text_key, sorted.id) > (
        select last_seen.number_key, last_seen.text_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.text_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_sellable_items(
  product_model_id uuid,
  location_id uuid,
  sales_order_id uuid default null
) returns table (
  id uuid,
  color_name text,
  size_id uuid,
  size_name text,
  quantity integer,
  promised integer,
  price bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(
    (select models.brand_id from public.product_models as models where models.id = list_sellable_items.product_model_id),
    '{distribution,cashier}'
  );

  return query
  select
    items.id,
    items.color_name,
    items.size_id,
    items.size_name,
    coalesce((
      select balances.quantity from private.stock_balances as balances
      where balances.product_item_id = items.id and balances.location_id = list_sellable_items.location_id
    ), 0),
    coalesce((
      select sum(ordered.quantity)::integer
      from public.sales_order_items as ordered
      join public.sales_orders as orders on orders.id = ordered.sales_order_id
      where ordered.product_item_id = items.id
        and orders.location_id = list_sellable_items.location_id
        and orders.sent_at is null
        and orders.voided_at is null
        and orders.id is distinct from list_sellable_items.sales_order_id
    ), 0),
    (
      select prices.price from public.product_prices as prices
      where prices.product_model_id = items.product_model_id and prices.size_id = items.size_id
    )
  from private.product_item_names as items
  where items.product_model_id = list_sellable_items.product_model_id
  order by items.color_order, items.size_order, items.size_name;
end
$$;

create function private.sales_order_status(ordered public.sales_orders) returns public.sales_order_status
language sql immutable set search_path = ''
as $$
  select (case
    when ordered.voided_at is not null then 'voided'
    when ordered.received_at is not null then 'received'
    when ordered.sent_at is not null then 'sent'
    when ordered.packed_at is not null then 'packed'
    else 'new'
  end)::public.sales_order_status
$$;

create function private.lock_sales_order(
  sales_order_id uuid,
  roles public.staff_role[],
  statuses public.sales_order_status[]
) returns public.sales_orders
language plpgsql set search_path = ''
as $$
declare
  ordered public.sales_orders;
begin
  select * into ordered from public.sales_orders
  where sales_orders.id = lock_sales_order.sales_order_id
  for no key update;

  perform private.require_brand(ordered.brand_id, lock_sales_order.roles);
  if private.sales_order_status(ordered) <> all (lock_sales_order.statuses) then
    raise exception 'This order has moved on' using errcode = 'OR001';
  end if;
  return ordered;
end
$$;

create function private.sold_lines(brand_id uuid, lines jsonb) returns table (
  product_item_id uuid,
  unit public.sale_unit,
  quantity integer,
  price bigint
)
language plpgsql stable set search_path = ''
as $$
#variable_conflict use_column
begin
  if coalesce(jsonb_array_length(sold_lines.lines), 0) = 0 or exists (
    select from jsonb_to_recordset(sold_lines.lines) as line (quantity integer)
    where line.quantity is null or line.quantity <= 0
  ) then
    raise exception 'Every line needs a quantity' using errcode = 'ST005';
  end if;
  if exists (
    select from jsonb_to_recordset(sold_lines.lines) as line (product_item_id uuid)
    left join public.product_items as items
      on items.id = line.product_item_id and items.brand_id = sold_lines.brand_id
    left join public.product_models as models on models.id = items.product_model_id
    where models.id is null or models.voided_at is not null
  ) then
    raise exception 'These goods are not in this brand' using errcode = 'ST003';
  end if;
  if exists (
    select from jsonb_to_recordset(sold_lines.lines)
      as line (product_item_id uuid, unit public.sale_unit, quantity integer)
    join public.product_items as items on items.id = line.product_item_id
    where line.unit = 'color_set'
    group by items.product_model_id, items.size_id
    having min(line.quantity) <> max(line.quantity)
  ) then
    raise exception 'A set has as many pieces of every color' using errcode = 'OR002';
  end if;

  return query
  select line.product_item_id, line.unit, line.quantity, coalesce(line.price, prices.price)
  from jsonb_to_recordset(sold_lines.lines)
    as line (product_item_id uuid, unit public.sale_unit, quantity integer, price bigint)
  join public.product_items as items on items.id = line.product_item_id
  left join public.product_prices as prices
    on prices.product_model_id = items.product_model_id and prices.size_id = items.size_id;
  if exists (
    select from jsonb_to_recordset(sold_lines.lines) as line (product_item_id uuid, price bigint)
    join public.product_items as items on items.id = line.product_item_id
    left join public.product_prices as prices
      on prices.product_model_id = items.product_model_id and prices.size_id = items.size_id
    where coalesce(line.price, prices.price) is null
  ) then
    raise exception 'Every size needs a price' using errcode = 'OR003';
  end if;
end
$$;

create function private.add_order_payment(
  payment_id uuid,
  ordered public.sales_orders,
  cash_account_id uuid,
  amount bigint,
  paid_on date
) returns void
language plpgsql set search_path = ''
as $$
begin
  perform private.require_past(add_order_payment.paid_on);
  if coalesce(add_order_payment.amount, 0) <= 0 or add_order_payment.amount > (
    select totals.total_price - totals.paid from private.sales_order_totals as totals
    where totals.id = add_order_payment.ordered.id
  ) then
    raise exception 'A payment stays within what is left to pay' using errcode = 'OR006';
  end if;
  insert into public.sales_order_payments (id, brand_id, sales_order_id, cash_account_id, amount, paid_on)
  values (
    add_order_payment.payment_id,
    add_order_payment.ordered.brand_id,
    add_order_payment.ordered.id,
    add_order_payment.cash_account_id,
    add_order_payment.amount,
    add_order_payment.paid_on
  );
  perform private.move_cash(
    add_order_payment.ordered.brand_id,
    add_order_payment.cash_account_id,
    add_order_payment.amount,
    add_order_payment.paid_on,
    add_order_payment.ordered.document_number,
    'sales_order',
    add_order_payment.payment_id
  );
end
$$;

create function public.save_sales_order(
  sales_order_id uuid,
  brand_id uuid,
  kind public.sales_order_kind,
  location_id uuid,
  ordered_on date,
  lines jsonb,
  total_price bigint,
  reseller_id uuid default null,
  customer_name text default null,
  phone text default null,
  address text default null,
  discount bigint default 0,
  shipping_fee bigint default 0,
  note text default null,
  paid_into uuid default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.sales_orders;
  reseller public.resellers;
  totals private.sales_order_totals;
begin
  perform private.require_brand(save_sales_order.brand_id, '{distribution}');
  if exists (select from public.sales_orders where sales_orders.id = save_sales_order.sales_order_id) then
    ordered := private.lock_sales_order(save_sales_order.sales_order_id, '{distribution}', '{new}');
    if ordered.brand_id <> save_sales_order.brand_id then
      raise exception 'This order belongs to another brand' using errcode = '42501';
    end if;
  end if;
  perform private.require_stock_location(save_sales_order.brand_id, save_sales_order.location_id);
  perform private.require_past(save_sales_order.ordered_on);

  if save_sales_order.kind = 'regional' then
    select * into reseller from public.resellers
    where resellers.id = save_sales_order.reseller_id and resellers.brand_id = save_sales_order.brand_id;
    if reseller.id is null then
      raise exception 'This reseller belongs to another brand' using errcode = '42501';
    end if;
  else
    reseller.name := private.clean_text(save_sales_order.customer_name);
    reseller.phone := private.clean_text(save_sales_order.phone);
    reseller.address := private.clean_text(save_sales_order.address);
  end if;

  insert into public.sales_orders as current_order (
    id, brand_id, kind, document_number, reseller_id, customer_name, region, phone, address,
    location_id, ordered_on, discount, shipping_fee, note
  ) values (
    save_sales_order.sales_order_id,
    save_sales_order.brand_id,
    save_sales_order.kind,
    coalesce(ordered.document_number, private.next_document_number(save_sales_order.brand_id, 'sales_order')),
    reseller.id,
    reseller.name,
    reseller.region,
    reseller.phone,
    reseller.address,
    save_sales_order.location_id,
    save_sales_order.ordered_on,
    coalesce(save_sales_order.discount, 0),
    coalesce(save_sales_order.shipping_fee, 0),
    private.clean_text(save_sales_order.note)
  )
  on conflict (id) do update set
    kind = excluded.kind,
    reseller_id = excluded.reseller_id,
    customer_name = excluded.customer_name,
    region = excluded.region,
    phone = excluded.phone,
    address = excluded.address,
    location_id = excluded.location_id,
    ordered_on = excluded.ordered_on,
    discount = excluded.discount,
    shipping_fee = excluded.shipping_fee,
    note = excluded.note
  returning * into ordered;

  delete from public.sales_order_items as items
  where items.sales_order_id = ordered.id
    and not exists (
      select from jsonb_to_recordset(save_sales_order.lines) as line (product_item_id uuid, unit public.sale_unit)
      where line.product_item_id = items.product_item_id and line.unit = items.unit
    );
  insert into public.sales_order_items as current_item (
    brand_id, sales_order_id, product_item_id, unit, quantity, price
  )
  select ordered.brand_id, ordered.id, sold.product_item_id, sold.unit, sold.quantity, sold.price
  from private.sold_lines(ordered.brand_id, save_sales_order.lines) as sold
  on conflict on constraint sales_order_items_sales_order_id_product_item_id_unit_key
  do update set quantity = excluded.quantity, price = excluded.price;

  select * into totals from private.sales_order_totals as current_totals where current_totals.id = ordered.id;
  if totals.total_price < 0 then
    raise exception 'The discount is more than the goods' using errcode = 'OR004';
  end if;
  if totals.total_price <> save_sales_order.total_price then
    raise exception 'A price changed in the meantime' using errcode = 'OR005';
  end if;
  if totals.paid > totals.total_price then
    raise exception 'More was paid than this order costs' using errcode = 'OR007';
  end if;
  if save_sales_order.paid_into is not null and totals.total_price > totals.paid then
    perform private.add_order_payment(
      gen_random_uuid(),
      ordered,
      save_sales_order.paid_into,
      totals.total_price - totals.paid,
      (now() at time zone 'Asia/Jakarta')::date
    );
  end if;
  perform private.finish_draft(save_sales_order.draft_id, save_sales_order.editing_key);
end
$$;

create function public.pack_sales_order(sales_order_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.sales_orders := private.lock_sales_order(pack_sales_order.sales_order_id, '{distribution}', '{new}');
begin
  update public.sales_orders as current_order set
    packed_at = now(),
    packed_by = private.current_staff_id()
  where current_order.id = ordered.id;
end
$$;

create function public.send_sales_order(
  sales_order_id uuid,
  courier text default null,
  tracking_number text default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.sales_orders := private.lock_sales_order(
    send_sales_order.sales_order_id, '{distribution}', '{new,packed}'
  );
begin
  perform private.require_stock_location(ordered.brand_id, ordered.location_id);
  update public.sales_orders as current_order set
    sent_at = now(),
    sent_by = private.current_staff_id(),
    delivery_number = coalesce(
      current_order.delivery_number, private.next_document_number(ordered.brand_id, 'delivery_note')
    ),
    courier = private.clean_text(send_sales_order.courier),
    tracking_number = private.clean_text(send_sales_order.tracking_number)
  where current_order.id = ordered.id;
  perform private.add_stock_movements(
    ordered.brand_id,
    'sales_order',
    ordered.id,
    ordered.document_number,
    (
      select jsonb_agg(jsonb_build_object(
        'product_item_id', items.product_item_id,
        'location_id', ordered.location_id,
        'quantity', -items.quantity
      ))
      from public.sales_order_items as items
      where items.sales_order_id = ordered.id
    )
  );
end
$$;

create function public.receive_sales_order(sales_order_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.sales_orders := private.lock_sales_order(
    receive_sales_order.sales_order_id, '{distribution}', '{sent}'
  );
begin
  update public.sales_orders as current_order set
    received_at = now(),
    received_by = private.current_staff_id()
  where current_order.id = ordered.id;
end
$$;

create function public.step_back_sales_order(sales_order_id uuid, reason text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.sales_orders := private.lock_sales_order(
    step_back_sales_order.sales_order_id, '{distribution}', '{packed,sent,received}'
  );
begin
  if ordered.received_at is not null then
    ordered.received_at := null;
    ordered.received_by := null;
  elsif ordered.sent_at is not null then
    perform private.require_void(ordered.brand_id, ordered.sent_by, ordered.sent_at, step_back_sales_order.reason);
    perform private.reverse_stock_movements('sales_order', ordered.id);
    ordered.sent_at := null;
    ordered.sent_by := null;
  else
    ordered.packed_at := null;
    ordered.packed_by := null;
  end if;
  update public.sales_orders as current_order set
    packed_at = ordered.packed_at,
    packed_by = ordered.packed_by,
    sent_at = ordered.sent_at,
    sent_by = ordered.sent_by,
    received_at = ordered.received_at,
    received_by = ordered.received_by
  where current_order.id = ordered.id;
end
$$;

create function public.record_order_payment(
  payment_id uuid,
  sales_order_id uuid,
  cash_account_id uuid,
  amount bigint,
  paid_on date
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.add_order_payment(
    record_order_payment.payment_id,
    private.lock_sales_order(
      record_order_payment.sales_order_id, '{distribution,finance}', '{new,packed,sent,received}'
    ),
    record_order_payment.cash_account_id,
    record_order_payment.amount,
    record_order_payment.paid_on
  );
end
$$;

create function private.end_order_payments(payment_ids uuid[], reason text) returns void
language plpgsql set search_path = ''
as $$
declare
  payment_id uuid;
begin
  foreach payment_id in array end_order_payments.payment_ids loop
    perform private.reverse_cash('sales_order', payment_id);
  end loop;
  update public.sales_order_payments as payments set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = end_order_payments.reason
  where payments.id = any (end_order_payments.payment_ids);
end
$$;

create function public.void_order_payment(payment_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  payment public.sales_order_payments;
begin
  select * into payment from public.sales_order_payments
  where sales_order_payments.id = void_order_payment.payment_id;
  perform private.lock_sales_order(
    payment.sales_order_id, '{distribution,finance}', '{new,packed,sent,received}'
  );
  select * into payment from public.sales_order_payments
  where sales_order_payments.id = void_order_payment.payment_id
  for update;
  if payment.voided_at is not null then
    raise exception 'This payment was already voided' using errcode = 'WP005';
  end if;
  perform private.end_order_payments(
    array[payment.id],
    private.require_void(payment.brand_id, payment.created_by, payment.created_at, void_order_payment.reason)
  );
end
$$;

create function public.void_sales_order(sales_order_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.sales_orders := private.lock_sales_order(
    void_sales_order.sales_order_id, '{distribution}', '{new,packed,sent,received}'
  );
  given_reason text := private.require_void(
    ordered.brand_id, ordered.created_by, ordered.created_at, void_sales_order.reason
  );
begin
  if ordered.sent_at is not null then
    perform private.reverse_stock_movements('sales_order', ordered.id);
  end if;
  perform private.end_order_payments(
    array(
      select payments.id from public.sales_order_payments as payments
      where payments.sales_order_id = ordered.id and payments.voided_at is null
      for update
    ),
    given_reason
  );
  update public.sales_orders as current_order set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_order.id = ordered.id;
end
$$;

create function private.order_payment_status(total_price bigint, paid bigint) returns public.order_payment_status
language sql immutable set search_path = ''
as $$
  select (case
    when order_payment_status.paid >= order_payment_status.total_price then 'paid'
    when order_payment_status.paid > 0 then 'partly_paid'
    else 'unpaid'
  end)::public.order_payment_status
$$;

create function public.list_sales_orders(
  brand_id uuid,
  search text default '',
  only_kinds public.sales_order_kind[] default '{}',
  only_statuses public.sales_order_status[] default '{}',
  only_payments public.order_payment_status[] default '{}',
  only_regions text[] default '{}',
  only_reseller_id uuid default null,
  ordered_from date default null,
  ordered_until date default null,
  sort public.sales_order_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  kind public.sales_order_kind,
  customer_name text,
  region text,
  ordered_on date,
  status public.sales_order_status,
  payment_status public.order_payment_status,
  quantity integer,
  total_price bigint,
  unpaid bigint,
  created_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_sales_orders.search);
begin
  perform private.require_brand(list_sales_orders.brand_id, '{distribution,finance}');

  return query
  with sorted as (
    select
      orders.*,
      private.sales_order_status(orders) as status,
      private.order_payment_status(totals.total_price, totals.paid) as payment_status,
      totals.quantity,
      totals.total_price,
      totals.total_price - totals.paid as unpaid,
      case when sort = 'customer' then lower(orders.customer_name) else '' end as text_key,
      case when sort = 'total' then -totals.total_price else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * (orders.ordered_on - date '2020-01-01') as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from orders.created_at) as time_key
    from public.sales_orders as orders
    join private.sales_order_totals as totals on totals.id = orders.id
    where orders.brand_id = list_sales_orders.brand_id
      and (cardinality(only_kinds) = 0 or orders.kind = any (only_kinds))
      and (only_reseller_id is null or orders.reseller_id = only_reseller_id)
      and (
        cardinality(only_regions) = 0
        or lower(orders.region) in (select lower(wanted.region) from unnest(only_regions) as wanted (region))
      )
      and (ordered_from is null or orders.ordered_on >= ordered_from)
      and (ordered_until is null or orders.ordered_on <= ordered_until)
      and (
        orders.document_number ilike pattern
        or orders.customer_name ilike pattern
        or orders.delivery_number ilike pattern
        or orders.tracking_number ilike pattern
        or exists (
          select from public.sales_order_items as lines
          join public.product_items as items on items.id = lines.product_item_id
          join public.product_models as models on models.id = items.product_model_id
          where lines.sales_order_id = orders.id and models.code ilike pattern
        )
      )
  )
  select
    sorted.id,
    sorted.document_number,
    sorted.kind,
    sorted.customer_name,
    sorted.region,
    sorted.ordered_on,
    sorted.status,
    sorted.payment_status,
    sorted.quantity,
    sorted.total_price,
    sorted.unpaid,
    private.staff_name(sorted.created_by)
  from sorted
  where case
      when cardinality(only_statuses) = 0 then sorted.status <> 'voided'
      else sorted.status = any (only_statuses)
    end
    and (cardinality(only_payments) = 0 or sorted.payment_status = any (only_payments))
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.sold_goods(sales_order_id uuid, location_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  with sold as (
    select
      items.product_model_id, items.size_id, items.size_name, items.size_order, items.color_name, items.color_order,
      lines.product_item_id, lines.unit, lines.quantity, lines.price
    from public.sales_order_items as lines
    join private.product_item_names as items on items.id = lines.product_item_id
    where lines.sales_order_id = sold_goods.sales_order_id
  ), sets as (
    select
      sold.product_model_id,
      jsonb_agg(sold.value order by sold.size_order, sold.size_name) as sets
    from (
      select
        sold.product_model_id,
        sold.size_order,
        sold.size_name,
        jsonb_build_object(
          'size_id', sold.size_id,
          'size_name', sold.size_name,
          'set_count', max(sold.quantity),
          'pieces', sum(sold.quantity),
          'price', max(sold.price),
          'left_out', (
            select coalesce(jsonb_agg(jsonb_build_object('id', other.id, 'name', other.color_name) order by other.color_order), '[]')
            from private.product_item_names as other
            where other.product_model_id = sold.product_model_id
              and other.size_id = sold.size_id
              and other.id <> all (array_agg(sold.product_item_id))
          )
        ) as value
      from sold
      where sold.unit = 'color_set'
      group by sold.product_model_id, sold.size_id, sold.size_name, sold.size_order
    ) as sold
    group by sold.product_model_id
  ), singles as (
    select
      sold.product_model_id,
      jsonb_agg(
        jsonb_build_object(
          'id', sold.product_item_id,
          'color_name', sold.color_name,
          'size_id', sold.size_id,
          'size_name', sold.size_name,
          'quantity', sold.quantity,
          'price', sold.price
        )
        order by sold.color_order, sold.size_order, sold.size_name
      ) as singles
    from sold
    where sold.unit = 'single_piece'
    group by sold.product_model_id
  ), pieces as (
    select
      item.product_model_id,
      sum(item.quantity)::integer as quantity,
      sum(item.price)::bigint as price,
      jsonb_agg(
        jsonb_build_object(
          'id', item.product_item_id,
          'color_name', item.color_name,
          'size_id', item.size_id,
          'size_name', item.size_name,
          'sent', item.quantity,
          'in_stock', coalesce((
            select balances.quantity from private.stock_balances as balances
            where balances.product_item_id = item.product_item_id and balances.location_id = sold_goods.location_id
          ), 0)
        )
        order by item.color_order, item.size_order, item.size_name
      ) as items
    from (
      select
        sold.product_model_id, sold.product_item_id, sold.color_name, sold.color_order,
        sold.size_id, sold.size_name, sold.size_order,
        sum(sold.quantity)::integer as quantity,
        sum(sold.quantity * sold.price) as price
      from sold
      group by
        sold.product_model_id, sold.product_item_id, sold.color_name, sold.color_order,
        sold.size_id, sold.size_name, sold.size_order
    ) as item
    group by item.product_model_id
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', models.id,
        'code', models.code,
        'period_label', private.period_label(models.id),
        'period_name', periods.name,
        'sent', pieces.quantity,
        'price', pieces.price,
        'sets', coalesce(sets.sets, '[]'),
        'singles', coalesce(singles.singles, '[]'),
        'items', pieces.items
      )
      order by models.code, models.id
    ),
    '[]'
  )
  from pieces
  join public.product_models as models on models.id = pieces.product_model_id
  join public.fiscal_periods as periods on periods.id = models.fiscal_period_id
  left join sets on sets.product_model_id = pieces.product_model_id
  left join singles on singles.product_model_id = pieces.product_model_id
$$;

create function private.order_payments(sales_order_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', payments.id,
        'amount', payments.amount,
        'paid_on', payments.paid_on,
        'cash_account_name', accounts.name,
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
  join public.cash_accounts as accounts on accounts.id = payments.cash_account_id
  where payments.sales_order_id = order_payments.sales_order_id and payments.voided_at is null
$$;

create function public.get_sales_order(sales_order_id uuid) returns table (
  id uuid,
  kind public.sales_order_kind,
  document_number text,
  reseller_id uuid,
  customer_name text,
  region text,
  phone text,
  address text,
  location_id uuid,
  location_name text,
  ordered_on date,
  discount bigint,
  shipping_fee bigint,
  note text,
  status public.sales_order_status,
  payment_status public.order_payment_status,
  quantity integer,
  goods_price bigint,
  total_price bigint,
  paid bigint,
  delivery_number text,
  courier text,
  tracking_number text,
  created_at timestamptz,
  created_by_name text,
  packed_at timestamptz,
  packed_by_name text,
  sent_at timestamptz,
  sent_by_name text,
  received_at timestamptz,
  received_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_change boolean,
  can_take_back boolean,
  own_take_back_until timestamptz,
  can_void boolean,
  own_void_until timestamptz,
  models jsonb,
  payments jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  ordered public.sales_orders;
  totals private.sales_order_totals;
  current_status public.sales_order_status;
  is_keeper boolean;
  may_void boolean;
  own_until timestamptz;
  take_back_until timestamptz;
begin
  select * into ordered from public.sales_orders where sales_orders.id = get_sales_order.sales_order_id;
  if ordered.id is null then
    return;
  end if;
  perform private.require_brand(ordered.brand_id, '{distribution,finance}');
  select * into totals from private.sales_order_totals as current_totals where current_totals.id = ordered.id;
  current_status := private.sales_order_status(ordered);
  is_keeper := ordered.brand_id in (select private.brand_ids_with_role('{distribution}'));
  may_void := coalesce(private.holds_permission(ordered.brand_id, 'void_transaction'), false);
  own_until := private.own_void_until(ordered.created_by, ordered.created_at);
  take_back_until := private.own_void_until(ordered.sent_by, ordered.sent_at);

  return query select
    ordered.id,
    ordered.kind,
    ordered.document_number,
    ordered.reseller_id,
    ordered.customer_name,
    ordered.region,
    ordered.phone,
    ordered.address,
    ordered.location_id,
    (select locations.name from public.locations where locations.id = ordered.location_id),
    ordered.ordered_on,
    ordered.discount,
    ordered.shipping_fee,
    ordered.note,
    current_status,
    private.order_payment_status(totals.total_price, totals.paid),
    totals.quantity,
    totals.goods_price,
    totals.total_price,
    totals.paid,
    ordered.delivery_number,
    ordered.courier,
    ordered.tracking_number,
    ordered.created_at,
    private.staff_name(ordered.created_by),
    ordered.packed_at,
    private.staff_name(ordered.packed_by),
    ordered.sent_at,
    private.staff_name(ordered.sent_by),
    ordered.received_at,
    private.staff_name(ordered.received_by),
    ordered.voided_at,
    private.staff_name(ordered.voided_by),
    ordered.void_reason,
    is_keeper and current_status <> 'voided',
    is_keeper and current_status = 'sent' and (may_void or take_back_until is not null),
    case when current_status = 'sent' then take_back_until end,
    is_keeper and current_status <> 'voided' and (may_void or own_until is not null),
    case when current_status <> 'voided' then own_until end,
    private.sold_goods(ordered.id, ordered.location_id),
    private.order_payments(ordered.id);
end
$$;

create or replace view private.record_names as
  select staff.id, coalesce(staff.full_name, staff.username) as name from public.staff
  union all
  select brands.id, brands.name from public.brands
  union all
  select locations.id, locations.name from public.locations
  union all
  select sizes.id, sizes.name from public.sizes
  union all
  select suppliers.id, suppliers.name from public.suppliers
  union all
  select cash_accounts.id, cash_accounts.name from public.cash_accounts
  union all
  select fabric_types.id, fabric_types.name from public.fabric_types
  union all
  select colors.id, colors.name from public.colors
  union all
  select supply_types.id, supply_types.name from public.supply_types
  union all
  select fabrics.id, concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics
  union all
  select colorways.id, concat_ws(' ', colorways.code, colors.name)
  from public.fabric_colorways as colorways
  join public.colors on colors.id = colorways.color_id
  union all
  select supplies.id, supplies.name from public.supplies
  union all
  select cutters.id, cutters.name from public.cutters
  union all
  select fiscal_periods.id, fiscal_periods.name from public.fiscal_periods
  union all
  select product_models.id, product_models.code from public.product_models
  union all
  select fabric_lots.id, fabric_lots.code from public.fabric_lots
  union all
  select workers.id, workers.name from public.workers
  union all
  select sewing_workshops.id, sewing_workshops.name from public.sewing_workshops
  union all
  select items.id, concat_ws(' ', models.code, items.color_name, items.size_name)
  from private.product_item_names as items
  join public.product_models as models on models.id = items.product_model_id
  union all
  select reject_reasons.id, reject_reasons.name from public.reject_reasons
  union all
  select work_orders.id, work_orders.code from public.work_orders
  union all
  select cash_categories.id, cash_categories.name from public.cash_categories
  union all
  select payables.id, payables.document_number from public.payables
  union all
  select resellers.id, resellers.name from public.resellers;

select private.add_cash_source('sales_order', 'Penjualan pesanan', 'money_in');

create function private.keep_ordered_location() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from public.sales_orders as orders
    where orders.location_id = new.id and orders.sent_at is null and orders.voided_at is null
  ) then
    raise exception 'Orders still leave from this location' using errcode = 'OR008';
  end if;
  return new;
end
$$;

create trigger keep_ordered_location before update of kind, archived_at on public.locations
for each row when (
  (old.archived_at is null and new.archived_at is not null)
  or (old.kind <> 'fabric_warehouse' and new.kind = 'fabric_warehouse')
) execute function private.keep_ordered_location();

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.save_reseller(uuid, uuid, text, text, text, text, uuid, uuid),
  public.set_reseller_archived(uuid, boolean),
  public.list_reseller_regions(uuid),
  public.list_resellers(
    uuid, text, text[], public.master_status[], boolean, public.reseller_sort, uuid, integer
  ),
  public.list_sellable_items(uuid, uuid, uuid),
  public.save_sales_order(
    uuid, uuid, public.sales_order_kind, uuid, date, jsonb, bigint, uuid, text, text, text,
    bigint, bigint, text, uuid, uuid, uuid
  ),
  public.pack_sales_order(uuid),
  public.send_sales_order(uuid, text, text),
  public.receive_sales_order(uuid),
  public.step_back_sales_order(uuid, text),
  public.record_order_payment(uuid, uuid, uuid, bigint, date),
  public.void_order_payment(uuid, text),
  public.void_sales_order(uuid, text),
  public.list_sales_orders(
    uuid, text, public.sales_order_kind[], public.sales_order_status[], public.order_payment_status[],
    text[], uuid, date, date, public.sales_order_sort, uuid, integer
  ),
  public.get_sales_order(uuid)
to authenticated;
