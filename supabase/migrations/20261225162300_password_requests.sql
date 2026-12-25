create type public.password_request_status as enum (
  'waiting',
  'approved',
  'rejected',
  'used',
  'expired'
);
create type public.password_request_sort as enum ('newest', 'oldest');

create table private.password_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  staff_id uuid not null,
  status public.password_request_status not null default 'waiting',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  foreign key (staff_id, company_id) references public.staff (id, company_id)
);

create index password_requests_staff_id_status_idx on private.password_requests (staff_id, status);
create index password_requests_company_id_status_idx on private.password_requests (company_id, status);
alter table private.password_requests enable row level security;

create trigger write_audit_log after insert or update or delete on private.password_requests
for each row execute function private.write_audit_log('staff_id');

create table private.password_request_tickets (
  token_hash bytea primary key,
  request_id uuid unique references private.password_requests (id),
  username text not null,
  ip_address text not null,
  code text not null check (code ~ '^[0-9]{4}$'),
  created_at timestamptz not null default now()
);

create index password_request_tickets_username_idx
on private.password_request_tickets (username, created_at);
create index password_request_tickets_created_at_idx on private.password_request_tickets (created_at);
alter table private.password_request_tickets enable row level security;

create function private.hash_token(token text) returns bytea
language sql immutable set search_path = ''
as $$ select sha256(convert_to(token, 'UTF8')) $$;

create function private.password_request_state(
  status public.password_request_status,
  expires_at timestamptz
) returns public.password_request_status
language sql stable set search_path = ''
as $$
  select case
    when status in ('waiting', 'approved') and expires_at <= now() then 'expired'
    else status
  end
$$;

create function private.can_request_password(staff_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.staff
    where staff.id = can_request_password.staff_id
      and staff.user_id is not null
      and staff.status <> 'closed'
  ) and not private.is_developer(can_request_password.staff_id)
$$;

create function private.can_answer_password_request(staff_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select private.can_request_password(can_answer_password_request.staff_id) and exists (
    select from public.staff
    where staff.id = can_answer_password_request.staff_id
      and staff.id <> (select private.current_staff_id())
      and (
        staff.company_id in (select private.developed_company_ids())
        or staff.company_id in (select private.owned_company_ids())
          and not exists (
            select from public.company_owners as owners where owners.staff_id = staff.id
          )
      )
  )
$$;

create function private.end_password_requests(staff_id uuid, except_id uuid default null) returns void
language sql security definer set search_path = ''
as $$
  update private.password_requests as requests set status = 'expired'
  where requests.staff_id = end_password_requests.staff_id
    and requests.status in ('waiting', 'approved')
    and requests.id is distinct from except_id
$$;

create function public.begin_password_request(username text, ip_address text)
returns table (allowed boolean, token text, code text)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  account text := lower(trim(begin_password_request.username));
  new_token text := replace(concat(gen_random_uuid(), gen_random_uuid()), '-', '');
  new_code text;
  new_request_id uuid;
  tries_here integer;
  tries_for_account integer;
  tries_for_account_here integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('password_request', 0));

  delete from private.password_request_tickets where created_at < now() - interval '2 days';

  select
    count(*) filter (where tickets.ip_address = begin_password_request.ip_address),
    count(*) filter (where tickets.username = account),
    count(*) filter (
      where tickets.username = account and tickets.ip_address = begin_password_request.ip_address
    )
  into tries_here, tries_for_account, tries_for_account_here
  from private.password_request_tickets as tickets
  where tickets.created_at > now() - interval '1 hour';

  if tries_here >= 20 or tries_for_account_here >= 5 or tries_for_account >= 60 then
    return query select false, null::text, null::text;
    return;
  end if;

  select lpad(number::text, 4, '0') into new_code
  from generate_series(0, 9999) as number
  where lpad(number::text, 4, '0') not in (
    select tickets.code from private.password_request_tickets as tickets
    where tickets.username = account
  )
  order by gen_random_uuid()
  limit 1;

  insert into private.password_requests (company_id, staff_id)
  select staff.company_id, staff.id from public.staff
  where staff.username = account and private.can_request_password(staff.id)
  returning id into new_request_id;

  insert into private.password_request_tickets (token_hash, request_id, username, ip_address, code)
  values (
    private.hash_token(new_token),
    new_request_id,
    account,
    begin_password_request.ip_address,
    new_code
  );

  return query select true, new_token, new_code;
end
$$;

create function public.check_password_request(token text) returns public.password_request_status
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select private.password_request_state(
      coalesce(requests.status, 'waiting'),
      coalesce(requests.expires_at, tickets.created_at + interval '24 hours')
    )
    from private.password_request_tickets as tickets
    left join private.password_requests as requests on requests.id = tickets.request_id
    where tickets.token_hash = private.hash_token(check_password_request.token)
  ), 'expired')
$$;

create function public.use_password_request(token text) returns uuid
language sql security definer set search_path = ''
as $$
  update private.password_requests as requests set status = 'used'
  from private.password_request_tickets as tickets, public.staff
  where tickets.token_hash = private.hash_token(use_password_request.token)
    and requests.id = tickets.request_id
    and staff.id = requests.staff_id
    and requests.status = 'approved'
    and requests.expires_at > now()
    and private.can_request_password(staff.id)
  returning staff.user_id
$$;

create function public.release_password_request(token text) returns void
language sql security definer set search_path = ''
as $$
  update private.password_requests as requests set status = 'approved'
  from private.password_request_tickets as tickets
  where tickets.token_hash = private.hash_token(release_password_request.token)
    and requests.id = tickets.request_id
    and requests.status = 'used'
$$;

create or replace function public.finish_password_change(user_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  account public.staff;
begin
  update public.staff set must_change_password = false
  where staff.user_id = finish_password_change.user_id
  returning * into account;

  perform private.end_password_requests(account.id);
  delete from private.sign_in_attempts as attempts where attempts.username = account.username;
end
$$;

create function public.end_password_requests(user_id uuid) returns void
language sql security definer set search_path = ''
as $$
  select private.end_password_requests(staff.id) from public.staff
  where staff.user_id = end_password_requests.user_id
$$;

create function private.requested_staff_id(request_id uuid) returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare
  asking_staff_id uuid := (
    select requests.staff_id from private.password_requests as requests
    where requests.id = requested_staff_id.request_id
  );
begin
  if not coalesce(private.can_answer_password_request(asking_staff_id), false) then
    raise exception 'This request is for someone else to answer' using errcode = '42501';
  end if;
  return asking_staff_id;
end
$$;

create function private.approve_password_request(request_id uuid, code text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  asking_staff_id uuid := private.requested_staff_id(approve_password_request.request_id);
  approved_id uuid;
begin
  if not exists (
    select from private.password_requests as requests
    where requests.staff_id = asking_staff_id
      and requests.status = 'waiting' and requests.expires_at > now()
  ) then
    raise exception 'Nothing is waiting for an answer' using errcode = 'PW002';
  end if;

  update private.password_requests as requests
  set status = 'approved', expires_at = now() + interval '1 hour'
  from private.password_request_tickets as tickets
  where tickets.request_id = requests.id
    and tickets.code = trim(approve_password_request.code)
    and requests.staff_id = asking_staff_id
    and requests.status = 'waiting' and requests.expires_at > now()
  returning requests.id into approved_id;

  if approved_id is null then
    raise exception 'The code belongs to another request' using errcode = 'PW001';
  end if;

  perform private.end_password_requests(asking_staff_id, approved_id);
  return approved_id;
end
$$;

create function private.reject_password_request(request_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  asking_staff_id uuid := private.requested_staff_id(reject_password_request.request_id);
begin
  update private.password_requests as requests set status = 'rejected'
  from private.password_requests as opened
  where opened.id = reject_password_request.request_id
    and requests.staff_id = asking_staff_id
    and requests.status = opened.status
    and requests.status in ('waiting', 'approved') and requests.expires_at > now();

  if not found then
    raise exception 'Nothing is waiting for an answer' using errcode = 'PW002';
  end if;
end
$$;

create function private.answerable_password_requests(
  brand_id uuid,
  only_statuses public.password_request_status[]
) returns table (
  id uuid,
  staff_id uuid,
  status public.password_request_status,
  created_at timestamptz
)
language sql stable security definer set search_path = ''
as $$
  with wanted as materialized (
    select
      requests.id,
      requests.staff_id,
      private.password_request_state(requests.status, requests.expires_at) as status,
      requests.created_at,
      row_number() over (
        partition by requests.staff_id, requests.status order by requests.created_at desc, requests.id desc
      ) as position
    from private.password_requests as requests
    where answerable_password_requests.brand_id in (select private.owned_brand_ids())
      and requests.company_id = (
        select brands.company_id from public.brands
        where brands.id = answerable_password_requests.brand_id
      )
      and (
        requests.status = any (answerable_password_requests.only_statuses)
        or 'expired' = any (answerable_password_requests.only_statuses)
      )
  )
  select wanted.id, wanted.staff_id, wanted.status, wanted.created_at
  from wanted
  where wanted.status = any (answerable_password_requests.only_statuses)
    and (wanted.status <> 'waiting' or wanted.position = 1)
    and private.can_answer_password_request(wanted.staff_id)
$$;

create function public.list_password_requests(
  brand_id uuid,
  search text default '',
  only_statuses public.password_request_status[] default '{}',
  sort public.password_request_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  staff_id uuid,
  username text,
  full_name text,
  status public.password_request_status,
  created_at timestamptz
)
language plpgsql stable security invoker set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_password_requests.search);
begin
  if list_password_requests.brand_id is null
    or list_password_requests.brand_id not in (select private.owned_brand_ids())
  then
    raise exception 'Only owners see password requests' using errcode = '42501';
  end if;

  return query
  with sorted as (
    select
      requests.*,
      extract(epoch from requests.created_at) * case sort when 'oldest' then 1 else -1 end as sort_key
    from private.answerable_password_requests(
      list_password_requests.brand_id,
      case when cardinality(only_statuses) = 0 then '{waiting}' else only_statuses end
    ) as requests
  )
  select sorted.id, staff.id, staff.username, staff.full_name, sorted.status, sorted.created_at
  from sorted
  join public.staff on staff.id = sorted.staff_id
  where (staff.username ilike pattern or staff.full_name ilike pattern)
    and (
      after_id is null
      or (sorted.sort_key, sorted.id) > (
        select last_seen.sort_key, last_seen.id from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.sort_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.approve_password_request(request_id uuid, code text) returns uuid
language sql security invoker set search_path = ''
as $$ select private.approve_password_request(request_id, code) $$;

create function public.reject_password_request(request_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.reject_password_request(request_id) $$;

create or replace function public.my_waiting_work(brand_id uuid) returns table (
  kind public.waiting_kind,
  amount integer
)
language sql stable set search_path = ''
as $$
  select 'staff_approval'::public.waiting_kind, count(*)::integer
  from public.staff
  where staff.status = 'pending'
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'incoming_delivery'::public.waiting_kind, count(*)::integer
  from public.delivery_notes as notes
  where notes.brand_id = my_waiting_work.brand_id
    and notes.received_at is null
    and notes.voided_at is null
    and private.awaits_deliveries(notes.brand_id, notes.to_location_id)
  having count(*) > 0
  union all
  select 'delivery_difference'::public.waiting_kind, count(distinct lines.delivery_note_id)::integer
  from public.delivery_note_items as lines
  where lines.brand_id = my_waiting_work.brand_id
    and lines.received_quantity <> lines.sent_quantity
    and lines.settlement is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
  union all
  select 'stock_count'::public.waiting_kind, count(*)::integer
  from public.stock_counts as counts
  where counts.brand_id = my_waiting_work.brand_id
    and counts.finished_at is null
    and counts.voided_at is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
  union all
  select 'deduction'::public.waiting_kind, count(*)::integer
  from public.deduction_proposals as proposals
  where proposals.brand_id = my_waiting_work.brand_id
    and proposals.decision = 'pending'
    and proposals.voided_at is null
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'unpaid_wage'::public.waiting_kind, late.amount
  from (
    select private.count_late_wages(my_waiting_work.brand_id) as amount
    where my_waiting_work.brand_id in (select private.brand_ids_with_role('{sewing}'))
  ) as late
  where late.amount > 0
  union all
  select 'password_request'::public.waiting_kind, count(*)::integer
  from private.answerable_password_requests(my_waiting_work.brand_id, '{waiting}')
  having count(*) > 0
$$;

revoke execute on function
  private.hash_token(text),
  private.password_request_state(public.password_request_status, timestamptz),
  private.can_request_password(uuid),
  private.can_answer_password_request(uuid),
  private.end_password_requests(uuid, uuid),
  private.requested_staff_id(uuid),
  private.approve_password_request(uuid, text),
  private.reject_password_request(uuid),
  private.answerable_password_requests(uuid, public.password_request_status[])
from public, anon, authenticated;
grant execute on function
  private.approve_password_request(uuid, text),
  private.reject_password_request(uuid),
  private.answerable_password_requests(uuid, public.password_request_status[])
to authenticated;

revoke execute on function
  public.begin_password_request(text, text),
  public.check_password_request(text),
  public.use_password_request(text),
  public.release_password_request(text),
  public.end_password_requests(uuid)
from public, anon, authenticated;
grant execute on function
  public.begin_password_request(text, text),
  public.check_password_request(text),
  public.use_password_request(text),
  public.release_password_request(text),
  public.end_password_requests(uuid)
to service_role;

grant execute on function
  public.list_password_requests(
    uuid, text, public.password_request_status[], public.password_request_sort, uuid, integer
  ),
  public.approve_password_request(uuid, text),
  public.reject_password_request(uuid)
to authenticated;
