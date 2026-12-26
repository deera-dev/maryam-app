alter policy "managers give roles in their brands" on public.staff_brand_roles
with check (
  brand_id in (select private.owned_brand_ids()) and staff_id in (select private.visible_staff_ids())
  or brand_id in (select private.managed_brand_ids())
    and staff_id in (select private.approved_staff_ids())
    and staff_id <> (select private.current_staff_id())
    and role not in ('admin', 'finance')
);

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
  new_roles public.staff_role[] := array(
    select unnest(set_staff_access.roles)
    except
    select given.role from public.staff_brand_roles as given
    where given.staff_id = set_staff_access.staff_id and given.brand_id = set_staff_access.brand_id
  );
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

  if new_roles && '{admin,finance}' and not is_brand_owner then
    raise exception 'Only an owner gives the admin and finance roles' using errcode = 'SF004';
  end if;

  insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
  select target_company_id, set_staff_access.staff_id, set_staff_access.brand_id, wanted.role
  from unnest(new_roles) as wanted (role)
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

create or replace function private.change_staff_status(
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

  if change_staff_status.expected = 'closed' and not exists (
    select from public.staff
    where staff.id = change_staff_status.staff_id
      and staff.company_id in (select private.owned_company_ids())
  ) then
    raise exception 'Only an owner reopens a closed account' using errcode = '42501';
  end if;

  update public.staff set status = next
  where staff.id = change_staff_status.staff_id and staff.status = expected;

  if not found then
    raise exception 'Someone else already changed this account' using errcode = 'SF002';
  end if;
end
$$;

create function private.keep_own_salary() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from public.staff_salaries as salaries
    where salaries.id = new.staff_salary_id
      and salaries.staff_id = private.current_staff_id()
      and salaries.brand_id not in (select private.owned_brand_ids())
  ) then
    raise exception 'Someone else handles your own salary' using errcode = 'SL006';
  end if;
  return new;
end
$$;

revoke execute on function private.keep_own_salary() from public, anon;

create trigger keep_own_salary before insert or update on public.salary_components
for each row execute function private.keep_own_salary();
create trigger keep_own_salary before insert or update on public.salary_adjustments
for each row execute function private.keep_own_salary();
create trigger keep_own_salary before insert or update on public.salary_payments
for each row execute function private.keep_own_salary();
create trigger keep_own_salary before insert or update on public.cash_advance_movements
for each row when (new.staff_salary_id is not null) execute function private.keep_own_salary();

create or replace function private.count_late_salaries(brand_id uuid, month date) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer
  from private.open_salaries(count_late_salaries.brand_id, count_late_salaries.month) as lines
  join public.staff_salaries as salaries on salaries.id = lines.staff_salary_id
  join public.staff on staff.id = salaries.staff_id
  where staff.status = 'active'
    and (
      staff.id is distinct from private.current_staff_id()
      or salaries.brand_id in (select private.owned_brand_ids())
    )
    and not exists (
      select from public.salary_payments as payments
      where payments.staff_salary_id = lines.staff_salary_id
        and payments.month = count_late_salaries.month
        and payments.voided_at is null
    )
$$;

drop function public.my_account();

create function public.my_account() returns table (
  id uuid,
  username text,
  full_name text,
  status public.staff_status,
  must_change_password boolean
)
language sql stable security definer set search_path = ''
as $$
  select staff.id, staff.username, staff.full_name, staff.status, staff.must_change_password
  from public.staff
  where staff.user_id = (select auth.uid())
$$;

revoke execute on function public.my_account() from public, anon;
grant execute on function public.my_account() to authenticated;
