insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, document.type::public.document_type, document.prefix
from public.brands
cross join (values ('sales_return', 'RT'), ('cash_closing', 'TK')) as document (type, prefix)
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id
    and (taken.prefix = document.prefix or taken.document_type = document.type::public.document_type)
);

select private.add_cash_source('sale', 'Penjualan toko', 'money_in');
select private.add_cash_source('sales_return', 'Retur penjualan', 'money_out');
select private.add_cash_source('cash_closing', 'Selisih kas laci', 'money_out', true);

create type public.payment_method as enum ('cash', 'transfer', 'qris');

create table public.store_accounts (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  location_id uuid not null unique,
  transfer_account_id uuid,
  qris_account_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  foreign key (transfer_account_id, brand_id) references public.cash_accounts (id, brand_id),
  foreign key (qris_account_id, brand_id) references public.cash_accounts (id, brand_id)
);

create index store_accounts_brand_id_idx on public.store_accounts (brand_id);
create index store_accounts_location_id_idx on public.store_accounts (location_id, brand_id);
create index store_accounts_transfer_account_id_idx on public.store_accounts (transfer_account_id, brand_id);
create index store_accounts_qris_account_id_idx on public.store_accounts (qris_account_id, brand_id);
create index store_accounts_created_by_idx on public.store_accounts (created_by);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  location_id uuid not null,
  document_number text not null,
  customer_name text check (length(customer_name) <= 100),
  payment_method public.payment_method not null,
  cash_account_id uuid not null,
  subtotal bigint not null check (subtotal > 0),
  discount bigint not null default 0 check (discount >= 0),
  total bigint not null generated always as (subtotal - discount) stored,
  cash_received bigint,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  constraint sales_discount_below_subtotal check (discount < subtotal),
  constraint sales_enough_cash check (
    case when payment_method = 'cash' then cash_received >= subtotal - discount else cash_received is null end
  ),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index sales_brand_id_created_at_idx on public.sales (brand_id, created_at desc);
create index sales_location_id_idx on public.sales (location_id, brand_id, created_at desc);
create index sales_cash_account_id_idx on public.sales (cash_account_id, brand_id);
create index sales_created_by_idx on public.sales (created_by);
create index sales_voided_by_idx on public.sales (voided_by);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  sale_id uuid not null,
  line_number integer not null check (line_number > 0),
  unit public.sale_unit not null,
  product_item_id uuid not null,
  quantity integer not null check (quantity > 0),
  price bigint not null check (price > 0),
  listed_price bigint,
  unique (id, brand_id),
  unique (sale_id, line_number, product_item_id),
  foreign key (sale_id, brand_id) references public.sales (id, brand_id),
  foreign key (product_item_id, brand_id) references public.product_items (id, brand_id)
);

create index sale_items_brand_id_idx on public.sale_items (brand_id);
create index sale_items_sale_id_idx on public.sale_items (sale_id, brand_id);
create index sale_items_product_item_id_idx on public.sale_items (product_item_id, brand_id);

create table public.sales_returns (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  sale_id uuid not null,
  location_id uuid not null,
  document_number text not null,
  refund_method public.payment_method not null check (refund_method in ('cash', 'transfer')),
  cash_account_id uuid not null,
  total bigint not null check (total >= 0),
  reason text check (length(reason) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (sale_id, brand_id) references public.sales (id, brand_id),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index sales_returns_brand_id_created_at_idx on public.sales_returns (brand_id, created_at desc);
create index sales_returns_sale_id_idx on public.sales_returns (sale_id, brand_id);
create index sales_returns_location_id_idx on public.sales_returns (location_id, brand_id);
create index sales_returns_cash_account_id_idx on public.sales_returns (cash_account_id, brand_id);
create index sales_returns_created_by_idx on public.sales_returns (created_by);
create index sales_returns_voided_by_idx on public.sales_returns (voided_by);

create table public.sales_return_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  sales_return_id uuid not null,
  sale_item_id uuid not null,
  quantity integer not null check (quantity > 0),
  unique (sales_return_id, sale_item_id),
  foreign key (sales_return_id, brand_id) references public.sales_returns (id, brand_id),
  foreign key (sale_item_id, brand_id) references public.sale_items (id, brand_id)
);

create index sales_return_items_brand_id_idx on public.sales_return_items (brand_id);
create index sales_return_items_sales_return_id_idx on public.sales_return_items (sales_return_id, brand_id);
create index sales_return_items_sale_item_id_idx on public.sales_return_items (sale_item_id, brand_id);

create table public.cash_closings (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  location_id uuid not null,
  cash_account_id uuid not null,
  document_number text not null,
  recorded_amount bigint not null,
  counted_amount bigint not null check (counted_amount >= 0),
  difference bigint not null generated always as (counted_amount - recorded_amount) stored,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  checked_at timestamptz,
  checked_by uuid references public.staff (id),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  check (counted_amount = recorded_amount or note is not null),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index cash_closings_brand_id_created_at_idx on public.cash_closings (brand_id, created_at desc);
create index cash_closings_location_id_idx on public.cash_closings (location_id, brand_id);
create index cash_closings_cash_account_id_idx on public.cash_closings (cash_account_id, brand_id, created_at desc);
create index cash_closings_created_by_idx on public.cash_closings (created_by);
create index cash_closings_checked_by_idx on public.cash_closings (checked_by);
create index cash_closings_voided_by_idx on public.cash_closings (voided_by);

create function private.own_store_ids(brand_id uuid default null) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select places.location_id
  from public.staff_brand_roles as roles
  join public.staff_locations as places on places.staff_id = roles.staff_id and places.brand_id = roles.brand_id
  join public.locations on locations.id = places.location_id and locations.kind = 'store'
  where roles.staff_id = (select private.current_staff_id())
    and roles.role = 'cashier'
    and (own_store_ids.brand_id is null or roles.brand_id = own_store_ids.brand_id)
$$;

create function private.sale_location_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select locations.id from public.locations
  where locations.brand_id in (select private.brand_ids_with_role('{finance}'))
  union
  select private.own_store_ids()
$$;

create function private.sells_at(brand_id uuid, location_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select sells_at.brand_id in (select private.managed_brand_ids())
    or sells_at.location_id in (select private.own_store_ids(sells_at.brand_id))
$$;

alter table public.store_accounts enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.sales_returns enable row level security;
alter table public.sales_return_items enable row level security;
alter table public.cash_closings enable row level security;

grant select on
  public.store_accounts,
  public.sales,
  public.sale_items,
  public.sales_returns,
  public.sales_return_items,
  public.cash_closings
to authenticated;

create policy "staff read store accounts of their brands" on public.store_accounts for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "staff read sales of their stores" on public.sales for select to authenticated
using (location_id in (select private.sale_location_ids()));
create policy "staff read sold items of their stores" on public.sale_items for select to authenticated
using (exists (select from public.sales where sales.id = sale_items.sale_id));
create policy "staff read returns of their stores" on public.sales_returns for select to authenticated
using (location_id in (select private.sale_location_ids()));
create policy "staff read returned items of their stores" on public.sales_return_items for select to authenticated
using (exists (select from public.sales_returns where sales_returns.id = sales_return_items.sales_return_id));
create policy "staff read cash closings of their stores" on public.cash_closings for select to authenticated
using (location_id in (select private.sale_location_ids()));

create trigger write_audit_log after insert or update or delete on public.store_accounts
for each row execute function private.write_audit_log('location_id');
create trigger write_audit_log after insert or update or delete on public.sales
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.sale_items
for each row execute function private.write_audit_log('sale_id');
create trigger write_audit_log after insert or update or delete on public.sales_returns
for each row execute function private.write_audit_log('sale_id');
create trigger write_audit_log after insert or update or delete on public.sales_return_items
for each row execute function private.write_audit_log('sales_return_id');
create trigger write_audit_log after insert or update or delete on public.cash_closings
for each row execute function private.write_audit_log();

insert into private.draft_forms (form_name, roles) values
  ('sale', '{cashier}'),
  ('sales_return', '{cashier}'),
  ('cash_closing', '{cashier}'),
  ('store_accounts', '{}');

revoke execute on all functions in schema private from public, anon;
grant execute on function private.sale_location_ids() to authenticated;
