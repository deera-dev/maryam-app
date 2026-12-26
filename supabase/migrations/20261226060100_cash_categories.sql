create type public.cash_category_kind as enum ('money_in', 'money_out', 'internal');
create type public.cash_entry_kind as enum ('money_in', 'money_out', 'transfer', 'opening_balance');

insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, document.type::public.document_type, document.prefix
from public.brands
cross join (values ('cash_entry', 'KU'), ('payable_payment', 'BT')) as document (type, prefix)
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = document.prefix
);

create table public.cash_categories (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 50),
  kind public.cash_category_kind not null,
  is_business_expense boolean not null default false,
  source_key text check (source_key ~ '^[a-z_]+$'),
  is_automatic boolean not null generated always as (
    source_key is not null and source_key not in ('other_in', 'other_out', 'bank_fee')
  ) stored,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id),
  unique (brand_id, source_key),
  check (not is_business_expense or kind = 'money_out'),
  check (source_key is null or archived_at is null)
);

create unique index cash_categories_brand_id_name_key on public.cash_categories (brand_id, kind, lower(name))
where archived_at is null;
create index cash_categories_created_by_idx on public.cash_categories (created_by);

create table public.cash_entries (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  kind public.cash_entry_kind not null,
  document_number text not null,
  cash_account_id uuid not null,
  to_account_id uuid,
  cash_category_id uuid,
  amount bigint not null check (amount > 0),
  fee bigint not null default 0 check (fee >= 0),
  occurred_on date not null,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  foreign key (to_account_id, brand_id) references public.cash_accounts (id, brand_id),
  foreign key (cash_category_id, brand_id) references public.cash_categories (id, brand_id),
  check ((kind = 'transfer') = (to_account_id is not null)),
  check ((kind in ('money_in', 'money_out')) = (cash_category_id is not null)),
  check (kind = 'transfer' or fee = 0),
  check (to_account_id <> cash_account_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create unique index cash_entries_one_opening_balance_key on public.cash_entries (cash_account_id)
where kind = 'opening_balance' and voided_at is null;
create index cash_entries_brand_id_occurred_on_idx on public.cash_entries (brand_id, occurred_on desc);
create index cash_entries_cash_account_id_idx on public.cash_entries (cash_account_id, brand_id);
create index cash_entries_to_account_id_idx on public.cash_entries (to_account_id, brand_id);
create index cash_entries_cash_category_id_idx on public.cash_entries (cash_category_id, brand_id);
create index cash_entries_created_by_idx on public.cash_entries (created_by);
create index cash_entries_voided_by_idx on public.cash_entries (voided_by);

create table public.payable_payments (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  supplier_id uuid not null,
  cash_account_id uuid not null,
  document_number text not null,
  amount bigint not null check (amount > 0),
  paid_on date not null,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (supplier_id, brand_id) references public.suppliers (id, brand_id),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index payable_payments_brand_id_paid_on_idx on public.payable_payments (brand_id, paid_on desc);
create index payable_payments_supplier_id_idx on public.payable_payments (supplier_id, brand_id);
create index payable_payments_cash_account_id_idx on public.payable_payments (cash_account_id, brand_id);
create index payable_payments_created_by_idx on public.payable_payments (created_by);
create index payable_payments_voided_by_idx on public.payable_payments (voided_by);

alter table public.payables add constraint payables_id_brand_id_key unique (id, brand_id);

create table public.payable_payment_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  payable_payment_id uuid not null,
  payable_id uuid not null,
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (payable_payment_id, payable_id),
  foreign key (payable_payment_id, brand_id) references public.payable_payments (id, brand_id),
  foreign key (payable_id, brand_id) references public.payables (id, brand_id)
);

create index payable_payment_items_brand_id_idx on public.payable_payment_items (brand_id);
create index payable_payment_items_payable_payment_id_idx on public.payable_payment_items (payable_payment_id, brand_id);
create index payable_payment_items_payable_id_idx on public.payable_payment_items (payable_id, brand_id);
create index payable_payment_items_created_by_idx on public.payable_payment_items (created_by);

alter table public.cash_categories enable row level security;
alter table public.cash_entries enable row level security;
alter table public.payable_payments enable row level security;
alter table public.payable_payment_items enable row level security;

grant select on
  public.cash_categories, public.cash_entries, public.payable_payments, public.payable_payment_items
to authenticated;
grant insert (id, brand_id, name, kind, is_business_expense), update (name, is_business_expense, archived_at)
on public.cash_categories to authenticated;

create policy "owners and finance read cash categories of their brands" on public.cash_categories
for select to authenticated using (brand_id in (select private.money_brand_ids()));
create policy "owners and finance add cash categories to their brands" on public.cash_categories
for insert to authenticated with check (brand_id in (select private.money_brand_ids()));
create policy "owners and finance edit cash categories of their brands" on public.cash_categories
for update to authenticated
using (brand_id in (select private.money_brand_ids()))
with check (brand_id in (select private.money_brand_ids()));
create policy "owners and finance read cash entries of their brands" on public.cash_entries
for select to authenticated using (brand_id in (select private.money_brand_ids()));
create policy "owners and finance read debt payments of their brands" on public.payable_payments
for select to authenticated using (brand_id in (select private.money_brand_ids()));
create policy "owners and finance read paid debts of their brands" on public.payable_payment_items
for select to authenticated using (brand_id in (select private.money_brand_ids()));

create trigger write_audit_log after insert or update or delete on public.cash_categories
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.cash_entries
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.payable_payments
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.payable_payment_items
for each row execute function private.write_audit_log('payable_payment_id');

insert into private.draft_forms (form_name, roles) values
  ('cash_category', '{finance}'),
  ('cash_entry', '{finance}'),
  ('cash_transfer', '{finance}'),
  ('opening_balances', '{finance}'),
  ('payable_payment', '{finance}');

create table private.first_cash_categories (
  name text not null,
  kind public.cash_category_kind not null,
  is_business_expense boolean not null default false,
  source_key text unique,
  primary key (kind, name)
);
alter table private.first_cash_categories enable row level security;

insert into private.first_cash_categories (name, kind, is_business_expense, source_key) values
  ('Belanja bahan', 'money_out', false, 'fabric_purchase'),
  ('Belanja alat', 'money_out', false, 'supply_purchase'),
  ('Bayar utang supplier', 'money_out', false, 'payable_payment'),
  ('Upah borongan', 'money_out', false, 'wage_payment'),
  ('Kasbon', 'money_out', false, 'cash_advance'),
  ('Biaya bank', 'money_out', true, 'bank_fee'),
  ('Uang keluar lain', 'money_out', true, 'other_out'),
  ('Uang masuk lain', 'money_in', false, 'other_in'),
  ('Pindah dana', 'internal', false, 'transfer'),
  ('Saldo awal', 'internal', false, 'opening_balance'),
  ('Listrik dan air', 'money_out', true, null),
  ('Sewa tempat', 'money_out', true, null),
  ('Internet dan pulsa', 'money_out', true, null),
  ('Transport dan ongkir', 'money_out', true, null),
  ('Makan dan minum', 'money_out', true, null),
  ('Perawatan mesin dan tempat', 'money_out', true, null),
  ('Diambil owner', 'money_out', false, null),
  ('Tambahan modal dari owner', 'money_in', false, null);

create function private.add_first_cash_categories() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.cash_categories (brand_id, name, kind, is_business_expense, source_key)
  select new.id, first.name, first.kind, first.is_business_expense, first.source_key
  from private.first_cash_categories as first;
  return null;
end
$$;

create trigger add_first_cash_categories after insert on public.brands
for each row execute function private.add_first_cash_categories();

insert into public.cash_categories (brand_id, name, kind, is_business_expense, source_key)
select brands.id, first.name, first.kind, first.is_business_expense, first.source_key
from public.brands cross join private.first_cash_categories as first;

create table private.cash_source_categories (
  source_type public.money_source primary key,
  source_key text not null references private.first_cash_categories (source_key)
);
alter table private.cash_source_categories enable row level security;

insert into private.cash_source_categories (source_type, source_key) values
  ('cash_advance', 'cash_advance'),
  ('wage_payment', 'wage_payment'),
  ('payable_payment', 'payable_payment');

create function private.cash_category_of(
  brand_id uuid,
  source_type public.money_source,
  source_id uuid,
  amount bigint
) returns uuid
language sql stable set search_path = ''
as $$
  select categories.id
  from public.cash_categories as categories
  where categories.brand_id = cash_category_of.brand_id
    and categories.source_key in (
      case
        when cash_category_of.source_type = 'purchase' then (
          select purchases.kind || '_purchase' from public.purchases
          where purchases.id = cash_category_of.source_id
        )
        else (
          select sources.source_key from private.cash_source_categories as sources
          where sources.source_type = cash_category_of.source_type
        )
      end,
      case when cash_category_of.amount > 0 then 'other_in' else 'other_out' end
    )
  order by categories.source_key in ('other_in', 'other_out')
  limit 1
$$;

alter table public.cash_movements add column cash_category_id uuid;
update public.cash_movements as movements
set cash_category_id = private.cash_category_of(
  movements.brand_id,
  movements.source_type,
  movements.source_id,
  case when movements.reversed_movement_id is null then movements.amount else -movements.amount end
);
alter table public.cash_movements
  alter column cash_category_id set not null,
  add foreign key (cash_category_id, brand_id) references public.cash_categories (id, brand_id);
create index cash_movements_cash_category_id_idx on public.cash_movements (cash_category_id, brand_id);

create function private.categorize_cash_movement() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.cash_category_id := coalesce(
    new.cash_category_id,
    (
      select reversed.cash_category_id from public.cash_movements as reversed
      where reversed.id = new.reversed_movement_id
    ),
    private.cash_category_of(new.brand_id, new.source_type, new.source_id, new.amount)
  );
  return new;
end
$$;

create trigger categorize_cash_movement before insert on public.cash_movements
for each row execute function private.categorize_cash_movement();

create function private.add_cash_source(
  source_type public.money_source,
  name text,
  kind public.cash_category_kind,
  is_business_expense boolean default false
) returns void
language plpgsql set search_path = ''
as $$
declare
  new_key text := add_cash_source.source_type::text;
begin
  insert into private.first_cash_categories (name, kind, is_business_expense, source_key)
  values (add_cash_source.name, add_cash_source.kind, add_cash_source.is_business_expense, new_key);

  update public.cash_categories as categories set source_key = new_key
  where categories.source_key is null
    and categories.archived_at is null
    and categories.kind = add_cash_source.kind
    and lower(categories.name) = lower(add_cash_source.name);

  insert into public.cash_categories (brand_id, name, kind, is_business_expense, source_key)
  select brands.id, add_cash_source.name, add_cash_source.kind, add_cash_source.is_business_expense, new_key
  from public.brands
  on conflict on constraint cash_categories_brand_id_source_key_key do nothing;

  insert into private.cash_source_categories (source_type, source_key)
  values (add_cash_source.source_type, new_key);

  update public.cash_movements as movements
  set cash_category_id = private.cash_category_of(
    movements.brand_id, movements.source_type, movements.source_id, movements.amount
  )
  where movements.source_type = add_cash_source.source_type;
end
$$;

revoke execute on function
  private.add_first_cash_categories(),
  private.categorize_cash_movement(),
  private.cash_category_of(uuid, public.money_source, uuid, bigint),
  private.add_cash_source(public.money_source, text, public.cash_category_kind, boolean)
from public, anon, authenticated;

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
  select payables.id, payables.document_number from public.payables;
