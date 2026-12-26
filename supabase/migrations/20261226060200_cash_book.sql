alter table public.cash_movements alter column created_at set default clock_timestamp();

create function private.require_money(brand_id uuid) returns void
language plpgsql stable set search_path = ''
as $$
begin
  if require_money.brand_id is null or require_money.brand_id not in (select private.money_brand_ids()) then
    raise exception 'The money of this brand is closed' using errcode = '42501';
  end if;
end
$$;

create function private.keyed_cash_category(brand_id uuid, source_key text) returns uuid
language sql stable set search_path = ''
as $$
  select categories.id from public.cash_categories as categories
  where categories.brand_id = keyed_cash_category.brand_id
    and categories.source_key = keyed_cash_category.source_key
$$;

create function private.cash_flow(
  category_kind public.cash_category_kind,
  amount bigint,
  reversed_movement_id uuid
) returns public.cash_category_kind
language sql immutable set search_path = ''
as $$
  select (case
    when cash_flow.category_kind = 'internal' then 'internal'
    when (cash_flow.amount > 0) = (cash_flow.reversed_movement_id is null) then 'money_in'
    else 'money_out'
  end)::public.cash_category_kind
$$;

create function private.move_entry_cash(
  entry public.cash_entries,
  cash_account_id uuid,
  amount bigint,
  cash_category_id uuid
) returns void
language plpgsql set search_path = ''
as $$
begin
  if not exists (
    select from public.cash_accounts as accounts
    where accounts.id = move_entry_cash.cash_account_id
      and accounts.brand_id = (move_entry_cash.entry).brand_id
      and accounts.archived_at is null
  ) then
    raise exception 'This cash account is not in use' using errcode = '42501';
  end if;
  insert into public.cash_movements (
    brand_id, cash_account_id, cash_category_id, amount, occurred_on, document_number, source_type, source_id
  )
  values (
    (move_entry_cash.entry).brand_id,
    move_entry_cash.cash_account_id,
    move_entry_cash.cash_category_id,
    move_entry_cash.amount,
    (move_entry_cash.entry).occurred_on,
    (move_entry_cash.entry).document_number,
    'cash_entry',
    (move_entry_cash.entry).id
  );
end
$$;

create function public.record_cash_entry(
  brand_id uuid,
  kind public.cash_category_kind,
  cash_account_id uuid,
  cash_category_id uuid,
  amount bigint,
  occurred_on date,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  entry public.cash_entries;
begin
  perform private.require_money(record_cash_entry.brand_id);
  perform private.require_past(record_cash_entry.occurred_on);
  if not exists (
    select from public.cash_categories as categories
    where categories.id = record_cash_entry.cash_category_id
      and categories.brand_id = record_cash_entry.brand_id
      and categories.kind = record_cash_entry.kind
      and categories.kind <> 'internal'
      and not categories.is_automatic
      and categories.archived_at is null
  ) then
    raise exception 'This category cannot be chosen' using errcode = 'CE001';
  end if;

  insert into public.cash_entries (
    brand_id, kind, document_number, cash_account_id, cash_category_id, amount, occurred_on, note
  )
  values (
    record_cash_entry.brand_id,
    record_cash_entry.kind::text::public.cash_entry_kind,
    private.next_document_number(record_cash_entry.brand_id, 'cash_entry'),
    record_cash_entry.cash_account_id,
    record_cash_entry.cash_category_id,
    record_cash_entry.amount,
    record_cash_entry.occurred_on,
    private.clean_text(record_cash_entry.note)
  )
  returning * into entry;

  perform private.move_entry_cash(
    entry,
    entry.cash_account_id,
    case when entry.kind = 'money_in' then entry.amount else -entry.amount end,
    entry.cash_category_id
  );
  perform private.finish_draft(record_cash_entry.draft_id, record_cash_entry.editing_key);
  return entry.id;
end
$$;

create function public.record_cash_transfer(
  brand_id uuid,
  from_account_id uuid,
  to_account_id uuid,
  amount bigint,
  fee bigint,
  occurred_on date,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  entry public.cash_entries;
  transfer_category uuid := private.keyed_cash_category(record_cash_transfer.brand_id, 'transfer');
begin
  perform private.require_money(record_cash_transfer.brand_id);
  perform private.require_past(record_cash_transfer.occurred_on);
  if record_cash_transfer.from_account_id = record_cash_transfer.to_account_id then
    raise exception 'Money moves between two accounts' using errcode = 'CE002';
  end if;

  insert into public.cash_entries (
    brand_id, kind, document_number, cash_account_id, to_account_id, amount, fee, occurred_on, note
  )
  values (
    record_cash_transfer.brand_id,
    'transfer',
    private.next_document_number(record_cash_transfer.brand_id, 'cash_entry'),
    record_cash_transfer.from_account_id,
    record_cash_transfer.to_account_id,
    record_cash_transfer.amount,
    coalesce(record_cash_transfer.fee, 0),
    record_cash_transfer.occurred_on,
    private.clean_text(record_cash_transfer.note)
  )
  returning * into entry;

  perform private.move_entry_cash(entry, entry.cash_account_id, -entry.amount, transfer_category);
  perform private.move_entry_cash(entry, entry.to_account_id, entry.amount, transfer_category);
  if entry.fee > 0 then
    perform private.move_entry_cash(
      entry, entry.cash_account_id, -entry.fee, private.keyed_cash_category(entry.brand_id, 'bank_fee')
    );
  end if;
  perform private.finish_draft(record_cash_transfer.draft_id, record_cash_transfer.editing_key);
  return entry.id;
end
$$;

create function public.record_opening_balances(
  brand_id uuid,
  occurred_on date,
  balances jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  balance record;
  entry public.cash_entries;
  saved integer := 0;
begin
  perform private.require_money(record_opening_balances.brand_id);
  perform private.require_past(record_opening_balances.occurred_on);

  for balance in
    select given.cash_account_id, given.amount
    from jsonb_to_recordset(record_opening_balances.balances) as given (cash_account_id uuid, amount bigint)
    where given.amount > 0
    order by given.cash_account_id
  loop
    if exists (
      select from public.cash_entries as entries
      where entries.cash_account_id = balance.cash_account_id
        and entries.kind = 'opening_balance'
        and entries.voided_at is null
    ) then
      raise exception 'This account already has an opening balance' using errcode = 'CE003';
    end if;
    insert into public.cash_entries (brand_id, kind, document_number, cash_account_id, amount, occurred_on)
    values (
      record_opening_balances.brand_id,
      'opening_balance',
      private.next_document_number(record_opening_balances.brand_id, 'cash_entry'),
      balance.cash_account_id,
      balance.amount,
      record_opening_balances.occurred_on
    )
    returning * into entry;
    perform private.move_entry_cash(
      entry, entry.cash_account_id, entry.amount, private.keyed_cash_category(entry.brand_id, 'opening_balance')
    );
    saved := saved + 1;
  end loop;

  if saved = 0 then
    raise exception 'Nothing was filled in' using errcode = 'CE004';
  end if;
  perform private.finish_draft(record_opening_balances.draft_id, record_opening_balances.editing_key);
  return saved;
end
$$;

create function public.void_cash_entry(cash_entry_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  entry public.cash_entries;
  given_reason text;
begin
  select * into entry from public.cash_entries as entries
  where entries.id = void_cash_entry.cash_entry_id
  for update;
  perform private.require_money(entry.brand_id);
  if entry.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'WP005';
  end if;
  given_reason := private.require_void(entry.brand_id, entry.created_by, entry.created_at, void_cash_entry.reason);

  update public.cash_entries as current_entry set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_entry.id = entry.id;
  perform private.reverse_cash('cash_entry', entry.id);
end
$$;

create function public.get_cash_entry(cash_entry_id uuid) returns table (
  id uuid,
  kind public.cash_entry_kind,
  document_number text,
  cash_account_id uuid,
  cash_account_name text,
  to_account_id uuid,
  to_account_name text,
  category_name text,
  amount bigint,
  fee bigint,
  occurred_on date,
  note text,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_void boolean,
  own_void_until timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select
    entries.id,
    entries.kind,
    entries.document_number,
    entries.cash_account_id,
    (select accounts.name from public.cash_accounts as accounts where accounts.id = entries.cash_account_id),
    entries.to_account_id,
    (select accounts.name from public.cash_accounts as accounts where accounts.id = entries.to_account_id),
    (select categories.name from public.cash_categories as categories where categories.id = entries.cash_category_id),
    entries.amount,
    entries.fee,
    entries.occurred_on,
    entries.note,
    entries.created_at,
    private.staff_name(entries.created_by),
    entries.voided_at,
    private.staff_name(entries.voided_by),
    entries.void_reason,
    entries.voided_at is null and (
      private.own_void_until(entries.created_by, entries.created_at) is not null
      or private.holds_permission(entries.brand_id, 'void_transaction')
    ),
    case when entries.voided_at is null then private.own_void_until(entries.created_by, entries.created_at) end
  from public.cash_entries as entries
  where entries.id = get_cash_entry.cash_entry_id
    and entries.brand_id in (select private.money_brand_ids())
$$;

create view private.cash_source_names with (security_invoker = true) as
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
  join public.suppliers on suppliers.id = payments.supplier_id;

create view private.cash_flows with (security_invoker = true) as
  select
    movements.*,
    categories.source_key,
    private.cash_flow(categories.kind, movements.amount, movements.reversed_movement_id) as flow
  from public.cash_movements as movements
  join public.cash_categories as categories on categories.id = movements.cash_category_id;

create function public.list_cash_movements(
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
  where concat_ws(' ', sorted.document_number, sorted.description, sorted.category_name, sorted.cash_account_name)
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

create function public.list_cash_transfers(
  brand_id uuid,
  search text default '',
  only_from_ids uuid[] default '{}',
  only_to_ids uuid[] default '{}',
  only_statuses public.purchase_status[] default '{}',
  occurred_from date default null,
  occurred_until date default null,
  sort public.amount_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  from_account_name text,
  to_account_name text,
  amount bigint,
  fee bigint,
  occurred_on date,
  note text,
  voided_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      entries.*,
      from_accounts.name as from_account_name,
      to_accounts.name as to_account_name,
      case when sort = 'amount' then -entries.amount else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from entries.occurred_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from entries.created_at) as time_key
    from public.cash_entries as entries
    join public.cash_accounts as from_accounts on from_accounts.id = entries.cash_account_id
    join public.cash_accounts as to_accounts on to_accounts.id = entries.to_account_id
    where entries.brand_id = list_cash_transfers.brand_id and entries.kind = 'transfer'
  )
  select
    sorted.id, sorted.document_number, sorted.from_account_name, sorted.to_account_name, sorted.amount, sorted.fee,
    sorted.occurred_on, sorted.note, sorted.voided_at
  from sorted
  where concat_ws(' ', sorted.document_number, sorted.note, sorted.from_account_name, sorted.to_account_name)
      ilike private.search_pattern(list_cash_transfers.search)
    and (cardinality(only_from_ids) = 0 or sorted.cash_account_id = any (only_from_ids))
    and (cardinality(only_to_ids) = 0 or sorted.to_account_id = any (only_to_ids))
    and case
      when cardinality(only_statuses) = 0 then sorted.voided_at is null
      else (case when sorted.voided_at is null then 'kept' else 'voided' end)::public.purchase_status = any (only_statuses)
    end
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
  limit least(greatest(page_size, 1), 100)
$$;

create function public.get_cash_balances(brand_id uuid, from_day date, until_day date) returns table (
  cash_account_id uuid,
  name text,
  kind public.cash_account_kind,
  archived_at timestamptz,
  has_opening_balance boolean,
  opening bigint,
  money_in bigint,
  money_out bigint,
  moved bigint,
  opened bigint,
  closing bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_money(get_cash_balances.brand_id);
  return query
  select
    accounts.id,
    accounts.name,
    accounts.kind,
    accounts.archived_at,
    exists (
      select from public.cash_entries as entries
      where entries.cash_account_id = accounts.id and entries.kind = 'opening_balance' and entries.voided_at is null
    ),
    totals.opening,
    totals.money_in,
    totals.money_out,
    totals.moved,
    totals.opened,
    totals.opening + totals.money_in + totals.money_out + totals.moved + totals.opened
  from public.cash_accounts as accounts
  cross join lateral (
    select
      coalesce(sum(movements.amount) filter (where movements.occurred_on < from_day), 0)::bigint as opening,
      coalesce(sum(movements.amount) filter (where movements.occurred_on >= from_day and movements.flow = 'money_in'), 0)::bigint
        as money_in,
      coalesce(sum(movements.amount) filter (where movements.occurred_on >= from_day and movements.flow = 'money_out'), 0)::bigint
        as money_out,
      coalesce(sum(movements.amount) filter (
        where movements.occurred_on >= from_day and movements.flow = 'internal' and movements.source_key <> 'opening_balance'
      ), 0)::bigint as moved,
      coalesce(sum(movements.amount) filter (
        where movements.occurred_on >= from_day and movements.flow = 'internal' and movements.source_key = 'opening_balance'
      ), 0)::bigint as opened
    from private.cash_flows as movements
    where movements.cash_account_id = accounts.id and movements.occurred_on <= until_day
  ) as totals
  where accounts.brand_id = get_cash_balances.brand_id
    and (accounts.archived_at is null or totals.opening <> 0 or totals.money_in <> 0 or totals.money_out <> 0
      or totals.moved <> 0 or totals.opened <> 0)
  order by accounts.archived_at is not null, accounts.kind, lower(accounts.name), accounts.id;
end
$$;

create function public.get_cash_by_category(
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
    and (only_account_id is null or movements.cash_account_id = only_account_id)
  group by categories.id
  order by abs(sum(movements.amount)) desc, categories.name;
end
$$;

create function public.get_cash_days(
  brand_id uuid,
  from_day date,
  until_day date,
  only_account_id uuid default null
) returns table (
  day date,
  money_in bigint,
  money_out bigint,
  closing bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_money(get_cash_days.brand_id);
  return query
  with days as (
    select
      movements.occurred_on as day,
      coalesce(sum(movements.amount) filter (where movements.flow = 'money_in'), 0)::bigint as money_in,
      coalesce(sum(movements.amount) filter (where movements.flow = 'money_out'), 0)::bigint as money_out,
      sum(sum(movements.amount)) over (order by movements.occurred_on)::bigint as closing
    from private.cash_flows as movements
    where movements.brand_id = get_cash_days.brand_id
      and movements.occurred_on <= until_day
      and (only_account_id is null or movements.cash_account_id = only_account_id)
    group by movements.occurred_on
  )
  select days.day, days.money_in, days.money_out, days.closing
  from days where days.day >= from_day
  order by days.day desc;
end
$$;

alter table private.draft_forms add column only_money_roles boolean not null default false;
update private.draft_forms set only_money_roles = true
where form_name in ('cash_category', 'cash_entry', 'cash_transfer', 'opening_balances', 'payable_payment');

create or replace function private.can_open_draft(brand_id uuid, form_name text, record_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from private.draft_forms as forms
    where forms.form_name = can_open_draft.form_name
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

create type public.cash_category_sort as enum ('name', 'newest');

create function public.save_cash_category(
  cash_category_id uuid,
  brand_id uuid,
  name text,
  kind public.cash_category_kind,
  is_business_expense boolean,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.cash_categories as current_category (id, brand_id, name, kind, is_business_expense)
  values (
    save_cash_category.cash_category_id,
    save_cash_category.brand_id,
    trim(save_cash_category.name),
    save_cash_category.kind,
    save_cash_category.is_business_expense and save_cash_category.kind = 'money_out'
  )
  on conflict (id) do update
  set
    name = excluded.name,
    is_business_expense = case
      when current_category.is_automatic then current_category.is_business_expense
      else excluded.is_business_expense and current_category.kind = 'money_out'
    end;
  perform private.finish_draft(save_cash_category.draft_id, save_cash_category.editing_key);
end
$$;

create function public.set_cash_category_archived(cash_category_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.cash_categories as current_category
  set archived_at = case when archived then coalesce(current_category.archived_at, now()) end
  where current_category.id = set_cash_category_archived.cash_category_id and current_category.source_key is null;
  perform private.require_change(found);
end
$$;

create function public.list_cash_categories(
  brand_id uuid,
  search text default '',
  only_kinds public.cash_category_kind[] default '{}',
  only_business_expenses boolean default false,
  only_statuses public.master_status[] default '{}',
  sort public.cash_category_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  kind public.cash_category_kind,
  is_business_expense boolean,
  is_automatic boolean,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      categories.*,
      case when sort = 'newest' then -extract(epoch from categories.created_at) else 0 end as number_key,
      lower(categories.name) as text_key
    from public.cash_categories as categories
    where categories.brand_id = list_cash_categories.brand_id
  )
  select
    sorted.id, sorted.name, sorted.kind, sorted.is_business_expense, sorted.is_automatic, sorted.archived_at
  from sorted
  where sorted.name ilike private.search_pattern(list_cash_categories.search)
    and (cardinality(only_kinds) = 0 or sorted.kind = any (only_kinds))
    and (not only_business_expenses or sorted.is_business_expense)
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

revoke execute on function
  private.require_money(uuid),
  private.keyed_cash_category(uuid, text),
  private.cash_flow(public.cash_category_kind, bigint, uuid),
  private.move_entry_cash(public.cash_entries, uuid, bigint, uuid)
from public, anon, authenticated;

grant execute on function
  public.record_cash_entry(uuid, public.cash_category_kind, uuid, uuid, bigint, date, text, uuid, uuid),
  public.record_cash_transfer(uuid, uuid, uuid, bigint, bigint, date, text, uuid, uuid),
  public.record_opening_balances(uuid, date, jsonb, uuid, uuid),
  public.void_cash_entry(uuid, text),
  public.get_cash_entry(uuid),
  public.list_cash_movements(uuid, text, uuid[], public.cash_category_kind[], uuid[], date, date, public.amount_sort, uuid, integer),
  public.list_cash_transfers(uuid, text, uuid[], uuid[], public.purchase_status[], date, date, public.amount_sort, uuid, integer),
  public.get_cash_balances(uuid, date, date),
  public.get_cash_by_category(uuid, date, date, uuid),
  public.get_cash_days(uuid, date, date, uuid),
  public.save_cash_category(uuid, uuid, text, public.cash_category_kind, boolean, uuid, uuid),
  public.set_cash_category_archived(uuid, boolean),
  public.list_cash_categories(uuid, text, public.cash_category_kind[], boolean, public.master_status[], public.cash_category_sort, uuid, integer)
to authenticated;
