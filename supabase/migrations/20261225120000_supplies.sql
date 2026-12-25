create type public.supply_unit as enum ('roll', 'piece', 'pack', 'dozen', 'box', 'kilogram', 'meter');

create table public.supplies (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  supply_type_id uuid not null,
  code text check (length(trim(code)) between 1 and 50),
  name text not null check (length(trim(name)) between 1 and 100),
  unit public.supply_unit not null,
  minimum_quantity numeric(12, 2) check (minimum_quantity > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id),
  foreign key (supply_type_id, brand_id) references public.supply_types (id, brand_id)
);

create unique index supplies_name_key on public.supplies (brand_id, lower(name))
where archived_at is null;
create unique index supplies_code_key on public.supplies (brand_id, lower(code))
where archived_at is null;
create index supplies_brand_id_idx on public.supplies (brand_id);
create index supplies_supply_type_id_idx on public.supplies (supply_type_id, brand_id);
create index supplies_created_by_idx on public.supplies (created_by);

create table public.supply_lots (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  purchase_id uuid not null,
  supply_id uuid not null,
  quantity numeric(12, 2) not null check (quantity > 0),
  total_price bigint not null check (total_price > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (id, brand_id),
  unique (purchase_id, supply_id),
  foreign key (purchase_id, brand_id) references public.purchases (id, brand_id),
  foreign key (supply_id, brand_id) references public.supplies (id, brand_id)
);

create index supply_lots_brand_id_idx on public.supply_lots (brand_id);
create index supply_lots_purchase_id_idx on public.supply_lots (purchase_id, brand_id);
create index supply_lots_supply_id_idx on public.supply_lots (supply_id, brand_id);
create index supply_lots_created_by_idx on public.supply_lots (created_by);

alter table public.supplies enable row level security;
alter table public.supply_lots enable row level security;

grant select,
  insert (id, brand_id, supply_type_id, code, name, unit, minimum_quantity),
  update (supply_type_id, code, name, unit, minimum_quantity, archived_at)
on public.supplies to authenticated;
grant select (id, brand_id, purchase_id, supply_id, quantity, created_at, created_by)
on public.supply_lots to authenticated;

create policy "managers and finance read supplies of their brands" on public.supplies for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{finance}')));
create policy "managers add supplies to their brands" on public.supplies for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers edit supplies of their brands" on public.supplies for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers and finance read supply lots of their brands" on public.supply_lots for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{finance}')));

create trigger write_audit_log after insert or update or delete on public.supplies
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.supply_lots
for each row execute function private.write_audit_log('purchase_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('supply_lots', 'total_price', 'view_cost');

insert into private.draft_forms (form_name, roles) values
  ('supply', '{}'),
  ('supply_purchase', '{}');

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
  select id, name from public.cash_accounts
  union all
  select id, name from public.fabric_types
  union all
  select id, name from public.colors
  union all
  select id, name from public.supply_types
  union all
  select id, concat_ws(' ', vendor_code, name) from public.fabrics
  union all
  select colorways.id, concat_ws(' ', colorways.code, colors.name)
  from public.fabric_colorways as colorways
  join public.colors on colors.id = colorways.color_id
  union all
  select id, name from public.supplies;

create view private.supply_stock with (security_invoker = true) as
  select
    lots.id as lot_id,
    lots.brand_id,
    lots.supply_id,
    lots.quantity,
    case when purchases.voided_at is null then lots.quantity else 0 end as remaining,
    purchases.purchased_on,
    purchases.voided_at
  from public.supply_lots as lots
  join public.purchases on purchases.id = lots.purchase_id;

grant select on private.supply_stock to authenticated;

create type public.supply_level as enum ('enough', 'low', 'used_up');

create function private.supply_level(remaining numeric, minimum_quantity numeric) returns public.supply_level
language sql immutable set search_path = ''
as $$
  select (case
    when remaining <= 0 then 'used_up'
    when remaining <= minimum_quantity then 'low'
    else 'enough'
  end)::public.supply_level
$$;

create function private.keep_used_supply_unit() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select from public.supply_lots as lots where lots.supply_id = new.id) then
    raise exception 'This supply was already bought in its old unit' using errcode = 'SP001';
  end if;
  return new;
end
$$;

create trigger keep_used_supply_unit before update of unit on public.supplies
for each row when (old.unit <> new.unit) execute function private.keep_used_supply_unit();

create function public.save_supply(
  supply_id uuid,
  brand_id uuid,
  supply_type_id uuid,
  code text,
  name text,
  unit public.supply_unit,
  minimum_quantity numeric default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.supplies (id, brand_id, supply_type_id, code, name, unit, minimum_quantity)
  values (
    save_supply.supply_id,
    save_supply.brand_id,
    save_supply.supply_type_id,
    private.clean_text(save_supply.code),
    trim(save_supply.name),
    save_supply.unit,
    save_supply.minimum_quantity
  )
  on conflict (id) do update set
    supply_type_id = excluded.supply_type_id,
    code = excluded.code,
    name = excluded.name,
    unit = excluded.unit,
    minimum_quantity = excluded.minimum_quantity;

  perform private.finish_draft(save_supply.draft_id, save_supply.editing_key);
end
$$;

create function public.set_supply_archived(supply_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.supplies as current_supply
  set archived_at = case when archived then coalesce(current_supply.archived_at, now()) end
  where current_supply.id = set_supply_archived.supply_id;
  perform private.require_change(found);
end
$$;

create function public.record_supply_purchase(
  purchase_id uuid,
  brand_id uuid,
  supplier_id uuid,
  supply_id uuid,
  purchased_on date,
  quantity numeric,
  total_price bigint,
  payment public.purchase_payment,
  cash_account_id uuid default null,
  due_date date default null,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  purchase_number text;
begin
  perform private.require_brand(record_supply_purchase.brand_id, '{}');

  perform from public.supplies
  where supplies.id = record_supply_purchase.supply_id
    and supplies.brand_id = record_supply_purchase.brand_id
  for share;
  if not found then
    raise exception 'This supply belongs to another brand' using errcode = '42501';
  end if;

  purchase_number := private.add_purchase(
    record_supply_purchase.purchase_id,
    record_supply_purchase.brand_id,
    'supply',
    record_supply_purchase.supplier_id,
    record_supply_purchase.purchased_on,
    record_supply_purchase.payment,
    record_supply_purchase.cash_account_id,
    record_supply_purchase.due_date,
    record_supply_purchase.total_price,
    record_supply_purchase.note
  );

  insert into public.supply_lots (brand_id, purchase_id, supply_id, quantity, total_price)
  values (
    record_supply_purchase.brand_id,
    record_supply_purchase.purchase_id,
    record_supply_purchase.supply_id,
    record_supply_purchase.quantity,
    record_supply_purchase.total_price
  );

  perform private.finish_draft(record_supply_purchase.draft_id, record_supply_purchase.editing_key);
  return purchase_number;
end
$$;

create function public.get_last_supply_purchase(brand_id uuid, supply_id uuid) returns table (
  supplier_id uuid,
  payment public.purchase_payment,
  cash_account_id uuid
)
language sql stable security invoker set search_path = ''
as $$
  select purchases.supplier_id, purchases.payment, purchases.cash_account_id
  from public.supply_lots as lots
  join public.purchases on purchases.id = lots.purchase_id
  where lots.brand_id = get_last_supply_purchase.brand_id
    and lots.supply_id = get_last_supply_purchase.supply_id
    and purchases.voided_at is null
  order by purchases.purchased_on desc, purchases.created_at desc
  limit 1
$$;

create function private.fabric_purchase_lines(purchase_id uuid, shows_price boolean) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', lots.id,
      'record_id', lots.fabric_id,
      'code', lots.code,
      'name', concat_ws(' ', fabrics.vendor_code, fabrics.name),
      'detail', concat_ws(' ', colorways.code, colors.name),
      'unit', fabrics.unit,
      'quantity', lots.quantity,
      'unit_price', case when shows_price then lots.unit_price end,
      'total_price', case when shows_price then lots.total_price end
    )
    order by length(lots.code), lots.code
  ), '[]')
  from public.fabric_lots as lots
  join public.fabrics on fabrics.id = lots.fabric_id
  join public.fabric_colorways as colorways on colorways.id = lots.fabric_colorway_id
  join public.colors on colors.id = colorways.color_id
  where lots.purchase_id = fabric_purchase_lines.purchase_id
$$;

create function private.supply_purchase_lines(purchase_id uuid, shows_price boolean) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', lots.id,
      'record_id', lots.supply_id,
      'code', supplies.code,
      'name', supplies.name,
      'detail', '',
      'unit', supplies.unit,
      'quantity', lots.quantity,
      'unit_price', case when shows_price then round(lots.total_price / lots.quantity) end,
      'total_price', case when shows_price then lots.total_price end
    )
    order by lower(supplies.name)
  ), '[]')
  from public.supply_lots as lots
  join public.supplies on supplies.id = lots.supply_id
  where lots.purchase_id = supply_purchase_lines.purchase_id
$$;

create or replace function public.get_purchase(purchase_id uuid) returns table (
  id uuid,
  kind public.purchase_kind,
  document_number text,
  supplier_name text,
  purchased_on date,
  payment public.purchase_payment,
  cash_account_name text,
  due_date date,
  total_price bigint,
  note text,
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
declare
  purchase public.purchases;
  shows_price boolean;
begin
  select * into purchase from public.purchases where purchases.id = get_purchase.purchase_id;
  if purchase.id is null then
    return;
  end if;
  perform private.require_purchase_reader(purchase);
  shows_price := private.sees_price(purchase.brand_id, purchase.created_by);

  return query select
    purchase.id,
    purchase.kind,
    purchase.document_number,
    (select suppliers.name from public.suppliers where suppliers.id = purchase.supplier_id),
    purchase.purchased_on,
    purchase.payment,
    (select accounts.name from public.cash_accounts as accounts where accounts.id = purchase.cash_account_id),
    purchase.due_date,
    case when shows_price then purchase.total_price end,
    purchase.note,
    purchase.created_at,
    private.staff_name(purchase.created_by),
    purchase.voided_at,
    private.staff_name(purchase.voided_by),
    purchase.void_reason,
    purchase.voided_at is null and (
      private.own_void_until(purchase.created_by, purchase.created_at) is not null
      or private.holds_permission(purchase.brand_id, 'void_transaction')
    ),
    case when purchase.voided_at is null then
      private.own_void_until(purchase.created_by, purchase.created_at)
    end,
    case purchase.kind
      when 'fabric' then private.fabric_purchase_lines(purchase.id, shows_price)
      else private.supply_purchase_lines(purchase.id, shows_price)
    end;
end
$$;

create type public.supply_sort as enum ('name', 'least_stock', 'newest');

create function public.list_supplies(
  brand_id uuid,
  search text default '',
  only_type_ids uuid[] default '{}',
  only_levels public.supply_level[] default '{}',
  only_statuses public.master_status[] default '{}',
  sort public.supply_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  name text,
  unit public.supply_unit,
  type_name text,
  remaining numeric,
  level public.supply_level,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with counted as (
    select
      supplies.*,
      coalesce((
        select sum(lots.remaining) from private.supply_stock as lots where lots.supply_id = supplies.id
      ), 0) as remaining
    from public.supplies
    where supplies.brand_id = list_supplies.brand_id
  ), sorted as (
    select
      counted.*,
      private.supply_level(counted.remaining, counted.minimum_quantity) as level,
      case sort
        when 'least_stock' then counted.remaining
        when 'newest' then -extract(epoch from counted.created_at)
        else 0
      end as number_key,
      lower(counted.name) as text_key
    from counted
  )
  select
    sorted.id,
    sorted.code,
    sorted.name,
    sorted.unit,
    (select supply_types.name from public.supply_types where supply_types.id = sorted.supply_type_id),
    sorted.remaining,
    sorted.level,
    sorted.archived_at
  from sorted
  where (
      sorted.name ilike private.search_pattern(list_supplies.search)
      or sorted.code ilike private.search_pattern(list_supplies.search)
    )
    and (cardinality(only_type_ids) = 0 or sorted.supply_type_id = any (only_type_ids))
    and (cardinality(only_levels) = 0 or sorted.level = any (only_levels))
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

create function public.get_supply_stock(supply_id uuid) returns table (
  remaining numeric,
  level public.supply_level
)
language sql stable security invoker set search_path = ''
as $$
  select counted.remaining, private.supply_level(counted.remaining, counted.minimum_quantity)
  from (
    select
      supplies.minimum_quantity,
      coalesce((
        select sum(lots.remaining) from private.supply_stock as lots where lots.supply_id = supplies.id
      ), 0) as remaining
    from public.supplies
    where supplies.id = get_supply_stock.supply_id
  ) as counted
$$;

create function public.list_supply_purchases(
  brand_id uuid,
  search text default '',
  only_supplier_ids uuid[] default '{}',
  only_payments public.purchase_payment[] default '{}',
  only_statuses public.purchase_status[] default '{}',
  purchased_from date default null,
  purchased_until date default null,
  only_supply_id uuid default null,
  sort public.purchase_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  purchase_id uuid,
  document_number text,
  supply_name text,
  unit public.supply_unit,
  quantity numeric,
  supplier_name text,
  purchased_on date,
  payment public.purchase_payment,
  total_price bigint,
  voided_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_supply_purchases.search);
begin
  perform private.require_brand(list_supply_purchases.brand_id, '{finance}');

  return query
  with shown as (
    select
      lots.id,
      lots.purchase_id,
      purchases.document_number,
      supplies.name as supply_name,
      supplies.code as supply_code,
      supplies.unit,
      lots.quantity,
      purchases.supplier_id,
      suppliers.name as supplier_name,
      purchases.purchased_on,
      purchases.created_at,
      purchases.payment,
      case when private.sees_price(lots.brand_id, purchases.created_by) then lots.total_price end as total_price,
      purchases.voided_at
    from public.supply_lots as lots
    join public.purchases on purchases.id = lots.purchase_id
    join public.suppliers on suppliers.id = purchases.supplier_id
    join public.supplies on supplies.id = lots.supply_id
    where lots.brand_id = list_supply_purchases.brand_id
      and (only_supply_id is null or lots.supply_id = only_supply_id)
  ), sorted as (
    select
      shown.*,
      case sort
        when 'quantity' then -shown.quantity
        when 'price' then -coalesce(shown.total_price, 0)
        when 'oldest' then extract(epoch from shown.purchased_on)
        else -extract(epoch from shown.purchased_on)
      end as first_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as second_key
    from shown
  )
  select
    sorted.id,
    sorted.purchase_id,
    sorted.document_number,
    sorted.supply_name,
    sorted.unit,
    sorted.quantity,
    sorted.supplier_name,
    sorted.purchased_on,
    sorted.payment,
    sorted.total_price,
    sorted.voided_at
  from sorted
  where (
      sorted.document_number ilike pattern
      or sorted.supply_name ilike pattern
      or sorted.supply_code ilike pattern
      or sorted.supplier_name ilike pattern
    )
    and (cardinality(only_supplier_ids) = 0 or sorted.supplier_id = any (only_supplier_ids))
    and (cardinality(only_payments) = 0 or sorted.payment = any (only_payments))
    and case
      when cardinality(only_statuses) = 0 then sorted.voided_at is null
      else (case when sorted.voided_at is null then 'kept' else 'voided' end)::public.purchase_status = any (only_statuses)
    end
    and (purchased_from is null or sorted.purchased_on >= purchased_from)
    and (purchased_until is null or sorted.purchased_on <= purchased_until)
    and (
      after_id is null
      or (sorted.first_key, sorted.second_key, sorted.id) > (
        select last_seen.first_key, last_seen.second_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.first_key, sorted.second_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.supply_level(numeric, numeric) to authenticated;
grant execute on function
  public.save_supply(uuid, uuid, uuid, text, text, public.supply_unit, numeric, uuid, uuid),
  public.set_supply_archived(uuid, boolean),
  public.record_supply_purchase(
    uuid, uuid, uuid, uuid, date, numeric, bigint, public.purchase_payment, uuid, date, text, uuid, uuid
  ),
  public.get_last_supply_purchase(uuid, uuid),
  public.list_supplies(
    uuid, text, uuid[], public.supply_level[], public.master_status[], public.supply_sort, uuid, integer
  ),
  public.get_supply_stock(uuid),
  public.list_supply_purchases(
    uuid, text, uuid[], public.purchase_payment[], public.purchase_status[], date, date, uuid,
    public.purchase_sort, uuid, integer
  )
to authenticated;
