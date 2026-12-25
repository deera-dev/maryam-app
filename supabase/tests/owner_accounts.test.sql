begin;
\ir fixtures/two_brands.psql
select plan(19);

insert into auth.users (id, email)
select tests.id('user', name), name || '@staff.invalid' from unnest(array['dewi', 'extra']) as name;
insert into public.staff (id, company_id, username) values (tests.id('staff', 'by_hand'), tests.id('company', 'main'), 'by_hand');

create function tests.add_staff(name text, brand text, roles public.staff_role[], permissions public.staff_permission[] default null)
returns uuid language sql
as $$
  select public.add_staff(
    tests.id('user', name), name, tests.id('brand', brand), add_staff.roles, '{}', add_staff.permissions
  )
$$;
create function tests.reset_at(name text) returns timestamptz
language sql security definer
as $$ select password_reset_at from public.staff where username = name $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.add_staff('dewi', 'a', '{cashier}') $$, '42501', null, 'an admin cannot create an account');
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'cashier_a')) $$, '42501', null, 'an admin cannot reset a password'
);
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

select is(
  public.reset_staff_password(tests.id('staff', 'cashier_a')), tests.id('user', 'cashier_a'), 'an owner resets a password'
);
select isnt(tests.reset_at('cashier_a'), null, 'the time is kept');
select results_eq(
  $$ select staff_id, array(select jsonb_object_keys(after_data)) from public.audit_log
     where record_id = tests.id('staff', 'cashier_a') and action = 'update' $$,
  $$ values (tests.id('staff', 'owner'), array['password_reset_at']) $$,
  'the history shows who did it, never the password'
);
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'owner')) $$, '42501', null, 'but not that of an owner'
);
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'admin_c')) $$, '42501', null, 'nor of another company'
);
select throws_ok(
  $$ select public.reset_staff_password(tests.id('staff', 'by_hand')) $$, '42501', null, 'nor of staff who cannot sign in'
);

select tests.sign_in_as('dewi');
select results_eq(
  $$ select name from public.my_brands() $$, $$ values ('Brand A') $$, 'the new staff get to work in their brand'
);
select is_empty($$ select 1 from public.staff_permissions where permission <> 'edit_price' $$, 'with only what was given');

select * from finish();
rollback;
