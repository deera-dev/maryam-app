begin;
\ir fixtures/two_brands.psql
select plan(26);

select tests.sign_in_as('cashier_a');
select results_eq('select name from public.brands', $$ values ('Brand A') $$, 'staff only see their own brand');
select results_eq('select name from public.locations', $$ values ('Store a') $$, 'staff only see locations of their brand');
select results_eq('select name from public.sizes', $$ values ('Size a') $$, 'staff only see sizes of their brand');
select results_eq(
  'select brand_id from public.brand_settings',
  $$ values (tests.id('brand', 'a')) $$,
  'staff only see settings of their brand'
);
select throws_ok(
  $$ insert into public.locations (brand_id, name, kind) values (tests.id('brand', 'a'), 'New', 'store') $$,
  '42501', null, 'a cashier cannot add a location'
);
select is_empty(
  $$ update public.sizes set name = 'Changed' returning id $$,
  'a cashier cannot change a size'
);
select is_empty(
  $$ update public.brand_settings set address = 'Changed' returning brand_id $$,
  'a cashier cannot change brand settings'
);

select tests.sign_in_as('admin_a');
select lives_ok(
  $$ insert into public.locations (brand_id, name, kind) values (tests.id('brand', 'a'), 'New', 'store') $$,
  'an admin can add a location to their brand'
);
select results_eq(
  $$ select created_by from public.locations where name = 'New' $$,
  $$ values (tests.id('staff', 'admin_a')) $$,
  'a new row records who created it'
);
select throws_ok(
  $$ insert into public.locations (brand_id, name, kind) values (tests.id('brand', 'b'), 'New', 'store') $$,
  '42501', null, 'an admin cannot add a location to another brand'
);
select throws_ok(
  $$ insert into public.sizes (brand_id, name, sort_order) values (tests.id('brand', 'b'), 'New', 9) $$,
  '42501', null, 'an admin cannot add a size to another brand'
);
select throws_ok(
  $$ insert into public.sizes (brand_id, name, sort_order, created_by)
     values (tests.id('brand', 'a'), 'New', 9, tests.id('staff', 'cashier_a')) $$,
  '42501', null, 'nobody can write the creator by hand'
);
select throws_ok(
  $$ update public.sizes set brand_id = tests.id('brand', 'b') $$,
  '42501', null, 'a row cannot move to another brand'
);
select results_eq(
  $$ update public.brand_settings set address = 'Changed' returning brand_id $$,
  $$ values (tests.id('brand', 'a')) $$,
  'an admin only changes settings of their own brand'
);
select results_eq(
  $$ update public.sizes set archived_at = now() returning name $$,
  $$ values ('Size a') $$,
  'an admin only archives sizes of their own brand'
);
select throws_ok('delete from public.sizes', '42501', null, 'a size is archived, never deleted');
select throws_ok('delete from public.locations', '42501', null, 'a location is archived, never deleted');
select throws_ok(
  $$ update public.brands set subdomain = 'taken' $$,
  '42501', null, 'an admin cannot change the subdomain'
);

select tests.sign_in_as('finance_a_b');
select results_eq(
  'select name from public.brands order by name',
  $$ values ('Brand A'), ('Brand B') $$,
  'staff with roles in two brands see both'
);

select tests.sign_in_as('owner');
select results_eq(
  'select name from public.brands order by name',
  $$ values ('Brand A'), ('Brand B') $$,
  'an owner sees every brand of their company and no other company'
);
select results_eq(
  $$ update public.brand_settings set document_footer = 'Changed' returning 1 $$,
  $$ values (1), (1) $$,
  'an owner can change settings of every brand they own'
);

select tests.sign_in_as('pending');
select is_empty(
  $$ select id from public.companies union all select id from public.brands
     union all select brand_id from public.brand_settings union all select id from public.locations
     union all select id from public.sizes union all select id from public.staff
     union all select staff_id from public.company_owners union all select staff_id from public.staff_brand_roles
     union all select staff_id from public.staff_permissions $$,
  'staff who are still pending cannot read anything, even with a role'
);
select throws_ok(
  $$ insert into public.locations (brand_id, name, kind) values (tests.id('brand', 'a'), 'New', 'store') $$,
  '42501', null, 'staff who are still pending cannot write'
);

select tests.sign_in_as('closed_a');
select is_empty('select id from public.brands', 'a closed account cannot read anything');

select tests.sign_in_as('closed_owner');
select is_empty('select id from public.brands', 'a closed owner account cannot read anything');

select tests.sign_in_anonymously();
select throws_ok('select * from public.brands', '42501', null, 'visitors who are not signed in are refused');

select * from finish();
rollback;
