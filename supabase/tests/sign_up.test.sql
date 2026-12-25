begin;
\ir fixtures/two_brands.psql
select plan(13);

insert into auth.users (id, email, raw_user_meta_data) values (
  tests.id('user', 'rina'), 'rina@example.test',
  '{"username":" Rina.Toko ","brand_subdomain":"test-a","status":"active","role":"admin"}'
);
select results_eq(
  $$ select username, status::text, company_id from public.staff where user_id = tests.id('user', 'rina') $$,
  $$ values ('rina.toko', 'pending', tests.id('company', 'main')) $$,
  'signing up creates staff who wait for approval, whatever else is sent'
);
select is_empty(
  $$ select 1 from public.staff_brand_roles r join public.staff s on s.id = r.staff_id where s.username = 'rina.toko' $$,
  'signing up gives no role'
);
select throws_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data) values
     (gen_random_uuid(), 'other@example.test', '{"username":"rina.toko","brand_subdomain":"test-a"}') $$,
  '23505', null, 'a username is used once'
);
select throws_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data) values
     (gen_random_uuid(), 'other@example.test', '{"username":"budi","brand_subdomain":"nowhere"}') $$,
  'P0002', null, 'signing up needs a known brand'
);
select lives_ok(
  $$ insert into auth.users (id, email) values (tests.id('user', 'manual'), 'manual@example.test') $$,
  'an account made by hand is accepted'
);
select is_empty(
  $$ select 1 from public.staff where user_id = tests.id('user', 'manual') $$, 'an account made by hand is not staff'
);

select tests.sign_in_anonymously();
select is(public.is_username_available('RINA.toko'), false, 'a used username is not available');
select is(public.is_username_available('budi'), true, 'an unused username is available');
select throws_ok($$ select public.my_account() $$, '42501', null, 'visitors have no account');

select tests.sign_in_as('rina', 'aal1');
select results_eq(
  'select username, status::text, needs_second_factor from public.my_account()',
  $$ values ('rina.toko', 'pending', false) $$,
  'waiting staff can see their own status'
);
select is_empty('select id from public.staff', 'waiting staff still cannot open the staff table');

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
