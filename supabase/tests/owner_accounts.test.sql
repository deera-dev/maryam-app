begin;
\ir fixtures/two_brands.psql
select plan(12);

insert into auth.users (id, email)
select tests.id('user', name), name || '@staff.invalid' from unnest(array['dewi', 'extra']) as name;

create function tests.add_staff(name text, brand text, roles public.staff_role[], permissions public.staff_permission[] default null)
returns uuid language sql
as $$
  select public.add_staff(
    tests.id('user', name), name, tests.id('brand', brand), add_staff.roles, '{}', add_staff.permissions
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.add_staff('dewi', 'a', '{cashier}') $$, '42501', null, 'an admin cannot create an account');
select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.add_staff('dewi', 'a', '{cashier}') $$, '42501', null, 'staff cannot create an account');
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'cashier_a')) $$, '42501', null, 'staff cannot reset a password'
);
select throws_ok(
  $$ select public.add_pending_staff(tests.id('user', 'dewi'), 'dewi', 'test-a') $$,
  '42501', null, 'staff cannot sign someone up around the server'
);

select tests.sign_in_as('owner');
select throws_ok($$ select tests.add_staff('dewi', 'c', '{cashier}') $$, '42501', null, 'an owner stays in their own company');
select throws_ok($$ select tests.add_staff('dewi', 'a', '{}') $$, 'SF001', null, 'a new account needs a role');
select isnt(tests.add_staff('dewi', 'a', '{cashier}', '{edit_price}'), null, 'an owner creates an account');
select results_eq(
  $$ select status::text from public.staff where username = 'dewi' $$, $$ values ('active') $$, 'which works at once'
);
select throws_ok(
  $$ select public.add_staff(tests.id('user', 'extra'), 'dewi', tests.id('brand', 'a'), '{cashier}') $$,
  '23505', null, 'with a username of its own'
);
select results_eq(
  $$ select staff_id, after_data ->> 'username' from public.audit_log
     where table_name = 'staff' and action = 'create' and after_data ->> 'username' = 'dewi' $$,
  $$ values (tests.id('staff', 'owner'), 'dewi') $$,
  'and the history shows who created it'
);

reset role;
select public.finish_password_change(tests.id('user', 'dewi'));
select tests.sign_in_as('dewi');
select results_eq(
  $$ select name from public.my_brands() $$, $$ values ('Brand A') $$, 'the new staff get to work in their brand'
);
select is_empty($$ select 1 from public.staff_permissions where permission <> 'edit_price' $$, 'with only what was given');

select * from finish();
rollback;
