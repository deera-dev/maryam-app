create type public.cash_closing_status as enum ('even', 'unchecked', 'checked', 'voided');
create type public.cash_closing_sort as enum ('newest', 'oldest', 'difference');

create function private.last_closing(cash_account_id uuid, before timestamptz default 'infinity')
returns public.cash_closings
language sql stable set search_path = ''
as $$
  select closings from public.cash_closings as closings
  where closings.cash_account_id = last_closing.cash_account_id
    and closings.voided_at is null
    and closings.created_at < last_closing.before
  order by closings.created_at desc
  limit 1
$$;

create function private.drawer_activity(
  cash_account_id uuid, since timestamptz, until timestamptz, out cash_sales bigint, out refunds bigint, out others bigint
)
language sql stable set search_path = ''
as $$
  select
    coalesce(sum(movements.amount) filter (where movements.source_type = 'sale'), 0)::bigint,
    coalesce(sum(movements.amount) filter (where movements.source_type = 'sales_return'), 0)::bigint,
    coalesce(sum(movements.amount) filter (where movements.source_type not in ('sale', 'sales_return')), 0)::bigint
  from public.cash_movements as movements
  where movements.cash_account_id = drawer_activity.cash_account_id
    and movements.source_type <> 'cash_closing'
    and movements.created_at > coalesce(drawer_activity.since, '-infinity')
    and movements.created_at < drawer_activity.until
$$;

create function private.sold_without_cash(
  location_id uuid, since timestamptz, until timestamptz, out transfers bigint, out qris bigint
)
language sql stable set search_path = ''
as $$
  select
    coalesce(sum(sales.total) filter (where sales.payment_method = 'transfer'), 0)::bigint,
    coalesce(sum(sales.total) filter (where sales.payment_method = 'qris'), 0)::bigint
  from public.sales
  where sales.location_id = sold_without_cash.location_id
    and sales.voided_at is null
    and sales.created_at > coalesce(sold_without_cash.since, '-infinity')
    and sales.created_at < sold_without_cash.until
$$;

create function private.account_balance(cash_account_id uuid) returns bigint
language sql stable set search_path = ''
as $$
  select coalesce(sum(movements.amount), 0)::bigint from public.cash_movements as movements
  where movements.cash_account_id = account_balance.cash_account_id
$$;

create function public.preview_cash_closing(brand_id uuid, location_id uuid) returns table (
  account_name text,
  last_closed_at timestamptz,
  opening_amount bigint,
  cash_sales bigint,
  refunds bigint,
  others bigint,
  recorded_amount bigint,
  transfers bigint,
  qris bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  drawer_id uuid;
  since timestamptz;
  recorded bigint;
begin
  perform private.require_brand(preview_cash_closing.brand_id, '{cashier}');
  perform private.require_seller(preview_cash_closing.brand_id, preview_cash_closing.location_id);
  drawer_id := private.require_payment_account(
    preview_cash_closing.brand_id, preview_cash_closing.location_id, 'cash'
  );
  since := (private.last_closing(drawer_id)).created_at;
  recorded := private.account_balance(drawer_id);

  return query select
    (select accounts.name from public.cash_accounts as accounts where accounts.id = drawer_id),
    since,
    recorded - moved.cash_sales - moved.refunds - moved.others,
    moved.cash_sales,
    moved.refunds,
    moved.others,
    recorded,
    elsewhere.transfers,
    elsewhere.qris
  from private.drawer_activity(drawer_id, since, 'infinity') as moved
  cross join private.sold_without_cash(preview_cash_closing.location_id, since, 'infinity') as elsewhere;
end
$$;

create function public.close_drawer(
  cash_closing_id uuid,
  brand_id uuid,
  location_id uuid,
  recorded_amount bigint,
  counted_amount bigint,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  drawer_id uuid;
  new_number text;
  given_note text := private.clean_text(close_drawer.note);
  gap bigint := close_drawer.counted_amount - close_drawer.recorded_amount;
begin
  perform private.require_brand(close_drawer.brand_id, '{cashier}');
  perform private.require_seller(close_drawer.brand_id, close_drawer.location_id);
  drawer_id := private.require_payment_account(close_drawer.brand_id, close_drawer.location_id, 'cash');
  perform from public.cash_accounts as accounts where accounts.id = drawer_id for update;

  if private.account_balance(drawer_id) is distinct from close_drawer.recorded_amount then
    raise exception 'Money went in or out of this drawer meanwhile' using errcode = 'CC001';
  end if;
  if gap is null or (gap <> 0 and given_note is null) then
    raise exception 'A difference needs a note' using errcode = 'CC002';
  end if;

  new_number := private.next_document_number(close_drawer.brand_id, 'cash_closing');
  insert into public.cash_closings (
    id, brand_id, location_id, cash_account_id, document_number, recorded_amount, counted_amount, note,
    created_at
  ) values (
    close_drawer.cash_closing_id,
    close_drawer.brand_id,
    close_drawer.location_id,
    drawer_id,
    new_number,
    close_drawer.recorded_amount,
    close_drawer.counted_amount,
    given_note,
    clock_timestamp()
  );
  if gap <> 0 then
    perform private.move_cash(
      close_drawer.brand_id, drawer_id, gap, (now() at time zone 'Asia/Jakarta')::date,
      new_number, 'cash_closing', close_drawer.cash_closing_id
    );
  end if;
  perform private.finish_draft(close_drawer.draft_id, close_drawer.editing_key);
end
$$;

create function private.is_last_closing(closing public.cash_closings) returns boolean
language sql stable set search_path = ''
as $$
  select closing.voided_at is null and (private.last_closing(closing.cash_account_id)).id = closing.id
$$;

create function public.void_cash_closing(cash_closing_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  closing public.cash_closings;
  given_reason text;
begin
  select * into closing from public.cash_closings where cash_closings.id = void_cash_closing.cash_closing_id;
  perform private.require_brand(closing.brand_id, '{cashier}');
  perform private.require_seller(closing.brand_id, closing.location_id);
  perform from public.cash_accounts as accounts where accounts.id = closing.cash_account_id for update;
  select * into closing from public.cash_closings where cash_closings.id = void_cash_closing.cash_closing_id;
  if private.is_last_closing(closing) is not true then
    raise exception 'Only the last closing of a drawer can be voided' using errcode = 'CC003';
  end if;
  given_reason := private.require_void(
    closing.brand_id, closing.created_by, closing.created_at, void_cash_closing.reason
  );
  perform private.reverse_cash('cash_closing', closing.id);
  update public.cash_closings as current_closing set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_closing.id = closing.id;
end
$$;

create function private.cash_closing_status(closing public.cash_closings) returns public.cash_closing_status
language sql stable set search_path = ''
as $$
  select (case
    when closing.voided_at is not null then 'voided'
    when closing.difference = 0 then 'even'
    when closing.checked_at is null then 'unchecked'
    else 'checked'
  end)::public.cash_closing_status
$$;

create function public.check_cash_closing(cash_closing_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  closing public.cash_closings;
begin
  select * into closing from public.cash_closings
  where cash_closings.id = check_cash_closing.cash_closing_id
  for no key update;
  if closing.id is null or closing.brand_id not in (select private.owned_brand_ids()) then
    raise exception 'Only an owner checks a difference' using errcode = '42501';
  end if;
  if private.cash_closing_status(closing) <> 'unchecked' then
    raise exception 'There is no open difference here' using errcode = 'CC004';
  end if;
  update public.cash_closings as current_closing set
    checked_at = now(),
    checked_by = private.current_staff_id()
  where current_closing.id = closing.id;
end
$$;

create function public.list_cash_closings(
  brand_id uuid,
  search text default '',
  only_location_ids uuid[] default '{}',
  only_staff_ids uuid[] default '{}',
  only_statuses public.cash_closing_status[] default '{}',
  closed_from date default null,
  closed_until date default null,
  sort public.cash_closing_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  location_name text,
  recorded_amount bigint,
  counted_amount bigint,
  difference bigint,
  note text,
  status public.cash_closing_status,
  created_at timestamptz,
  created_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_cash_closings.search);
begin
  perform private.require_brand(list_cash_closings.brand_id, '{cashier,finance}');

  return query
  with shown as (
    select
      closings.*,
      private.cash_closing_status(closings) as status,
      private.staff_name(closings.created_by) as created_by_name,
      case sort when 'difference' then -abs(closings.difference) else 0 end as number_key,
      case sort when 'oldest' then 1 else -1 end * extract(epoch from closings.created_at) as time_key
    from public.cash_closings as closings
    where closings.brand_id = list_cash_closings.brand_id
      and closings.location_id in (select private.sale_location_ids())
      and (cardinality(only_location_ids) = 0 or closings.location_id = any (only_location_ids))
      and (cardinality(only_staff_ids) = 0 or closings.created_by = any (only_staff_ids))
      and (closed_from is null or closings.created_at >= closed_from::timestamp at time zone 'Asia/Jakarta')
      and (closed_until is null or closings.created_at < (closed_until + 1)::timestamp at time zone 'Asia/Jakarta')
  )
  select
    shown.id,
    shown.document_number,
    (select locations.name from public.locations where locations.id = shown.location_id),
    shown.recorded_amount,
    shown.counted_amount,
    shown.difference,
    shown.note,
    shown.status,
    shown.created_at,
    shown.created_by_name
  from shown
  where (
      shown.document_number ilike pattern
      or shown.note ilike pattern
      or shown.created_by_name ilike pattern
    )
    and case
      when cardinality(only_statuses) = 0 then shown.status <> 'voided'
      else shown.status = any (only_statuses)
    end
    and (
      after_id is null
      or (shown.number_key, shown.time_key, shown.id) > (
        select last_seen.number_key, last_seen.time_key, last_seen.id
        from shown as last_seen where last_seen.id = after_id
      )
    )
  order by shown.number_key, shown.time_key, shown.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.get_cash_closing(cash_closing_id uuid) returns table (
  id uuid,
  document_number text,
  location_name text,
  account_name text,
  opening_amount bigint,
  cash_sales bigint,
  refunds bigint,
  others bigint,
  recorded_amount bigint,
  counted_amount bigint,
  difference bigint,
  transfers bigint,
  qris bigint,
  note text,
  status public.cash_closing_status,
  created_at timestamptz,
  created_by_name text,
  checked_at timestamptz,
  checked_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_check boolean,
  can_void boolean,
  own_void_until timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  closing public.cash_closings;
  since timestamptz;
  own_until timestamptz;
  may_void boolean;
begin
  select * into closing from public.cash_closings
  where cash_closings.id = get_cash_closing.cash_closing_id
    and cash_closings.location_id in (select private.sale_location_ids());
  if closing.id is null then
    return;
  end if;
  since := (private.last_closing(closing.cash_account_id, closing.created_at)).created_at;
  own_until := private.own_void_until(closing.created_by, closing.created_at);
  may_void := private.is_last_closing(closing) and private.sells_at(closing.brand_id, closing.location_id);

  return query select
    closing.id,
    closing.document_number,
    (select locations.name from public.locations where locations.id = closing.location_id),
    (select accounts.name from public.cash_accounts as accounts where accounts.id = closing.cash_account_id),
    closing.recorded_amount - moved.cash_sales - moved.refunds - moved.others,
    moved.cash_sales,
    moved.refunds,
    moved.others,
    closing.recorded_amount,
    closing.counted_amount,
    closing.difference,
    elsewhere.transfers,
    elsewhere.qris,
    closing.note,
    private.cash_closing_status(closing),
    closing.created_at,
    private.staff_name(closing.created_by),
    closing.checked_at,
    private.staff_name(closing.checked_by),
    closing.voided_at,
    private.staff_name(closing.voided_by),
    closing.void_reason,
    private.cash_closing_status(closing) = 'unchecked' and closing.brand_id in (select private.owned_brand_ids()),
    may_void and (own_until is not null or private.holds_permission(closing.brand_id, 'void_transaction')),
    case when may_void then own_until end
  from private.drawer_activity(closing.cash_account_id, since, closing.created_at) as moved
  cross join private.sold_without_cash(closing.location_id, since, closing.created_at) as elsewhere;
end
$$;

create function private.count_unclosed_drawers(brand_id uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer
  from private.own_store_ids(count_unclosed_drawers.brand_id) as stores (id)
  cross join lateral private.store_drawer(count_unclosed_drawers.brand_id, stores.id) as drawer (id)
  where exists (
    select from public.cash_movements as movements
    where movements.cash_account_id = drawer.id
      and movements.source_type in ('sale', 'sales_return')
      and movements.occurred_on < (now() at time zone 'Asia/Jakarta')::date
      and movements.created_at > coalesce((private.last_closing(drawer.id)).created_at, '-infinity')
  )
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.count_unclosed_drawers(uuid) to authenticated;
grant execute on function
  public.preview_cash_closing(uuid, uuid),
  public.close_drawer(uuid, uuid, uuid, bigint, bigint, text, uuid, uuid),
  public.void_cash_closing(uuid, text),
  public.check_cash_closing(uuid),
  public.list_cash_closings(
    uuid, text, uuid[], uuid[], public.cash_closing_status[], date, date, public.cash_closing_sort, uuid, integer
  ),
  public.get_cash_closing(uuid)
to authenticated;
