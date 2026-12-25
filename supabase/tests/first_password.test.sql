begin;
\ir fixtures/two_brands.psql
select plan(13);

insert into auth.users (id, email) values (tests.id('user', 'dewi'), 'dewi@staff.invalid');
create function tests.dewi() returns uuid language sql security definer
as $$ select id from public.staff where username = 'dewi' $$;
grant execute on all functions in schema tests to authenticated, service_role;
grant usage on schema tests to service_role;

select tests.sign_in_as('owner');
select public.add_staff(tests.id('user', 'dewi'), 'dewi', tests.id('brand', 'a'), '{admin}');

select tests.sign_in_as('dewi');
select results_eq(
  $$ select username, status::text, must_change_password from public.my_account() $$,
  $$ values ('dewi', 'active', true) $$, 'someone with a first password is told to change it'
);
select is_empty($$ select * from public.my_brands() $$, 'and sees no brand until then');
select is_empty($$ select * from public.staff $$, 'nor any staff');
select is_empty($$ select * from public.locations $$, 'nor any location');
select throws_ok(
  $$ select public.save_location(tests.id('brand', 'a'), 'Toko', 'store') $$, null, null, 'and saves nothing'
);
select throws_ok(
  $$ select public.finish_password_change(tests.id('user', 'dewi')) $$, '42501', null, 'nobody can skip it themselves'
);
select throws_ok(
  $$ update public.staff set must_change_password = false $$, '42501', null, 'not even in the table'
);
select tests.sign_in_as('owner');
select throws_ok(
  $$ update public.staff set must_change_password = false $$, '42501', null, 'nor can an owner'
);

select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
select lives_ok($$ select public.finish_password_change(tests.id('user', 'dewi')) $$, 'the server ends it after the change');

select tests.sign_in_as('dewi');
select results_eq(
  $$ select must_change_password from public.my_account() $$, $$ values (false) $$, 'then the account is free'
);
select isnt_empty($$ select * from public.my_brands() $$, 'and sees its brand');

select tests.sign_in_as('owner');
select results_eq(
  $$ select staff_id, after_data from public.audit_log
     where record_id = tests.dewi() and action = 'update' and after_data ? 'must_change_password' $$,
  $$ values (null::uuid, '{"must_change_password": false}'::jsonb) $$, 'the history keeps the moment'
);
select results_eq(
  $$ select must_change_password from public.my_account() $$, $$ values (false) $$, 'other accounts are left alone'
);

select * from finish();
rollback;
