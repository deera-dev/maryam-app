alter table public.problem_reports add column reporter_id uuid references public.staff (id);
update public.problem_reports set reporter_id = created_by;
create index problem_reports_reporter_id_idx on public.problem_reports (reporter_id);

insert into private.draft_forms (form_name) values ('problem_report');

alter policy "staff read their reports and managers read reports of their brands" on public.problem_reports
using (
  (select private.current_staff_id()) in (created_by, reporter_id)
  or brand_id in (select private.managed_brand_ids())
);

create or replace function public.report_problem(
  brand_id uuid,
  description text,
  screen text,
  error_log_id uuid default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  report_id uuid;
begin
  if report_problem.brand_id is null
    or report_problem.brand_id not in (select private.accessible_brand_ids()) then
    raise exception 'Staff cannot open this brand' using errcode = '42501';
  end if;

  insert into public.problem_reports as reports (
    brand_id, description, screen, app_version, device, error_log_id, reporter_id
  ) values (
    report_problem.brand_id,
    trim(report_problem.description),
    private.clean_error_screen(report_problem.screen),
    private.request_header('x-app-version'),
    private.request_header('x-device'),
    (select logs.id from private.error_logs as logs where logs.id = report_problem.error_log_id),
    private.current_staff_id()
  )
  returning reports.id into report_id;

  return report_id;
end
$$;

create function public.record_problem_report(
  brand_id uuid,
  source public.problem_report_source,
  description text,
  reporter_id uuid default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  report_id uuid;
begin
  perform private.require_manager(record_problem_report.brand_id);

  if record_problem_report.source = 'app' then
    raise exception 'Reports from the app are sent with report_problem' using errcode = '23514';
  end if;
  if record_problem_report.reporter_id is not null and not exists (
    select from public.staff
    join public.brands on brands.company_id = staff.company_id
    where staff.id = record_problem_report.reporter_id and brands.id = record_problem_report.brand_id
  ) then
    raise exception 'The reporter does not work here' using errcode = '42501';
  end if;

  insert into public.problem_reports as reports (brand_id, source, description, reporter_id)
  values (
    record_problem_report.brand_id,
    record_problem_report.source,
    trim(record_problem_report.description),
    record_problem_report.reporter_id
  )
  returning reports.id into report_id;

  perform private.finish_draft(record_problem_report.draft_id, record_problem_report.editing_key);
  return report_id;
end
$$;

create function public.set_problem_report_status(
  report_id uuid,
  status public.problem_report_status
) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.problem_reports as reports set status = set_problem_report_status.status
  where reports.id = set_problem_report_status.report_id;
  perform private.require_change(found);
end
$$;

create function private.readable_problem_reports() returns table (
  id uuid,
  brand_id uuid,
  created_at timestamptz,
  source public.problem_report_source,
  status public.problem_report_status,
  description text,
  reporter_name text,
  recorded_by_name text,
  screen text,
  app_version text,
  device text,
  has_error boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    reports.id, reports.brand_id, reports.created_at, reports.source, reports.status, reports.description,
    private.staff_name(reports.reporter_id),
    private.staff_name(reports.created_by),
    reports.screen, reports.app_version, reports.device,
    reports.error_log_id is not null
  from public.problem_reports as reports
  where reports.brand_id in (select private.accessible_brand_ids())
    and (
      (select private.current_staff_id()) in (reports.created_by, reports.reporter_id)
      or reports.brand_id in (select private.managed_brand_ids())
    )
$$;

create function public.list_problem_reports(
  brand_id uuid,
  search text default '',
  only_sources public.problem_report_source[] default '{}',
  only_statuses public.problem_report_status[] default '{}',
  reported_from date default null,
  reported_until date default null,
  sort public.problem_report_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  created_at timestamptz,
  source public.problem_report_source,
  status public.problem_report_status,
  description text,
  reporter_name text,
  recorded_by_name text,
  screen text,
  app_version text,
  device text,
  has_error boolean
)
language sql stable security definer set search_path = ''
as $$
  with sorted as (
    select
      reports.*,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from reports.created_at) as time_key
    from private.readable_problem_reports() as reports
    where reports.brand_id = list_problem_reports.brand_id
  )
  select
    sorted.id, sorted.created_at, sorted.source, sorted.status, sorted.description, sorted.reporter_name,
    sorted.recorded_by_name, sorted.screen, sorted.app_version, sorted.device, sorted.has_error
  from sorted
  where concat_ws(' ', sorted.description, sorted.reporter_name)
      ilike private.search_pattern(list_problem_reports.search)
    and (cardinality(only_sources) = 0 or sorted.source = any (only_sources))
    and (cardinality(only_statuses) = 0 or sorted.status = any (only_statuses))
    and (reported_from is null or sorted.created_at >= reported_from::timestamp at time zone 'Asia/Jakarta')
    and (reported_until is null or sorted.created_at < (reported_until + 1)::timestamp at time zone 'Asia/Jakarta')
    and (
      after_id is null
      or (sorted.time_key, sorted.id) > (
        select last_seen.time_key, last_seen.id from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

create function public.get_problem_report(report_id uuid) returns table (
  id uuid,
  created_at timestamptz,
  source public.problem_report_source,
  status public.problem_report_status,
  description text,
  reporter_name text,
  recorded_by_name text,
  screen text,
  app_version text,
  device text,
  has_error boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    reports.id, reports.created_at, reports.source, reports.status, reports.description, reports.reporter_name,
    reports.recorded_by_name, reports.screen, reports.app_version, reports.device, reports.has_error
  from private.readable_problem_reports() as reports
  where reports.id = get_problem_report.report_id
$$;

create or replace function private.tell_reporter() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  actor_id uuid := private.current_staff_id();
begin
  insert into private.notifications (brand_id, staff_id, kind, source_id, note, created_by)
  select new.brand_id, new.reporter_id, 'problem_report_done', new.id, left(new.description, 200), actor_id
  where new.reporter_id is not null and new.reporter_id is distinct from actor_id;
  return null;
end
$$;

revoke execute on function private.readable_problem_reports() from public, anon;
grant execute on function
  public.record_problem_report(uuid, public.problem_report_source, text, uuid, uuid, uuid),
  public.set_problem_report_status(uuid, public.problem_report_status),
  public.list_problem_reports(
    uuid, text, public.problem_report_source[], public.problem_report_status[], date, date,
    public.problem_report_sort, uuid, integer
  ),
  public.get_problem_report(uuid)
to authenticated;

do $$
declare
  waiting_work text := pg_get_functiondef('public.my_waiting_work(uuid)'::regprocedure);
  kinds text := pg_get_functiondef('private.searchable_kinds(uuid)'::regprocedure);
begin
  execute 'create or replace view private.searchable_records as '
    || rtrim(pg_get_viewdef('private.searchable_records'::regclass), ';')
    || $records$
      union all
      select
        reports.brand_id, 'problem_report'::public.search_kind, reports.id, null, reports.description,
        private.staff_name(reports.reporter_id), null, (reports.created_at at time zone 'Asia/Jakarta')::date,
        'in_use'::public.search_state
      from public.problem_reports as reports
    $records$;

  execute regexp_replace(
    kinds,
    '\)\s*\$function\$\s*$',
    $kinds$  union all
    select 'problem_report'::public.search_kind
    where searchable_kinds.brand_id in (select private.managed_brand_ids())
  )
$function$
$kinds$
  );

  execute regexp_replace(
    waiting_work,
    '\s*\$function\$\s*$',
    $waiting$
  union all
  select 'problem_report'::public.waiting_kind, count(*)::integer
  from public.problem_reports as reports
  where reports.brand_id = my_waiting_work.brand_id
    and reports.brand_id in (select private.managed_brand_ids())
    and reports.status = 'new'
  having count(*) > 0
$function$
$waiting$
  );
end
$$;
