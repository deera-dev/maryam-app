create function private.requires_second_factor(staff_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.company_owners as owners
    where owners.staff_id = requires_second_factor.staff_id
  ) or exists (
    select from public.staff_brand_roles as roles
    where roles.staff_id = requires_second_factor.staff_id and roles.role = 'admin'
  )
$$;

create function private.has_second_factor() returns boolean
language sql stable set search_path = ''
as $$ select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2' $$;

create or replace function private.current_staff_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.staff
  where user_id = (select auth.uid())
    and status = 'active'
    and ((select private.has_second_factor()) or not private.requires_second_factor(id))
$$;

create function private.create_pending_staff() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  chosen_username text := lower(trim(new.raw_user_meta_data ->> 'username'));
  brand_company_id uuid;
begin
  if chosen_username is null then
    return new;
  end if;

  select company_id into brand_company_id
  from public.brands
  where subdomain = new.raw_user_meta_data ->> 'brand_subdomain' and archived_at is null;

  if brand_company_id is null then
    raise exception 'Unknown brand' using errcode = 'P0002';
  end if;

  insert into public.staff (company_id, user_id, username)
  values (brand_company_id, new.id, chosen_username);

  return new;
end
$$;

create trigger create_pending_staff after insert on auth.users
for each row execute function private.create_pending_staff();

create function public.is_username_available(username text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (
    select from public.staff
    where staff.username = lower(trim(is_username_available.username))
  )
$$;

grant execute on function public.is_username_available(text) to anon, authenticated;

create function public.my_account() returns table (
  username text,
  full_name text,
  status public.staff_status,
  needs_second_factor boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    staff.username,
    staff.full_name,
    staff.status,
    private.requires_second_factor(staff.id) and not private.has_second_factor()
  from public.staff
  where staff.user_id = (select auth.uid())
$$;

grant execute on function public.my_account() to authenticated;

create function private.make_owner(username text) returns void
language plpgsql set search_path = ''
as $$
declare
  new_owner public.staff;
begin
  update public.staff set status = 'active'
  where staff.username = make_owner.username
  returning * into strict new_owner;

  insert into public.company_owners (company_id, staff_id)
  values (new_owner.company_id, new_owner.id);
end
$$;

create table private.sign_in_attempts (
  id bigint generated always as identity primary key,
  username text not null,
  ip_address text not null,
  attempted_at timestamptz not null default now()
);

create index sign_in_attempts_username_idx on private.sign_in_attempts (username, attempted_at);
create index sign_in_attempts_attempted_at_idx on private.sign_in_attempts (attempted_at);
alter table private.sign_in_attempts enable row level security;

create function public.begin_sign_in(username text, ip_address text)
returns table (allowed boolean, email text)
language plpgsql security definer set search_path = ''
as $$
declare
  account text := lower(trim(begin_sign_in.username));
  tries_here integer;
  tries_everywhere integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('sign_in:' || account, 0));

  delete from private.sign_in_attempts where attempted_at < now() - interval '15 minutes';

  select count(*) filter (where attempts.ip_address = begin_sign_in.ip_address), count(*)
  into tries_here, tries_everywhere
  from private.sign_in_attempts as attempts
  where attempts.username = account;

  if tries_here >= 5 or tries_everywhere >= 30 then
    return query select false, null::text;
    return;
  end if;

  insert into private.sign_in_attempts (username, ip_address)
  values (account, begin_sign_in.ip_address);

  return query select true, (
    select users.email::text
    from public.staff
    join auth.users on users.id = staff.user_id
    where staff.username = account
  );
end
$$;

create function public.finish_sign_in(username text, ip_address text) returns void
language sql security definer set search_path = ''
as $$
  delete from private.sign_in_attempts as attempts
  where attempts.username = lower(trim(finish_sign_in.username))
    and attempts.ip_address = finish_sign_in.ip_address
$$;

revoke execute on function public.begin_sign_in(text, text) from public, anon, authenticated;
revoke execute on function public.finish_sign_in(text, text) from public, anon, authenticated;
grant execute on function public.begin_sign_in(text, text) to service_role;
grant execute on function public.finish_sign_in(text, text) to service_role;
