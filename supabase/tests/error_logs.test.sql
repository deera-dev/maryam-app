begin;
\ir fixtures/two_brands.psql
select plan(29);

create function tests.logged(message text) returns private.error_logs
language sql security definer
as $$ select * from private.error_logs where error_logs.message = logged.message $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select isnt(
  public.record_error('Cannot read properties of undefined (reading ''name'')', '/staff', null, '1.0.0', 'test-a'),
  null, 'an error gets a row'
);
select public.record_error('Cannot read properties of undefined (reading ''name'')', '/staff', null, '1.0.1', 'test-a');
select is(
  (tests.logged('Cannot read properties of undefined (reading ''name'')')).occurrences, 2,
  'the same error on the same screen is counted on one row'
);
select is(
  (tests.logged('Cannot read properties of undefined (reading ''name'')')).app_version, '1.0.1',
  'the row keeps the newest app version'
);
select is(
  (tests.logged('Cannot read properties of undefined (reading ''name'')')).staff_id, tests.id('staff', 'cashier_a'),
  'the row names the staff id'
);
select is(
  (tests.logged('Cannot read properties of undefined (reading ''name'')')).brand_id, tests.id('brand', 'a'),
  'the row names the brand'
);
select isnt(
  public.record_error('Same text', '/staff'), public.record_error('Same text', '/sizes'),
  'the same error on another screen gets its own row'
);
select is(
  public.record_error('Open row', '/staff/' || tests.id('staff', 'owner')),
  public.record_error('Open row', '/staff/' || tests.id('staff', 'admin_a') || '?tab=history#access_token=abc'),
  'the row that was open does not split an error'
);
select public.record_error('Counted on the phone', '/', null, null, null, 7);
select is((tests.logged('Counted on the phone')).occurrences, 7, 'errors that waited on the phone keep their count');
select public.record_error('Counted too often', '/', null, null, null, 100000);
select is((tests.logged('Counted too often')).occurrences, 100, 'a count from the phone is limited');

select tests.sign_in_as('finance_a_b');
select public.record_error('In another brand', '/', null, null, 'test-b');
select is((tests.logged('In another brand')).brand_id, tests.id('brand', 'b'), 'the address picks the brand');
select public.record_error('In a foreign brand', '/', null, null, 'test-c');
select is((tests.logged('In a foreign brand')).brand_id, tests.id('brand', 'a'), 'a brand the staff cannot open is never recorded');

select tests.sign_in_as('admin_b');
select public.record_error('Failed for rina.sari@example.test', '/');
select isnt((tests.logged('Failed for [email]')).id, null, 'an email is left out');
select public.record_error('No row for 5b0c4a52-6a3e-4c0e-9d53-0a3d7c1f2b11', '/');
select isnt((tests.logged('No row for [id]')).id, null, 'an id is left out');
select public.record_error('Call 0812-3456-7890 or +62 812 3456 7890', '/');
select isnt((tests.logged('Call [number] or +[number]')).id, null, 'a phone number is left out');
select public.record_error('Key (full_name)=(Rina Sari) already exists', '/');
select isnt((tests.logged('Key (full_name)=(…) already exists')).id, null, 'a stored value is left out');
select public.record_error('Unexpected token, "Rina Sari" is not valid JSON', '/');
select isnt((tests.logged('Unexpected token, "…" is not valid JSON')).id, null, 'quoted text is left out');
select public.record_error('Unknown staff ''Rina''', '/');
select isnt((tests.logged('Unknown staff ''…''')).id, null, 'text between single quotes is left out');
select public.record_error('duplicate key value violates unique constraint "sizes_brand_id_name_key"', '/');
select isnt(
  (tests.logged('duplicate key value violates unique constraint "sizes_brand_id_name_key"')).id, null,
  'the name of a database rule stays readable'
);
select public.record_error('Can''t load https://example.test/file?token=abc#def', '/');
select isnt((tests.logged('Can''t load https://example.test/file')).id, null, 'the end of an address is left out');

select public.record_error(
  'With a trace', '/',
  E'Error: Rina Sari\n    at save (https://example.test/assets/index-a1.js:1:200)\nRina Sari\nopen@https://example.test/assets/index-a1.js:2:3'
);
select is(
  (tests.logged('With a trace')).stack,
  E'at save (/assets/index-a1.js:1:200)\nopen@/assets/index-a1.js:2:3',
  'a trace only keeps places in the code'
);

select tests.sign_in_as('cashier_b');
select public.record_error('Repeated', '/') from generate_series(1, 20);
select is(public.record_error('Repeated', '/'), null, 'the twenty-first error in a minute is left out');
select is((tests.logged('Repeated')).occurrences, 20, 'errors over the limit are not counted');
select tests.sign_in_as('admin_a');
select isnt(public.record_error('Repeated', '/'), null, 'the limit holds for one person, not for everyone');
reset role;
update private.error_log_limits set started_at = started_at - interval '1 minute';
select tests.sign_in_as('cashier_b');
select isnt(public.record_error('Repeated', '/'), null, 'the limit ends after a minute');

select tests.sign_in_as('pending');
select isnt(public.record_error('While waiting', '/'), null, 'staff who wait for approval can send errors');
select throws_ok('select * from private.error_logs', '42501', null, 'staff cannot read the errors');
select tests.sign_in_anonymously();
select throws_ok($$ select public.record_error('Unknown', '/') $$, '42501', null, 'visitors cannot send errors');

reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
select isnt(public.record_error('Mail refused', 'sign-in'), null, 'a server function can send errors');
reset role;
select is((tests.logged('Mail refused')).source, 'edge_function', 'errors of server functions are kept apart');

select * from finish();
rollback;
