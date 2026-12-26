insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, 'opening_material', 'SA' from public.brands
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = 'SA'
);

insert into private.draft_forms (form_name, roles) values
  ('fabric_opening', '{fabric_warehouse}'),
  ('supply_opening', '{}'),
  ('fabric_opening_prices', '{fabric_warehouse,finance}'),
  ('supply_opening_prices', '{finance}');

alter table public.purchases
  alter column supplier_id drop not null,
  alter column total_price drop not null,
  drop constraint purchases_check,
  add constraint purchases_payment_check check (
    case payment
      when 'cash' then
        num_nulls(supplier_id, total_price, cash_account_id) = 0 and due_date is null
      when 'credit' then
        num_nulls(supplier_id, total_price, due_date) = 0 and cash_account_id is null
      else num_nonnulls(supplier_id, cash_account_id, due_date) = 0
    end
  );

alter table public.fabric_lots
  alter column unit_price drop not null,
  alter column total_price drop not null,
  add constraint fabric_lots_price_check check (num_nulls(unit_price, total_price) in (0, 2)),
  drop constraint fabric_lots_purchase_id_fabric_colorway_id_key,
  add constraint fabric_lots_purchase_id_fabric_colorway_id_key
    unique nulls not distinct (purchase_id, fabric_colorway_id, unit_price);

alter table public.supply_lots
  alter column total_price drop not null,
  drop constraint supply_lots_purchase_id_supply_id_key;

create or replace view private.fabric_stock with (security_invoker = true) as
  select
    lots.id as lot_id,
    lots.brand_id,
    lots.fabric_id,
    lots.fabric_colorway_id,
    lots.quantity,
    case when purchases.voided_at is null then
      lots.quantity - coalesce((
        select sum(usages.quantity)
        from public.fabric_usages as usages
        join public.product_models as models on models.id = usages.product_model_id
        where usages.fabric_lot_id = lots.id and models.voided_at is null
      ), 0)
      else 0
    end as remaining,
    purchases.purchased_on,
    purchases.voided_at,
    purchases.payment = 'opening' as is_opening
  from public.fabric_lots as lots
  join public.purchases on purchases.id = lots.purchase_id;

create or replace view private.supply_stock with (security_invoker = true) as
  select
    lots.id as lot_id,
    lots.brand_id,
    lots.supply_id,
    lots.quantity,
    case when purchases.voided_at is null then
      lots.quantity - coalesce((
        select sum(taken.quantity)
        from public.supply_usage_lots as taken
        join public.supply_usages as usages on usages.id = taken.supply_usage_id
        join public.product_models as models on models.id = usages.product_model_id
        where taken.supply_lot_id = lots.id and usages.voided_at is null and models.voided_at is null
      ), 0)
      else 0
    end as remaining,
    purchases.purchased_on,
    purchases.voided_at,
    purchases.payment = 'opening' as is_opening
  from public.supply_lots as lots
  join public.purchases on purchases.id = lots.purchase_id;

create function private.opening_roles(kind public.purchase_kind) returns public.staff_role[]
language sql immutable set search_path = ''
as $$
  select (case opening_roles.kind
    when 'fabric' then '{fabric_warehouse,finance}'
    else '{finance}'
  end)::public.staff_role[]
$$;

create function private.unknown_supplier(brand_id uuid) returns uuid
language plpgsql set search_path = ''
as $$
declare
  supplier_id uuid;
begin
  select suppliers.id into supplier_id
  from public.suppliers
  where suppliers.brand_id = unknown_supplier.brand_id
    and suppliers.archived_at is null
    and lower(suppliers.name) = 'belum dicatat';
  if supplier_id is null then
    insert into public.suppliers (brand_id, name) values (unknown_supplier.brand_id, 'Belum dicatat')
    returning suppliers.id into supplier_id;
  end if;
  return supplier_id;
end
$$;

create function private.add_opening_material(
  purchase_id uuid,
  brand_id uuid,
  kind public.purchase_kind,
  counted_on date,
  total_price bigint,
  note text
) returns text
language plpgsql set search_path = ''
as $$
declare
  new_number text;
begin
  if add_opening_material.counted_on is null
    or add_opening_material.counted_on > (now() at time zone 'Asia/Jakarta')::date
  then
    raise exception 'Opening stock cannot be in the future' using errcode = 'PC005';
  end if;

  new_number := private.next_document_number(add_opening_material.brand_id, 'opening_material');
  insert into public.purchases (id, brand_id, kind, document_number, purchased_on, payment, total_price, note)
  values (
    add_opening_material.purchase_id,
    add_opening_material.brand_id,
    add_opening_material.kind,
    new_number,
    add_opening_material.counted_on,
    'opening',
    add_opening_material.total_price,
    private.clean_text(add_opening_material.note)
  );
  return new_number;
end
$$;

create function public.record_opening_fabrics(
  purchase_id uuid,
  brand_id uuid,
  counted_on date,
  lines jsonb,
  new_fabrics jsonb default '[]',
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  opening_number text;
  filled_lines jsonb;
begin
  perform private.require_brand(record_opening_fabrics.brand_id, '{fabric_warehouse}');

  insert into public.fabrics (
    id, brand_id, supplier_id, fabric_type_id, vendor_code, name, short_code, unit
  )
  select
    added.id,
    record_opening_fabrics.brand_id,
    coalesce(added.supplier_id, unknown.supplier_id),
    added.fabric_type_id,
    private.clean_text(added.vendor_code),
    trim(added.name),
    upper(trim(added.short_code)),
    added.unit
  from jsonb_to_recordset(record_opening_fabrics.new_fabrics) as added (
    id uuid, supplier_id uuid, fabric_type_id uuid, vendor_code text, name text, short_code text,
    unit public.fabric_unit
  )
  cross join (
    select case
      when exists (
        select from jsonb_to_recordset(record_opening_fabrics.new_fabrics) as named (supplier_id uuid)
        where named.supplier_id is null
      ) then private.unknown_supplier(record_opening_fabrics.brand_id)
    end as supplier_id
  ) as unknown;

  filled_lines := private.fill_fabric_lines(record_opening_fabrics.brand_id, record_opening_fabrics.lines);

  opening_number := private.add_opening_material(
    record_opening_fabrics.purchase_id,
    record_opening_fabrics.brand_id,
    'fabric',
    record_opening_fabrics.counted_on,
    (select sum(merged.total_price)::bigint from private.merge_fabric_lines(filled_lines) as merged),
    record_opening_fabrics.note
  );

  insert into public.fabric_lots (
    brand_id, purchase_id, fabric_id, fabric_colorway_id, code, quantity, unit_price, total_price
  )
  select
    record_opening_fabrics.brand_id,
    record_opening_fabrics.purchase_id,
    merged.fabric_id,
    merged.colorway_id,
    opening_number || '-' || row_number() over (order by merged.place),
    merged.quantity,
    merged.unit_price,
    merged.total_price
  from private.merge_fabric_lines(filled_lines) as merged;
  if not found then
    raise exception 'Opening stock needs a line' using errcode = 'PC006';
  end if;

  perform private.finish_draft(record_opening_fabrics.draft_id, record_opening_fabrics.editing_key);
  return opening_number;
end
$$;

create function private.fill_fabric_lines(brand_id uuid, lines jsonb) returns jsonb
language plpgsql set search_path = ''
as $$
begin
  perform from public.fabrics
  where fabrics.id in (
    select line.fabric_id from jsonb_to_recordset(fill_fabric_lines.lines) as line (fabric_id uuid)
  )
  order by fabrics.id
  for share;

  if exists (
    select from jsonb_to_recordset(fill_fabric_lines.lines) as line (fabric_id uuid)
    where not exists (
      select from public.fabrics
      where fabrics.id = line.fabric_id and fabrics.brand_id = fill_fabric_lines.brand_id
    )
  ) then
    raise exception 'This fabric belongs to another brand' using errcode = '42501';
  end if;
  if exists (
    select from jsonb_to_recordset(fill_fabric_lines.lines) as line (fabric_id uuid, unit public.quantity_unit)
    join public.fabrics on fabrics.id = line.fabric_id
    where (fabrics.unit = 'panel') is distinct from (line.unit = 'panel')
  ) then
    raise exception 'This fabric is counted in another unit' using errcode = 'FB003';
  end if;

  return private.add_missing_colorways(fill_fabric_lines.brand_id, fill_fabric_lines.lines);
end
$$;

create function private.add_new_supplies(brand_id uuid, new_supplies jsonb, lines jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.supplies (id, brand_id, supply_type_id, name, unit)
  select added.id, add_new_supplies.brand_id, added.supply_type_id, trim(added.name), added.unit
  from jsonb_to_recordset(add_new_supplies.new_supplies) as added (
    id uuid, supply_type_id uuid, name text, unit public.supply_unit
  );

  perform from public.supplies
  where supplies.id in (
    select line.supply_id from jsonb_to_recordset(add_new_supplies.lines) as line (supply_id uuid)
  )
  order by supplies.id
  for share;

  if exists (
    select from jsonb_to_recordset(add_new_supplies.lines) as line (supply_id uuid)
    where not exists (
      select from public.supplies
      where supplies.id = line.supply_id and supplies.brand_id = add_new_supplies.brand_id
    )
  ) then
    raise exception 'This supply belongs to another brand' using errcode = '42501';
  end if;
end
$$;

create function private.merge_supply_lines(lines jsonb) returns table (
  supply_id uuid,
  quantity numeric,
  total_price bigint
)
language sql immutable set search_path = ''
as $$
  select line.supply_id, sum(line.quantity), round(sum(line.quantity) * line.unit_price)::bigint
  from jsonb_to_recordset(merge_supply_lines.lines) as line (supply_id uuid, quantity numeric, unit_price bigint)
  group by line.supply_id, line.unit_price
$$;

create function public.record_opening_supplies(
  purchase_id uuid,
  brand_id uuid,
  counted_on date,
  lines jsonb,
  new_supplies jsonb default '[]',
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  opening_number text;
begin
  perform private.require_brand(record_opening_supplies.brand_id, '{}');
  perform private.add_new_supplies(
    record_opening_supplies.brand_id, record_opening_supplies.new_supplies, record_opening_supplies.lines
  );

  opening_number := private.add_opening_material(
    record_opening_supplies.purchase_id,
    record_opening_supplies.brand_id,
    'supply',
    record_opening_supplies.counted_on,
    (select sum(merged.total_price)::bigint from private.merge_supply_lines(record_opening_supplies.lines) as merged),
    record_opening_supplies.note
  );

  insert into public.supply_lots (brand_id, purchase_id, supply_id, quantity, total_price)
  select
    record_opening_supplies.brand_id,
    record_opening_supplies.purchase_id,
    merged.supply_id,
    merged.quantity,
    merged.total_price
  from private.merge_supply_lines(record_opening_supplies.lines) as merged;
  if not found then
    raise exception 'Opening stock needs a line' using errcode = 'PC006';
  end if;

  perform private.finish_draft(record_opening_supplies.draft_id, record_opening_supplies.editing_key);
  return opening_number;
end
$$;

create function public.save_opening_prices(
  purchase_id uuid,
  prices jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  opening public.purchases;
  changed integer;
begin
  select * into opening from public.purchases
  where purchases.id = save_opening_prices.purchase_id and purchases.payment = 'opening'
  for update;
  perform private.require_brand(opening.brand_id, private.opening_roles(opening.kind));
  if opening.voided_at is not null then
    raise exception 'This opening stock was already voided' using errcode = 'PC002';
  end if;

  if exists (
    select from jsonb_to_recordset(save_opening_prices.prices) as given (lot_id uuid, unit_price bigint)
    where given.unit_price is null or given.unit_price < 1
  ) then
    raise exception 'A price is above zero' using errcode = 'PC007';
  end if;
  if private.own_void_until(opening.created_by, opening.created_at) is null and exists (
    select from jsonb_to_recordset(save_opening_prices.prices) as given (lot_id uuid)
    where given.lot_id in (
      select lots.id from public.fabric_lots as lots
      where lots.purchase_id = opening.id and lots.total_price is not null
      union all
      select lots.id from public.supply_lots as lots
      where lots.purchase_id = opening.id and lots.total_price is not null
    )
  ) then
    perform private.require_permission(opening.brand_id, 'void_transaction');
  end if;

  if opening.kind = 'fabric' then
    update public.fabric_lots as lots set
      unit_price = given.unit_price,
      total_price = round(lots.quantity * given.unit_price)
    from jsonb_to_recordset(save_opening_prices.prices) as given (lot_id uuid, unit_price bigint)
    where lots.id = given.lot_id and lots.purchase_id = opening.id;
  else
    update public.supply_lots as lots set total_price = round(lots.quantity * given.unit_price)
    from jsonb_to_recordset(save_opening_prices.prices) as given (lot_id uuid, unit_price bigint)
    where lots.id = given.lot_id and lots.purchase_id = opening.id;
  end if;
  get diagnostics changed = row_count;
  if changed = 0 or changed <> jsonb_array_length(save_opening_prices.prices) then
    raise exception 'This lot belongs to another opening stock' using errcode = '42501';
  end if;

  update public.purchases as current_purchase set total_price = (
    select sum(lots.total_price) from (
      select fabric_lots.total_price from public.fabric_lots where fabric_lots.purchase_id = opening.id
      union all
      select supply_lots.total_price from public.supply_lots where supply_lots.purchase_id = opening.id
    ) as lots
  )
  where current_purchase.id = opening.id;

  perform private.finish_draft(save_opening_prices.draft_id, save_opening_prices.editing_key);
end
$$;

create function public.list_opening_materials(
  brand_id uuid,
  kind public.purchase_kind,
  search text default '',
  only_statuses public.purchase_status[] default '{}',
  only_unpriced boolean default false,
  counted_from date default null,
  counted_until date default null,
  sort public.purchase_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  counted_on date,
  names text,
  lines integer,
  unpriced integer,
  total_price bigint,
  created_by_name text,
  voided_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_opening_materials.search);
begin
  perform private.require_brand(
    list_opening_materials.brand_id,
    case list_opening_materials.kind when 'fabric' then '{fabric_warehouse,cutting,finance}' else '{finance}' end::public.staff_role[]
  );

  return query
  with lots as (
    select
      fabric_lots.purchase_id, concat_ws(' ', fabrics.vendor_code, fabrics.name) as name,
      concat_ws(' ', fabric_lots.code, fabrics.short_code, colorways.code, colors.name) as words,
      fabric_lots.total_price
    from public.fabric_lots
    join public.fabrics on fabrics.id = fabric_lots.fabric_id
    join public.fabric_colorways as colorways on colorways.id = fabric_lots.fabric_colorway_id
    join public.colors on colors.id = colorways.color_id
    where fabric_lots.brand_id = list_opening_materials.brand_id and list_opening_materials.kind = 'fabric'
    union all
    select supply_lots.purchase_id, supplies.name, supplies.code, supply_lots.total_price
    from public.supply_lots
    join public.supplies on supplies.id = supply_lots.supply_id
    where supply_lots.brand_id = list_opening_materials.brand_id and list_opening_materials.kind = 'supply'
  ), shown as (
    select
      openings.id, openings.document_number, openings.purchased_on, openings.created_at, openings.created_by,
      openings.voided_at, counted.names, counted.words, counted.lines, counted.unpriced,
      case when private.sees_price(openings.brand_id, openings.created_by) then openings.total_price end as total_price
    from public.purchases as openings
    cross join lateral (
      select
        string_agg(distinct lots.name, ', ') as names,
        string_agg(lots.words, ' ') as words,
        count(*)::integer as lines,
        count(*) filter (where lots.total_price is null)::integer as unpriced
      from lots where lots.purchase_id = openings.id
    ) as counted
    where openings.brand_id = list_opening_materials.brand_id
      and openings.kind = list_opening_materials.kind
      and openings.payment = 'opening'
  ), sorted as (
    select
      shown.*,
      case sort
        when 'quantity' then -shown.lines
        when 'price' then -coalesce(shown.total_price, 0)
        when 'oldest' then extract(epoch from shown.purchased_on)
        else -extract(epoch from shown.purchased_on)
      end as first_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as second_key
    from shown
  )
  select
    sorted.id, sorted.document_number, sorted.purchased_on, sorted.names, sorted.lines, sorted.unpriced,
    sorted.total_price, private.staff_name(sorted.created_by), sorted.voided_at
  from sorted
  where (
      sorted.document_number ilike pattern
      or sorted.names ilike pattern
      or sorted.words ilike pattern
      or private.staff_name(sorted.created_by) ilike pattern
    )
    and case
      when cardinality(only_statuses) = 0 then sorted.voided_at is null
      else (case when sorted.voided_at is null then 'kept' else 'voided' end)::public.purchase_status = any (only_statuses)
    end
    and (not only_unpriced or sorted.unpriced > 0)
    and (counted_from is null or sorted.purchased_on >= counted_from)
    and (counted_until is null or sorted.purchased_on <= counted_until)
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

drop function public.get_fabric_capital(uuid, uuid);
create function public.get_fabric_capital(brand_id uuid, fabric_id uuid default null) returns table (
  total bigint,
  used bigint,
  unused bigint,
  unpriced integer
)
language sql stable security definer set search_path = ''
as $$
  select
    coalesce(sum(capital.bought), 0)::bigint,
    coalesce(sum(capital.bought - capital.left_over), 0)::bigint,
    coalesce(sum(capital.left_over), 0)::bigint,
    (count(*) filter (where capital.bought is null))::integer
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

create function private.patch_function(target regprocedure, changes text[], returns_more boolean default false) returns void
language plpgsql set search_path = ''
as $$
declare
  definition text := pg_get_functiondef(patch_function.target);
  change text[];
begin
  foreach change slice 1 in array patch_function.changes loop
    if strpos(definition, change[1]) = 0 then
      raise exception '% no longer holds: %', patch_function.target, change[1];
    end if;
    definition := replace(definition, change[1], change[2]);
  end loop;
  if patch_function.returns_more then
    execute format('drop function %s', patch_function.target);
  end if;
  execute definition;
end
$$;

select private.patch_function('public.receive_fabrics(uuid,uuid,uuid,date,jsonb,public.purchase_payment,jsonb,uuid,date,text,uuid,uuid)', array[
  [
    $old$  perform from public.fabrics
  where fabrics.id in (
    select line.fabric_id from jsonb_to_recordset(receive_fabrics.lines) as line (fabric_id uuid)
  )
  order by fabrics.id
  for share;

  if exists (
    select from jsonb_to_recordset(receive_fabrics.lines) as line (fabric_id uuid)
    where not exists (
      select from public.fabrics
      where fabrics.id = line.fabric_id and fabrics.brand_id = receive_fabrics.brand_id
    )
  ) then
    raise exception 'This fabric belongs to another brand' using errcode = '42501';
  end if;
  if exists (
    select from jsonb_to_recordset(receive_fabrics.lines) as line (fabric_id uuid, unit public.quantity_unit)
    join public.fabrics on fabrics.id = line.fabric_id
    where (fabrics.unit = 'panel') is distinct from (line.unit = 'panel')
  ) then
    raise exception 'This fabric is counted in another unit' using errcode = 'FB003';
  end if;

  filled_lines := private.add_missing_colorways(receive_fabrics.brand_id, receive_fabrics.lines);$old$,
    $new$  filled_lines := private.fill_fabric_lines(receive_fabrics.brand_id, receive_fabrics.lines);$new$
  ]
]);

select private.patch_function('public.buy_supplies(uuid,uuid,uuid,date,jsonb,public.purchase_payment,jsonb,uuid,date,text,uuid,uuid)', array[
  [
    $old$  insert into public.supplies (id, brand_id, supply_type_id, name, unit)
  select added.id, buy_supplies.brand_id, added.supply_type_id, trim(added.name), added.unit
  from jsonb_to_recordset(buy_supplies.new_supplies) as added (
    id uuid, supply_type_id uuid, name text, unit public.supply_unit
  );

  perform from public.supplies
  where supplies.id in (
    select line.supply_id from jsonb_to_recordset(buy_supplies.lines) as line (supply_id uuid)
  )
  order by supplies.id
  for share;

  if exists (
    select from jsonb_to_recordset(buy_supplies.lines) as line (supply_id uuid)
    where not exists (
      select from public.supplies
      where supplies.id = line.supply_id and supplies.brand_id = buy_supplies.brand_id
    )
  ) then
    raise exception 'This supply belongs to another brand' using errcode = '42501';
  end if;$old$,
    $new$  perform private.add_new_supplies(buy_supplies.brand_id, buy_supplies.new_supplies, buy_supplies.lines);$new$
  ]
]);

select private.patch_function(price.target, array[
  ['and purchases.voided_at is null', 'and purchases.voided_at is null and lots.total_price is not null']
])
from (values
  ('private.last_fabric_price(uuid)'::regprocedure),
  ('private.last_supply_price(uuid)'::regprocedure)
) as price (target);

select private.patch_function(last_purchase.target, array[
  ['and purchases.voided_at is null', $$and purchases.voided_at is null and purchases.payment <> 'opening'$$]
])
from (values
  ('public.get_last_fabric_purchase(uuid,uuid)'::regprocedure),
  ('public.get_last_supply_purchase(uuid,uuid)'::regprocedure)
) as last_purchase (target);

select private.patch_function(listed.oid, array[
  [
    'max(lots.purchased_on) filter (where lots.voided_at is null)',
    'max(lots.purchased_on) filter (where lots.voided_at is null and not lots.is_opening)'
  ]
])
from pg_proc as listed where listed.oid::regproc = 'public.list_fabrics'::regproc;

select private.patch_function(listed.oid, array[
  [
    'where lots.supply_id = page.id and lots.voided_at is null',
    'where lots.supply_id = page.id and lots.voided_at is null and not lots.is_opening'
  ]
])
from pg_proc as listed where listed.oid::regproc = 'public.list_supplies'::regproc;

select private.patch_function(lines.target, array[
  [$$'unit', fabrics.unit,$$, $$'unit', fabrics.unit,
      'is_unpriced', lots.total_price is null,$$]
])
from (values
  ('private.fabric_purchase_lines(uuid,boolean)'::regprocedure),
  ('private.fabric_usage_lines(uuid,boolean)'::regprocedure)
) as lines (target);
select private.patch_function('private.supply_purchase_lines(uuid,boolean)', array[
  [$$'unit', supplies.unit,$$, $$'unit', supplies.unit,
      'is_unpriced', lots.total_price is null,$$]
]);
select private.patch_function('private.supply_usage_sources(uuid,boolean)', array[
  [$$'quantity', taken.quantity,$$, $$'quantity', taken.quantity,
      'is_unpriced', lots.total_price is null,$$]
]);

select private.patch_function(listed.oid, array[
  ['page_size integer DEFAULT 30)', 'page_size integer DEFAULT 30, only_unpriced boolean DEFAULT false)'],
  ['voided_at timestamp with time zone)', 'voided_at timestamp with time zone, is_unpriced boolean)'],
  ['purchases.supplier_id,', 'suppliers.id as supplier_id,'],
  [$$      purchases.voided_at
    from public.fabric_lots as lots$$, $$      purchases.voided_at,
      lots.total_price is null as is_unpriced
    from public.fabric_lots as lots$$],
  [$$    join public.suppliers on suppliers.id = purchases.supplier_id
    join public.fabrics on fabrics.id = lots.fabric_id$$, $$    join public.fabrics on fabrics.id = lots.fabric_id
    join public.suppliers on suppliers.id = coalesce(purchases.supplier_id, fabrics.supplier_id)$$],
  [$$    sorted.voided_at
  from sorted$$, $$    sorted.voided_at,
    sorted.is_unpriced
  from sorted$$],
  [
    'and (purchased_from is null or',
    'and (not only_unpriced or sorted.is_unpriced)
    and (purchased_from is null or'
  ]
], returns_more => true)
from pg_proc as listed where listed.oid::regproc = 'public.list_fabric_lots'::regproc;

select private.patch_function(listed.oid, array[
  ['page_size integer DEFAULT 30)', 'page_size integer DEFAULT 30, only_unpriced boolean DEFAULT false)'],
  ['voided_at timestamp with time zone)', 'voided_at timestamp with time zone, is_unpriced boolean)'],
  [$$      purchases.voided_at
    from public.supply_lots as lots$$, $$      purchases.voided_at,
      lots.total_price is null as is_unpriced
    from public.supply_lots as lots$$],
  ['join public.suppliers on suppliers.id = purchases.supplier_id', 'left join public.suppliers on suppliers.id = purchases.supplier_id'],
  [$$    sorted.voided_at
  from sorted$$, $$    sorted.voided_at,
    sorted.is_unpriced
  from sorted$$],
  [
    'and (cardinality(only_payments) = 0 or sorted.payment = any (only_payments))',
    $$and case
      when cardinality(only_payments) = 0 then sorted.payment <> 'opening' or only_supply_id is not null or only_unpriced
      else sorted.payment = any (only_payments)
    end
    and (not only_unpriced or sorted.is_unpriced)$$
  ]
], returns_more => true)
from pg_proc as listed where listed.oid::regproc = 'public.list_supply_purchases'::regproc;

select private.patch_function('public.get_purchase(uuid)', array[
  ['own_void_until timestamp with time zone, lines jsonb)', 'own_void_until timestamp with time zone, can_price boolean, lines jsonb)'],
  [$$    case purchase.kind
      when 'fabric' then private.fabric_purchase_lines$$, $$    purchase.payment = 'opening' and purchase.voided_at is null
      and purchase.brand_id in (select private.brand_ids_with_role(private.opening_roles(purchase.kind))),
    case purchase.kind
      when 'fabric' then private.fabric_purchase_lines$$]
], returns_more => true);

select private.patch_function('public.void_purchase(uuid,text)', array[
  [$$  perform private.require_purchase_reader(purchase);
$$, $$  perform private.require_purchase_reader(purchase);
  if purchase.payment = 'opening' then
    perform private.require_brand(purchase.brand_id, private.opening_roles(purchase.kind));
  end if;
$$]
]);

grant execute on function
  public.record_opening_fabrics(uuid, uuid, date, jsonb, jsonb, text, uuid, uuid),
  public.record_opening_supplies(uuid, uuid, date, jsonb, jsonb, text, uuid, uuid),
  public.save_opening_prices(uuid, jsonb, uuid, uuid),
  public.list_opening_materials(
    uuid, public.purchase_kind, text, public.purchase_status[], boolean, date, date, public.purchase_sort, uuid, integer
  ),
  public.get_fabric_capital(uuid, uuid),
  public.list_fabric_lots(
    uuid, text, uuid[], public.purchase_payment[], public.stock_level[], public.purchase_status[], date, date, uuid,
    public.purchase_sort, uuid, integer, boolean
  ),
  public.list_supply_purchases(
    uuid, text, uuid[], public.purchase_payment[], public.purchase_status[], date, date, uuid,
    public.purchase_sort, uuid, integer, boolean
  ),
  public.get_purchase(uuid)
to authenticated;
