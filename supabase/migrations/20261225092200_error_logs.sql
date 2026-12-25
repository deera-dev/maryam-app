create table private.error_logs (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('app', 'edge_function')),
  message text not null,
  screen text not null,
  stack text,
  app_version text,
  device text,
  brand_id uuid references public.brands (id),
  staff_id uuid references public.staff (id),
  occurrences integer not null default 1 check (occurrences > 0),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (source, message, screen)
);

create index error_logs_last_seen_at_idx on private.error_logs (last_seen_at desc);
create index error_logs_brand_id_idx on private.error_logs (brand_id);
create index error_logs_staff_id_idx on private.error_logs (staff_id);
alter table private.error_logs enable row level security;

create table private.error_log_limits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  started_at timestamptz not null,
  sent integer not null
);

alter table private.error_log_limits enable row level security;

create function private.remove_personal_data(content text) returns text
language plpgsql immutable set search_path = ''
as $$
begin
  content := regexp_replace(content, '[[:alnum:]._%+-]+@[[:alnum:]-]+\.[[:alnum:].-]+', '[email]', 'g');
  content := regexp_replace(content, 'eyJ[[:alnum:]_-]+(\.[[:alnum:]_-]+)*|sb_(secret|publishable)_[[:alnum:]_-]+', '[key]', 'g');
  content := regexp_replace(content, '[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}', '[id]', 'gi');
  content := regexp_replace(content, '(https?://[^[:space:]?#]+)[?#][^[:space:]]*', '\1', 'g');
  content := regexp_replace(content, '=\([^)]*\)', '=(…)', 'g');
  content := regexp_replace(content, '"(?![a-z0-9]+(_[a-z0-9]+)+")[^"]*"', '"…"', 'g');
  return regexp_replace(
    content, '(?<![[:alpha:]]|reading |setting |evaluating )''[^'']*''', '''…''', 'g'
  );
end
$$;

create function private.clean_error_message(message text) returns text
language sql immutable set search_path = ''
as $$
  select left(regexp_replace(
    private.remove_personal_data(left(message, 1000)),
    '[0-9][0-9 .-]{3,}[0-9]', '[number]', 'g'
  ), 300)
$$;

create function private.clean_error_screen(screen text) returns text
language sql immutable set search_path = ''
as $$
  select left(regexp_replace(
    private.remove_personal_data(regexp_replace(left(screen, 500), '[?#].*', '')),
    '[0-9]{3,}', '[number]', 'g'
  ), 100)
$$;

create function private.clean_error_stack(stack text) returns text
language sql immutable set search_path = ''
as $$
  select left(string_agg(
    private.remove_personal_data(regexp_replace(trim(line), 'https?://[^/[:space:])]+', '', 'g')),
    E'\n' order by place
  ), 1500)
  from (
    select line, place
    from regexp_split_to_table(left(stack, 5000), '\r?\n') with ordinality as lines (line, place)
    where line ~ '^\s*at \S.*:[0-9]+:[0-9]+\)?$' or line ~ '^\S*@\S+:[0-9]+:[0-9]+$'
    order by place
    limit 8
  ) as code_places
$$;

create function private.may_send_error(user_id uuid) returns boolean
language sql set search_path = ''
as $$
  insert into private.error_log_limits as limits (user_id, started_at, sent)
  values (may_send_error.user_id, now(), 1)
  on conflict on constraint error_log_limits_pkey do update set
    started_at = case when limits.started_at > now() - interval '1 minute' then limits.started_at else now() end,
    sent = case when limits.started_at > now() - interval '1 minute' then limits.sent + 1 else 1 end
  returning sent <= 20
$$;

create function private.brand_at_address(subdomain text) returns uuid
language sql stable set search_path = ''
as $$
  select id from public.brands
  where id in (select private.accessible_brand_ids())
  order by brands.subdomain is distinct from brand_at_address.subdomain, created_at, id
  limit 1
$$;

create function public.record_error(
  message text,
  screen text,
  stack text default null,
  app_version text default null,
  brand_subdomain text default null,
  times integer default 1
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  sender uuid := (select auth.uid());
  recorded_id uuid;
begin
  if sender is not null and not private.may_send_error(sender) then
    return null;
  end if;

  insert into private.error_logs as logs (
    source, message, screen, stack, app_version, device, brand_id, staff_id, occurrences
  ) values (
    case when sender is null then 'edge_function' else 'app' end,
    private.clean_error_message(record_error.message),
    private.clean_error_screen(record_error.screen),
    private.clean_error_stack(record_error.stack),
    left(record_error.app_version, 100),
    private.request_header('x-device'),
    private.brand_at_address(record_error.brand_subdomain),
    (select staff.id from public.staff where staff.user_id = sender),
    least(greatest(coalesce(record_error.times, 1), 1), 100)
  )
  on conflict on constraint error_logs_source_message_screen_key do update set
    occurrences = logs.occurrences + excluded.occurrences,
    last_seen_at = now(),
    stack = coalesce(excluded.stack, logs.stack),
    app_version = coalesce(excluded.app_version, logs.app_version),
    device = coalesce(excluded.device, logs.device),
    brand_id = coalesce(excluded.brand_id, logs.brand_id),
    staff_id = coalesce(excluded.staff_id, logs.staff_id)
  returning logs.id into recorded_id;

  return recorded_id;
end
$$;

revoke execute on function public.record_error(text, text, text, text, text, integer) from public, anon;
grant execute on function public.record_error(text, text, text, text, text, integer)
to authenticated, service_role;
