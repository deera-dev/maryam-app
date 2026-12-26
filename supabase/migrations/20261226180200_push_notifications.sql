create table private.push_devices (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  staff_id uuid not null references public.staff (id),
  endpoint text not null unique check (
    length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
  ),
  public_key text not null check (public_key ~ '^[A-Za-z0-9_-]{87}$'),
  auth_secret text not null check (auth_secret ~ '^[A-Za-z0-9_-]{22}$'),
  created_at timestamptz not null default now()
);

create index push_devices_staff_id_idx on private.push_devices (staff_id, brand_id);
create index push_devices_brand_id_idx on private.push_devices (brand_id);

create table private.push_deliveries (
  id uuid primary key default gen_random_uuid(),
  push_device_id uuid not null references private.push_devices (id) on delete cascade,
  notification_id uuid references private.notifications (id) on delete cascade,
  created_at timestamptz not null default now(),
  tried_at timestamptz,
  tries smallint not null default 0,
  unique (push_device_id, notification_id)
);

create index push_deliveries_notification_id_idx on private.push_deliveries (notification_id);

alter table private.push_devices enable row level security;
alter table private.push_deliveries enable row level security;

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'push_request_key')
where not exists (select from vault.secrets where name = 'push_request_key');

create function private.read_secret(name text) returns text
language sql stable set search_path = ''
as $$
  select secrets.decrypted_secret from vault.decrypted_secrets as secrets where secrets.name = read_secret.name
$$;

create function private.request_push() returns void
language plpgsql set search_path = ''
as $$
declare
  project_url text := private.read_secret('project_url');
begin
  if project_url is not null then
    perform net.http_post(
      url := project_url || '/functions/v1/send-notifications',
      headers := jsonb_build_object(
        'content-type', 'application/json', 'x-push-key', private.read_secret('push_request_key')
      ),
      timeout_milliseconds := 60000
    );
  end if;
end
$$;

create function private.queue_push() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into private.push_deliveries (push_device_id, notification_id)
  select devices.id, new.id
  from private.push_devices as devices
  where devices.staff_id = new.staff_id and devices.brand_id = new.brand_id;
  return null;
end
$$;

create trigger queue_push after insert on private.notifications
for each row when (new.kind in ('daily_summary', 'problem_report_done'))
execute function private.queue_push();

create function public.get_push_key() returns text
language sql stable security definer set search_path = ''
as $$ select private.read_secret('push_public_key') where (select private.current_staff_id()) is not null $$;

create function public.try_push_device(endpoint text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  insert into private.push_deliveries (push_device_id)
  select devices.id from private.push_devices as devices
  where devices.endpoint = try_push_device.endpoint
    and devices.staff_id = (select private.current_staff_id())
    and not exists (
      select from private.push_deliveries as waiting
      where waiting.push_device_id = devices.id and waiting.notification_id is null
    );
  if found then
    perform private.request_push();
  end if;
end
$$;

create function public.save_push_device(
  brand_id uuid,
  endpoint text,
  public_key text,
  auth_secret text
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if save_push_device.brand_id is null
    or save_push_device.brand_id not in (select private.accessible_brand_ids()) then
    raise exception 'Staff cannot open this brand' using errcode = '42501';
  end if;

  delete from private.push_devices as devices
  where devices.endpoint = save_push_device.endpoint
    and devices.staff_id <> (select private.current_staff_id());

  insert into private.push_devices as devices (brand_id, staff_id, endpoint, public_key, auth_secret)
  values (
    save_push_device.brand_id,
    private.current_staff_id(),
    save_push_device.endpoint,
    save_push_device.public_key,
    save_push_device.auth_secret
  )
  on conflict on constraint push_devices_endpoint_key do update set
    brand_id = excluded.brand_id, public_key = excluded.public_key, auth_secret = excluded.auth_secret;

  perform public.try_push_device(save_push_device.endpoint);
end
$$;

create function public.keep_push_device(endpoint text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  reader_id uuid := private.current_staff_id();
begin
  if reader_id is null then
    raise exception 'Staff is not active' using errcode = '42501';
  end if;
  delete from private.push_devices as devices
  where devices.endpoint = keep_push_device.endpoint and devices.staff_id <> reader_id;
  return exists (
    select from private.push_devices as devices where devices.endpoint = keep_push_device.endpoint
  );
end
$$;

create function public.remove_push_device(endpoint text) returns void
language sql security definer set search_path = ''
as $$
  delete from private.push_devices as devices
  where devices.endpoint = remove_push_device.endpoint
    and devices.staff_id = (select private.current_staff_id())
$$;

create function private.require_push_request(push_key text) returns void
language plpgsql stable set search_path = ''
as $$
begin
  if require_push_request.push_key is distinct from private.read_secret('push_request_key') then
    raise exception 'The push key is wrong' using errcode = '42501';
  end if;
end
$$;

create function private.stored_push_keys() returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object('public', stored.public_key, 'private', stored.private_key)
  from (
    select private.read_secret('push_public_key') as public_key, private.read_secret('push_private_key') as private_key
  ) as stored
  where num_nulls(stored.public_key, stored.private_key) = 0
$$;

create function public.save_push_keys(push_key text, public_key text, private_key text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_push_request(save_push_keys.push_key);
  perform pg_advisory_xact_lock(hashtextextended('push_keys', 0));
  if private.stored_push_keys() is null then
    delete from vault.secrets where name in ('push_public_key', 'push_private_key');
    delete from private.push_devices where true;
    perform vault.create_secret(save_push_keys.public_key, 'push_public_key');
    perform vault.create_secret(save_push_keys.private_key, 'push_private_key');
  end if;
  return private.stored_push_keys();
end
$$;

create function public.begin_push(push_key text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  deliveries jsonb;
begin
  perform private.require_push_request(begin_push.push_key);

  with picked as (
    select waiting.id
    from private.push_deliveries as waiting
    where waiting.tries < 5
      and (waiting.tried_at is null or waiting.tried_at < now() - interval '4 minutes')
      and waiting.created_at > now() - interval '6 hours'
    order by waiting.created_at
    limit 100
    for update skip locked
  ), claimed as (
    update private.push_deliveries as waiting set tried_at = now(), tries = waiting.tries + 1
    from picked where waiting.id = picked.id
    returning waiting.*
  )
  select jsonb_agg(jsonb_build_object(
    'id', claimed.id,
    'endpoint', devices.endpoint,
    'public_key', devices.public_key,
    'auth_secret', devices.auth_secret,
    'notification_id', notices.id,
    'kind', notices.kind,
    'summary_day', notices.summary_day,
    'summary_counts', notices.summary_counts
  ))
  into deliveries
  from claimed
  join private.push_devices as devices on devices.id = claimed.push_device_id
  join public.staff on staff.id = devices.staff_id and staff.status = 'active'
  left join private.notifications as notices on notices.id = claimed.notification_id;

  return jsonb_build_object('keys', private.stored_push_keys(), 'deliveries', coalesce(deliveries, '[]'));
end
$$;

create function public.finish_push(push_key text, sent_ids uuid[], gone_ids uuid[]) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_push_request(finish_push.push_key);
  delete from private.push_devices as devices
  using private.push_deliveries as waiting
  where waiting.push_device_id = devices.id and waiting.id = any (finish_push.gone_ids);
  delete from private.push_deliveries as waiting where waiting.id = any (finish_push.sent_ids);
end
$$;

create function private.send_notifications() returns void
language plpgsql set search_path = ''
as $$
begin
  perform private.tell_due_summaries();
  delete from private.push_deliveries as waiting
  where waiting.tries >= 5 or waiting.created_at < now() - interval '6 hours';
  if private.stored_push_keys() is null or exists (select from private.push_deliveries) then
    perform private.request_push();
  end if;
end
$$;

revoke execute on function
  private.read_secret(text),
  private.request_push(),
  private.queue_push(),
  private.require_push_request(text),
  private.stored_push_keys(),
  private.send_notifications()
from public, anon;
revoke execute on function
  public.save_push_keys(text, text, text),
  public.begin_push(text),
  public.finish_push(text, uuid[], uuid[])
from public, anon, authenticated;
grant execute on function
  public.save_push_keys(text, text, text),
  public.begin_push(text),
  public.finish_push(text, uuid[], uuid[])
to service_role;
grant execute on function
  public.get_push_key(),
  public.save_push_device(uuid, text, text, text),
  public.keep_push_device(text),
  public.try_push_device(text),
  public.remove_push_device(text)
to authenticated;

select cron.schedule('send-notifications', '*/5 * * * *', 'select private.send_notifications()');
select cron.schedule(
  'tidy-cron-history', '30 19 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$
);
