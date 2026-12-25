alter table public.audit_log add column parent_id uuid;
create index audit_log_parent_id_id_idx on public.audit_log (parent_id, id desc) where parent_id is not null;
create index audit_log_record_id_id_idx on public.audit_log (record_id, id desc);
drop index public.audit_log_record_id_idx;

create or replace function private.write_audit_log() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  new_row jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  current_row jsonb := coalesce(new_row, old_row);
  before_data jsonb := old_row;
  after_data jsonb := new_row;
  entry_brand_id uuid;
  entry_company_id uuid;
  used_permission_id uuid := nullif(current_setting('app.permission_id', true), '')::uuid;
begin
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(key, old_row -> key), jsonb_object_agg(key, new_row -> key)
    into before_data, after_data
    from jsonb_object_keys(new_row) as key
    where old_row -> key is distinct from new_row -> key;

    if after_data is null then
      return null;
    end if;
  end if;

  entry_brand_id := case
    when tg_table_name = 'brands' then current_row ->> 'id'
    else current_row ->> 'brand_id'
  end::uuid;

  entry_company_id := coalesce(
    case when tg_table_name = 'companies' then current_row ->> 'id' else current_row ->> 'company_id' end::uuid,
    (select brands.company_id from public.brands where brands.id = entry_brand_id)
  );

  insert into public.audit_log (
    company_id,
    brand_id,
    table_name,
    record_id,
    parent_id,
    document_number,
    action,
    before_data,
    after_data,
    staff_id,
    device,
    app_version,
    reason,
    permission_id,
    permission_granted_by
  ) values (
    entry_company_id,
    entry_brand_id,
    tg_table_name,
    coalesce(current_row ->> 'id', current_row ->> 'staff_id', current_row ->> 'brand_id')::uuid,
    case when tg_nargs > 0 then (current_row ->> tg_argv[0])::uuid end,
    current_row ->> 'document_number',
    private.audit_action_for(tg_op, tg_table_name, old_row, new_row),
    before_data,
    after_data,
    private.current_staff_id(),
    private.request_header('x-device'),
    private.request_header('x-app-version'),
    nullif(current_setting('app.reason', true), ''),
    used_permission_id,
    (select granted_by from public.staff_permissions where id = used_permission_id)
  );

  return null;
end
$$;

drop trigger write_audit_log on public.company_owners;
create trigger write_audit_log after insert or update or delete on public.company_owners
for each row execute function private.write_audit_log('staff_id');

drop trigger write_audit_log on public.staff_brand_roles;
create trigger write_audit_log after insert or update or delete on public.staff_brand_roles
for each row execute function private.write_audit_log('staff_id');

drop trigger write_audit_log on public.staff_permissions;
create trigger write_audit_log after insert or update or delete on public.staff_permissions
for each row execute function private.write_audit_log('staff_id');

drop trigger write_audit_log on public.staff_locations;
create trigger write_audit_log after insert or update or delete on public.staff_locations
for each row execute function private.write_audit_log('staff_id');

create table private.secret_columns (
  table_name text not null,
  column_name text not null,
  permission public.staff_permission not null,
  primary key (table_name, column_name)
);

alter table private.secret_columns enable row level security;

create view private.record_names as
  select id, coalesce(full_name, username) as name from public.staff
  union all
  select id, name from public.brands
  union all
  select id, name from public.locations
  union all
  select id, name from public.sizes;

create function private.names_in(data jsonb) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_object_agg(named.id, named.name), '{}')
  from private.record_names as named
  where named.id = any (array(
    select value::uuid from jsonb_each_text(data)
    where value ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
  ))
$$;

create function private.read_record_history(
  table_name text,
  record_id uuid,
  after_id bigint,
  page_size integer
) returns table (
  id bigint,
  source_table text,
  action public.audit_action,
  before_data jsonb,
  after_data jsonb,
  hidden_columns text[],
  names jsonb,
  staff_name text,
  occurred_at timestamptz,
  reason text,
  permission_granted_by text
)
language sql stable security definer set search_path = ''
as $$
  select
    entry.id,
    entry.table_name,
    entry.action,
    entry.before_data - secret.columns,
    entry.after_data - secret.columns,
    secret.columns,
    private.names_in(coalesce(entry.before_data, '{}') - secret.columns)
      || private.names_in(coalesce(entry.after_data, '{}') - secret.columns),
    (select name from private.record_names as named where named.id = entry.staff_id),
    entry.occurred_at,
    entry.reason,
    (select name from private.record_names as named where named.id = entry.permission_granted_by)
  from public.audit_log as entry
  cross join lateral (
    select array(
      select hidden.column_name
      from private.secret_columns as hidden
      where hidden.table_name = entry.table_name
        and (entry.before_data ? hidden.column_name or entry.after_data ? hidden.column_name)
        and not coalesce(private.holds_permission(entry.brand_id, hidden.permission), false)
      order by hidden.column_name
    ) as columns
  ) as secret
  where (
      entry.record_id = read_record_history.record_id and entry.table_name = read_record_history.table_name
      or entry.parent_id = read_record_history.record_id
    )
    and (read_record_history.after_id is null or entry.id < read_record_history.after_id)
    and (entry.brand_id is null or entry.brand_id in (select private.accessible_brand_ids()))
    and (
      entry.action <> 'permission'
      or entry.brand_id is null
      or entry.brand_id in (select private.managed_brand_ids())
      or read_record_history.record_id = (select private.current_staff_id())
    )
  order by entry.id desc
  limit least(greatest(read_record_history.page_size, 1), 100)
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.read_record_history(text, uuid, bigint, integer) to authenticated;

create function public.list_record_history(
  table_name text,
  record_id uuid,
  after_id bigint default null,
  page_size integer default 30
) returns table (
  id bigint,
  source_table text,
  action public.audit_action,
  before_data jsonb,
  after_data jsonb,
  hidden_columns text[],
  names jsonb,
  staff_name text,
  occurred_at timestamptz,
  reason text,
  permission_granted_by text
)
language plpgsql stable security invoker set search_path = ''
as $$
declare
  readable boolean;
begin
  execute format('select exists (select from public.%I as record where record.id = $1)', list_record_history.table_name)
  into readable using list_record_history.record_id;

  if not readable then
    raise exception 'Not allowed to read this history' using errcode = '42501';
  end if;

  return query select * from private.read_record_history(
    list_record_history.table_name,
    list_record_history.record_id,
    list_record_history.after_id,
    list_record_history.page_size
  );
end
$$;

grant execute on function public.list_record_history(text, uuid, bigint, integer) to authenticated;
