begin;
\ir fixtures/two_brands.psql
select plan(14);

create function tests.entries() returns table (action text, staff text, before_data jsonb, after_data jsonb, reason text)
language sql security definer
as $$
  select log.action::text, staff.username, log.before_data, log.after_data, log.reason
  from public.audit_log as log
  left join public.staff on staff.id = log.staff_id
  where log.table_name = 'form_drafts' and log.record_id = tests.id('draft', 'store')
  order by log.id
$$;

create function tests.last_entry() returns table (action text, staff text, before_data jsonb, after_data jsonb, reason text)
language sql security definer
as $$ select * from tests.entries() offset (select count(*) - 1 from tests.entries()) $$;

create function tests.let_time_pass(amount interval) returns void
language sql security definer
as $$ update public.form_drafts set editing_at = editing_at - amount, updated_at = updated_at - amount $$;

create function tests.open(key text, mode text default 'edit') returns void
language sql
as $$
  select from public.open_draft(
    tests.id('brand', 'a'), 'location', tests.id('key', key), record_id => tests.id('location', 'a'), mode => mode
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select public.start_draft(tests.id('draft', 'store'), tests.id('brand', 'a'), 'location', tests.id('key', 'admin'), '{"name":"S"}', record_id => tests.id('location', 'a'), original => '{"name":"Store a"}');
select results_eq(
  'select action, staff, after_data ->> $q$form_name$q$ from tests.entries()',
  $$ values ('create', 'admin_a', 'location') $$, 'starting a draft is recorded'
);

select public.save_draft(tests.id('draft', 'store'), tests.id('key', 'admin'), '{"name":"St"}');
select public.save_draft(tests.id('draft', 'store'), tests.id('key', 'admin'), '{"name":"Store one"}');
select is((select count(*) from tests.entries()), 1::bigint, 'typing alone is not recorded');

select public.leave_draft(tests.id('draft', 'store'), tests.id('key', 'admin'), '{"name":"Store one","address":"Tanah Abang"}');
select results_eq(
  'select * from tests.last_entry()',
  $$ values ('update', 'admin_a', '{"name":null,"address":null}'::jsonb, '{"name":"Store one","address":"Tanah Abang"}'::jsonb, null) $$,
  'leaving records everything that was filled in, once'
);

select tests.open('admin');
select public.leave_draft(tests.id('draft', 'store'), tests.id('key', 'admin'), '{"name":"Store one","address":"Tanah Abang"}');
select is((select count(*) from tests.entries()), 2::bigint, 'only looking at your own draft again adds nothing');

select tests.sign_in_as('owner');
select tests.open('owner');
select results_eq(
  'select * from tests.last_entry()',
  $$ values ('update', 'owner', '{"editing_by":null}'::jsonb, jsonb_build_object('editing_by', tests.id('staff', 'owner')), null) $$,
  'someone else going on with it is recorded'
);
select public.save_draft(tests.id('draft', 'store'), tests.id('key', 'owner'), '{"name":"Store two","address":"Tanah Abang"}');

select tests.sign_in_as('admin_a');
select tests.open('admin', 'take_over');
select results_eq(
  'select staff, before_data, after_data from tests.entries() offset 3',
  $$ values
    ('owner', '{"name":"Store one"}'::jsonb, '{"name":"Store two"}'::jsonb),
    ('admin_a', jsonb_build_object('editing_by', tests.id('staff', 'owner')), jsonb_build_object('editing_by', tests.id('staff', 'admin_a')))
  $$,
  'taking over records what the first person did under their own name, then who took over'
);

select public.save_draft(tests.id('draft', 'store'), tests.id('key', 'admin'), '{"name":"Store three","address":"Tanah Abang"}');
select tests.let_time_pass('5 minutes');
select tests.sign_in_as('owner');
select tests.open('owner');
select results_eq(
  'select staff, before_data, after_data from tests.entries() offset 5',
  $$ values
    ('admin_a', '{"name":"Store two"}'::jsonb, '{"name":"Store three"}'::jsonb),
    ('owner', '{"editing_by":null}'::jsonb, jsonb_build_object('editing_by', tests.id('staff', 'owner')))
  $$,
  'work left behind by a phone that went off is still recorded under the right name'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select private.finish_draft(tests.id('draft', 'store'), tests.id('key', 'admin')) $$,
  'DR001', null, 'someone who was taken over cannot save the form'
);
select tests.sign_in_as('owner');
select lives_ok(
  $$ select private.finish_draft(tests.id('draft', 'store'), tests.id('key', 'owner')) $$, 'the person filling it in can save the form'
);
select results_eq(
  'select * from tests.last_entry()',
  $$ values ('delete', 'owner', '{"name":"Store three","address":"Tanah Abang"}'::jsonb, null::jsonb, 'saved') $$,
  'a saved draft is recorded with what it held'
);
select throws_ok(
  $$ select private.finish_draft(tests.id('draft', 'store'), tests.id('key', 'owner')) $$,
  'DR002', null, 'the same draft cannot be saved twice'
);
select lives_ok('select private.finish_draft(null, null)', 'a form that never had a draft can be saved');

select public.start_draft(tests.id('draft', 'store'), tests.id('brand', 'a'), 'location', tests.id('key', 'owner'), '{"name":"Old"}', record_id => tests.id('location', 'a'));
select public.discard_draft(tests.id('draft', 'store'), tests.id('key', 'owner'));
select is((select reason from tests.last_entry()), 'discarded', 'starting over is recorded');

select public.start_draft(tests.id('draft', 'store'), tests.id('brand', 'a'), 'location', tests.id('key', 'owner'), '{"name":"Old"}', record_id => tests.id('location', 'a'));
select tests.let_time_pass('15 days');
select from public.list_drafts(tests.id('brand', 'a'));
select is((select reason from tests.last_entry()), 'expired', 'a draft that expires is recorded');

select * from finish();
rollback;
