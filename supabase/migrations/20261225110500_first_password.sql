alter table public.staff add column must_change_password boolean not null default false;

create or replace function private.current_staff_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.staff
  where user_id = (select auth.uid())
    and status = 'active'
    and not must_change_password
$$;

create or replace function private.insert_staff(user_id uuid, username text, brand_id uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  new_staff_id uuid;
begin
  if insert_staff.brand_id is null
    or insert_staff.brand_id not in (select private.owned_brand_ids())
  then
    raise exception 'Only owners create accounts' using errcode = '42501';
  end if;

  insert into public.staff (company_id, user_id, username, must_change_password)
  select brands.company_id, insert_staff.user_id, insert_staff.username, true
  from public.brands where brands.id = insert_staff.brand_id
  returning staff.id into new_staff_id;
  return new_staff_id;
end
$$;

create function public.finish_password_change(user_id uuid) returns void
language sql security definer set search_path = ''
as $$
  update public.staff set must_change_password = false
  where staff.user_id = finish_password_change.user_id and must_change_password
$$;

revoke execute on function public.finish_password_change(uuid) from public, anon, authenticated;
grant execute on function public.finish_password_change(uuid) to service_role;

drop function public.my_account();

create function public.my_account() returns table (
  username text,
  full_name text,
  status public.staff_status,
  must_change_password boolean
)
language sql stable security definer set search_path = ''
as $$
  select staff.username, staff.full_name, staff.status, staff.must_change_password
  from public.staff
  where staff.user_id = (select auth.uid())
$$;

revoke execute on function public.my_account() from public, anon;
grant execute on function public.my_account() to authenticated;
