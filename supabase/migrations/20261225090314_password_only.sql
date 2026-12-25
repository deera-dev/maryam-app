create or replace function private.current_staff_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.staff
  where user_id = (select auth.uid())
    and status = 'active'
$$;

drop function public.my_account();

create function public.my_account() returns table (
  username text,
  full_name text,
  status public.staff_status
)
language sql stable security definer set search_path = ''
as $$
  select staff.username, staff.full_name, staff.status
  from public.staff
  where staff.user_id = (select auth.uid())
$$;

grant execute on function public.my_account() to authenticated;

drop function private.requires_second_factor(uuid);
drop function private.has_second_factor();
