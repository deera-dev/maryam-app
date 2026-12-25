create function public.my_brands() returns table (
  id uuid,
  name text,
  subdomain text,
  primary_color text,
  session_timeout_minutes integer,
  is_owner boolean,
  roles public.staff_role[]
)
language sql stable set search_path = ''
as $$
  select
    brands.id,
    brands.name,
    brands.subdomain,
    settings.primary_color,
    settings.session_timeout_minutes,
    brands.id in (select private.owned_brand_ids()),
    array(
      select assignment.role
      from public.staff_brand_roles as assignment
      where assignment.brand_id = brands.id
        and assignment.staff_id = (select private.current_staff_id())
      order by assignment.role
    )
  from public.brands
  left join public.brand_settings as settings on settings.brand_id = brands.id
  where brands.archived_at is null
    and brands.id in (select private.accessible_brand_ids())
  order by brands.name
$$;

create type public.waiting_kind as enum ('staff_approval');

create function public.my_waiting_work(brand_id uuid) returns table (
  kind public.waiting_kind,
  amount integer
)
language sql stable set search_path = ''
as $$
  select 'staff_approval'::public.waiting_kind, count(*)::integer
  from public.staff
  where staff.status = 'pending'
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
$$;

grant execute on function public.my_brands() to authenticated;
grant execute on function public.my_waiting_work(uuid) to authenticated;
