begin;
\ir fixtures/two_brands.psql
\ir fixtures/password_requests.psql
select plan(29);

select tests.ask('cashier', ' Cashier_A ');
select matches(tests.code('cashier'), '^[0-9]{4}$', 'asking gives a short code');
select is(tests.state('cashier'), 'waiting', 'and the request waits');
select is(tests.use('cashier'), null, 'nothing can be changed before it is approved');

select tests.ask('nobody', 'nobody');
select matches(tests.code('nobody'), '^[0-9]{4}$', 'an unknown username gets a code too');
select is(tests.state('nobody'), 'waiting', 'and seems to wait the same way');
select tests.ask('closed', 'closed_a');
select tests.ask('developer', 'no_role');
select is(tests.state('closed') || tests.state('developer'), 'waitingwaiting', 'so does a closed account and a developer');
reset role;
select results_eq(
  $$ select staff_id from private.password_requests $$, $$ values (tests.id('staff', 'cashier_a')) $$,
  'but only the real account reaches the list'
);
select is_empty(
  $$ select token_hash from private.password_request_tickets as tickets, asked
     where tickets.token_hash = convert_to(asked.token, 'UTF8') $$, 'the token itself is not kept'
);

select tests.approve('cashier');
select is(tests.state('cashier'), 'approved', 'an approval reaches the phone');
select is(tests.use('cashier'), tests.id('user', 'cashier_a'), 'which may then set a password');
select is(tests.use('cashier'), null, 'once');
select public.release_password_request((select token from asked where name = 'cashier'));
select is(tests.use('cashier'), tests.id('user', 'cashier_a'), 'or again when the password was refused');

select tests.ask('second', 'cashier_a');
select public.begin_sign_in('cashier_a', '10.0.0.1') from generate_series(1, 5);
select public.finish_password_change(tests.id('user', 'cashier_a'));
select results_eq(
  $$ select allowed from public.begin_sign_in('cashier_a', '10.0.0.1') $$, $$ values (true) $$,
  'earlier wrong tries no longer hold the account back'
);
select is(tests.state('second'), 'expired', 'and other requests for the account end');

select tests.ask('slow', 'cashier_b');
select tests.approve('slow');
select tests.age('slow', '61 minutes');
select is(tests.state('slow'), 'expired', 'an approval lasts an hour');
select is(tests.use('slow'), null, 'after that it is worth nothing');

select tests.ask('late', 'cashier_b');
select tests.age('late', '25 hours');
select is(tests.state('late'), 'expired', 'a request nobody answers ends after a day');
select tests.age('nobody', '25 hours');
select is(tests.state('nobody'), 'expired', 'also for a username that does not exist');

select tests.ask('leaving', 'cashier_b');
select tests.approve('leaving');
reset role;
update public.staff set status = 'closed' where username = 'cashier_b';
select is(tests.use('leaving'), null, 'a closed account cannot use an approval');

select tests.ask('replaced', 'admin_a');
select public.end_password_requests(tests.id('user', 'admin_a'));
select is(tests.state('replaced'), 'expired', 'a password set by the developer ends open requests');
select is(public.check_password_request(repeat('0', 64)), 'expired', 'a guessed token leads nowhere');

select tests.ask('crowd ' || number, 'person ' || number, 'one place') from generate_series(1, 20) as number;
select results_eq(
  $$ select allowed, code from public.begin_password_request('admin_a', 'one place') $$, $$ values (false, null::text) $$,
  'one place asks twenty times an hour'
);
select tests.ask('again ' || number, 'finance_a_b', 'one phone') from generate_series(1, 5) as number;
select results_eq(
  $$ select allowed from public.begin_password_request('finance_a_b', 'one phone') $$, $$ values (false) $$,
  'and five times for the same username'
);
select results_eq(
  $$ select allowed from public.begin_password_request('finance_a_b', 'the real phone') $$, $$ values (true) $$,
  'which does not stop the real person elsewhere'
);
select tests.ask('flood ' || number, 'made_up') from generate_series(1, 60) as number;
select results_eq(
  $$ select allowed from public.begin_password_request('made_up', 'elsewhere') $$, $$ values (false) $$,
  'one username sixty times, also when it does not exist'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select * from public.begin_password_request('cashier_a', 'x') $$, '42501', null, 'only the server starts a request'
);
select throws_ok($$ select public.use_password_request('x') $$, '42501', null, 'or uses one');
select throws_ok($$ select public.release_password_request('x') $$, '42501', null, 'or opens it again');
select throws_ok(
  $$ select public.end_password_requests(tests.id('user', 'cashier_a')) $$, '42501', null, 'or ends the requests of someone'
);

select * from finish();
rollback;
