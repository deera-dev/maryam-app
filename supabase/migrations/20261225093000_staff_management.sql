alter table public.locations add constraint locations_id_brand_id_key unique (id, brand_id);

create table public.staff_locations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  staff_id uuid not null,
  brand_id uuid not null,
  location_id uuid not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (staff_id, location_id),
  foreign key (staff_id, company_id) references public.staff (id, company_id),
  foreign key (brand_id, company_id) references public.brands (id, company_id),
  foreign key (location_id, brand_id) references public.locations (id, brand_id)
);

create index staff_locations_brand_id_location_id_idx on public.staff_locations (brand_id, location_id);
create index staff_locations_location_id_idx on public.staff_locations (location_id, brand_id);
create index staff_locations_created_by_idx on public.staff_locations (created_by);

alter table public.staff_locations enable row level security;
grant select, insert (company_id, staff_id, brand_id, location_id), delete
on public.staff_locations to authenticated;

create policy "staff read their locations and managers read locations of their staff"
on public.staff_locations for select to authenticated
using (
  staff_id = (select private.current_staff_id())
  or brand_id in (select private.managed_brand_ids())
);

create policy "managers place staff in their brands" on public.staff_locations
for insert to authenticated
with check (
  brand_id in (select private.managed_brand_ids())
  and staff_id in (select private.visible_staff_ids())
);

create policy "managers move staff in their brands" on public.staff_locations
for delete to authenticated
using (brand_id in (select private.managed_brand_ids()));

create trigger write_audit_log after insert or update or delete on public.staff_locations
for each row execute function private.write_audit_log();

create or replace function private.visible_staff_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select private.current_staff_id()
  union
  select id from public.staff
  where company_id in (select private.owned_company_ids())
  union
  select staff_id from public.staff_brand_roles
  where brand_id in (select private.managed_brand_ids())
  union
  select staff.id from public.staff
  where staff.company_id = (select private.current_company_id())
    and exists (select private.managed_brand_ids())
    and (
      staff.status = 'pending'
      or staff.status = 'closed'
        and not exists (select from public.staff_brand_roles as roles where roles.staff_id = staff.id)
        and not exists (select from public.company_owners as owners where owners.staff_id = staff.id)
    )
$$;

create function private.manageable_staff_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select staff.id from public.staff
  where staff.id in (select private.visible_staff_ids())
    and staff.id <> (select private.current_staff_id())
    and exists (select private.managed_brand_ids())
    and not exists (select from public.company_owners as owners where owners.staff_id = staff.id)
    and not exists (
      select from public.staff_brand_roles as roles
      where roles.staff_id = staff.id
        and roles.brand_id not in (select private.managed_brand_ids())
    )
$$;

create function private.has_role(staff_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.staff_brand_roles as roles where roles.staff_id = has_role.staff_id
  ) or exists (
    select from public.company_owners as owners where owners.staff_id = has_role.staff_id
  )
$$;

create function private.require_manager(brand_id uuid) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if require_manager.brand_id is null
    or require_manager.brand_id not in (select private.managed_brand_ids())
  then
    raise exception 'Only owners and admins of this brand can do this' using errcode = '42501';
  end if;
end
$$;

create function private.change_staff_status(
  staff_id uuid,
  expected public.staff_status,
  next public.staff_status
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if change_staff_status.staff_id not in (select private.manageable_staff_ids()) then
    raise exception 'This account belongs to someone else to manage' using errcode = '42501';
  end if;

  update public.staff set status = next
  where staff.id = change_staff_status.staff_id and staff.status = expected;

  if not found then
    raise exception 'Someone else already changed this account' using errcode = 'SF002';
  end if;
end
$$;

create function private.drop_leftover_access() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select from public.staff_brand_roles as roles
    where roles.staff_id = old.staff_id and roles.brand_id = old.brand_id
  ) then
    delete from public.staff_permissions as permissions
    where permissions.staff_id = old.staff_id and permissions.brand_id = old.brand_id;
    delete from public.staff_locations as locations
    where locations.staff_id = old.staff_id and locations.brand_id = old.brand_id;
  end if;
  return null;
end
$$;

create trigger drop_leftover_access after delete on public.staff_brand_roles
for each row execute function private.drop_leftover_access();

create function private.search_pattern(search text) returns text
language sql immutable set search_path = ''
as $$
  select '%' || regexp_replace(trim(coalesce(search, '')), '([\\%_])', '\\\1', 'g') || '%'
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  private.manageable_staff_ids(),
  private.has_role(uuid),
  private.require_manager(uuid),
  private.change_staff_status(uuid, public.staff_status, public.staff_status),
  private.search_pattern(text)
to authenticated;

create function public.set_staff_access(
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

create function public.approve_staff(
  staff_id uuid,
  brand_id uuid,
  roles public.staff_role[],
  location_ids uuid[] default '{}',
  permissions public.staff_permission[] default null
) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  perform public.set_staff_access(
    approve_staff.staff_id,
    approve_staff.brand_id,
    approve_staff.roles,
    approve_staff.location_ids,
    approve_staff.permissions
  );
  perform private.change_staff_status(approve_staff.staff_id, 'pending', 'active');
end
$$;

create function public.close_staff(staff_id uuid, reason text default null) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  current_status public.staff_status := (
    select staff.status from public.staff where staff.id = close_staff.staff_id
  );
begin
  if current_status = 'closed' then
    raise exception 'Someone else already changed this account' using errcode = 'SF002';
  end if;
  perform set_config('app.reason', left(trim(coalesce(close_staff.reason, '')), 500), true);
  perform private.change_staff_status(close_staff.staff_id, current_status, 'closed');
end
$$;

create function public.reopen_staff(staff_id uuid) returns public.staff_status
language plpgsql security invoker set search_path = ''
as $$
declare
  next_status public.staff_status := case
    when private.has_role(reopen_staff.staff_id) then 'active' else 'pending'
  end;
begin
  perform private.change_staff_status(reopen_staff.staff_id, 'closed', next_status);
  return next_status;
end
$$;

create type public.staff_sort as enum ('name', 'newest', 'oldest');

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
  roles public.staff_role[],
  location_ids uuid[],
  permissions public.staff_permission[],
  can_change_status boolean,
  can_change_access boolean,
  can_give_permissions boolean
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
    is_brand_owner or staff.id <> (select private.current_staff_id()),
    is_brand_owner
  from public.staff
  where staff.id = get_staff.staff_id;
end
$$;

grant execute on function
  public.set_staff_access(uuid, uuid, public.staff_role[], uuid[], public.staff_permission[]),
  public.approve_staff(uuid, uuid, public.staff_role[], uuid[], public.staff_permission[]),
  public.close_staff(uuid, text),
  public.reopen_staff(uuid),
  public.list_staff(uuid, text, public.staff_role[], public.staff_status[], uuid[], public.staff_sort, uuid, integer),
  public.get_staff(uuid, uuid)
to authenticated;
