create type public.purchase_kind as enum ('fabric', 'supply');
create type public.purchase_payment as enum ('cash', 'credit');
create type public.quantity_unit as enum ('yard', 'meter', 'centimeter', 'panel');

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  kind public.purchase_kind not null,
  document_number text not null,
  supplier_id uuid not null,
  purchased_on date not null,
  payment public.purchase_payment not null,
  cash_account_id uuid,
  due_date date,
  total_price bigint not null check (total_price > 0),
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
  check (case payment
    when 'cash' then cash_account_id is not null and due_date is null
    else cash_account_id is null and due_date is not null
  end),
  check (due_date >= purchased_on),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index purchases_brand_id_purchased_on_idx on public.purchases (brand_id, kind, purchased_on desc);
create index purchases_supplier_id_idx on public.purchases (supplier_id, brand_id);
create index purchases_cash_account_id_idx on public.purchases (cash_account_id, brand_id);
create index purchases_created_by_idx on public.purchases (created_by);
create index purchases_voided_by_idx on public.purchases (voided_by);

create table public.fabric_lots (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  purchase_id uuid not null,
  fabric_id uuid not null,
  fabric_colorway_id uuid not null,
  code text not null,
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_price bigint not null check (unit_price > 0),
  total_price bigint not null check (total_price >= 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (id, brand_id),
  unique (brand_id, code),
  unique (purchase_id, fabric_colorway_id),
  foreign key (purchase_id, brand_id) references public.purchases (id, brand_id),
  foreign key (fabric_id, brand_id) references public.fabrics (id, brand_id),
  foreign key (fabric_colorway_id, fabric_id) references public.fabric_colorways (id, fabric_id)
);

create index fabric_lots_purchase_id_idx on public.fabric_lots (purchase_id, brand_id);
create index fabric_lots_fabric_id_idx on public.fabric_lots (fabric_id, brand_id);
create index fabric_lots_fabric_colorway_id_idx on public.fabric_lots (fabric_colorway_id, fabric_id);
create index fabric_lots_created_by_idx on public.fabric_lots (created_by);

alter table public.purchases enable row level security;
alter table public.fabric_lots enable row level security;

grant select (
  id, brand_id, kind, document_number, supplier_id, purchased_on, payment, cash_account_id,
  due_date, note, created_at, created_by, voided_at, voided_by, void_reason
) on public.purchases to authenticated;
grant select (
  id, brand_id, purchase_id, fabric_id, fabric_colorway_id, code, quantity, created_at, created_by
) on public.fabric_lots to authenticated;

create policy "staff read the purchases their role works with" on public.purchases for select to authenticated
using (
  kind = 'fabric' and brand_id in (select private.brand_ids_with_role('{fabric_warehouse,cutting,finance}'))
  or kind = 'supply' and brand_id in (select private.brand_ids_with_role('{finance}'))
);

create policy "fabric staff read lots of their brands" on public.fabric_lots for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{fabric_warehouse,cutting,finance}')));

create trigger write_audit_log after insert or update or delete on public.purchases
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.fabric_lots
for each row execute function private.write_audit_log('purchase_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('purchases', 'total_price', 'view_cost'),
  ('fabric_lots', 'unit_price', 'view_cost'),
  ('fabric_lots', 'total_price', 'view_cost');

create view private.fabric_stock with (security_invoker = true) as
  select
    lots.id as lot_id,
    lots.brand_id,
    lots.fabric_id,
    lots.fabric_colorway_id,
    lots.quantity,
    case when purchases.voided_at is null then lots.quantity else 0 end as remaining,
    purchases.purchased_on,
    purchases.voided_at
  from public.fabric_lots as lots
  join public.purchases on purchases.id = lots.purchase_id;

grant select on private.fabric_stock to authenticated;

create function private.keep_used_fabric_unit() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select from public.fabric_lots as lots where lots.fabric_id = new.id) then
    raise exception 'This fabric was already received in its old unit' using errcode = 'FB001';
  end if;
  return new;
end
$$;

create trigger keep_used_fabric_unit before update of unit on public.fabrics
for each row when (old.unit <> new.unit) execute function private.keep_used_fabric_unit();

create function private.sees_price(brand_id uuid, created_by uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select sees_price.created_by is not distinct from (select private.current_staff_id())
    and sees_price.created_by is not null
    or sees_price.brand_id in (select private.money_brand_ids())
    or private.holds_permission(sees_price.brand_id, 'view_cost')
$$;

create function private.require_brand(brand_id uuid, roles public.staff_role[]) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if require_brand.brand_id is null
    or require_brand.brand_id not in (select private.brand_ids_with_role(require_brand.roles))
  then
    raise exception 'This part of the brand is closed' using errcode = '42501';
  end if;
end
$$;

create function private.require_purchase_reader(purchase public.purchases) returns void
language sql stable set search_path = ''
as $$
  select private.require_brand(
    purchase.brand_id,
    case purchase.kind
      when 'fabric' then '{fabric_warehouse,cutting,finance}'
      else '{finance}'
    end::public.staff_role[]
  )
$$;

create function private.add_purchase(
  purchase_id uuid,
  brand_id uuid,
  kind public.purchase_kind,
  supplier_id uuid,
  purchased_on date,
  payment public.purchase_payment,
  cash_account_id uuid,
  due_date date,
  total_price bigint,
  note text
) returns text
language plpgsql set search_path = ''
as $$
declare
  new_number text;
begin
  if add_purchase.purchased_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A purchase cannot be in the future' using errcode = 'PC001';
  end if;

  new_number := private.next_document_number(add_purchase.brand_id, 'purchase');

  insert into public.purchases (
    id, brand_id, kind, document_number, supplier_id, purchased_on,
    payment, cash_account_id, due_date, total_price, note
  ) values (
    add_purchase.purchase_id,
    add_purchase.brand_id,
    add_purchase.kind,
    new_number,
    add_purchase.supplier_id,
    add_purchase.purchased_on,
    add_purchase.payment,
    case when add_purchase.payment = 'cash' then add_purchase.cash_account_id end,
    case when add_purchase.payment = 'credit' then add_purchase.due_date end,
    add_purchase.total_price,
    private.clean_text(add_purchase.note)
  );

  if add_purchase.payment = 'cash' then
    insert into public.cash_movements (
      brand_id, cash_account_id, amount, occurred_on, document_number, source_type, source_id
    ) values (
      add_purchase.brand_id,
      add_purchase.cash_account_id,
      -add_purchase.total_price,
      add_purchase.purchased_on,
      new_number,
      'purchase',
      add_purchase.purchase_id
    );
  else
    insert into public.payables (
      brand_id, supplier_id, amount, incurred_on, due_date, document_number, source_type, source_id
    ) values (
      add_purchase.brand_id,
      add_purchase.supplier_id,
      add_purchase.total_price,
      add_purchase.purchased_on,
      add_purchase.due_date,
      new_number,
      'purchase',
      add_purchase.purchase_id
    );
  end if;

  return new_number;
end
$$;

create function private.to_fabric_quantity(quantity numeric, unit public.quantity_unit) returns numeric
language sql immutable set search_path = ''
as $$
  select round(case unit
    when 'meter' then quantity * 100 / 91.44
    when 'centimeter' then quantity / 91.44
    else quantity
  end, 2)
$$;

create function public.preview_fabric_purchase(
  quantities numeric[],
  unit public.quantity_unit,
  unit_price bigint
) returns table (total_quantity numeric, total_price bigint)
language sql immutable security invoker set search_path = ''
as $$
  select
    coalesce(sum(private.to_fabric_quantity(entered.quantity, unit)), 0),
    coalesce(sum(round(private.to_fabric_quantity(entered.quantity, unit) * unit_price)), 0)::bigint
  from unnest(quantities) as entered (quantity)
$$;

create function public.record_fabric_purchase(
  purchase_id uuid,
  brand_id uuid,
  supplier_id uuid,
  fabric_id uuid,
  purchased_on date,
  colorways jsonb,
  unit public.quantity_unit,
  unit_price bigint,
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
  fabric public.fabrics;
  purchase_number text;
  purchase_total bigint;
begin
  perform private.require_brand(record_fabric_purchase.brand_id, '{fabric_warehouse}');

  select * into fabric from public.fabrics
  where fabrics.id = record_fabric_purchase.fabric_id
    and fabrics.brand_id = record_fabric_purchase.brand_id
  for share;

  if fabric.id is null then
    raise exception 'This fabric belongs to another brand' using errcode = '42501';
  end if;
  if (fabric.unit = 'panel') <> (record_fabric_purchase.unit = 'panel') then
    raise exception 'This fabric is counted in another unit' using errcode = 'FB003';
  end if;

  select preview.total_price into purchase_total
  from public.preview_fabric_purchase(
    array(
      select received.quantity
      from jsonb_to_recordset(record_fabric_purchase.colorways) as received (quantity numeric)
    ),
    record_fabric_purchase.unit,
    record_fabric_purchase.unit_price
  ) as preview;

  purchase_number := private.add_purchase(
    record_fabric_purchase.purchase_id,
    record_fabric_purchase.brand_id,
    'fabric',
    record_fabric_purchase.supplier_id,
    record_fabric_purchase.purchased_on,
    record_fabric_purchase.payment,
    record_fabric_purchase.cash_account_id,
    record_fabric_purchase.due_date,
    purchase_total,
    record_fabric_purchase.note
  );

  insert into public.fabric_lots (
    brand_id, purchase_id, fabric_id, fabric_colorway_id, code, quantity, unit_price, total_price
  )
  select
    record_fabric_purchase.brand_id,
    record_fabric_purchase.purchase_id,
    fabric.id,
    received.colorway_id,
    purchase_number || '-' || received.place,
    received.quantity,
    record_fabric_purchase.unit_price,
    round(received.quantity * record_fabric_purchase.unit_price)
  from (
    select
      (entry.value ->> 'colorway_id')::uuid as colorway_id,
      private.to_fabric_quantity((entry.value ->> 'quantity')::numeric, record_fabric_purchase.unit) as quantity,
      entry.place
    from jsonb_array_elements(record_fabric_purchase.colorways) with ordinality as entry (value, place)
  ) as received;

  perform private.finish_draft(record_fabric_purchase.draft_id, record_fabric_purchase.editing_key);
  return purchase_number;
end
$$;

create function private.own_void_until(created_by uuid, created_at timestamptz) returns timestamptz
language sql stable set search_path = ''
as $$
  select case
    when own_void_until.created_by = (select private.current_staff_id())
      and own_void_until.created_at > now() - interval '15 minutes'
    then own_void_until.created_at + interval '15 minutes'
  end
$$;

create function public.void_purchase(purchase_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  purchase public.purchases;
  given_reason text := left(private.clean_text(void_purchase.reason), 500);
begin
  select * into purchase from public.purchases
  where purchases.id = void_purchase.purchase_id
  for update;

  perform private.require_purchase_reader(purchase);
  if purchase.voided_at is not null then
    raise exception 'This purchase was already voided' using errcode = 'PC002';
  end if;
  if private.own_void_until(purchase.created_by, purchase.created_at) is null then
    perform private.require_permission(purchase.brand_id, 'void_transaction');
  end if;
  if given_reason is null then
    raise exception 'Voiding needs a reason' using errcode = 'PC003';
  end if;

  perform set_config('app.reason', given_reason, true);

  update public.purchases as current_purchase set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_purchase.id = purchase.id;

  update public.payables as current_payable set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_payable.source_type = 'purchase' and current_payable.source_id = purchase.id;

  insert into public.cash_movements (
    brand_id, cash_account_id, amount, occurred_on, document_number,
    source_type, source_id, reversed_movement_id
  )
  select
    movements.brand_id,
    movements.cash_account_id,
    -movements.amount,
    (now() at time zone 'Asia/Jakarta')::date,
    movements.document_number,
    movements.source_type,
    movements.source_id,
    movements.id
  from public.cash_movements as movements
  where movements.source_type = 'purchase' and movements.source_id = purchase.id;
end
$$;

create function public.get_purchase(purchase_id uuid) returns table (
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
    coalesce((
      select jsonb_agg(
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
      )
      from public.fabric_lots as lots
      join public.fabrics on fabrics.id = lots.fabric_id
      join public.fabric_colorways as colorways on colorways.id = lots.fabric_colorway_id
      join public.colors on colors.id = colorways.color_id
      where lots.purchase_id = purchase.id
    ), '[]');
end
$$;

create function public.get_last_fabric_purchase(brand_id uuid, fabric_id uuid) returns table (
  supplier_id uuid,
  payment public.purchase_payment,
  cash_account_id uuid,
  unit_price bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(get_last_fabric_purchase.brand_id, '{fabric_warehouse}');

  return query
  select
    purchases.supplier_id,
    purchases.payment,
    purchases.cash_account_id,
    case when private.sees_price(purchases.brand_id, purchases.created_by) then lots.unit_price end
  from public.fabric_lots as lots
  join public.purchases on purchases.id = lots.purchase_id
  where lots.brand_id = get_last_fabric_purchase.brand_id
    and lots.fabric_id = get_last_fabric_purchase.fabric_id
    and purchases.voided_at is null
  order by purchases.purchased_on desc, purchases.created_at desc
  limit 1;
end
$$;

create type public.stock_level as enum ('in_stock', 'used_up');
create type public.fabric_sort as enum ('code', 'name', 'stock', 'last_purchase');

create function public.list_fabrics(
  brand_id uuid,
  search text default '',
  only_type_ids uuid[] default '{}',
  only_supplier_ids uuid[] default '{}',
  only_color_ids uuid[] default '{}',
  only_units public.fabric_unit[] default '{}',
  only_stock public.stock_level[] default '{}',
  only_statuses public.master_status[] default '{}',
  sort public.fabric_sort default 'code',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  vendor_code text,
  name text,
  short_code text,
  unit public.fabric_unit,
  type_name text,
  remaining numeric,
  last_purchased_on date,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with counted as (
    select
      fabrics.*,
      coalesce(stock.remaining, 0) as remaining,
      stock.last_purchased_on
    from public.fabrics
    left join lateral (
      select
        sum(lots.remaining) as remaining,
        max(lots.purchased_on) filter (where lots.voided_at is null) as last_purchased_on
      from private.fabric_stock as lots
      where lots.fabric_id = fabrics.id
    ) as stock on true
    where fabrics.brand_id = list_fabrics.brand_id
  ), sorted as (
    select
      counted.*,
      case sort
        when 'stock' then -counted.remaining
        when 'last_purchase' then -extract(epoch from coalesce(counted.last_purchased_on, '-infinity'::date))
        else 0
      end as number_key,
      lower(case when sort = 'name' then counted.name else coalesce(counted.vendor_code, counted.name) end) as text_key
    from counted
  )
  select
    sorted.id,
    sorted.vendor_code,
    sorted.name,
    sorted.short_code,
    sorted.unit,
    (select fabric_types.name from public.fabric_types where fabric_types.id = sorted.fabric_type_id),
    sorted.remaining,
    sorted.last_purchased_on,
    sorted.archived_at
  from sorted
  where (
      sorted.name ilike private.search_pattern(list_fabrics.search)
      or sorted.short_code ilike private.search_pattern(list_fabrics.search)
      or sorted.vendor_code ilike private.search_pattern(list_fabrics.search)
      or exists (
        select from public.fabric_colorways as colorways
        where colorways.fabric_id = sorted.id
          and sorted.vendor_code || ' / ' || colorways.code ilike private.search_pattern(list_fabrics.search)
      )
    )
    and (cardinality(only_type_ids) = 0 or sorted.fabric_type_id = any (only_type_ids))
    and (cardinality(only_supplier_ids) = 0 or sorted.supplier_id = any (only_supplier_ids))
    and (cardinality(only_units) = 0 or sorted.unit = any (only_units))
    and (
      cardinality(only_color_ids) = 0
      or exists (
        select from public.fabric_colorways as colorways
        where colorways.fabric_id = sorted.id
          and colorways.archived_at is null
          and colorways.color_id = any (only_color_ids)
      )
    )
    and (
      cardinality(only_stock) = 0
      or (case when sorted.remaining > 0 then 'in_stock' else 'used_up' end)::public.stock_level = any (only_stock)
    )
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

create function public.get_fabric_stock(fabric_id uuid) returns table (
  colorway_id uuid,
  code text,
  color_name text,
  remaining numeric,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  select
    colorways.id,
    colorways.code,
    colors.name,
    coalesce((
      select sum(lots.remaining) from private.fabric_stock as lots
      where lots.fabric_colorway_id = colorways.id
    ), 0),
    colorways.archived_at
  from public.fabric_colorways as colorways
  join public.colors on colors.id = colorways.color_id
  where colorways.fabric_id = get_fabric_stock.fabric_id
  order by length(colorways.code), colorways.code, lower(colors.name), colorways.id
$$;

create function public.get_fabric_capital(brand_id uuid, fabric_id uuid default null) returns table (
  total bigint,
  used bigint,
  unused bigint
)
language sql stable security definer set search_path = ''
as $$
  select
    coalesce(sum(capital.bought), 0)::bigint,
    coalesce(sum(capital.bought - capital.left_over), 0)::bigint,
    coalesce(sum(capital.left_over), 0)::bigint
  from (
    select
      lots.total_price as bought,
      round(stock.remaining * lots.total_price / lots.quantity) as left_over
    from public.fabric_lots as lots
    join private.fabric_stock as stock on stock.lot_id = lots.id
    where lots.brand_id = get_fabric_capital.brand_id
      and (get_fabric_capital.fabric_id is null or lots.fabric_id = get_fabric_capital.fabric_id)
      and stock.voided_at is null
  ) as capital
  having private.holds_permission(get_fabric_capital.brand_id, 'view_cost')
$$;

create type public.purchase_status as enum ('kept', 'voided');
create type public.purchase_sort as enum ('newest', 'oldest', 'quantity', 'price');

create function public.list_fabric_lots(
  brand_id uuid,
  search text default '',
  only_supplier_ids uuid[] default '{}',
  only_payments public.purchase_payment[] default '{}',
  only_stock public.stock_level[] default '{}',
  only_statuses public.purchase_status[] default '{}',
  purchased_from date default null,
  purchased_until date default null,
  only_fabric_id uuid default null,
  sort public.purchase_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  purchase_id uuid,
  code text,
  fabric_name text,
  colorway_name text,
  unit public.fabric_unit,
  quantity numeric,
  remaining numeric,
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
  pattern text := private.search_pattern(list_fabric_lots.search);
begin
  perform private.require_brand(list_fabric_lots.brand_id, '{fabric_warehouse,cutting,finance}');

  return query
  with shown as (
    select
      lots.id,
      lots.purchase_id,
      lots.code,
      concat_ws(' ', fabrics.vendor_code, fabrics.name) as fabric_name,
      concat_ws(' ', colorways.code, colors.name) as colorway_name,
      fabrics.vendor_code || ' / ' || colorways.code as full_code,
      fabrics.short_code,
      fabrics.unit,
      lots.quantity,
      stock.remaining,
      purchases.supplier_id,
      suppliers.name as supplier_name,
      purchases.purchased_on,
      purchases.created_at,
      purchases.payment,
      case when private.sees_price(lots.brand_id, purchases.created_by) then lots.total_price end as total_price,
      purchases.voided_at
    from public.fabric_lots as lots
    join private.fabric_stock as stock on stock.lot_id = lots.id
    join public.purchases on purchases.id = lots.purchase_id
    join public.suppliers on suppliers.id = purchases.supplier_id
    join public.fabrics on fabrics.id = lots.fabric_id
    join public.fabric_colorways as colorways on colorways.id = lots.fabric_colorway_id
    join public.colors on colors.id = colorways.color_id
    where lots.brand_id = list_fabric_lots.brand_id
      and (only_fabric_id is null or lots.fabric_id = only_fabric_id)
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
    sorted.code,
    sorted.fabric_name,
    sorted.colorway_name,
    sorted.unit,
    sorted.quantity,
    sorted.remaining,
    sorted.supplier_name,
    sorted.purchased_on,
    sorted.payment,
    sorted.total_price,
    sorted.voided_at
  from sorted
  where (
      sorted.code ilike pattern
      or sorted.fabric_name ilike pattern
      or sorted.colorway_name ilike pattern
      or sorted.full_code ilike pattern
      or sorted.short_code ilike pattern
      or sorted.supplier_name ilike pattern
    )
    and (cardinality(only_supplier_ids) = 0 or sorted.supplier_id = any (only_supplier_ids))
    and (cardinality(only_payments) = 0 or sorted.payment = any (only_payments))
    and (
      cardinality(only_stock) = 0
      or (case when sorted.remaining > 0 then 'in_stock' else 'used_up' end)::public.stock_level = any (only_stock)
    )
    and case
      when cardinality(only_statuses) = 0 then sorted.voided_at is null
      else (case when sorted.voided_at is null then 'kept' else 'voided' end)::public.purchase_status = any (only_statuses)
    end
    and (purchased_from is null or sorted.purchased_on >= purchased_from)
    and (purchased_until is null or sorted.purchased_on <= purchased_until)
    and (
      after_id is null
      or (sorted.first_key, sorted.second_key, sorted.code) > (
        select last_seen.first_key, last_seen.second_key, last_seen.code
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.first_key, sorted.second_key, sorted.code
  limit least(greatest(page_size, 1), 100);
end
$$;

insert into private.draft_forms (form_name, roles) values ('fabric_purchase', '{fabric_warehouse}');

revoke execute on all functions in schema private from public, anon;
grant execute on function private.to_fabric_quantity(numeric, public.quantity_unit) to authenticated;
grant execute on function
  public.preview_fabric_purchase(numeric[], public.quantity_unit, bigint),
  public.record_fabric_purchase(
    uuid, uuid, uuid, uuid, date, jsonb, public.quantity_unit, bigint,
    public.purchase_payment, uuid, date, text, uuid, uuid
  ),
  public.void_purchase(uuid, text),
  public.get_purchase(uuid),
  public.get_last_fabric_purchase(uuid, uuid),
  public.list_fabrics(
    uuid, text, uuid[], uuid[], uuid[], public.fabric_unit[], public.stock_level[],
    public.master_status[], public.fabric_sort, uuid, integer
  ),
  public.get_fabric_stock(uuid),
  public.get_fabric_capital(uuid, uuid),
  public.list_fabric_lots(
    uuid, text, uuid[], public.purchase_payment[], public.stock_level[],
    public.purchase_status[], date, date, uuid, public.purchase_sort, uuid, integer
  )
to authenticated;
