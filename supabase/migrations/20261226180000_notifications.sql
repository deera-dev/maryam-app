create type public.notification_kind as enum (
  'daily_summary',
  'pay_adjustment_recorded',
  'pay_adjustment_voided',
  'salary_adjustment_recorded',
  'salary_adjustment_voided',
  'wage_payment_undone',
  'wage_payment_voided',
  'salary_payment_voided',
  'problem_report_done'
);
create type public.notification_status as enum ('unread', 'read');
create type public.notification_sort as enum ('newest', 'oldest');

create table private.notifications (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  staff_id uuid not null references public.staff (id),
  kind public.notification_kind not null,
  source_id uuid,
  note text,
  summary_day date,
  summary_counts jsonb,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id),
  read_at timestamptz,
  check ((kind = 'daily_summary') = (source_id is null)),
  check (num_nonnulls(summary_day, summary_counts) = case when kind = 'daily_summary' then 2 else 0 end)
);

create index notifications_staff_id_created_at_idx on private.notifications (staff_id, brand_id, created_at desc);
create index notifications_unread_idx on private.notifications (staff_id, brand_id) where read_at is null;
create index notifications_brand_id_idx on private.notifications (brand_id);
create index notifications_created_by_idx on private.notifications (created_by);

alter table private.notifications enable row level security;

create function private.tell_owners() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  changed jsonb := to_jsonb(new);
  actor_id uuid := private.current_staff_id();
begin
  insert into private.notifications (brand_id, staff_id, kind, source_id, note, created_by)
  select
    brands.id,
    owners.staff_id,
    tg_argv[0]::public.notification_kind,
    new.id,
    coalesce(changed ->> 'void_reason', changed ->> 'reason', nullif(current_setting('app.reason', true), '')),
    actor_id
  from public.brands
  join public.company_owners as owners on owners.company_id = brands.company_id
  join public.staff on staff.id = owners.staff_id
  where brands.id = new.brand_id
    and staff.status = 'active'
    and staff.id is distinct from actor_id;
  return null;
end
$$;

create function private.tell_reporter() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  actor_id uuid := private.current_staff_id();
begin
  insert into private.notifications (brand_id, staff_id, kind, source_id, note, created_by)
  select new.brand_id, new.created_by, 'problem_report_done', new.id, left(new.description, 200), actor_id
  where new.created_by is distinct from actor_id;
  return null;
end
$$;

create trigger tell_owners after insert on public.pay_adjustments
for each row when (new.created_at = now())
execute function private.tell_owners('pay_adjustment_recorded');
create trigger tell_owners_of_void after update of voided_at on public.pay_adjustments
for each row when (old.voided_at is null and new.voided_at is not null)
execute function private.tell_owners('pay_adjustment_voided');

create trigger tell_owners after insert on public.salary_adjustments
for each row when (new.created_at = now())
execute function private.tell_owners('salary_adjustment_recorded');
create trigger tell_owners_of_void after update of voided_at on public.salary_adjustments
for each row when (old.voided_at is null and new.voided_at is not null)
execute function private.tell_owners('salary_adjustment_voided');

create trigger tell_owners_of_undo after update of paid_on on public.wage_payments
for each row when (old.paid_on is not null and new.paid_on is null)
execute function private.tell_owners('wage_payment_undone');
create trigger tell_owners_of_void after update of voided_at on public.wage_payments
for each row when (old.voided_at is null and new.voided_at is not null)
execute function private.tell_owners('wage_payment_voided');

create trigger tell_owners_of_void after update of voided_at on public.salary_payments
for each row when (old.voided_at is null and new.voided_at is not null)
execute function private.tell_owners('salary_payment_voided');

create trigger tell_reporter after update of status on public.problem_reports
for each row when (old.status <> 'done' and new.status = 'done')
execute function private.tell_reporter();

create function private.my_notifications(brand_id uuid) returns setof private.notifications
language sql stable security definer set search_path = ''
as $$
  select notices.*
  from private.notifications as notices
  where notices.brand_id = my_notifications.brand_id
    and notices.brand_id in (select private.accessible_brand_ids())
    and notices.staff_id = (select private.current_staff_id())
    and case
      when notices.kind in ('salary_adjustment_recorded', 'salary_adjustment_voided', 'salary_payment_voided')
        then notices.brand_id in (select private.salary_brand_ids())
      when notices.kind in (
        'pay_adjustment_recorded', 'pay_adjustment_voided', 'wage_payment_undone', 'wage_payment_voided'
      ) then notices.brand_id in (select private.brand_ids_with_role('{sewing,finance}'))
      when notices.kind = 'daily_summary'
        then notices.brand_id in (select private.brand_ids_with_role('{finance}'))
      else true
    end
$$;

create function private.described_notifications(brand_id uuid) returns table (
  id uuid,
  kind public.notification_kind,
  created_at timestamptz,
  is_read boolean,
  source_id uuid,
  person_name text,
  recorded_by_name text,
  direction public.pay_direction,
  amount bigint,
  document_number text,
  note text,
  summary_day date,
  summary_counts jsonb
)
language sql stable security definer set search_path = ''
as $$
  select
    notices.id,
    notices.kind,
    notices.created_at,
    notices.read_at is not null,
    notices.source_id,
    coalesce(workers.name, private.staff_name(salaries.staff_id)),
    private.staff_name(notices.created_by),
    coalesce(pay.direction, salary.direction),
    coalesce(pay.amount, salary.amount, slips.transfer_amount, salary_slips.amount),
    coalesce(slips.document_number, salary_slips.document_number),
    notices.note,
    notices.summary_day,
    notices.summary_counts
  from private.my_notifications(described_notifications.brand_id) as notices
  left join public.pay_adjustments as pay
    on pay.id = notices.source_id and notices.kind in ('pay_adjustment_recorded', 'pay_adjustment_voided')
  left join public.wage_payments as slips
    on slips.id = notices.source_id and notices.kind in ('wage_payment_undone', 'wage_payment_voided')
  left join public.workers on workers.id = coalesce(pay.worker_id, slips.worker_id)
  left join public.salary_adjustments as salary
    on salary.id = notices.source_id and notices.kind in ('salary_adjustment_recorded', 'salary_adjustment_voided')
  left join public.salary_payments as salary_slips
    on salary_slips.id = notices.source_id and notices.kind = 'salary_payment_voided'
  left join public.staff_salaries as salaries
    on salaries.id = coalesce(salary.staff_salary_id, salary_slips.staff_salary_id)
$$;

create function public.list_notifications(
  brand_id uuid,
  search text default '',
  matching_kinds public.notification_kind[] default '{}',
  only_kinds public.notification_kind[] default '{}',
  only_statuses public.notification_status[] default '{}',
  sort public.notification_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  kind public.notification_kind,
  created_at timestamptz,
  is_read boolean,
  source_id uuid,
  person_name text,
  recorded_by_name text,
  direction public.pay_direction,
  amount bigint,
  document_number text,
  note text,
  summary_day date,
  summary_counts jsonb
)
language sql stable security definer set search_path = ''
as $$
  with sorted as (
    select
      notices.*,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from notices.created_at) as time_key
    from private.described_notifications(list_notifications.brand_id) as notices
  )
  select
    sorted.id, sorted.kind, sorted.created_at, sorted.is_read, sorted.source_id, sorted.person_name,
    sorted.recorded_by_name, sorted.direction, sorted.amount, sorted.document_number, sorted.note,
    sorted.summary_day, sorted.summary_counts
  from sorted
  where (
      sorted.kind = any (matching_kinds)
      or concat_ws(' ', sorted.person_name, sorted.recorded_by_name, sorted.document_number, sorted.note)
        ilike private.search_pattern(list_notifications.search)
    )
    and (cardinality(only_kinds) = 0 or sorted.kind = any (only_kinds))
    and (
      cardinality(only_statuses) = 0
      or (case when sorted.is_read then 'read' else 'unread' end)::public.notification_status = any (only_statuses)
    )
    and (
      after_id is null
      or (sorted.time_key, sorted.id) > (
        select last_seen.time_key, last_seen.id from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

create function public.count_unread_notifications(brand_id uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer
  from private.my_notifications(count_unread_notifications.brand_id) as notices
  where notices.read_at is null
$$;

create function public.read_notifications(brand_id uuid, notification_id uuid default null) returns void
language sql security definer set search_path = ''
as $$
  update private.notifications as current_notice set read_at = now()
  from private.my_notifications(read_notifications.brand_id) as notices
  where current_notice.id = notices.id
    and current_notice.read_at is null
    and (read_notifications.notification_id is null or notices.id = read_notifications.notification_id)
$$;

create function public.get_notification(brand_id uuid, notification_id uuid) returns table (
  id uuid,
  kind public.notification_kind,
  source_id uuid,
  person_name text,
  summary_day date
)
language sql stable security definer set search_path = ''
as $$
  select notices.id, notices.kind, notices.source_id, notices.person_name, notices.summary_day
  from private.described_notifications(get_notification.brand_id) as notices
  where notices.id = get_notification.notification_id
$$;

revoke execute on function
  private.tell_owners(),
  private.tell_reporter(),
  private.my_notifications(uuid),
  private.described_notifications(uuid)
from public, anon;

grant execute on function
  public.list_notifications(
    uuid, text, public.notification_kind[], public.notification_kind[], public.notification_status[],
    public.notification_sort, uuid, integer
  ),
  public.count_unread_notifications(uuid),
  public.read_notifications(uuid, uuid),
  public.get_notification(uuid, uuid)
to authenticated;
