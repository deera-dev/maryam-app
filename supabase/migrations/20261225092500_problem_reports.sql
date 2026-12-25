create type public.problem_report_source as enum ('app', 'whatsapp', 'daily_lead');
create type public.problem_report_status as enum ('new', 'in_progress', 'done');

create table public.problem_reports (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  source public.problem_report_source not null default 'app',
  status public.problem_report_status not null default 'new',
  description text not null check (length(trim(description)) between 1 and 1000),
  screen text,
  app_version text,
  device text,
  error_log_id uuid references private.error_logs (id) on delete set null,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.staff (id) default private.current_staff_id()
);

create index problem_reports_brand_id_status_idx on public.problem_reports (brand_id, status, created_at desc);
create index problem_reports_error_log_id_idx on public.problem_reports (error_log_id);
create index problem_reports_created_by_idx on public.problem_reports (created_by);

alter table public.problem_reports enable row level security;
grant select, update (status) on public.problem_reports to authenticated;

create policy "staff read their reports and managers read reports of their brands"
on public.problem_reports for select to authenticated
using (
  created_by = (select private.current_staff_id())
  or brand_id in (select private.managed_brand_ids())
);

create policy "managers handle reports of their brands" on public.problem_reports
for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));

create trigger write_audit_log after insert or update or delete on public.problem_reports
for each row execute function private.write_audit_log();

create function public.report_problem(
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
    brand_id, description, screen, app_version, device, error_log_id
  ) values (
    report_problem.brand_id,
    trim(report_problem.description),
    private.clean_error_screen(report_problem.screen),
    private.request_header('x-app-version'),
    private.request_header('x-device'),
    (select logs.id from private.error_logs as logs where logs.id = report_problem.error_log_id)
  )
  returning reports.id into report_id;

  return report_id;
end
$$;

grant execute on function public.report_problem(uuid, text, text, uuid) to authenticated;
