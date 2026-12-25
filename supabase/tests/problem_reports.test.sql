begin;
\ir fixtures/two_brands.psql
select plan(15);

create function tests.report() returns public.problem_reports
language sql security definer
as $$ select * from public.problem_reports order by created_at desc, id limit 1 $$;
grant execute on function tests.report() to authenticated;

select set_config('request.headers', '{"x-app-version":"1.2.3","x-device":"Android, Chrome"}', true);
select tests.sign_in_as('cashier_a');
create temporary table error as select public.record_error('Broken button', '/sizes') as id;

select isnt(
  public.report_problem(tests.id('brand', 'a'), '  The button does nothing  ', '/sizes?tab=all', (select id from error)),
  null, 'staff report a problem'
);
select is((tests.report()).description, 'The button does nothing', 'the text is kept without loose spaces');
select is((tests.report()).screen, '/sizes', 'the screen is kept without the end of its address');
select is((tests.report()).error_log_id, (select id from error), 'the latest error is linked');
select is((tests.report()).app_version, '1.2.3', 'the app version is kept');
select is((tests.report()).created_by, tests.id('staff', 'cashier_a'), 'the report names who sent it');
select results_eq('select status, source from public.problem_reports',
  $$ values ('new'::public.problem_report_status, 'app'::public.problem_report_source) $$,
  'staff see their own report, which starts as new');
select throws_ok(
  $$ select public.report_problem(tests.id('brand', 'b'), 'Text', '/') $$, '42501', null,
  'staff cannot report to a brand they do not work for'
);
select throws_ok(
  $$ select public.report_problem(tests.id('brand', 'a'), '   ', '/') $$, '23514', null, 'an empty report is refused'
);
select lives_ok(
  $$ select public.report_problem(tests.id('brand', 'a'), 'Text', '/', gen_random_uuid()) $$,
  'an error that is gone does not stop a report'
);
update public.problem_reports set status = 'done';
select is((select count(*) from public.problem_reports where status = 'done'), 0::bigint, 'staff cannot finish a report');

select tests.sign_in_as('admin_a');
update public.problem_reports set status = 'done';
select is((select count(*) from public.problem_reports where status = 'done'), 2::bigint, 'an admin handles the reports of their brand');

select tests.sign_in_as('admin_b');
select is_empty('select id from public.problem_reports', 'an admin of another brand sees nothing');

select tests.sign_in_as('pending');
select throws_ok(
  $$ select public.report_problem(tests.id('brand', 'a'), 'Text', '/') $$, '42501', null, 'staff who wait for approval cannot report'
);
select tests.sign_in_anonymously();
select throws_ok(
  $$ select public.report_problem(tests.id('brand', 'a'), 'Text', '/') $$, '42501', null, 'visitors cannot report'
);

select * from finish();
rollback;
