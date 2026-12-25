begin;
\ir fixtures/two_brands.psql
\ir fixtures/password_requests.psql
select plan(33);

select tests.ask('cashier', 'cashier_a');
select tests.ask('owner', 'owner');
select tests.ask('other_company', 'admin_c');

select tests.sign_in_as('owner');
select results_eq(
  $$ select username, status::text from public.list_password_requests(tests.id('brand', 'a')) $$,
  $$ values ('cashier_a', 'waiting') $$, 'an owner sees their staff, not an owner or another company'
);
select results_eq(
  $$ select kind::text, amount from public.my_waiting_work(tests.id('brand', 'a')) $$,
  $$ values ('staff_approval', 1), ('password_request', 1) $$, 'and is told that someone waits'
);
select throws_ok(
  $$ select * from public.list_password_requests(tests.id('brand', 'c')) $$, '42501', null, 'the brand of another company stays closed'
);
select throws_ok(
  $$ select public.approve_password_request(tests.request_id('owner'), tests.code('owner')) $$, '42501', null, 'nobody approves their own request'
);
select throws_ok(
  $$ select public.approve_password_request(tests.request_id('other_company'), tests.code('other_company')) $$, '42501', null,
  'nor one of another company'
);
select throws_ok(
  $$ select public.reject_password_request(tests.request_id('other_company')) $$, '42501', null, 'or rejects it'
);
select throws_ok(
  $$ select public.approve_password_request(gen_random_uuid(), '0000') $$, '42501', null, 'a made up request is refused'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select * from public.list_password_requests(tests.id('brand', 'a')) $$, '42501', null, 'an admin does not see the list'
);
select throws_ok(
  $$ select public.approve_password_request(tests.request_id('cashier'), tests.code('cashier')) $$, '42501', null, 'or approve'
);
select throws_ok(
  $$ select public.reject_password_request(tests.request_id('cashier')) $$, '42501', null, 'or reject'
);
select is_empty($$ select * from public.my_waiting_work(tests.id('brand', 'a')) $$, 'and is not bothered with it');
select throws_ok($$ select * from private.password_request_tickets $$, '42501', null, 'the codes cannot be read');
select throws_ok($$ select * from private.password_requests $$, '42501', null, 'nor the requests, around the list');

select tests.ask('intruder', 'cashier_a');
select isnt(tests.code('intruder'), tests.code('cashier'), 'two requests for one account never share a code');
select tests.sign_in_as('owner');
select results_eq(
  $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'password_request' $$, $$ values (1) $$,
  'one person who asks twice counts once'
);
select results_eq(
  $$ select count(*) from public.list_password_requests(tests.id('brand', 'a')) $$, $$ values (1::bigint) $$, 'and is listed once'
);
select throws_ok(
  $$ select public.approve_password_request(tests.request_id('cashier'), 'nope') $$, 'PW001', null, 'a wrong code is refused'
);
select is(
  public.approve_password_request(tests.request_id('intruder'), ' ' || tests.code('cashier') || ' '),
  tests.request_id('cashier'),
  'the code decides which phone is approved, not the row that was opened'
);
select is(tests.state('cashier'), 'approved', 'the right phone goes on');
select is(tests.state('intruder'), 'expired', 'the other one is out');
select is(tests.use('intruder'), null, 'and cannot set anything');
select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.approve_password_request(tests.request_id('intruder'), tests.code('intruder')) $$, 'PW002', null,
  'and cannot be approved afterwards'
);

select results_eq(
  $$ select action::text, staff_id, after_data ->> 'status' from public.audit_log
     where table_name = 'password_requests' and record_id = tests.request_id('cashier') order by id $$,
  $$ values ('create', null::uuid, 'waiting'), ('update', tests.id('staff', 'owner'), 'approved') $$,
  'the history says who approved it'
);
select is_empty(
  $$ select entry.id from public.audit_log as entry, asked
     where concat(entry.before_data, entry.after_data) like '%' || asked.token || '%'
       or entry.after_data ? 'code' $$, 'without the code or the token'
);
select isnt_empty(
  $$ select * from public.list_record_history('staff', tests.id('staff', 'cashier_a')) where source_table = 'password_requests' $$,
  'and shows it with the staff member'
);

select public.reject_password_request(tests.request_id('cashier'));
select is(tests.use('cashier'), null, 'an approval can be taken back');
select is(tests.state('cashier'), 'rejected', 'and the phone is told');
select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.reject_password_request(tests.request_id('cashier')) $$, 'PW002', null, 'once'
);

select tests.ask('first', 'cashier_b');
select tests.ask('second', 'cashier_b');
select tests.sign_in_as('owner');
select public.reject_password_request(tests.request_id('second'));
select is(tests.state('first'), 'rejected', 'a rejection covers every waiting request of that person');

select tests.ask('late', 'cashier_b');
select tests.age('late', '25 hours');
select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.approve_password_request(tests.request_id('late'), tests.code('late')) $$, 'PW002', null, 'nothing is approved after a day'
);
select results_eq(
  $$ select username, status::text from public.list_password_requests(tests.id('brand', 'a'), 'CASHIER_B', '{expired}', 'oldest') $$,
  $$ values ('cashier_b', 'expired') $$, 'the list can be searched and filtered'
);

select tests.sign_in_as('no_role');
select results_eq(
  $$ select username from public.list_password_requests(tests.id('brand', 'a')) $$, $$ values ('owner') $$, 'the developer sees the request of an owner'
);
select is(
  public.approve_password_request(tests.request_id('owner'), tests.code('owner')), tests.request_id('owner'), 'and approves it'
);

select * from finish();
rollback;
