create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

alter table private.error_logs
add column summarized_occurrences integer not null default 0;

create table private.daily_summaries (
  sent_at timestamptz primary key
);

alter table private.daily_summaries enable row level security;

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'daily_summary_key')
where not exists (select from vault.secrets where name = 'daily_summary_key');

create function public.begin_daily_summary(summary_key text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  last_sent_at timestamptz := (select max(sent_at) from private.daily_summaries);
begin
  if not exists (
    select from vault.decrypted_secrets as secrets
    where secrets.name = 'daily_summary_key' and secrets.decrypted_secret = begin_daily_summary.summary_key
  ) then
    raise exception 'The summary key is wrong' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'until', now(),
    'errors', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'message', logs.message,
          'screen', logs.screen,
          'app_version', logs.app_version,
          'last_seen_at', logs.last_seen_at,
          'times', logs.occurrences - logs.summarized_occurrences,
          'is_new', logs.summarized_occurrences = 0
        )
        order by logs.summarized_occurrences > 0, logs.occurrences - logs.summarized_occurrences desc, logs.id
      )
      from private.error_logs as logs
      where logs.occurrences > logs.summarized_occurrences
    ), '[]'),
    'new_reports', (
      select count(*) from public.problem_reports
      where created_at > coalesce(last_sent_at, '-infinity')
    )
  );
end
$$;

create function public.finish_daily_summary(until timestamptz) returns void
language sql security definer set search_path = ''
as $$
  update private.error_logs set summarized_occurrences = occurrences
  where last_seen_at <= finish_daily_summary.until and occurrences > summarized_occurrences;

  insert into private.daily_summaries (sent_at) values (finish_daily_summary.until)
  on conflict do nothing;
$$;

revoke execute on function public.begin_daily_summary(text) from public, anon, authenticated;
revoke execute on function public.finish_daily_summary(timestamptz) from public, anon, authenticated;
grant execute on function public.begin_daily_summary(text) to service_role;
grant execute on function public.finish_daily_summary(timestamptz) to service_role;

create function private.request_daily_summary() returns void
language plpgsql set search_path = ''
as $$
declare
  project_url text := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url');
  summary_key text := (select decrypted_secret from vault.decrypted_secrets where name = 'daily_summary_key');
begin
  delete from private.error_logs where last_seen_at < now() - interval '90 days';

  if project_url is not null then
    perform net.http_post(
      url := project_url || '/functions/v1/daily-summary',
      headers := jsonb_build_object('content-type', 'application/json', 'x-summary-key', summary_key)
    );
  end if;
end
$$;

select cron.schedule('daily-summary', '0 0 * * *', 'select private.request_daily_summary()');
