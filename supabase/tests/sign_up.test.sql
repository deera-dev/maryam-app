begin;
\ir fixtures/two_brands.psql
select plan(19);

create function tests.sign_ups(amount integer, ip_address text, was_allowed boolean, attempted_at timestamptz default now())
returns void
language sql security definer
as $$
  insert into private.sign_up_attempts (ip_address, was_allowed, attempted_at)
  select sign_ups.ip_address, sign_ups.was_allowed, sign_ups.attempted_at from generate_series(1, amount)
$$;
grant execute on all functions in schema tests to service_role;
grant usage on schema tests to service_role;
insert into auth.users (id, email) values
  (tests.id('user', 'rina'), 'rina@staff.invalid'),
  (tests.id('user', 'copy'), 'copy@staff.invalid');

set local role service_role;
select is(public.begin_sign_up('rina.toko', 'test-a', '10.0.0.1')::text, 'allowed', 'a new username can sign up');
select is(public.begin_sign_up('cashier_a', 'test-a', '10.0.0.1')::text, 'username_taken', 'a username is used once');
select is(public.begin_sign_up('budi', 'nowhere', '10.0.0.1')::text, 'unknown_brand', 'signing up needs a known brand');

select public.add_pending_staff(tests.id('user', 'rina'), 'rina.toko', 'test-a');
select throws_ok(
  $$ select public.add_pending_staff(tests.id('user', 'copy'), 'rina.toko', 'test-a') $$,
  '23505', null, 'two people who pick the same username at once do not share it'
);
select throws_ok(
  $$ select public.add_pending_staff(tests.id('user', 'copy'), 'budi', 'nowhere') $$,
  '23502', null, 'staff always belong to a company'
);
reset role;
select results_eq(
  $$ select status::text, company_id from public.staff where username = 'rina.toko' $$,
  $$ values ('pending', tests.id('company', 'main')) $$,
  'signing up creates staff who wait for approval'
);
select is_empty(
  $$ select 1 from public.staff_brand_roles r join public.staff s on s.id = r.staff_id where s.username = 'rina.toko' $$,
  'signing up gives no role'
);
select lives_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data) values
     (tests.id('user', 'manual'), 'manual@example.test', '{"username":"manual","brand_subdomain":"test-a"}') $$,
  'an account made outside the app is accepted'
);
select is_empty(
  $$ select 1 from public.staff where user_id = tests.id('user', 'manual') $$, 'but it is not staff'
);

set local role service_role;
select tests.sign_ups(27, '10.0.0.1', false);
select is(
  public.begin_sign_up('budi', 'test-a', '10.0.0.1')::text, 'too_many_attempts', 'one address is held back after 30 tries'
);
select is(public.begin_sign_up('budi', 'test-a', '10.0.0.2')::text, 'allowed', 'other addresses go on');
select tests.sign_ups(30, '10.0.0.3', true, now() - interval '61 minutes');
select is(public.begin_sign_up('budi', 'test-a', '10.0.0.3')::text, 'allowed', 'the address may try again after an hour');
select tests.sign_ups(200, '10.0.0.4', false);
select is(
  public.begin_sign_up('budi', 'test-a', '10.0.0.5')::text, 'allowed', 'refused tries do not hold other people back'
);
select tests.sign_ups(96, '10.0.0.4', true);
select is(
  public.begin_sign_up('budi', 'test-a', '10.0.0.5')::text, 'too_many_attempts', 'new accounts have a limit per hour'
);

select tests.sign_in_anonymously();
select throws_ok(
  $$ select public.begin_sign_up('budi', 'test-a', '10.0.0.6') $$, '42501', null, 'visitors only sign up through the server'
);
select throws_ok($$ select public.my_account() $$, '42501', null, 'visitors have no account');

select tests.sign_in_as('rina');
select results_eq(
  'select username, status::text from public.my_account()',
  $$ values ('rina.toko', 'pending') $$,
  'waiting staff can see their own status'
);

reset role;
select private.make_owner('rina.toko');
select tests.sign_in_as('rina');
select results_eq(
  'select name from public.brands order by name', $$ values ('Brand A'), ('Brand B') $$,
  'the first owner is set up by hand and sees every brand'
);
select throws_ok($$ select private.make_owner('cashier_a') $$, '42501', null, 'nobody can make an owner from the app');

select * from finish();
rollback;
