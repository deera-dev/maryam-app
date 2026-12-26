insert into private.secret_columns (table_name, column_name, permission) values
  ('cash_entries', 'amount', 'view_cost'),
  ('cash_entries', 'fee', 'view_cost'),
  ('payable_payments', 'amount', 'view_cost'),
  ('payable_payment_items', 'amount', 'view_cost');

create view private.payable_balances with (security_invoker = true) as
  select
    payables.*,
    coalesce(settled.paid, 0)::bigint as paid,
    (case when payables.voided_at is null then payables.amount - coalesce(settled.paid, 0) else 0 end)::bigint as remaining
  from public.payables
  left join lateral (
    select sum(items.amount) as paid
    from public.payable_payment_items as items
    join public.payable_payments as payments on payments.id = items.payable_payment_id
    where items.payable_id = payables.id and payments.voided_at is null
  ) as settled on true;

grant select on private.payable_balances to authenticated;

create type public.payable_status as enum ('due_soon', 'late', 'not_due', 'paid', 'voided');
create type public.payable_sort as enum ('due', 'remaining', 'newest');

create function private.has_payable_status(
  debt private.payable_balances,
  statuses public.payable_status[]
) returns boolean
language sql stable set search_path = ''
as $$
  select case
    when (has_payable_status.debt).voided_at is not null then 'voided' = any (statuses)
    when (has_payable_status.debt).remaining = 0 then 'paid' = any (statuses)
    else ('late' = any (statuses) and (has_payable_status.debt).due_date < today.day)
      or ('not_due' = any (statuses) and (has_payable_status.debt).due_date >= today.day)
      or ('due_soon' = any (statuses) and (has_payable_status.debt).due_date <= today.day + 7)
  end
  from (select (now() at time zone 'Asia/Jakarta')::date as day) as today
$$;

grant execute on function private.has_payable_status(private.payable_balances, public.payable_status[]) to authenticated;

create function public.list_payables(
  brand_id uuid,
  search text default '',
  only_supplier_ids uuid[] default '{}',
  only_statuses public.payable_status[] default '{}',
  due_from date default null,
  due_until date default null,
  sort public.payable_sort default 'due',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  supplier_id uuid,
  supplier_name text,
  document_number text,
  purchase_id uuid,
  amount bigint,
  paid bigint,
  remaining bigint,
  incurred_on date,
  due_date date,
  voided_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      debts.*,
      suppliers.name as supplier_name,
      private.has_payable_status(
        debts,
        case
          when cardinality(only_statuses) > 0 then only_statuses
          when private.clean_text(list_payables.search) is null then '{late,not_due}'
          else '{late,not_due,paid}'
        end
      ) as is_asked,
      case when sort = 'remaining' then -debts.remaining else 0 end as number_key,
      case when sort = 'newest' then -extract(epoch from debts.created_at) else extract(epoch from debts.due_date) end as day_key
    from private.payable_balances as debts
    join public.suppliers on suppliers.id = debts.supplier_id
    where debts.brand_id = list_payables.brand_id
  )
  select
    sorted.id, sorted.supplier_id, sorted.supplier_name, sorted.document_number,
    case when sorted.source_type = 'purchase' then sorted.source_id end,
    sorted.amount, sorted.paid, sorted.remaining, sorted.incurred_on, sorted.due_date, sorted.voided_at
  from sorted
  where sorted.is_asked
    and concat_ws(' ', sorted.supplier_name, sorted.document_number) ilike private.search_pattern(list_payables.search)
    and (cardinality(only_supplier_ids) = 0 or sorted.supplier_id = any (only_supplier_ids))
    and (due_from is null or sorted.due_date >= due_from)
    and (due_until is null or sorted.due_date <= due_until)
    and (
      after_id is null
      or (sorted.number_key, sorted.day_key, sorted.id) > (
        select last_seen.number_key, last_seen.day_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.day_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

create function public.get_payable_totals(brand_id uuid) returns table (
  remaining bigint,
  late bigint,
  due_soon bigint
)
language sql stable security invoker set search_path = ''
as $$
  select
    coalesce(sum(debts.remaining), 0)::bigint,
    coalesce(sum(debts.remaining) filter (where private.has_payable_status(debts, '{late}')), 0)::bigint,
    coalesce(sum(debts.remaining) filter (where private.has_payable_status(debts, '{due_soon}')), 0)::bigint
  from private.payable_balances as debts
  where debts.brand_id = get_payable_totals.brand_id
$$;

create function public.record_payable_payment(
  brand_id uuid,
  supplier_id uuid,
  cash_account_id uuid,
  paid_on date,
  items jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  payment public.payable_payments;
  total bigint;
begin
  perform private.require_money(record_payable_payment.brand_id);
  perform private.require_past(record_payable_payment.paid_on);
  perform from public.payables
  where payables.id in (
    select given.payable_id from jsonb_to_recordset(record_payable_payment.items) as given (payable_id uuid)
  )
  order by payables.id
  for update;

  select sum(given.amount) into total
  from jsonb_to_recordset(record_payable_payment.items) as given (payable_id uuid, amount bigint);
  if total is null then
    raise exception 'Nothing was paid' using errcode = 'PP001';
  end if;
  if exists (
    select from jsonb_to_recordset(record_payable_payment.items) as given (payable_id uuid, amount bigint)
    left join private.payable_balances as debts
      on debts.id = given.payable_id
      and debts.brand_id = record_payable_payment.brand_id
      and debts.supplier_id = record_payable_payment.supplier_id
    where given.amount is null or given.amount < 1 or debts.id is null or given.amount > debts.remaining
  ) then
    raise exception 'A payment stays within what is left of the debt' using errcode = 'PP002';
  end if;

  insert into public.payable_payments (
    brand_id, supplier_id, cash_account_id, document_number, amount, paid_on, note
  )
  values (
    record_payable_payment.brand_id,
    record_payable_payment.supplier_id,
    record_payable_payment.cash_account_id,
    private.next_document_number(record_payable_payment.brand_id, 'payable_payment'),
    total,
    record_payable_payment.paid_on,
    private.clean_text(record_payable_payment.note)
  )
  returning * into payment;
  insert into public.payable_payment_items (brand_id, payable_payment_id, payable_id, amount)
  select payment.brand_id, payment.id, given.payable_id, given.amount
  from jsonb_to_recordset(record_payable_payment.items) as given (payable_id uuid, amount bigint);

  perform private.move_cash(
    payment.brand_id, payment.cash_account_id, -payment.amount, payment.paid_on, payment.document_number,
    'payable_payment', payment.id
  );
  perform private.finish_draft(record_payable_payment.draft_id, record_payable_payment.editing_key);
  return payment.id;
end
$$;

create function public.void_payable_payment(payable_payment_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  payment public.payable_payments;
  given_reason text;
begin
  select * into payment from public.payable_payments as payments
  where payments.id = void_payable_payment.payable_payment_id
  for update;
  perform private.require_money(payment.brand_id);
  if payment.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'WP005';
  end if;
  given_reason := private.require_void(
    payment.brand_id, payment.created_by, payment.created_at, void_payable_payment.reason
  );

  update public.payable_payments as current_payment set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_payment.id = payment.id;
  perform private.reverse_cash('payable_payment', payment.id);
end
$$;

create function public.get_payable_payment(payable_payment_id uuid) returns table (
  id uuid,
  document_number text,
  supplier_id uuid,
  supplier_name text,
  cash_account_name text,
  amount bigint,
  paid_on date,
  note text,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_void boolean,
  own_void_until timestamptz,
  items jsonb
)
language sql stable security definer set search_path = ''
as $$
  select
    payments.id,
    payments.document_number,
    payments.supplier_id,
    (select suppliers.name from public.suppliers where suppliers.id = payments.supplier_id),
    (select accounts.name from public.cash_accounts as accounts where accounts.id = payments.cash_account_id),
    payments.amount,
    payments.paid_on,
    payments.note,
    payments.created_at,
    private.staff_name(payments.created_by),
    payments.voided_at,
    private.staff_name(payments.voided_by),
    payments.void_reason,
    payments.voided_at is null and (
      private.own_void_until(payments.created_by, payments.created_at) is not null
      or private.holds_permission(payments.brand_id, 'void_transaction')
    ),
    case when payments.voided_at is null then private.own_void_until(payments.created_by, payments.created_at) end,
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', items.id,
          'document_number', debts.document_number,
          'purchase_id', case when debts.source_type = 'purchase' then debts.source_id end,
          'amount', items.amount,
          'remaining', debts.remaining
        )
        order by debts.due_date, debts.id
      )
      from public.payable_payment_items as items
      join private.payable_balances as debts on debts.id = items.payable_id
      where items.payable_payment_id = payments.id
    )
  from public.payable_payments as payments
  where payments.id = get_payable_payment.payable_payment_id
    and payments.brand_id in (select private.money_brand_ids())
$$;

create function public.get_purchase_debt(purchase_id uuid) returns table (
  id uuid,
  supplier_id uuid,
  amount bigint,
  paid bigint,
  remaining bigint,
  due_date date,
  payments jsonb
)
language sql stable security invoker set search_path = ''
as $$
  select
    debts.id,
    debts.supplier_id,
    debts.amount,
    debts.paid,
    debts.remaining,
    debts.due_date,
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', payments.id,
          'document_number', payments.document_number,
          'paid_on', payments.paid_on,
          'amount', items.amount
        )
        order by payments.paid_on, payments.created_at
      )
      from public.payable_payment_items as items
      join public.payable_payments as payments on payments.id = items.payable_payment_id
      where items.payable_id = debts.id and payments.voided_at is null
    ), '[]')
  from private.payable_balances as debts
  where debts.source_type = 'purchase' and debts.source_id = get_purchase_debt.purchase_id and debts.voided_at is null
$$;

create or replace function public.list_suppliers(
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
      select coalesce(sum(debts.remaining), 0)::bigint as debt
      from private.payable_balances as debts
      where debts.supplier_id = suppliers.id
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
  perform from public.payables
  where payables.source_type = 'purchase' and payables.source_id = purchase.id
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
  if exists (
    select from private.payable_balances as debts
    where debts.source_type = 'purchase' and debts.source_id = purchase.id and debts.paid > 0
  ) then
    raise exception 'A part of this debt was already paid' using errcode = 'PP003';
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

grant execute on function
  public.list_payables(uuid, text, uuid[], public.payable_status[], date, date, public.payable_sort, uuid, integer),
  public.get_payable_totals(uuid),
  public.record_payable_payment(uuid, uuid, uuid, date, jsonb, text, uuid, uuid),
  public.void_payable_payment(uuid, text),
  public.get_payable_payment(uuid),
  public.get_purchase_debt(uuid)
to authenticated;
