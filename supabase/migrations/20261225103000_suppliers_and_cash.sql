create function private.brand_ids_with_role(roles public.staff_role[]) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select private.managed_brand_ids()
  union
  select assignment.brand_id from public.staff_brand_roles as assignment
  where assignment.staff_id = (select private.current_staff_id())
    and assignment.role = any (brand_ids_with_role.roles)
$$;

create function private.money_brand_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select private.owned_brand_ids()
  union
  select assignment.brand_id from public.staff_brand_roles as assignment
  where assignment.staff_id = (select private.current_staff_id())
    and assignment.role = 'finance'
$$;

revoke execute on function private.brand_ids_with_role(public.staff_role[]), private.money_brand_ids() from public, anon;
grant execute on function private.brand_ids_with_role(public.staff_role[]), private.money_brand_ids() to authenticated;

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 100),
  phone text check (phone ~ '^[0-9+][0-9 -]{5,19}$'),
  address text check (length(address) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);

create unique index suppliers_brand_id_name_key on public.suppliers (brand_id, lower(name))
where archived_at is null;
create index suppliers_created_by_idx on public.suppliers (created_by);

create type public.cash_account_kind as enum ('cash_drawer', 'bank_account');

create table public.cash_accounts (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 100),
  kind public.cash_account_kind not null,
  location_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  check (location_id is null or kind = 'cash_drawer')
);

create unique index cash_accounts_brand_id_name_key on public.cash_accounts (brand_id, lower(name))
where archived_at is null;
create index cash_accounts_location_id_idx on public.cash_accounts (location_id, brand_id);
create index cash_accounts_created_by_idx on public.cash_accounts (created_by);

create type public.money_source as enum ('purchase');

create table public.cash_movements (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  cash_account_id uuid not null,
  amount bigint not null check (amount <> 0),
  occurred_on date not null,
  document_number text not null,
  source_type public.money_source not null,
  source_id uuid not null,
  reversed_movement_id uuid unique,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (id, brand_id),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  foreign key (reversed_movement_id, brand_id) references public.cash_movements (id, brand_id)
);

create index cash_movements_brand_id_occurred_on_idx on public.cash_movements (brand_id, occurred_on desc);
create index cash_movements_cash_account_id_idx on public.cash_movements (cash_account_id, brand_id);
create index cash_movements_reversed_movement_id_idx on public.cash_movements (reversed_movement_id, brand_id);
create index cash_movements_source_id_idx on public.cash_movements (source_id);
create index cash_movements_created_by_idx on public.cash_movements (created_by);

create table public.payables (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  supplier_id uuid not null,
  amount bigint not null check (amount > 0),
  incurred_on date not null,
  due_date date not null check (due_date >= incurred_on),
  document_number text not null,
  source_type public.money_source not null,
  source_id uuid not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (source_type, source_id),
  foreign key (supplier_id, brand_id) references public.suppliers (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index payables_brand_id_due_date_idx on public.payables (brand_id, due_date);
create index payables_supplier_id_idx on public.payables (supplier_id, brand_id);
create index payables_created_by_idx on public.payables (created_by);
create index payables_voided_by_idx on public.payables (voided_by);

alter table public.suppliers enable row level security;
alter table public.cash_accounts enable row level security;
alter table public.cash_movements enable row level security;
alter table public.payables enable row level security;

grant select on
  public.suppliers,
  public.cash_accounts,
  public.cash_movements,
  public.payables
to authenticated;
grant insert (id, brand_id, name, phone, address), update (name, phone, address, archived_at)
on public.suppliers to authenticated;
grant insert (id, brand_id, name, kind, location_id), update (name, kind, location_id, archived_at)
on public.cash_accounts to authenticated;

create policy "staff read suppliers of their brands" on public.suppliers for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));

create policy "buyers add suppliers to their brands" on public.suppliers for insert to authenticated
with check (brand_id in (select private.brand_ids_with_role('{fabric_warehouse,finance}')));

create policy "buyers edit suppliers of their brands" on public.suppliers for update to authenticated
using (brand_id in (select private.brand_ids_with_role('{fabric_warehouse,finance}')))
with check (brand_id in (select private.brand_ids_with_role('{fabric_warehouse,finance}')));

create policy "staff read cash accounts of their brands" on public.cash_accounts for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));

create policy "managers add cash accounts to their brands" on public.cash_accounts for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));

create policy "managers edit cash accounts of their brands" on public.cash_accounts for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));

create policy "owners and finance read the cash of their brands" on public.cash_movements for select to authenticated
using (brand_id in (select private.money_brand_ids()));

create policy "owners and finance read the debts of their brands" on public.payables for select to authenticated
using (brand_id in (select private.money_brand_ids()));

create trigger write_audit_log after insert or update or delete on public.suppliers
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.cash_accounts
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.cash_movements
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.payables
for each row execute function private.write_audit_log();

insert into private.secret_columns (table_name, column_name, permission) values
  ('cash_movements', 'amount', 'view_cost'),
  ('payables', 'amount', 'view_cost');

create or replace view private.record_names as
  select id, coalesce(full_name, username) as name from public.staff
  union all
  select id, name from public.brands
  union all
  select id, name from public.locations
  union all
  select id, name from public.sizes
  union all
  select id, name from public.suppliers
  union all
  select id, name from public.cash_accounts;

insert into private.draft_forms (form_name, roles) values
  ('supplier', '{fabric_warehouse,finance}'),
  ('cash_account', '{}');

create function public.save_supplier(
  supplier_id uuid,
  brand_id uuid,
  name text,
  phone text,
  address text,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.suppliers (id, brand_id, name, phone, address)
  values (
    save_supplier.supplier_id,
    save_supplier.brand_id,
    trim(save_supplier.name),
    private.clean_text(save_supplier.phone),
    private.clean_text(save_supplier.address)
  )
  on conflict (id) do update
  set name = excluded.name, phone = excluded.phone, address = excluded.address;

  perform private.finish_draft(save_supplier.draft_id, save_supplier.editing_key);
end
$$;

create function public.set_supplier_archived(supplier_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.suppliers as current_supplier
  set archived_at = case when archived then coalesce(current_supplier.archived_at, now()) end
  where current_supplier.id = set_supplier_archived.supplier_id;
  perform private.require_change(found);
end
$$;

create function public.save_cash_account(
  cash_account_id uuid,
  brand_id uuid,
  name text,
  kind public.cash_account_kind,
  location_id uuid default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.cash_accounts (id, brand_id, name, kind, location_id)
  values (
    save_cash_account.cash_account_id,
    save_cash_account.brand_id,
    trim(save_cash_account.name),
    save_cash_account.kind,
    case when save_cash_account.kind = 'cash_drawer' then save_cash_account.location_id end
  )
  on conflict (id) do update
  set name = excluded.name, kind = excluded.kind, location_id = excluded.location_id;

  perform private.finish_draft(save_cash_account.draft_id, save_cash_account.editing_key);
end
$$;

create function public.set_cash_account_archived(cash_account_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.cash_accounts as current_account
  set archived_at = case when archived then coalesce(current_account.archived_at, now()) end
  where current_account.id = set_cash_account_archived.cash_account_id;
  perform private.require_change(found);
end
$$;

create type public.supplier_sort as enum ('name', 'debt');

create function public.list_suppliers(
  brand_id uuid,
  search text default '',
  only_statuses public.master_status[] default '{}',
  only_with_debt boolean default false,
  sort public.supplier_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  phone text,
  debt bigint,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      suppliers.*,
      owed.debt,
      case when sort = 'debt' then -coalesce(owed.debt, 0) else 0 end as number_key,
      lower(suppliers.name) as text_key
    from public.suppliers
    left join lateral (
      select coalesce(sum(payables.amount), 0)::bigint as debt
      from public.payables
      where payables.supplier_id = suppliers.id and payables.voided_at is null
    ) as owed on suppliers.brand_id in (select private.money_brand_ids())
    where suppliers.brand_id = list_suppliers.brand_id
  )
  select sorted.id, sorted.name, sorted.phone, sorted.debt, sorted.archived_at
  from sorted
  where (
      sorted.name ilike private.search_pattern(list_suppliers.search)
      or sorted.phone ilike private.search_pattern(list_suppliers.search)
    )
    and private.has_status(sorted.archived_at, only_statuses)
    and (not only_with_debt or sorted.debt > 0)
    and (
      after_id is null
      or (sorted.number_key, sorted.text_key, sorted.id) > (
        select last_seen.number_key, last_seen.text_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.text_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

create type public.cash_account_sort as enum ('name', 'newest');

create function public.list_cash_accounts(
  brand_id uuid,
  search text default '',
  only_kinds public.cash_account_kind[] default '{}',
  only_statuses public.master_status[] default '{}',
  sort public.cash_account_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  kind public.cash_account_kind,
  location_name text,
  balance bigint,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      accounts.*,
      case when sort = 'newest' then -extract(epoch from accounts.created_at) else 0 end as number_key,
      lower(accounts.name) as text_key
    from public.cash_accounts as accounts
    where accounts.brand_id = list_cash_accounts.brand_id
  )
  select
    sorted.id,
    sorted.name,
    sorted.kind,
    (select locations.name from public.locations where locations.id = sorted.location_id),
    case when sorted.brand_id in (select private.money_brand_ids()) then (
      select coalesce(sum(movements.amount), 0)::bigint
      from public.cash_movements as movements
      where movements.cash_account_id = sorted.id
    ) end,
    sorted.archived_at
  from sorted
  where sorted.name ilike private.search_pattern(list_cash_accounts.search)
    and (cardinality(only_kinds) = 0 or sorted.kind = any (only_kinds))
    and private.has_status(sorted.archived_at, only_statuses)
    and (
      after_id is null
      or (sorted.number_key, sorted.text_key, sorted.id) > (
        select last_seen.number_key, last_seen.text_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.text_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

grant execute on function
  public.save_supplier(uuid, uuid, text, text, text, uuid, uuid),
  public.set_supplier_archived(uuid, boolean),
  public.save_cash_account(uuid, uuid, text, public.cash_account_kind, uuid, uuid, uuid),
  public.set_cash_account_archived(uuid, boolean),
  public.list_suppliers(uuid, text, public.master_status[], boolean, public.supplier_sort, uuid, integer),
  public.list_cash_accounts(uuid, text, public.cash_account_kind[], public.master_status[], public.cash_account_sort, uuid, integer)
to authenticated;
