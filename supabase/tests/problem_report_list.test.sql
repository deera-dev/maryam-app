begin;
\ir fixtures/two_brands.psql
select plan(28);

create function tests.listed(search text default '', sources public.problem_report_source[] default '{}',
  statuses public.problem_report_status[] default '{}', sort public.problem_report_sort default 'newest',
  day_from date default null, day_until date default null, after_id uuid default null, page_size integer default 30)
returns text[] language sql
as $$
  select array(
    select description from public.list_problem_reports(
      tests.id('brand', 'a'), listed.search, listed.sources, listed.statuses, listed.day_from, listed.day_until,
      listed.sort, listed.after_id, listed.page_size
    )
  )
$$;
create function tests.report(description text) returns public.problem_reports language sql security definer
as $$ select * from public.problem_reports as reports where reports.description = report.description $$;
create function tests.told() returns bigint language sql
as $$
  select count(*) from public.list_notifications(tests.id('brand', 'a')) where kind = 'problem_report_done'
$$;
create function tests.waiting() returns integer language sql
as $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'problem_report' $$;
create function tests.age(description text, created timestamptz) returns void language sql security definer
as $$ update public.problem_reports as reports set created_at = created where reports.description = age.description $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select is(tests.waiting(), null, 'nothing waits without reports');
select isnt(
  public.record_problem_report(
    tests.id('brand', 'a'), 'whatsapp', '  Struk tidak keluar ', tests.id('staff', 'cashier_a')
  ), null, 'an admin writes down a report from WhatsApp'
);
select is((tests.report('Struk tidak keluar')).source, 'whatsapp', 'with where it came from');
select is((tests.report('Struk tidak keluar')).created_by, tests.id('staff', 'admin_a'), 'who wrote it down');
select lives_ok(
  $$ select public.record_problem_report(tests.id('brand', 'a'), 'daily_lead', 'Lampu mati') $$,
  'the reporter may be unknown'
);
select throws_ok(
  $$ select public.record_problem_report(tests.id('brand', 'a'), 'app', 'Text') $$, '23514', null,
  'a report from the app is not written down by hand'
);
select throws_ok(
  $$ select public.record_problem_report(tests.id('brand', 'a'), 'whatsapp', ' ') $$, '23514', null, 'an empty report is refused'
);
select throws_ok(
  $$ select public.record_problem_report(tests.id('brand', 'a'), 'whatsapp', 'Text', gen_random_uuid()) $$, '42501', null,
  'the reporter has to work here'
);
select throws_ok(
  $$ select public.record_problem_report(tests.id('brand', 'b'), 'whatsapp', 'Text') $$, '42501', null, 'not for another brand'
);

select tests.sign_in_as('cashier_a');
select isnt(public.report_problem(tests.id('brand', 'a'), 'Tombol diam', '/sales'), null, 'a cashier reports from the app');
select is((tests.report('Tombol diam')).reporter_id, tests.id('staff', 'cashier_a'), 'and is the reporter');
select tests.age('Tombol diam', '2026-11-03 17:30:00+00');
select tests.age('Lampu mati', '2026-11-02 05:00:00+00');
select tests.age('Struk tidak keluar', '2026-11-01 05:00:00+00');
select is(tests.listed(), '{Tombol diam,Struk tidak keluar}', 'staff see what they sent and what was written down for them');
select is(tests.waiting(), null, 'nothing waits for them');
select throws_ok(
  $$ select public.record_problem_report(tests.id('brand', 'a'), 'whatsapp', 'Text') $$, '42501', null, 'staff write nothing down'
);
select throws_ok(
  $$ select public.set_problem_report_status((tests.report('Tombol diam')).id, 'done') $$, '42501', null, 'and finish nothing'
);

select tests.sign_in_as('admin_a');
select is(tests.listed(), '{Tombol diam,Lampu mati,Struk tidak keluar}', 'an admin sees them all');
select is(tests.listed(sort => 'oldest', page_size => 1, after_id => (tests.report('Struk tidak keluar')).id), '{Lampu mati}', 'page by page');
select is(tests.listed('cashier_a'), '{Tombol diam,Struk tidak keluar}', 'the reporter can be searched');
select is(tests.listed('lampu'), '{Lampu mati}', 'and the text');
select is(tests.listed(sources => '{whatsapp,daily_lead}'), '{Lampu mati,Struk tidak keluar}', 'the source filters');
select is(tests.listed(day_from => '2026-11-04', day_until => '2026-11-04'), '{Tombol diam}', 'days are days in Jakarta');
select is(tests.waiting(), 3, 'new reports wait for an admin');
select lives_ok(
  $$ select public.set_problem_report_status((tests.report('Struk tidak keluar')).id, 'done') $$, 'an admin finishes a report'
);
select is(tests.listed(statuses => '{done}'), '{Struk tidak keluar}', 'the status filters');
select is(
  (select array_agg(title) from public.search_everything(tests.id('brand', 'a'), 'struk tidak') where kind = 'problem_report'),
  '{Struk tidak keluar}', 'a report can be found in the search'
);

select tests.sign_in_as('cashier_a');
select is(tests.told(), 1::bigint, 'the person it was written down for hears that it is done');
select is_empty(
  $$ select 1 from public.get_problem_report((tests.report('Lampu mati')).id) $$, 'someone else''s report stays closed'
);
select tests.sign_in_as('admin_b');
select is_empty($$ select 1 from public.get_problem_report((tests.report('Lampu mati')).id) $$, 'another brand sees nothing');

select * from finish();
rollback;
