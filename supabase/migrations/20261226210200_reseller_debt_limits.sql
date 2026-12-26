alter table public.resellers add column debt_limit bigint check (debt_limit >= 0);

alter table public.sales_orders
  add column allowed_total bigint,
  add column allowed_at timestamptz,
  add column allowed_by uuid references public.staff (id),
  add check (num_nonnulls(allowed_total, allowed_at) in (0, 2));

create index sales_orders_allowed_by_idx on public.sales_orders (allowed_by);

create function public.set_reseller_debt_limit(reseller_id uuid, debt_limit bigint default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  reseller public.resellers;
begin
  select * into reseller from public.resellers
  where resellers.id = set_reseller_debt_limit.reseller_id
  for no key update;
  perform private.require_manager(reseller.brand_id);
  update public.resellers as current_reseller set debt_limit = set_reseller_debt_limit.debt_limit
  where current_reseller.id = reseller.id;
end
$$;

create function private.reseller_debt(reseller_id uuid, other_than uuid default null) returns bigint
language sql stable set search_path = ''
as $$
  select coalesce(sum(totals.total_price - totals.paid), 0)::bigint
  from private.sales_order_totals as totals
  join public.sales_orders as orders on orders.id = totals.id
  where totals.reseller_id = reseller_debt.reseller_id
    and totals.voided_at is null
    and orders.sent_at is not null
    and totals.id is distinct from reseller_debt.other_than
$$;

create type private.order_debt as (debt_limit bigint, debt_if_sent bigint, is_over boolean);

create function private.order_debt(ordered public.sales_orders) returns private.order_debt
language sql stable set search_path = ''
as $$
  select
    resellers.debt_limit,
    debt.amount,
    totals.total_price > totals.paid
      and debt.amount > resellers.debt_limit
      and totals.total_price > coalesce(ordered.allowed_total, -1)
  from public.resellers
  join private.sales_order_totals as totals on totals.id = ordered.id
  cross join lateral (
    select private.reseller_debt(resellers.id, ordered.id) + totals.total_price - totals.paid as amount
  ) as debt
  where resellers.id = ordered.reseller_id
    and resellers.debt_limit is not null
    and ordered.sent_at is null
    and ordered.voided_at is null
$$;

create function private.count_over_limit_orders(brand_id uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer
  from public.sales_orders as orders
  cross join lateral private.order_debt(orders) as debt
  where orders.brand_id = count_over_limit_orders.brand_id
    and orders.brand_id in (select private.managed_brand_ids())
    and orders.sent_at is null
    and orders.voided_at is null
    and debt.is_over
$$;

create function private.stay_within_debt_limit() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  debt private.order_debt;
begin
  perform from public.resellers where resellers.id = old.reseller_id for no key update;
  debt := private.order_debt(old);
  if debt.is_over then
    raise exception 'This reseller would owe more than allowed' using errcode = 'OR010';
  end if;
  return new;
end
$$;

create trigger stay_within_debt_limit before update of sent_at on public.sales_orders
for each row when (old.sent_at is null and new.sent_at is not null)
execute function private.stay_within_debt_limit();

create function public.allow_over_debt_limit(sales_order_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.sales_orders := private.lock_sales_order(
    allow_over_debt_limit.sales_order_id, '{distribution}', '{new,packed}'
  );
begin
  perform private.require_manager(ordered.brand_id);
  update public.sales_orders as current_order set
    allowed_total = (
      select totals.total_price from private.sales_order_totals as totals where totals.id = ordered.id
    ),
    allowed_at = now(),
    allowed_by = private.current_staff_id()
  where current_order.id = ordered.id;
end
$$;

create function public.get_reseller_debt(reseller_id uuid) returns table (
  debt_limit bigint,
  unpaid bigint,
  debt bigint,
  credit bigint,
  can_change_limit boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  reseller public.resellers;
begin
  select * into reseller from public.resellers where resellers.id = get_reseller_debt.reseller_id;
  if reseller.id is null then
    return;
  end if;
  perform private.require_brand(reseller.brand_id, '{distribution,finance}');
  return query select
    reseller.debt_limit,
    (
      select coalesce(sum(totals.total_price - totals.paid), 0)::bigint
      from private.sales_order_totals as totals
      where totals.reseller_id = reseller.id and totals.voided_at is null and totals.total_price > totals.paid
    ),
    private.reseller_debt(reseller.id),
    private.reseller_credit(reseller.id),
    reseller.brand_id in (select private.managed_brand_ids());
end
$$;

drop function public.get_sales_order(uuid);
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
  payments jsonb,
  returned_quantity integer,
  returned_price bigint,
  can_return boolean,
  lines jsonb,
  returns jsonb,
  credit bigint,
  debt_limit bigint,
  debt_if_sent bigint,
  is_over_limit boolean,
  can_allow boolean,
  allowed_at timestamptz,
  allowed_by_name text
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
  has_returns boolean;
  debt private.order_debt;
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

  has_returns := totals.returned_quantity > 0;
  debt := private.order_debt(ordered);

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
    is_keeper and current_status = 'sent' and not has_returns and (may_void or take_back_until is not null),
    case when current_status = 'sent' and not has_returns then take_back_until end,
    is_keeper and current_status <> 'voided' and not has_returns and (may_void or own_until is not null),
    case when current_status <> 'voided' and not has_returns then own_until end,
    private.sold_goods(ordered.id, ordered.location_id),
    private.order_payments(ordered.id),
    totals.returned_quantity,
    totals.returned_price,
    is_keeper and current_status in ('sent', 'received') and totals.returned_quantity < totals.quantity,
    private.order_lines(ordered.id),
    private.order_returns_of(ordered.id),
    case
      when current_status <> 'voided' and totals.total_price > totals.paid
        then private.reseller_credit(ordered.reseller_id, ordered.id)
      else 0
    end,
    debt.debt_limit,
    debt.debt_if_sent,
    coalesce(debt.is_over, false),
    coalesce(debt.is_over, false) and ordered.brand_id in (select private.managed_brand_ids()),
    case when ordered.allowed_total is not null then ordered.allowed_at end,
    case when ordered.allowed_total is not null then private.staff_name(ordered.allowed_by) end;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.count_over_limit_orders(uuid) to authenticated;
grant execute on function
  public.set_reseller_debt_limit(uuid, bigint),
  public.allow_over_debt_limit(uuid),
  public.get_reseller_debt(uuid),
  public.get_sales_order(uuid)
to authenticated;
