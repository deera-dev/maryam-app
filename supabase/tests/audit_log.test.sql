begin;
\ir fixtures/two_brands.psql
select plan(26);

create function tests.last_entry() returns public.audit_log
language sql security definer
as $$ select * from public.audit_log order by id desc limit 1 $$;
grant execute on function tests.last_entry() to authenticated;

select set_config('request.headers', '{"x-app-version":"1.2.3","x-device":"phone"}', true);
select tests.sign_in_as('admin_a');

insert into public.sizes (id, brand_id, name, sort_order)
values (tests.id('size', 'new'), tests.id('brand', 'a'), 'Large', 5);
select is((tests.last_entry()).action::text, 'create', 'adding a row is recorded');
select is((tests.last_entry()).before_data, null, 'a new row has nothing before it');
select is((tests.last_entry()).after_data ->> 'name', 'Large', 'a new row records its values');
select is((tests.last_entry()).table_name, 'sizes', 'an entry names its table');
select is((tests.last_entry()).record_id, tests.id('size', 'new'), 'an entry points to its row');
select is((tests.last_entry()).brand_id, tests.id('brand', 'a'), 'an entry belongs to the brand');
select is((tests.last_entry()).company_id, tests.id('company', 'main'), 'an entry belongs to the company');
select is((tests.last_entry()).staff_id, tests.id('staff', 'admin_a'), 'an entry names who did it');
select is((tests.last_entry()).app_version, '1.2.3', 'an entry records the app version');
select is((tests.last_entry()).device, 'phone', 'an entry records the device');

update public.sizes set name = 'Extra large' where id = tests.id('size', 'new');
select is((tests.last_entry()).before_data, '{"name":"Large"}'::jsonb, 'a change records only the old values that changed');
select is((tests.last_entry()).after_data, '{"name":"Extra large"}'::jsonb, 'a change records only the new values that changed');

create temporary table seen as select (tests.last_entry()).id as id;
update public.sizes set name = 'Extra large' where id = tests.id('size', 'new');
select is((tests.last_entry()).id, (select id from seen), 'saving without a change adds nothing');

update public.sizes set archived_at = now() where id = tests.id('size', 'new');
select is((tests.last_entry()).action::text, 'archive', 'archiving is recorded as such');
update public.sizes set archived_at = null where id = tests.id('size', 'new');
select is((tests.last_entry()).action::text, 'restore', 'restoring is recorded as such');

insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
values (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
select is((tests.last_entry()).action::text, 'permission', 'giving a role is recorded as a permission');
delete from public.staff_brand_roles where role = 'sewing';
select is((tests.last_entry()).before_data ->> 'role', 'sewing', 'removing a role records what was removed');

select is_empty('select id from public.audit_log', 'an admin cannot read the full log');
select throws_ok('delete from public.audit_log', '42501', null, 'staff cannot delete an entry');

select tests.sign_in_as('owner');
select isnt_empty('select id from public.audit_log', 'an owner reads the log of their company');
select is_empty(
  $$ select id from public.audit_log where company_id <> tests.id('company', 'main') $$,
  'an owner does not read the log of another company'
);
select throws_ok(
  $$ update public.audit_log set reason = 'Changed' $$, '42501', null, 'an owner cannot change an entry'
);

reset role;
update public.staff set status = 'active' where id = tests.id('staff', 'pending');
select is((tests.last_entry()).action::text, 'permission', 'approving staff is recorded as a permission');
select throws_ok('delete from public.audit_log', '55000', null, 'even the database owner cannot delete an entry');
select throws_ok(
  $$ update public.audit_log set reason = 'Changed' $$, '55000', null, 'even the database owner cannot change an entry'
);
select throws_ok('truncate public.audit_log', '55000', null, 'the log cannot be emptied');

select * from finish();
rollback;
