begin;
\ir fixtures/two_brands.psql
select plan(48);

select private.make_developer('no_role');
grant usage on schema tests to service_role;

create temporary table asked (name text primary key, token text, code text);
grant all on asked to authenticated, service_role;

create function tests.act_as_server() returns void language sql
as $$ select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('role', 'service_role', true) $$;
create function tests.ask(name text, username text, place text default gen_random_uuid()::text) returns void
language plpgsql as $$
begin
  perform tests.act_as_server();
  insert into asked select ask.name, begun.token, begun.code
  from public.begin_password_request(ask.username, place) as begun;
end
$$;
create function tests.state(name text) returns text language plpgsql as $$
begin
  perform tests.act_as_server();
  return (select public.check_password_request(asked.token) from asked where asked.name = state.name);
end
$$;
create function tests.use(name text) returns uuid language plpgsql as $$
begin
  perform tests.act_as_server();
  return (select public.use_password_request(asked.token) from asked where asked.name = use.name);
end
$$;
create function tests.request_id(name text) returns uuid language sql security definer
as $$
  select tickets.request_id from private.password_request_tickets as tickets, asked
  where asked.name = request_id.name and tickets.token_hash = private.hash_token(asked.token)
$$;
create function tests.code(name text) returns text language sql
as $$ select asked.code from asked where asked.name = code.name $$;
create function tests.age(name text, amount interval) returns void language sql security definer
as $$
  update private.password_requests set
    created_at = created_at - amount, expires_at = expires_at - amount
  where id = tests.request_id(name);
  update private.password_request_tickets set created_at = created_at - amount
  where token_hash = private.hash_token((select token from asked where asked.name = age.name));
$$;
grant execute on all functions in schema tests to authenticated, service_role;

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
  $$ select public.approve_password_request(tests.request_id('other_company'), tests.code('other_company')) $$, '42501', null, 'nor one of another company'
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
select is_empty($$ select * from public.my_waiting_work(tests.id('brand', 'a')) $$, 'and is not bothered with it');
select throws_ok(
  $$ select * from private.password_request_tickets $$, '42501', null, 'the codes cannot be read'
);
select throws_ok(
  $$ select public.use_password_request('x') $$, '42501', null, 'only the server uses a request'
);
select throws_ok(
  $$ select * from public.begin_password_request('cashier_a', 'x') $$, '42501', null, 'or starts one'
);

select tests.ask('intruder', 'cashier_a');
select isnt(tests.code('intruder'), tests.code('cashier'), 'two requests for one account never share a code');
select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.approve_password_request(tests.request_id('cashier'), tests.code('owner') || '0') $$, 'PW001', null, 'a code that belongs to nobody is refused'
);
select is(
  public.approve_password_request(tests.request_id('intruder'), tests.code('cashier')), tests.request_id('cashier'),
  'the code decides which request is approved, not the one that was opened'
);
select is(tests.state('cashier'), 'approved', 'the right phone goes on');
select is(tests.state('intruder'), 'expired', 'the other one is out');
select is(tests.use('intruder'), null, 'and cannot set anything');
select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.approve_password_request(tests.request_id('intruder'), tests.code('intruder')) $$, 'PW002', null, 'and cannot be approved afterwards'
);

select is(tests.use('cashier'), tests.id('user', 'cashier_a'), 'the approved phone may set a password');
select is(tests.use('cashier'), null, 'once');
select public.release_password_request((select token from asked where name = 'cashier'));
select is(tests.use('cashier'), tests.id('user', 'cashier_a'), 'or again when the password was refused');

select public.begin_sign_in('cashier_a', '10.0.0.1') from generate_series(1, 5);
select public.finish_password_change(tests.id('user', 'cashier_a'));
select results_eq(
  $$ select allowed from public.begin_sign_in('cashier_a', '10.0.0.1') $$, $$ values (true) $$, 'earlier wrong tries no longer hold the account back'
);

select tests.sign_in_as('owner');
select results_eq(
  $$ select action::text, staff_id, after_data ->> 'status' from public.audit_log
     where table_name = 'password_requests' and record_id = tests.request_id('cashier') order by id limit 3 $$,
  $$ values ('create', null::uuid, 'waiting'), ('update', tests.id('staff', 'owner'), 'approved'), ('update', null, 'used') $$,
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

select tests.sign_in_as('no_role');
select results_eq(
  $$ select username from public.list_password_requests(tests.id('brand', 'a')) $$, $$ values ('owner') $$, 'the developer sees the request of an owner'
);
select lives_ok(
  $$ select public.approve_password_request(tests.request_id('owner'), ' ' || tests.code('owner') || ' ') $$, 'and approves it'
);
select tests.age('owner', '61 minutes');
select is(tests.state('owner'), 'expired', 'an approval lasts an hour');
select is(tests.use('owner'), null, 'after that it is worth nothing');

select tests.ask('late', 'cashier_b');
select tests.age('late', '25 hours');
select is(tests.state('late'), 'expired', 'a request nobody answers ends after a day');
select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.approve_password_request(tests.request_id('late'), tests.code('late')) $$, 'PW002', null, 'and can no longer be approved'
);
select results_eq(
  $$ select username, status::text from public.list_password_requests(tests.id('brand', 'a'), 'CASHIER_B', '{expired}', 'oldest') $$,
  $$ values ('cashier_b', 'expired') $$, 'the list can be searched and filtered'
);

select tests.ask('refused', 'cashier_b');
select tests.sign_in_as('owner');
select public.approve_password_request(tests.request_id('refused'), tests.code('refused'));
select public.reject_password_request(tests.request_id('refused'));
select is(tests.use('refused'), null, 'an approval can be taken back');
select is(tests.state('refused'), 'rejected', 'and the phone is told');

select tests.ask('replaced', 'cashier_b');
select tests.sign_in_as('no_role');
select public.reset_staff_password(tests.id('staff', 'cashier_b'));
select is(tests.state('replaced'), 'expired', 'a password set by the developer ends open requests');

select tests.act_as_server();
select is(public.check_password_request(repeat('0', 64)), 'expired', 'a guessed token leads nowhere');

select tests.ask('crowd ' || number, 'person ' || number, 'one place') from generate_series(1, 10) as number;
select results_eq(
  $$ select allowed, code from public.begin_password_request('cashier_a', 'one place') $$, $$ values (false, null::text) $$, 'one place asks ten times an hour'
);
select tests.ask('flood ' || number, 'nobody') from generate_series(1, 19) as number;
select results_eq(
  $$ select allowed from public.begin_password_request('nobody', 'elsewhere') $$, $$ values (false) $$, 'one username twenty times, also when it does not exist'
);

select * from finish();
rollback;
