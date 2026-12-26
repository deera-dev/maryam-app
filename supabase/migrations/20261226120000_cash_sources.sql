create or replace function private.can_open_draft(brand_id uuid, form_name text, record_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from private.draft_forms as forms
    where forms.form_name = can_open_draft.form_name
      and (
        forms.permission is null
        or coalesce(private.holds_permission(can_open_draft.brand_id, forms.permission), false)
      )
      and case
        when forms.is_personal then
          can_open_draft.record_id is not distinct from (select private.current_staff_id())
          and can_open_draft.brand_id in (select private.accessible_brand_ids())
        when forms.only_money_roles then can_open_draft.brand_id in (select private.money_brand_ids())
        else
          can_open_draft.brand_id in (select private.managed_brand_ids())
          or exists (
            select from public.staff_brand_roles as roles
            where roles.staff_id = (select private.current_staff_id())
              and roles.brand_id = can_open_draft.brand_id
              and roles.role = any (forms.roles)
          )
      end
  )
$$;

create function private.hidden_money_sources(brand_id uuid) returns public.money_source[]
language sql stable set search_path = ''
as $$
  select (case
    when hidden_money_sources.brand_id in (select private.salary_brand_ids()) then '{}'
    else '{salary_payment,staff_cash_advance}'
  end)::public.money_source[]
$$;

create or replace view private.cash_source_names with (security_invoker = true) as
  select 'purchase'::public.money_source as source_type, purchases.id as source_id, purchases.id as record_id, suppliers.name
  from public.purchases
  join public.suppliers on suppliers.id = purchases.supplier_id
  union all
  select 'cash_advance', movements.id, movements.worker_id, concat_ws(' · ', workers.code, workers.name)
  from public.cash_advance_movements as movements
  join public.workers on workers.id = movements.worker_id
  union all
  select 'wage_payment', payments.id, payments.id, concat_ws(' · ', workers.code, workers.name)
  from public.wage_payments as payments
  join public.workers on workers.id = payments.worker_id
  union all
  select 'cash_entry', entries.id, entries.id, entries.note from public.cash_entries as entries
  union all
  select 'payable_payment', payments.id, payments.id, concat_ws(' · ', suppliers.name, payments.note)
  from public.payable_payments as payments
  join public.suppliers on suppliers.id = payments.supplier_id
  union all
  select 'salary_payment', payments.id, payments.id, coalesce(staff.full_name, staff.username)
  from public.salary_payments as payments
  join public.staff_salaries as salaries on salaries.id = payments.staff_salary_id
  join public.staff on staff.id = salaries.staff_id
  union all
  select 'staff_cash_advance', movements.id, salaries.staff_id, coalesce(staff.full_name, staff.username)
  from public.cash_advance_movements as movements
  join public.staff_salaries as salaries on salaries.id = movements.staff_salary_id
  join public.staff on staff.id = salaries.staff_id
  union all
  select 'sales_order', payments.id, orders.id, concat_ws(' · ', orders.document_number, orders.customer_name)
  from public.sales_order_payments as payments
  join public.sales_orders as orders on orders.id = payments.sales_order_id;

create or replace function public.list_cash_movements(
  brand_id uuid,
  search text default '',
  only_account_ids uuid[] default '{}',
  only_kinds public.cash_category_kind[] default '{}',
  only_category_ids uuid[] default '{}',
  occurred_from date default null,
  occurred_until date default null,
  sort public.amount_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  occurred_on date,
  amount bigint,
  balance bigint,
  kind public.cash_category_kind,
  category_name text,
  cash_account_id uuid,
  cash_account_name text,
  other_account_name text,
  document_number text,
  description text,
  source_type public.money_source,
  record_id uuid,
  is_reversal boolean,
  is_reversed boolean,
  recorded_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  hidden_sources public.money_source[] := private.hidden_money_sources(list_cash_movements.brand_id);
begin
  perform private.require_money(list_cash_movements.brand_id);

  return query
  with ledger as (
    select
      movements.*,
      sum(movements.amount) over (
        partition by movements.cash_account_id
        order by movements.occurred_on, movements.created_at, movements.id
      )::bigint as balance
    from public.cash_movements as movements
    where movements.brand_id = list_cash_movements.brand_id
      and (cardinality(only_account_ids) = 0 or movements.cash_account_id = any (only_account_ids))
  ), sorted as (
    select
      ledger.*,
      private.cash_flow(categories.kind, ledger.amount, ledger.reversed_movement_id) as kind,
      categories.name as category_name,
      accounts.name as cash_account_name,
      other_accounts.name as other_account_name,
      sources.name as description,
      coalesce(sources.record_id, ledger.source_id) as record_id,
      case when sort = 'amount' then -abs(ledger.amount) else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from ledger.occurred_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from ledger.created_at) as time_key
    from ledger
    join public.cash_categories as categories on categories.id = ledger.cash_category_id
    join public.cash_accounts as accounts on accounts.id = ledger.cash_account_id
    left join private.cash_source_names as sources
      on sources.source_type = ledger.source_type and sources.source_id = ledger.source_id
    left join public.cash_entries as transfers
      on transfers.id = ledger.source_id and transfers.kind = 'transfer' and categories.kind = 'internal'
    left join public.cash_accounts as other_accounts
      on other_accounts.id = case
        when transfers.cash_account_id = ledger.cash_account_id then transfers.to_account_id
        else transfers.cash_account_id
      end
  )
  select
    sorted.id,
    sorted.occurred_on,
    sorted.amount,
    sorted.balance,
    sorted.kind,
    sorted.category_name,
    sorted.cash_account_id,
    sorted.cash_account_name,
    sorted.other_account_name,
    sorted.document_number,
    nullif(sorted.description, ''),
    sorted.source_type,
    sorted.record_id,
    sorted.reversed_movement_id is not null,
    exists (select from public.cash_movements as reversals where reversals.reversed_movement_id = sorted.id),
    private.staff_name(sorted.created_by)
  from sorted
  where sorted.source_type <> all (hidden_sources)
    and concat_ws(' ', sorted.document_number, sorted.description, sorted.category_name, sorted.cash_account_name)
      ilike private.search_pattern(list_cash_movements.search)
    and (cardinality(only_kinds) = 0 or sorted.kind = any (only_kinds))
    and (cardinality(only_category_ids) = 0 or sorted.cash_category_id = any (only_category_ids))
    and (occurred_from is null or sorted.occurred_on >= occurred_from)
    and (occurred_until is null or sorted.occurred_on <= occurred_until)
    and (
      after_id is null
      or (sorted.number_key, sorted.day_key, sorted.time_key, sorted.id) > (
        select last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create or replace function public.get_cash_by_category(
  brand_id uuid,
  from_day date,
  until_day date,
  only_account_id uuid default null
) returns table (
  cash_category_id uuid,
  name text,
  is_business_expense boolean,
  money_in bigint,
  money_out bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_money(get_cash_by_category.brand_id);
  return query
  select
    categories.id,
    categories.name,
    categories.is_business_expense,
    coalesce(sum(movements.amount) filter (where movements.flow = 'money_in'), 0)::bigint,
    coalesce(sum(movements.amount) filter (where movements.flow = 'money_out'), 0)::bigint
  from private.cash_flows as movements
  join public.cash_categories as categories on categories.id = movements.cash_category_id
  where movements.brand_id = get_cash_by_category.brand_id
    and movements.occurred_on between from_day and until_day
    and movements.flow <> 'internal'
    and movements.source_type <> all (private.hidden_money_sources(get_cash_by_category.brand_id))
    and (only_account_id is null or movements.cash_account_id = only_account_id)
  group by categories.id
  order by abs(sum(movements.amount)) desc, categories.name;
end
$$;

revoke execute on function private.hidden_money_sources(uuid) from public, anon, authenticated;
