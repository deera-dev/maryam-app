begin;
\ir fixtures/two_brands.psql
select plan(39);

create function tests.staff_status(name text) returns text
language sql security definer
as $$ select status::text from public.staff where id = tests.id('staff', name) $$;
create function tests.access(name text, brand text) returns text
language sql security definer
as $$
  select concat_ws(' | ',
    (select string_agg(role::text, ',' order by role::text) from public.staff_brand_roles
     where staff_id = tests.id('staff', name) and brand_id = tests.id('brand', brand)),
    (select string_agg(permission::text, ',' order by permission::text) from public.staff_permissions
     where staff_id = tests.id('staff', name) and brand_id = tests.id('brand', brand)),
    (select string_agg(locations.name, ',') from public.staff_locations
     join public.locations on locations.id = location_id
     where staff_id = tests.id('staff', access.name) and staff_locations.brand_id = tests.id('brand', brand))
  )
$$;
grant execute on all functions in schema tests to authenticated;

insert into auth.users (id, email) values (tests.id('user', 'newcomer'), 'newcomer@example.test');
insert into public.staff (id, company_id, user_id, username)
values (tests.id('staff', 'newcomer'), tests.id('company', 'main'), tests.id('user', 'newcomer'), 'newcomer');

select tests.sign_in_as('newcomer');
select is_empty('select id from public.staff', 'new staff read nothing before approval');
select throws_ok(
  $$ select public.approve_staff(tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{admin}') $$,
  '42501', null, 'new staff cannot approve themselves'
);

select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select public.approve_staff(tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{cashier}') $$,
  '42501', null, 'a cashier cannot approve staff'
);
select throws_ok(
  $$ select public.close_staff(tests.id('staff', 'cashier_a')) $$,
  '42501', null, 'staff cannot close an account'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.approve_staff(tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{cashier}') $$,
  '42501', null, 'an admin cannot approve staff, only an owner can'
);
select throws_ok(
  $$ select public.set_staff_access(tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{cashier}') $$,
  '42501', null, 'an admin cannot prepare a role for staff who wait for approval'
);
select throws_ok(
  $$ insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
     (tests.id('company', 'main'), tests.id('staff', 'newcomer'), tests.id('brand', 'a'), 'cashier') $$,
  '42501', null, 'an admin cannot write that role directly either'
);
select throws_ok(
  $$ select public.close_staff(tests.id('staff', 'newcomer')) $$,
  '42501', null, 'an admin cannot turn new staff away'
);
select is(
  (select can_change_status or can_change_access
   from public.get_staff(tests.id('brand', 'a'), tests.id('staff', 'newcomer'))),
  false, 'an admin sees staff who wait for approval without a way to decide'
);

select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.approve_staff(tests.id('staff', 'newcomer'), tests.id('brand', 'c'), '{cashier}') $$,
  '42501', null, 'an owner cannot approve staff into a brand of another company'
);
select throws_ok(
  $$ select public.approve_staff(tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{}') $$,
  'SF001', null, 'approving needs at least one role'
);
select throws_ok(
  $$ select public.approve_staff(
       tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{cashier}', array[tests.id('location', 'b')]) $$,
  '23503', null, 'staff cannot be placed in a store of another brand'
);
select is(tests.staff_status('newcomer'), 'pending', 'a refused approval changes nothing');
select is(tests.access('newcomer', 'a'), '', 'a refused approval gives no role');

select lives_ok(
  $$ select public.approve_staff(
       tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{cashier,finance}', array[tests.id('location', 'a')]) $$,
  'an owner approves staff with roles and a store'
);
select is(tests.staff_status('newcomer'), 'active', 'approved staff become active');
select is(tests.access('newcomer', 'a'), 'cashier,finance | Store a', 'approved staff get their roles and store');
select throws_ok(
  $$ select public.approve_staff(tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{cashier}') $$,
  'SF002', null, 'the same staff cannot be approved twice'
);

select tests.sign_in_as('admin_a');
select public.set_staff_access(tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{sewing}');
select is(tests.access('newcomer', 'a'), 'sewing', 'saving access replaces roles and stores');
select throws_ok(
  $$ select public.set_staff_access(tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{}') $$,
  'SF001', null, 'active staff keep at least one role'
);
select throws_ok(
  $$ select public.set_staff_access(tests.id('staff', 'newcomer'), tests.id('brand', 'a'), '{sewing}', '{}', '{}') $$,
  '42501', null, 'an admin cannot save special permissions, not even an empty list'
);
select throws_ok(
  $$ select public.set_staff_access(tests.id('staff', 'admin_a'), tests.id('brand', 'a'), '{cashier}') $$,
  'SF003', null, 'an admin cannot change their own access'
);
select throws_ok(
  $$ select public.close_staff(tests.id('staff', 'admin_a')) $$,
  '42501', null, 'an admin cannot close their own account'
);
select throws_ok(
  $$ select public.close_staff(tests.id('staff', 'finance_a_b')) $$,
  '42501', null, 'an admin cannot close staff who also work in a brand they do not manage'
);

select lives_ok(
  $$ select public.set_staff_access(tests.id('staff', 'finance_a_b'), tests.id('brand', 'a'), '{}') $$,
  'an admin can end the work of staff in their own brand'
);
select is(tests.access('finance_a_b', 'a'), '', 'special permissions end together with the last role');
select is(tests.access('finance_a_b', 'b'), 'finance', 'roles in another brand stay');

select public.close_staff(tests.id('staff', 'newcomer'), ' Moved away ');
select is(tests.staff_status('newcomer'), 'closed', 'an admin closes an account');
reset role;
select is(
  (select reason from public.audit_log order by id desc limit 1), 'Moved away', 'closing records the reason'
);
select tests.sign_in_as('newcomer');
select is_empty('select id from public.staff', 'closed staff read nothing');

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.reopen_staff(tests.id('staff', 'newcomer')) $$,
  '42501', null, 'an admin cannot reopen the account they closed'
);
select tests.sign_in_as('owner');
select is(public.reopen_staff(tests.id('staff', 'newcomer'))::text, 'active', 'reopening gives the old roles back');

reset role;
delete from public.staff_brand_roles where staff_id = tests.id('staff', 'pending');
select tests.sign_in_as('owner');
select public.close_staff(tests.id('staff', 'pending'));
select tests.sign_in_as('admin_a');
select isnt_empty(
  $$ select id from public.staff where id = tests.id('staff', 'pending') $$,
  'an admin still sees staff who were turned away'
);
select throws_ok(
  $$ select public.reopen_staff(tests.id('staff', 'pending')) $$,
  '42501', null, 'an admin cannot bring back staff who were turned away'
);

select tests.sign_in_as('owner');
select is(
  public.reopen_staff(tests.id('staff', 'pending'))::text, 'pending', 'staff who were turned away wait for approval again'
);
select throws_ok(
  $$ select public.close_staff(tests.id('staff', 'owner')) $$, '42501', null, 'an owner account cannot be closed'
);
select public.set_staff_access(tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), '{cashier}', '{}', '{edit_price}');
select is(tests.access('cashier_a', 'a'), 'cashier | edit_price', 'an owner gives special permissions');
select tests.sign_in_as('admin_a');
select public.set_staff_access(tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), '{cashier,sewing}');
select is(tests.access('cashier_a', 'a'), 'cashier,sewing | edit_price', 'an admin changes roles without touching permissions');

select tests.sign_in_as('admin_c');
select throws_ok(
  $$ select public.approve_staff(tests.id('staff', 'cashier_a'), tests.id('brand', 'c'), '{cashier}') $$,
  '42501', null, 'an admin of another company cannot reach the staff'
);

select * from finish();
rollback;
