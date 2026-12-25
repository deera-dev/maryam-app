create function private.approved_staff_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select staff.id from public.staff
  where staff.id in (select private.visible_staff_ids())
    and staff.status <> 'pending'
    and private.has_role(staff.id)
$$;

revoke execute on function private.approved_staff_ids() from public, anon;
grant execute on function private.approved_staff_ids() to authenticated;

create or replace function private.manageable_staff_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select staff.id from public.staff
  where staff.id <> (select private.current_staff_id())
    and not exists (select from public.company_owners as owners where owners.staff_id = staff.id)
    and (
      staff.company_id in (select private.owned_company_ids())
      or staff.id in (select private.approved_staff_ids())
        and exists (select private.managed_brand_ids())
        and not exists (
          select from public.staff_brand_roles as roles
          where roles.staff_id = staff.id
            and roles.brand_id not in (select private.managed_brand_ids())
        )
    )
$$;

alter policy "managers give roles in their brands" on public.staff_brand_roles
with check (
  brand_id in (select private.owned_brand_ids())
    and staff_id in (select private.visible_staff_ids())
  or brand_id in (select private.managed_brand_ids())
    and staff_id in (select private.approved_staff_ids())
);

create or replace function public.get_staff(brand_id uuid, staff_id uuid) returns table (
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
    is_brand_owner
      or staff.id in (select private.approved_staff_ids())
        and staff.id <> (select private.current_staff_id()),
    is_brand_owner
  from public.staff
  where staff.id = get_staff.staff_id;
end
$$;
