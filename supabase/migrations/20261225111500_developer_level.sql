create table public.company_developers (
  company_id uuid not null,
  staff_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (company_id, staff_id),
  foreign key (company_id, staff_id) references public.company_owners (company_id, staff_id)
);

create index company_developers_staff_id_idx on public.company_developers (staff_id, company_id);

alter table public.company_developers enable row level security;
grant select on public.company_developers to authenticated;

create policy "owners read the developers of their company" on public.company_developers
for select to authenticated
using (company_id in (select private.owned_company_ids()));

create or replace function private.audit_action_for(
  operation text,
  table_name text,
  old_row jsonb,
  new_row jsonb
) returns public.audit_action
language sql immutable set search_path = ''
as $$
  select case
    when table_name in ('company_owners', 'company_developers', 'staff_brand_roles', 'staff_permissions')
      then 'permission'
    when operation = 'INSERT' then 'create'
    when operation = 'DELETE' then 'delete'
    when table_name = 'staff' and old_row -> 'status' <> new_row -> 'status' then 'permission'
    when old_row ->> 'voided_at' is null and new_row ->> 'voided_at' is not null then 'void'
    when old_row ->> 'archived_at' is null and new_row ->> 'archived_at' is not null then 'archive'
    when old_row ->> 'archived_at' is not null and new_row ->> 'archived_at' is null then 'restore'
    else 'update'
  end::public.audit_action
$$;

create trigger write_audit_log after insert or update or delete on public.company_developers
for each row execute function private.write_audit_log('staff_id');

create function private.developed_company_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select company_id from public.company_developers
  where staff_id = (select private.current_staff_id())
$$;

create function private.is_developer(staff_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.company_developers as developers
    where developers.staff_id = is_developer.staff_id
  )
$$;

create function private.may_change_developer(staff_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select not private.is_developer(may_change_developer.staff_id)
    or exists (select private.developed_company_ids())
$$;

create function private.can_set_password(staff_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.staff
    where staff.id = can_set_password.staff_id
      and staff.company_id in (select private.developed_company_ids())
      and staff.user_id is not null
      and staff.status <> 'closed'
  ) and not private.is_developer(can_set_password.staff_id)
$$;

create function private.make_developer(username text) returns void
language plpgsql set search_path = ''
as $$
declare
  new_developer public.staff;
begin
  update public.staff set status = 'active'
  where staff.username = make_developer.username
  returning * into strict new_developer;

  insert into public.company_owners (company_id, staff_id)
  values (new_developer.company_id, new_developer.id)
  on conflict do nothing;

  insert into public.company_developers (company_id, staff_id)
  values (new_developer.company_id, new_developer.id)
  on conflict do nothing;
end
$$;

create or replace function private.reset_staff_password(staff_id uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  login_id uuid;
begin
  if not private.can_set_password(reset_staff_password.staff_id) then
    raise exception 'Only the developer sets the password of someone else' using errcode = '42501';
  end if;

  update public.staff set password_reset_at = now()
  where staff.id = reset_staff_password.staff_id
  returning staff.user_id into login_id;
  return login_id;
end
$$;

revoke execute on function
  private.developed_company_ids(),
  private.is_developer(uuid),
  private.may_change_developer(uuid),
  private.can_set_password(uuid),
  private.make_developer(text)
from public, anon;
grant execute on function
  private.may_change_developer(uuid),
  private.can_set_password(uuid)
to authenticated;

create or replace function public.set_staff_access(
  staff_id uuid,
  brand_id uuid,
  roles public.staff_role[],
  location_ids uuid[] default '{}',
  permissions public.staff_permission[] default null
) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  target_company_id uuid := (
    select brands.company_id from public.brands
    where brands.id = set_staff_access.brand_id
      and brands.id in (select private.managed_brand_ids())
  );
  is_brand_owner boolean := set_staff_access.brand_id in (select private.owned_brand_ids());
begin
  if target_company_id is null
    or set_staff_access.staff_id not in (select private.visible_staff_ids())
    or permissions is not null and not is_brand_owner
    or not private.may_change_developer(set_staff_access.staff_id)
  then
    raise exception 'Not allowed to change this access' using errcode = '42501';
  end if;

  if set_staff_access.staff_id = private.current_staff_id() and not is_brand_owner then
    raise exception 'Admins cannot change their own access' using errcode = 'SF003';
  end if;

  insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
  select target_company_id, set_staff_access.staff_id, set_staff_access.brand_id, wanted.role
  from unnest(set_staff_access.roles) as wanted (role)
  on conflict do nothing;

  delete from public.staff_brand_roles as current
  where current.staff_id = set_staff_access.staff_id
    and current.brand_id = set_staff_access.brand_id
    and current.role <> all (set_staff_access.roles);

  if not private.has_role(set_staff_access.staff_id) then
    raise exception 'Active staff need a role' using errcode = 'SF001';
  end if;

  if cardinality(set_staff_access.roles) = 0 then
    return;
  end if;

  insert into public.staff_locations (company_id, staff_id, brand_id, location_id)
  select target_company_id, set_staff_access.staff_id, set_staff_access.brand_id, wanted.location_id
  from unnest(set_staff_access.location_ids) as wanted (location_id)
  on conflict do nothing;

  delete from public.staff_locations as current
  where current.staff_id = set_staff_access.staff_id
    and current.brand_id = set_staff_access.brand_id
    and current.location_id <> all (set_staff_access.location_ids);

  if set_staff_access.permissions is null then
    return;
  end if;

  insert into public.staff_permissions (company_id, staff_id, brand_id, permission)
  select target_company_id, set_staff_access.staff_id, set_staff_access.brand_id, wanted.permission
  from unnest(set_staff_access.permissions) as wanted (permission)
  on conflict do nothing;

  delete from public.staff_permissions as current
  where current.staff_id = set_staff_access.staff_id
    and current.brand_id = set_staff_access.brand_id
    and current.permission <> all (set_staff_access.permissions);
end
$$;

drop function public.list_staff(
  uuid, text, public.staff_role[], public.staff_status[], uuid[], public.staff_sort, uuid, integer
);
drop function public.get_staff(uuid, uuid);

create function public.list_staff(
  brand_id uuid,
  search text default '',
  only_roles public.staff_role[] default '{}',
  only_statuses public.staff_status[] default '{}',
  only_location_ids uuid[] default '{}',
  sort public.staff_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  username text,
  full_name text,
  status public.staff_status,
  created_at timestamptz,
  is_owner boolean,
  is_developer boolean,
  roles public.staff_role[]
)
language plpgsql stable security invoker set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_staff.search);
begin
  perform private.require_manager(list_staff.brand_id);

  return query
  with sorted as (
    select
      staff.*,
      staff.status <> 'pending' as is_handled,
      case when sort = 'name' then lower(coalesce(staff.full_name, staff.username)) else '' end as text_key,
      case sort
        when 'newest' then -extract(epoch from staff.created_at)
        when 'oldest' then extract(epoch from staff.created_at)
        else 0
      end as number_key
    from public.staff
  )
  select
    sorted.id,
    sorted.username,
    sorted.full_name,
    sorted.status,
    sorted.created_at,
    exists (select from public.company_owners as owners where owners.staff_id = sorted.id),
    exists (select from public.company_developers as developers where developers.staff_id = sorted.id),
    array(
      select given.role from public.staff_brand_roles as given
      where given.staff_id = sorted.id and given.brand_id = list_staff.brand_id
      order by given.role
    )
  from sorted
  where (sorted.username ilike pattern or sorted.full_name ilike pattern)
    and case
      when cardinality(only_statuses) = 0 then sorted.status <> 'closed'
      else sorted.status = any (only_statuses)
    end
    and (
      cardinality(only_roles) = 0
      or exists (
        select from public.staff_brand_roles as given
        where given.staff_id = sorted.id
          and given.brand_id = list_staff.brand_id
          and given.role = any (only_roles)
      )
    )
    and (
      cardinality(only_location_ids) = 0
      or exists (
        select from public.staff_locations as placed
        where placed.staff_id = sorted.id and placed.location_id = any (only_location_ids)
      )
    )
    and (
      after_id is null
      or (sorted.is_handled, sorted.text_key, sorted.number_key, sorted.id) > (
        select last_seen.is_handled, last_seen.text_key, last_seen.number_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.is_handled, sorted.text_key, sorted.number_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.get_staff(brand_id uuid, staff_id uuid) returns table (
  id uuid,
  username text,
  full_name text,
  phone text,
  status public.staff_status,
  created_at timestamptz,
  is_owner boolean,
  is_developer boolean,
  roles public.staff_role[],
  location_ids uuid[],
  permissions public.staff_permission[],
  can_change_status boolean,
  can_change_access boolean,
  can_give_permissions boolean,
  can_set_password boolean
)
language plpgsql stable security invoker set search_path = ''
as $$
#variable_conflict use_column
declare
  is_brand_owner boolean := get_staff.brand_id in (select private.owned_brand_ids());
begin
  perform private.require_manager(get_staff.brand_id);

  return query
  select
    staff.id,
    staff.username,
    staff.full_name,
    staff.phone,
    staff.status,
    staff.created_at,
    exists (select from public.company_owners as owners where owners.staff_id = staff.id),
    exists (select from public.company_developers as developers where developers.staff_id = staff.id),
    array(
      select given.role from public.staff_brand_roles as given
      where given.staff_id = staff.id and given.brand_id = get_staff.brand_id
      order by given.role
    ),
    array(
      select placed.location_id from public.staff_locations as placed
      where placed.staff_id = staff.id and placed.brand_id = get_staff.brand_id
    ),
    array(
      select given.permission from public.staff_permissions as given
      where given.staff_id = staff.id and given.brand_id = get_staff.brand_id
      order by given.permission
    ),
    staff.id in (select private.manageable_staff_ids()),
    private.may_change_developer(staff.id) and (
      is_brand_owner
      or staff.id in (select private.approved_staff_ids())
        and staff.id <> (select private.current_staff_id())
    ),
    is_brand_owner,
    private.can_set_password(staff.id)
  from public.staff
  where staff.id = get_staff.staff_id;
end
$$;

grant execute on function
  public.list_staff(uuid, text, public.staff_role[], public.staff_status[], uuid[], public.staff_sort, uuid, integer),
  public.get_staff(uuid, uuid)
to authenticated;
