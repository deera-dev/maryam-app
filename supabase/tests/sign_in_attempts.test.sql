begin;
\ir fixtures/two_brands.psql
select plan(12);
set local role service_role;

select results_eq(
  $$ select allowed, email from public.begin_sign_in('Cashier_A', '10.0.0.1') $$,
  $$ values (true, 'cashier_a@example.test') $$, 'a username leads to its email'
);
select results_eq(
  $$ select allowed, email from public.begin_sign_in('nobody', '10.0.0.1') $$,
  $$ values (true, null::text) $$, 'an unknown username is treated the same way'
);
select public.begin_sign_in('cashier_a', '10.0.0.1') from generate_series(1, 4);
select results_eq(
  $$ select allowed, email from public.begin_sign_in('cashier_a', '10.0.0.1') $$,
  $$ values (false, null::text) $$, 'the sixth try from one place is refused'
);
select results_eq(
  $$ select allowed from public.begin_sign_in('cashier_a', '10.0.0.2') $$, $$ values (true) $$,
  'the owner of the account can still sign in from another place'
);
select results_eq(
  $$ select allowed from public.begin_sign_in('cashier_b', '10.0.0.1') $$, $$ values (true) $$,
  'other staff in the same place are not held back'
);

select public.finish_sign_in('cashier_a', '10.0.0.1');
select results_eq(
  $$ select allowed from public.begin_sign_in('cashier_a', '10.0.0.1') $$, $$ values (true) $$,
  'signing in clears the count'
);

select public.begin_sign_in('admin_a', '10.1.0.' || place) from generate_series(1, 30) as place;
select results_eq(
  $$ select allowed from public.begin_sign_in('admin_a', '10.2.0.1') $$, $$ values (false) $$,
  'many tries spread over many places are refused too'
);

reset role;
update private.sign_in_attempts set attempted_at = attempted_at - interval '16 minutes';
set local role service_role;
select results_eq(
  $$ select allowed from public.begin_sign_in('admin_a', '10.2.0.1') $$, $$ values (true) $$,
  'trying again works after fifteen minutes'
);
reset role;
select is((select count(*) from private.sign_in_attempts), 1::bigint, 'old tries are not kept');

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select * from public.begin_sign_in('cashier_a', '10.0.0.1') $$, '42501', null, 'staff cannot look up an email'
);
select tests.sign_in_anonymously();
select throws_ok(
  $$ select * from public.begin_sign_in('cashier_a', '10.0.0.1') $$, '42501', null, 'visitors cannot look up an email'
);
select throws_ok(
  $$ select public.finish_sign_in('cashier_a', '10.0.0.1') $$, '42501', null, 'visitors cannot clear the count'
);

select * from finish();
rollback;
