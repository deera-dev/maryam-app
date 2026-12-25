create table public.supply_usages (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  supply_id uuid not null,
  quantity numeric(12, 2) not null check (quantity > 0),
  used_on date not null,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (supply_id, brand_id) references public.supplies (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index supply_usages_brand_id_idx on public.supply_usages (brand_id);
create index supply_usages_product_model_id_idx on public.supply_usages (product_model_id, brand_id);
create index supply_usages_supply_id_idx on public.supply_usages (supply_id, brand_id);
create index supply_usages_created_by_idx on public.supply_usages (created_by);
create index supply_usages_voided_by_idx on public.supply_usages (voided_by);

create table public.supply_usage_lots (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  supply_usage_id uuid not null,
  supply_lot_id uuid not null,
  quantity numeric(12, 2) not null check (quantity > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (supply_usage_id, supply_lot_id),
  foreign key (supply_usage_id, brand_id) references public.supply_usages (id, brand_id),
  foreign key (supply_lot_id, brand_id) references public.supply_lots (id, brand_id)
);

create index supply_usage_lots_brand_id_idx on public.supply_usage_lots (brand_id);
create index supply_usage_lots_supply_usage_id_idx on public.supply_usage_lots (supply_usage_id, brand_id);
create index supply_usage_lots_supply_lot_id_idx on public.supply_usage_lots (supply_lot_id, brand_id);
create index supply_usage_lots_created_by_idx on public.supply_usage_lots (created_by);

alter table public.supply_usages enable row level security;
alter table public.supply_usage_lots enable row level security;

grant select on public.supply_usages, public.supply_usage_lots to authenticated;

create policy "managers and finance read supply usages of their brands" on public.supply_usages
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{finance}')));
create policy "managers and finance read supply usage lots of their brands" on public.supply_usage_lots
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{finance}')));

create trigger write_audit_log after insert or update or delete on public.supply_usages
for each row execute function private.write_audit_log('product_model_id');
create trigger write_audit_log after insert or update or delete on public.supply_usage_lots
for each row execute function private.write_audit_log('supply_usage_id');

insert into private.draft_forms (form_name, roles) values ('supply_usage', '{}');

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
    else 0 end as remaining,
    purchases.purchased_on,
    purchases.voided_at
  from public.supply_lots as lots
  join public.purchases on purchases.id = lots.purchase_id;

create function private.lock_supply_lots(supply_ids uuid[]) returns void
language plpgsql set search_path = ''
as $$
begin
  perform from public.purchases
  where purchases.id in (
    select lots.purchase_id from public.supply_lots as lots
    where lots.supply_id = any (lock_supply_lots.supply_ids)
  )
  order by purchases.id
  for share;

  perform from public.supply_lots as lots
  where lots.supply_id = any (lock_supply_lots.supply_ids)
  order by lots.id
  for no key update;
end
$$;

create function private.split_supply_usage(supply_id uuid, quantity numeric) returns table (
  lot_id uuid,
  quantity numeric
)
language sql stable set search_path = ''
as $$
  select stock.lot_id, least(stock.remaining, split_supply_usage.quantity - stock.taken_before)
  from (
    select
      supply_stock.lot_id,
      supply_stock.remaining,
      coalesce(sum(supply_stock.remaining) over (
        order by supply_stock.purchased_on, lots.created_at, lots.id
        rows between unbounded preceding and 1 preceding
      ), 0) as taken_before
    from private.supply_stock
    join public.supply_lots as lots on lots.id = supply_stock.lot_id
    where supply_stock.supply_id = split_supply_usage.supply_id and supply_stock.remaining > 0
  ) as stock
  where stock.taken_before < split_supply_usage.quantity
$$;

create function private.add_supply_usage(added public.supply_usages) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.supply_usages (id, brand_id, product_model_id, supply_id, quantity, used_on, note)
  values (
    added.id, added.brand_id, added.product_model_id, added.supply_id, added.quantity, added.used_on, added.note
  );

  insert into public.supply_usage_lots (brand_id, supply_usage_id, supply_lot_id, quantity)
  select added.brand_id, added.id, split.lot_id, split.quantity
  from private.split_supply_usage(added.supply_id, added.quantity) as split;

  if added.quantity is distinct from (
    select sum(taken.quantity) from public.supply_usage_lots as taken where taken.supply_usage_id = added.id
  ) then
    raise exception 'There is not enough of this supply left' using errcode = 'SP002';
  end if;
end
$$;

create function public.record_supply_usages(
  brand_id uuid,
  product_model_id uuid,
  used_on date,
  usages jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models;
  added public.supply_usages;
begin
  perform private.require_brand(record_supply_usages.brand_id, '{}');

  select * into model from public.product_models
  where product_models.id = record_supply_usages.product_model_id
    and product_models.brand_id = record_supply_usages.brand_id
  for share;
  if model.id is null then
    raise exception 'This model belongs to another brand' using errcode = '42501';
  end if;
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;
  if record_supply_usages.used_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A usage cannot be in the future' using errcode = 'SP003';
  end if;
  if jsonb_array_length(record_supply_usages.usages) = 0 then
    raise exception 'A usage needs supplies' using errcode = 'SP002';
  end if;

  perform private.lock_supply_lots(array(
    select entered.supply_id from jsonb_to_recordset(record_supply_usages.usages) as entered (supply_id uuid)
  ));

  for added in
    select * from jsonb_populate_recordset(null::public.supply_usages, record_supply_usages.usages)
  loop
    added.brand_id := model.brand_id;
    added.product_model_id := model.id;
    added.used_on := record_supply_usages.used_on;
    added.note := private.clean_text(record_supply_usages.note);
    perform private.add_supply_usage(added);
  end loop;

  perform private.finish_draft(record_supply_usages.draft_id, record_supply_usages.editing_key);
end
$$;

create function public.void_supply_usage(supply_usage_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  usage public.supply_usages;
  given_reason text;
begin
  select * into usage from public.supply_usages
  where supply_usages.id = void_supply_usage.supply_usage_id
  for update;

  perform private.require_brand(usage.brand_id, '{finance}');
  if usage.voided_at is not null then
    raise exception 'This usage was already voided' using errcode = 'SP004';
  end if;

  given_reason := private.require_void(usage.brand_id, usage.created_by, usage.created_at, void_supply_usage.reason);

  update public.supply_usages as current_usage set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_usage.id = usage.id;
end
$$;

create function private.is_purchase_used(purchase_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.fabric_lots as lots
    join private.fabric_stock as stock on stock.lot_id = lots.id
    where lots.purchase_id = is_purchase_used.purchase_id and stock.remaining < stock.quantity
  ) or exists (
    select from public.supply_lots as lots
    join private.supply_stock as stock on stock.lot_id = lots.id
    where lots.purchase_id = is_purchase_used.purchase_id and stock.remaining < stock.quantity
  )
$$;

create or replace function public.void_purchase(purchase_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  purchase public.purchases;
  given_reason text;
begin
  select * into purchase from public.purchases
  where purchases.id = void_purchase.purchase_id
  for update;

  perform private.require_purchase_reader(purchase);
  if purchase.voided_at is not null then
    raise exception 'This purchase was already voided' using errcode = 'PC002';
  end if;
  given_reason := private.require_void(
    purchase.brand_id, purchase.created_by, purchase.created_at, void_purchase.reason
  );
  if private.is_purchase_used(purchase.id) then
    raise exception 'A part of this purchase was already used' using errcode = 'PC004';
  end if;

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

create or replace view private.product_model_costs as
  select
    models.id as product_model_id,
    models.brand_id,
    coalesce(cut.pieces, 0) as pieces,
    coalesce(fabric.cost, 0) as fabric_cost,
    round((coalesce(fabric.cost, 0) + coalesce(supply.cost, 0))::numeric / nullif(cut.pieces, 0))::bigint as unit_cost,
    coalesce(supply.cost, 0) as supply_cost
  from public.product_models as models
  left join lateral (
    select sum(results.quantity)::integer as pieces
    from public.cutting_results as results
    where results.product_model_id = models.id
  ) as cut on true
  left join lateral (
    select sum(round(usages.quantity * lots.unit_price))::bigint as cost
    from public.fabric_usages as usages
    join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
    where usages.product_model_id = models.id
  ) as fabric on true
  left join lateral (
    select sum(round(taken.quantity * lots.total_price / lots.quantity))::bigint as cost
    from public.supply_usages as usages
    join public.supply_usage_lots as taken on taken.supply_usage_id = usages.id
    join public.supply_lots as lots on lots.id = taken.supply_lot_id
    where usages.product_model_id = models.id and usages.voided_at is null
  ) as supply on true;

create function public.get_product_model_cost(product_model_id uuid) returns table (
  pieces integer,
  fabric_cost bigint,
  supply_cost bigint,
  total_cost bigint,
  unit_cost bigint
)
language sql stable security definer set search_path = ''
as $$
  select
    costs.pieces,
    costs.fabric_cost,
    costs.supply_cost,
    costs.fabric_cost + costs.supply_cost,
    costs.unit_cost
  from private.product_model_costs as costs
  where costs.product_model_id = get_product_model_cost.product_model_id
    and private.holds_permission(costs.brand_id, 'view_cost')
$$;

create function private.supply_usage_sources(supply_usage_id uuid, shows_cost boolean) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'purchase_id', lots.purchase_id,
      'document_number', purchases.document_number,
      'quantity', taken.quantity,
      'total_price', case when shows_cost then round(taken.quantity * lots.total_price / lots.quantity) end
    )
    order by purchases.purchased_on, purchases.document_number
  ), '[]')
  from public.supply_usage_lots as taken
  join public.supply_lots as lots on lots.id = taken.supply_lot_id
  join public.purchases on purchases.id = lots.purchase_id
  where taken.supply_usage_id = supply_usage_sources.supply_usage_id
$$;

create function public.list_supply_usages(
  brand_id uuid,
  only_product_model_id uuid default null,
  only_supply_id uuid default null,
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  product_model_id uuid,
  model_code text,
  supply_id uuid,
  supply_name text,
  unit public.supply_unit,
  quantity numeric,
  used_on date,
  note text,
  created_by_name text,
  can_void boolean,
  own_void_until timestamptz,
  sources jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  shows_cost boolean := private.holds_permission(list_supply_usages.brand_id, 'view_cost');
  voids_all boolean := private.holds_permission(list_supply_usages.brand_id, 'void_transaction');
begin
  perform private.require_brand(list_supply_usages.brand_id, '{finance}');

  return query
  with shown as (
    select usages.*, models.code as model_code, models.voided_at is null as is_kept
    from public.supply_usages as usages
    join public.product_models as models on models.id = usages.product_model_id
    where usages.brand_id = list_supply_usages.brand_id
      and usages.voided_at is null
      and (only_product_model_id is null or usages.product_model_id = only_product_model_id)
      and (only_supply_id is null or usages.supply_id = only_supply_id)
      and (models.voided_at is null or only_product_model_id is not null)
  )
  select
    shown.id,
    shown.product_model_id,
    shown.model_code,
    shown.supply_id,
    supplies.name,
    supplies.unit,
    shown.quantity,
    shown.used_on,
    shown.note,
    private.staff_name(shown.created_by),
    shown.is_kept and (voids_all or private.own_void_until(shown.created_by, shown.created_at) is not null),
    case when shown.is_kept then private.own_void_until(shown.created_by, shown.created_at) end,
    private.supply_usage_sources(shown.id, shows_cost)
  from shown
  join public.supplies on supplies.id = shown.supply_id
  where after_id is null
    or (shown.used_on, shown.created_at, shown.id) < (
      select last_seen.used_on, last_seen.created_at, last_seen.id
      from public.supply_usages as last_seen where last_seen.id = after_id
    )
  order by shown.used_on desc, shown.created_at desc, shown.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.record_supply_usages(uuid, uuid, date, jsonb, text, uuid, uuid),
  public.void_supply_usage(uuid, text),
  public.get_product_model_cost(uuid),
  public.list_supply_usages(uuid, uuid, uuid, uuid, integer)
to authenticated;
