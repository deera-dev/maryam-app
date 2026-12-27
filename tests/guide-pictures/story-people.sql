\set ON_ERROR_STOP on
set client_min_messages = warning;
update public.brands set subdomain = 'old-' || left(id::text, 8) where subdomain = 'guide';
update public.staff set username = 'old.' || left(id::text, 8)
where username in ('dewi', 'sari', 'budi', 'wawan', 'ratna', 'lina', 'rina', 'agus', 'maya', 'tono', 'indah');

drop schema if exists guide cascade;
create schema guide;
create table guide.ids (kind text, name text, id uuid default gen_random_uuid(), primary key (kind, name));
create function guide.id(kind text, name text) returns uuid language sql as $$
  insert into guide.ids (kind, name) values (id.kind, id.name)
  on conflict on constraint ids_pkey do update set name = excluded.name
  returning ids.id
$$;
create function guide.brand() returns uuid language sql as $$ select guide.id('brand', 'guide') $$;
create function guide.day(ago integer default 0) returns date language sql as $$
  select (now() at time zone 'Asia/Jakarta')::date - ago
$$;
create function guide.as_staff(username text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', guide.id('user', username), 'role', 'authenticated')::text, false)
$$;

insert into public.companies (id, name) values (guide.id('company', 'guide'), 'Usaha Contoh');
insert into public.brands (id, company_id, name, subdomain)
values (guide.brand(), guide.id('company', 'guide'), 'Maryam Premium', 'guide');
insert into public.brand_settings (brand_id, primary_color, address, whatsapp_number)
values (guide.brand(), '#be638a', 'Jalan Contoh 1', '081200000000');
insert into public.document_prefixes (brand_id, document_type, prefix)
select guide.brand(), prefixes.document_type, prefixes.prefix
from public.document_prefixes as prefixes
join public.brands on brands.id = prefixes.brand_id and brands.subdomain = 'contoh-satu';
insert into public.sizes (id, brand_id, name, sort_order)
select guide.id('size', name), guide.brand(), name, place
from unnest(array['Midi', 'Midi jumbo', 'Standar', 'Jumbo']) with ordinality as size (name, place);
insert into public.locations (id, brand_id, name, kind, address)
select guide.id('location', name), guide.brand(), name, kind::public.location_kind, address
from (values
  ('Gudang bahan', 'fabric_warehouse', null), ('Gudang barang jadi', 'finished_goods_warehouse', null),
  ('Toko 1', 'store', 'Blok A nomor 1'), ('Toko 2', 'store', 'Blok B nomor 2')
) as place (name, kind, address);
insert into public.cash_accounts (id, brand_id, name, kind, location_id) values
  (guide.id('account', 'bank'), guide.brand(), 'Rekening bank', 'bank_account', null),
  (guide.id('account', 'drawer'), guide.brand(), 'Laci Toko 1', 'cash_drawer', guide.id('location', 'Toko 1')),
  (guide.id('account', 'drawer 2'), guide.brand(), 'Laci Toko 2', 'cash_drawer', guide.id('location', 'Toko 2'));
insert into public.colors (id, brand_id, name)
select guide.id('color', name), guide.brand(), name
from unnest(array['Hitam', 'Mocca', 'Navy', 'Sage', 'Maroon', 'Putih']) as name;
insert into public.fabric_types (id, brand_id, name)
select guide.id('fabric type', name), guide.brand(), name from unnest(array['Polos', 'Motif', 'Puring', 'Brukat']) as name;
insert into public.supply_types (id, brand_id, name)
select guide.id('supply type', name), guide.brand(), name from unnest(array['Benang', 'Kancing', 'Label', 'Plastik']) as name;
insert into public.reject_reasons (id, brand_id, name, is_sewing_fault)
select guide.id('reason', name), guide.brand(), name, fault
from (values ('Jahitan miring', true), ('Kancing lepas', true), ('Noda kain', false)) as reason (name, fault);
insert into public.suppliers (id, brand_id, name, phone)
select guide.id('supplier', name), guide.brand(), name, phone
from (values ('Toko Kain Contoh', '0812 0000 0001'), ('Toko Alat Contoh', '0812 0000 0002')) as supplier (name, phone);
insert into public.cutters (id, brand_id, name, initials) values
  (guide.id('cutter', 'W'), guide.brand(), 'Wawan', 'W'), (guide.id('cutter', 'H'), guide.brand(), 'Hendra', 'H');
insert into public.workers (id, brand_id, code, name, does_sewing, does_finishing)
select guide.id('worker', code), guide.brand(), code, name, sews, finishes
from (values
  ('12', 'Yati', true, false), ('15', 'Dedi', true, false), ('21', 'Nur', true, false),
  ('30', 'Tini', false, true), ('31', 'Wati', false, true)
) as worker (code, name, sews, finishes);
insert into public.finishing_tasks (id, brand_id, name, sort_order)
select guide.id('task', name), guide.brand(), name, place
from unnest(array['Buang benang', 'Setrika', 'Lipat dan kemas']) with ordinality as task (name, place);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change, email_change_token_new
)
select
  '00000000-0000-0000-0000-000000000000', guide.id('user', name), 'authenticated', 'authenticated',
  guide.id('user', name) || '@staff.invalid', extensions.crypt('a-long-enough-password', extensions.gen_salt('bf', 4)),
  now(), now(), now(), '{"provider": "email", "providers": ["email"]}', '{}', '', '', '', ''
from unnest(array['dewi', 'sari', 'budi', 'wawan', 'ratna', 'lina', 'rina', 'agus', 'maya', 'tono', 'indah']) as name;
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), users.id, users.id::text, 'email', jsonb_build_object('sub', users.id, 'email', users.email), now(), now(), now()
from auth.users join guide.ids on ids.id = users.id and ids.kind = 'user';
insert into public.staff (id, company_id, user_id, username, full_name, status)
select
  guide.id('staff', person.name), brands.company_id, guide.id('user', person.name), person.name, initcap(person.name),
  (case when person.name in ('tono', 'indah') then 'pending' else 'active' end)::public.staff_status
from public.brands
cross join unnest(array['dewi', 'sari', 'budi', 'wawan', 'ratna', 'lina', 'rina', 'agus', 'maya', 'tono', 'indah']) as person (name)
where brands.id = guide.brand();
select private.make_owner('dewi');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
select brands.company_id, guide.id('staff', person.name), brands.id, person.role::public.staff_role
from public.brands
cross join (values
  ('sari', 'admin'), ('budi', 'fabric_warehouse'), ('wawan', 'cutting'), ('ratna', 'sewing'), ('lina', 'finishing'),
  ('rina', 'cashier'), ('agus', 'distribution'), ('maya', 'finance')
) as person (name, role)
where brands.id = guide.brand();
insert into public.staff_locations (company_id, staff_id, brand_id, location_id)
select brands.company_id, guide.id('staff', 'rina'), brands.id, guide.id('location', 'Toko 1')
from public.brands where brands.id = guide.brand();
insert into public.staff_permissions (company_id, staff_id, brand_id, permission)
select brands.company_id, guide.id('staff', given.name), brands.id, given.permission::public.staff_permission
from public.brands
cross join (values ('maya', 'view_salary'), ('maya', 'view_cost'), ('sari', 'view_cost'), ('sari', 'view_salary'), ('sari', 'edit_price')) as given (name, permission)
where brands.id = guide.brand();
