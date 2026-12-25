begin;
\ir fixtures/two_brands.psql
select plan(23);

insert into public.staff (id, company_id, username)
values (tests.id('staff', 'by_hand'), tests.id('company', 'main'), 'by_hand');

select private.make_developer('no_role');
select results_eq(
  $$ select table_name, action::text from public.audit_log
     where parent_id = tests.id('staff', 'no_role') order by id $$,
  $$ values ('company_owners', 'permission'), ('company_developers', 'permission') $$,
  'becoming a developer is in the history'
);
select lives_ok($$ select private.make_developer('no_role') $$, 'giving the level twice changes nothing');
select throws_ok($$ select private.make_developer('nobody') $$, 'P0002', null, 'the username must exist');
select is_empty(
  $$ select role from unnest(array['authenticated', 'service_role', 'anon']) as role
     where has_function_privilege(role, 'private.make_developer(text)', 'execute')
       or has_table_privilege(role, 'public.company_developers', 'insert, update, delete') $$,
  'the app can never give or take the level'
);

create function tests.reset_at(name text) returns timestamptz
language sql security definer
as $$ select password_reset_at from public.staff where username = name $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'cashier_a')) $$, '42501', null, 'an owner cannot set a password'
);
select is(tests.reset_at('cashier_a'), null, 'and nothing is written');
select results_eq(
  $$ select is_developer, can_set_password from public.get_staff(tests.id('brand', 'a'), tests.id('staff', 'cashier_a')) $$,
  $$ values (false, false) $$,
  'an owner is not offered it either'
);
select results_eq(
  $$ select is_owner, is_developer, can_change_status, can_change_access
     from public.get_staff(tests.id('brand', 'a'), tests.id('staff', 'no_role')) $$,
  $$ values (true, true, false, false) $$,
  'an owner sees who the developer is'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a')) where is_developer $$, $$ values ('no_role') $$,
  'also in the list'
);
select throws_ok(
  $$ select public.close_staff(tests.id('staff', 'no_role')) $$, '42501', null, 'but cannot close that account'
);
select throws_ok(
  $$ select public.set_staff_access(tests.id('staff', 'no_role'), tests.id('brand', 'a'), '{cashier}') $$,
  '42501', null, 'or change its access'
);
select throws_ok(
  $$ delete from public.company_developers $$, '42501', null, 'or take the level away'
);
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'cashier_a')) $$, '42501', null, 'an admin cannot set a password'
);
select is_empty($$ select staff_id from public.company_developers $$, 'an admin does not see the level');

select tests.sign_in_as('no_role');
select results_eq(
  $$ select name, is_owner from public.my_brands() $$, $$ values ('Brand A', true), ('Brand B', true) $$,
  'the developer can do what an owner can'
);
select results_eq(
  $$ select can_change_access, can_set_password from public.get_staff(tests.id('brand', 'a'), tests.id('staff', 'cashier_a')) $$,
  $$ values (true, true) $$,
  'and set a password'
);
select is(
  public.reset_staff_password(tests.id('staff', 'cashier_a')), tests.id('user', 'cashier_a'), 'which works for staff'
);
select results_eq(
  $$ select staff_id, array(select jsonb_object_keys(after_data)) from public.audit_log
     where record_id = tests.id('staff', 'cashier_a') and action = 'update' $$,
  $$ values (tests.id('staff', 'no_role'), array['password_reset_at']) $$,
  'the history shows who did it, never the password'
);
select is(public.reset_staff_password(tests.id('staff', 'owner')), tests.id('user', 'owner'), 'and for an owner');
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'no_role')) $$, '42501', null, 'but not for a developer'
);
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'closed_a')) $$, '42501', null, 'nor for a closed account'
);
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'admin_c')) $$, '42501', null, 'nor in another company'
);
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'by_hand')) $$, '42501', null, 'nor for staff who cannot sign in'
);

select * from finish();
rollback;
