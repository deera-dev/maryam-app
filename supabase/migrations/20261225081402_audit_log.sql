create type public.audit_action as enum (
  'create',
  'update',
  'archive',
  'restore',
  'void',
  'permission',
  'delete'
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies (id),
  brand_id uuid references public.brands (id),
  table_name text not null,
  record_id uuid not null,
  document_number text,
  action public.audit_action not null,
  before_data jsonb,
  after_data jsonb,
  staff_id uuid references public.staff (id),
  occurred_at timestamptz not null default now(),
  device text,
  app_version text,
  reason text,
  permission_id uuid,
  permission_granted_by uuid references public.staff (id)
);

create index audit_log_company_id_occurred_at_idx on public.audit_log (company_id, occurred_at desc);
create index audit_log_brand_id_occurred_at_idx on public.audit_log (brand_id, occurred_at desc);
create index audit_log_record_id_idx on public.audit_log (record_id, table_name, occurred_at desc);
create index audit_log_staff_id_occurred_at_idx on public.audit_log (staff_id, occurred_at desc);
create index audit_log_permission_granted_by_idx on public.audit_log (permission_granted_by);

alter table public.audit_log enable row level security;
grant select on public.audit_log to authenticated;

create policy "owners read the history of their company" on public.audit_log
for select to authenticated
using (company_id in (select private.owned_company_ids()));

create function private.refuse_audit_change() returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'History cannot be changed or removed' using errcode = '55000';
end
$$;

create trigger refuse_change before update or delete on public.audit_log
for each row execute function private.refuse_audit_change();

create trigger refuse_truncate before truncate on public.audit_log
for each statement execute function private.refuse_audit_change();

create function private.request_header(name text) returns text
language sql stable set search_path = ''
as $$
  select left(nullif(current_setting('request.headers', true), '')::jsonb ->> name, 100)
$$;

create function private.audit_action_for(
  operation text,
  table_name text,
  old_row jsonb,
  new_row jsonb
) returns public.audit_action
language sql immutable set search_path = ''
as $$
  select case
    when table_name in ('company_owners', 'staff_brand_roles', 'staff_permissions') then 'permission'
    when operation = 'INSERT' then 'create'
    when operation = 'DELETE' then 'delete'
    when table_name = 'staff' and old_row -> 'status' <> new_row -> 'status' then 'permission'
    when old_row ->> 'voided_at' is null and new_row ->> 'voided_at' is not null then 'void'
    when old_row ->> 'archived_at' is null and new_row ->> 'archived_at' is not null then 'archive'
    when old_row ->> 'archived_at' is not null and new_row ->> 'archived_at' is null then 'restore'
    else 'update'
  end::public.audit_action
$$;

create function private.write_audit_log() returns trigger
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

create function private.require_permission(
  brand_id uuid,
  permission public.staff_permission
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  used_permission_id uuid;
begin
  if require_permission.brand_id in (select private.owned_brand_ids()) then
    perform set_config('app.permission_id', '', true);
    return;
  end if;

  select granted.id into used_permission_id
  from public.staff_permissions as granted
  where granted.staff_id = (select private.current_staff_id())
    and granted.brand_id = require_permission.brand_id
    and granted.permission = require_permission.permission;

  if used_permission_id is null then
    raise exception 'Permission % is required', require_permission.permission using errcode = '42501';
  end if;

  perform set_config('app.permission_id', used_permission_id::text, true);
end
$$;

create trigger write_audit_log after insert or update or delete on public.companies
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.staff
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.company_owners
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.brands
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.staff_brand_roles
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.staff_permissions
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.brand_settings
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.locations
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.sizes
for each row execute function private.write_audit_log();
