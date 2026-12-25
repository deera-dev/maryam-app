drop trigger create_pending_staff on auth.users;
drop function private.create_pending_staff();
drop function public.is_username_available(text);

alter table public.staff add column password_reset_at timestamptz;

create table private.sign_up_attempts (
  id bigint generated always as identity primary key,
  ip_address text not null,
  was_allowed boolean not null,
  attempted_at timestamptz not null default now()
);

create index sign_up_attempts_attempted_at_idx on private.sign_up_attempts (attempted_at);
alter table private.sign_up_attempts enable row level security;

create type public.sign_up_answer as enum (
  'allowed',
  'too_many_attempts',
  'unknown_brand',
  'username_taken'
);

create function private.brand_company_id(subdomain text) returns uuid
language sql stable set search_path = ''
as $$
  select company_id from public.brands
  where brands.subdomain = brand_company_id.subdomain and archived_at is null
$$;

create function public.begin_sign_up(username text, brand_subdomain text, ip_address text)
returns public.sign_up_answer
language plpgsql security definer set search_path = ''
as $$
declare
  answer public.sign_up_answer;
  tries_here integer;
  allowed_everywhere integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('sign_up', 0));

  delete from private.sign_up_attempts where attempted_at < now() - interval '1 hour';

  select
    count(*) filter (where attempts.ip_address = begin_sign_up.ip_address),
    count(*) filter (where attempts.was_allowed)
  into tries_here, allowed_everywhere
  from private.sign_up_attempts as attempts;

  if tries_here >= 30 or allowed_everywhere >= 100 then
    return 'too_many_attempts';
  end if;

  answer := case
    when private.brand_company_id(begin_sign_up.brand_subdomain) is null then 'unknown_brand'
    when exists (
      select from public.staff where staff.username = begin_sign_up.username
    ) then 'username_taken'
    else 'allowed'
  end;

  insert into private.sign_up_attempts (ip_address, was_allowed)
  values (begin_sign_up.ip_address, answer = 'allowed');
  return answer;
end
$$;

create function public.add_pending_staff(user_id uuid, username text, brand_subdomain text)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.staff (company_id, user_id, username)
  values (
    private.brand_company_id(add_pending_staff.brand_subdomain),
    add_pending_staff.user_id,
    add_pending_staff.username
  )
$$;

revoke execute on function
  public.begin_sign_up(text, text, text),
  public.add_pending_staff(uuid, text, text)
from public, anon, authenticated;
grant execute on function
  public.begin_sign_up(text, text, text),
  public.add_pending_staff(uuid, text, text)
to service_role;

create function private.insert_staff(user_id uuid, username text, brand_id uuid) returns uuid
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

  insert into public.staff (company_id, user_id, username)
  select brands.company_id, insert_staff.user_id, insert_staff.username
  from public.brands where brands.id = insert_staff.brand_id
  returning staff.id into new_staff_id;
  return new_staff_id;
end
$$;

revoke execute on function private.brand_company_id(text), private.insert_staff(uuid, text, uuid)
from public, anon;
grant execute on function private.insert_staff(uuid, text, uuid) to authenticated;

create function public.add_staff(
  user_id uuid,
  username text,
  brand_id uuid,
  roles public.staff_role[],
  location_ids uuid[] default '{}',
  permissions public.staff_permission[] default null
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  new_staff_id uuid := private.insert_staff(add_staff.user_id, add_staff.username, add_staff.brand_id);
begin
  perform public.approve_staff(
    new_staff_id,
    add_staff.brand_id,
    add_staff.roles,
    add_staff.location_ids,
    add_staff.permissions
  );
  return new_staff_id;
end
$$;

create function private.reset_staff_password(staff_id uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  login_id uuid;
begin
  update public.staff set password_reset_at = now()
  where staff.id = reset_staff_password.staff_id
    and staff.company_id in (select private.owned_company_ids())
    and staff.user_id is not null
    and not exists (select from public.company_owners as owners where owners.staff_id = staff.id)
  returning staff.user_id into login_id;

  if login_id is null then
    raise exception 'Only owners reset the password of their staff' using errcode = '42501';
  end if;
  return login_id;
end
$$;

revoke execute on function private.reset_staff_password(uuid) from public, anon;
grant execute on function private.reset_staff_password(uuid) to authenticated;

create function public.reset_staff_password(staff_id uuid) returns uuid
language sql security invoker set search_path = ''
as $$ select private.reset_staff_password(staff_id) $$;

grant execute on function
  public.add_staff(uuid, text, uuid, public.staff_role[], uuid[], public.staff_permission[]),
  public.reset_staff_password(uuid)
to authenticated;

create or replace function public.my_waiting_work(brand_id uuid) returns table (
  kind public.waiting_kind,
  amount integer
)
language sql stable set search_path = ''
as $$
  select 'staff_approval'::public.waiting_kind, count(*)::integer
  from public.staff
  where staff.status = 'pending'
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
$$;
