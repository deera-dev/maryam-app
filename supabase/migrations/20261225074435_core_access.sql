create schema private;
grant usage on schema private to authenticated;

create function private.current_staff_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.staff
  where user_id = (select auth.uid()) and status = 'active'
$$;

create function private.current_company_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select company_id from public.staff
  where id = (select private.current_staff_id())
$$;

create function private.owned_company_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select company_id from public.company_owners
  where staff_id = (select private.current_staff_id())
$$;

create function private.owned_brand_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.brands
  where company_id in (select private.owned_company_ids())
$$;

create function private.managed_brand_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select private.owned_brand_ids()
  union
  select brand_id from public.staff_brand_roles
  where staff_id = (select private.current_staff_id()) and role = 'admin'
$$;

create function private.accessible_brand_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select private.owned_brand_ids()
  union
  select brand_id from public.staff_brand_roles
  where staff_id = (select private.current_staff_id())
$$;

create function private.visible_staff_ids() returns setof uuid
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
  select id from public.staff
  where status = 'pending'
    and company_id = (select private.current_company_id())
    and exists (select private.managed_brand_ids())
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

alter table public.brands alter column created_by set default private.current_staff_id();
alter table public.brand_settings alter column created_by set default private.current_staff_id();
alter table public.locations alter column created_by set default private.current_staff_id();
alter table public.sizes alter column created_by set default private.current_staff_id();
alter table public.staff_brand_roles alter column created_by set default private.current_staff_id();
alter table public.staff_permissions alter column granted_by set default private.current_staff_id();

grant select on
  public.companies,
  public.staff,
  public.company_owners,
  public.brands,
  public.staff_brand_roles,
  public.staff_permissions,
  public.brand_settings,
  public.locations,
  public.sizes
to authenticated;

grant update (full_name, phone, birth_date, avatar_path) on public.staff to authenticated;
grant update (name) on public.brands to authenticated;
grant update (
  logo_path,
  primary_color,
  address,
  whatsapp_number,
  document_footer,
  daily_notification_time,
  session_timeout_minutes
) on public.brand_settings to authenticated;
grant insert (id, brand_id, name, kind, address), update (name, kind, address, archived_at)
on public.locations to authenticated;
grant insert (id, brand_id, name, sort_order), update (name, sort_order, archived_at)
on public.sizes to authenticated;
grant insert (company_id, staff_id, brand_id, role), delete
on public.staff_brand_roles to authenticated;
grant insert (company_id, staff_id, brand_id, permission), delete
on public.staff_permissions to authenticated;

create policy "staff read their company" on public.companies for select to authenticated
using (id = (select private.current_company_id()));

create policy "owners read the owners of their company" on public.company_owners
for select to authenticated
using (company_id in (select private.owned_company_ids()));

create policy "staff read themselves and managers read their staff" on public.staff
for select to authenticated
using (id in (select private.visible_staff_ids()));

create policy "staff edit their own profile" on public.staff for update to authenticated
using (id = (select private.current_staff_id()))
with check (id = (select private.current_staff_id()));

create policy "staff read their brands" on public.brands for select to authenticated
using (id in (select private.accessible_brand_ids()));

create policy "managers rename their brands" on public.brands for update to authenticated
using (id in (select private.managed_brand_ids()))
with check (id in (select private.managed_brand_ids()));

create policy "staff read their roles and managers read roles of their brands"
on public.staff_brand_roles for select to authenticated
using (
  staff_id = (select private.current_staff_id())
  or brand_id in (select private.managed_brand_ids())
);

create policy "managers give roles in their brands" on public.staff_brand_roles
for insert to authenticated
with check (
  brand_id in (select private.managed_brand_ids())
  and staff_id in (select private.visible_staff_ids())
);

create policy "managers remove roles in their brands" on public.staff_brand_roles
for delete to authenticated
using (brand_id in (select private.managed_brand_ids()));

create policy "staff read their permissions and managers read permissions of their brands"
on public.staff_permissions for select to authenticated
using (
  staff_id = (select private.current_staff_id())
  or brand_id in (select private.managed_brand_ids())
);

create policy "owners give permissions" on public.staff_permissions for insert to authenticated
with check (brand_id in (select private.owned_brand_ids()));

create policy "owners remove permissions" on public.staff_permissions for delete to authenticated
using (brand_id in (select private.owned_brand_ids()));

create policy "staff read settings of their brands" on public.brand_settings
for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));

create policy "managers edit settings of their brands" on public.brand_settings
for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));

create policy "staff read locations of their brands" on public.locations for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));

create policy "managers add locations to their brands" on public.locations for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));

create policy "managers edit locations of their brands" on public.locations for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));

create policy "staff read sizes of their brands" on public.sizes for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));

create policy "managers add sizes to their brands" on public.sizes for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));

create policy "managers edit sizes of their brands" on public.sizes for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));
