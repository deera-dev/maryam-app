begin;
\ir fixtures/two_brands.psql
select plan(23);

select tests.sign_in_as('cashier_a');
select results_eq('select username from public.staff', $$ values ('cashier_a') $$, 'staff see their own account only');
select results_eq(
  $$ update public.staff set full_name = 'Rina' returning username $$,
  $$ values ('cashier_a') $$,
  'staff can edit their own profile only'
);
select throws_ok(
  $$ update public.staff set status = 'active' $$, '42501', null, 'staff cannot change an account status'
);
select throws_ok(
  $$ insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'admin') $$,
  '42501', null, 'staff cannot give themselves a role'
);
select results_eq(
  'select role::text from public.staff_brand_roles', $$ values ('cashier') $$, 'staff only see their own roles'
);

select tests.sign_in_as('admin_a');
select results_eq(
  'select username from public.staff order by username',
  $$ values ('admin_a'), ('cashier_a'), ('closed_a'), ('finance_a_b'), ('pending') $$,
  'an admin sees staff of their brand and staff waiting for approval'
);
select is_empty(
  $$ select role from public.staff_brand_roles where brand_id <> tests.id('brand', 'a') $$,
  'an admin does not see roles in another brand'
);
select is_empty(
  $$ update public.staff set full_name = 'Changed' where username <> 'admin_a' returning id $$,
  'an admin cannot edit the profile of other staff'
);
select lives_ok(
  $$ insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'distribution') $$,
  'an admin can give a role in their brand'
);
select throws_ok(
  $$ insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'b'), 'cashier') $$,
  '42501', null, 'an admin cannot give a role in another brand'
);
select throws_ok(
  $$ insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_b'), tests.id('brand', 'a'), 'cashier') $$,
  '42501', null, 'an admin cannot give a role to staff they cannot see'
);
select is_empty(
  $$ delete from public.staff_brand_roles where brand_id = tests.id('brand', 'b') returning id $$,
  'an admin cannot remove a role in another brand'
);
select results_eq(
  $$ delete from public.staff_brand_roles
     where staff_id = tests.id('staff', 'cashier_a') and role = 'distribution' returning role::text $$,
  $$ values ('distribution') $$,
  'an admin can remove a role in their brand'
);
select throws_ok(
  $$ insert into public.staff_permissions (company_id, staff_id, brand_id, permission) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'view_cost') $$,
  '42501', null, 'an admin cannot give a special permission'
);
select is_empty(
  'delete from public.staff_permissions returning id', 'an admin cannot remove a special permission'
);
select throws_ok(
  $$ insert into public.company_owners (company_id, staff_id) values
     (tests.id('company', 'main'), tests.id('staff', 'admin_a')) $$,
  '42501', null, 'an admin cannot make themselves an owner'
);

select tests.sign_in_as('owner');
select lives_ok(
  $$ insert into public.staff_permissions (company_id, staff_id, brand_id, permission) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'view_cost') $$,
  'an owner can give a special permission'
);
select results_eq(
  $$ select granted_by from public.staff_permissions where permission = 'view_cost' $$,
  $$ values (tests.id('staff', 'owner')) $$,
  'a permission records the owner who gave it'
);
select results_eq(
  $$ delete from public.staff_permissions where permission = 'edit_price' returning permission::text $$,
  $$ values ('edit_price') $$,
  'an owner can remove a special permission'
);
select throws_ok(
  $$ insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'c'), 'admin') $$,
  '42501', null, 'an owner cannot give a role in another company'
);
select is(
  (select count(*) from public.staff where company_id <> tests.id('company', 'main')), 0::bigint,
  'an owner does not see staff of another company'
);

reset role;
select throws_ok(
  $$ insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'c'), 'cashier') $$,
  '23503', null, 'the database refuses a role that links staff and brand of different companies'
);
select throws_ok(
  $$ insert into public.staff (company_id, username) values (tests.id('company', 'main'), 'Bad Name') $$,
  '23514', null, 'a username only has lowercase letters, numbers, dots and underscores'
);

select * from finish();
rollback;
