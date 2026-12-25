begin;
\ir fixtures/two_brands.psql
select plan(41);

insert into private.draft_forms (form_name, roles, secret_fields) values
  ('test_sale', '{cashier,finance}', '{"unit_cost":"view_cost","salary":"view_salary"}');

create function tests.key(name text) returns uuid
language sql immutable as $$ select tests.id('key', name) $$;

create function tests.draft(name text) returns public.form_drafts
language sql security definer
as $$ select * from public.form_drafts where id = tests.id('draft', name) $$;

create function tests.let_time_pass(name text, amount interval) returns void
language sql security definer
as $$
  update public.form_drafts set editing_at = editing_at - amount, updated_at = updated_at - amount
  where id = tests.id('draft', name)
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select is(
  public.start_draft(tests.id('draft', 'one'), tests.id('brand', 'a'), 'test_sale', tests.key('phone'), '{"buyer":"Bu Ani"}'),
  'saved', 'staff start a draft of a form their role may open'
);
select is((tests.draft('one')).started_by, tests.id('staff', 'cashier_a'), 'a draft names who started it');
select results_eq(
  $$ select content, can_edit from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('phone')) $$,
  $$ values ('{"buyer":"Bu Ani"}'::jsonb, true) $$,
  'opening the form again continues the draft'
);
select is(
  public.save_draft(tests.id('draft', 'one'), tests.key('phone'), '{"buyer":"Bu Ani","quantity":5}'),
  'saved', 'the person editing saves as they type'
);
select throws_ok(
  $$ select * from public.open_draft(tests.id('brand', 'a'), 'brand_settings', tests.key('phone')) $$,
  '42501', null, 'a cashier cannot open drafts of the brand settings'
);
select throws_ok(
  $$ select public.start_draft(tests.id('draft', 'x'), tests.id('brand', 'b'), 'test_sale', tests.key('phone'), '{}') $$,
  '42501', null, 'staff cannot start a draft in another brand'
);
select throws_ok('select * from public.form_drafts', '42501', null, 'the table itself is closed');

select tests.sign_in_as('cashier_b');
select throws_ok(
  $$ select * from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('b'), draft_id => tests.id('draft', 'one')) $$,
  '42501', null, 'staff of another brand cannot open the draft'
);
select is_empty(
  $$ select * from public.open_draft(tests.id('brand', 'b'), 'test_sale', tests.key('b'), draft_id => tests.id('draft', 'one')) $$,
  'naming your own brand does not open a draft of another'
);
select is(
  public.save_draft(tests.id('draft', 'one'), tests.key('phone'), '{"buyer":"Changed"}'),
  'gone', 'staff of another brand cannot save it even with the right key'
);

select tests.sign_in_as('finance_a_b');
select results_eq(
  $$ select started_by_name, editing_by_name from public.list_drafts(tests.id('brand', 'a')) $$,
  $$ values ('cashier_a', 'cashier_a') $$,
  'colleagues with the right role see the draft and who is filling it in'
);
select is_empty(
  $$ select * from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('laptop')) $$,
  'a new form does not start with the draft of a colleague'
);
select results_eq(
  $$ select content ->> 'buyer', can_edit, editing_by_name, is_own_session
     from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('laptop'), draft_id => tests.id('draft', 'one')) $$,
  $$ values ('Bu Ani', false, 'cashier_a', false) $$,
  'a second person only looks while someone is filling it in'
);
select is(
  public.save_draft(tests.id('draft', 'one'), tests.key('laptop'), '{"buyer":"Changed"}'),
  'taken', 'the second person cannot overwrite it'
);
select is(
  public.discard_draft(tests.id('draft', 'one'), tests.key('laptop')),
  'taken', 'the second person cannot throw it away'
);
select results_eq(
  $$ select content ->> 'quantity', can_edit, editing_by_name
     from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('laptop'), draft_id => tests.id('draft', 'one'), mode => 'take_over') $$,
  $$ values ('5', true, 'finance_a_b') $$,
  'taking over continues from the last thing that was typed'
);
select is(
  public.save_draft(tests.id('draft', 'one'), tests.key('laptop'), '{"buyer":"Bu Ani","quantity":7,"unit_cost":100,"salary":900}'),
  'saved', 'the person who took over saves'
);
select results_eq(
  $$ select content from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('laptop'), draft_id => tests.id('draft', 'one')) $$,
  $$ values ('{"buyer":"Bu Ani","quantity":7,"salary":900}'::jsonb) $$,
  'someone without the permission can neither write nor read a secret field'
);

select tests.sign_in_as('cashier_a');
select is(
  public.save_draft(tests.id('draft', 'one'), tests.key('phone'), '{"buyer":"Late"}'),
  'taken', 'the first person can no longer overwrite it'
);
select public.leave_draft(tests.id('draft', 'one'), tests.key('phone'), '{"buyer":"Late"}');
select is((tests.draft('one')).editing_key, tests.key('laptop'), 'leaving late does not end the turn of the next person');
select results_eq(
  $$ select can_edit, editing_by_name from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('phone'), draft_id => tests.id('draft', 'one'), mode => 'watch') $$,
  $$ values (false, 'finance_a_b') $$,
  'watching shows who is filling it in'
);
select tests.let_time_pass('one', '3 minutes');
select results_eq(
  $$ select can_edit, editing_by_name from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('phone'), draft_id => tests.id('draft', 'one'), mode => 'watch') $$,
  $$ values (false, null::text) $$,
  'watching never takes the draft, not even when it is free again'
);
select results_eq(
  $$ select content, can_edit from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('phone'), draft_id => tests.id('draft', 'one')) $$,
  $$ values ('{"buyer":"Bu Ani","quantity":7}'::jsonb, true) $$,
  'after two quiet minutes the next person can go on, without the salary'
);
select is(
  public.save_draft(tests.id('draft', 'one'), tests.key('phone'), '{"buyer":"Bu Ani","quantity":8}'),
  'saved', 'going on saves'
);
select is((tests.draft('one')).content ->> 'salary', '900', 'a hidden field survives the edits of someone who cannot see it');
select results_eq(
  $$ select can_edit from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('second tab')) $$,
  $$ values (true) $$,
  'the same person can move to another device without waiting'
);
select is(
  public.save_draft(tests.id('draft', 'one'), tests.key('phone'), '{"buyer":"Old tab"}'),
  'taken', 'the device they left can no longer overwrite it'
);
select public.leave_draft(tests.id('draft', 'one'), tests.key('second tab'), '{"buyer":"Bu Ani","quantity":9}');
select is((tests.draft('one')).content ->> 'quantity', '9', 'leaving saves the last thing that was typed');
select is((tests.draft('one')).editing_by, null, 'leaving frees the draft');

select tests.sign_in_as('admin_a');
select is(
  public.start_draft(tests.id('draft', 'store'), tests.id('brand', 'a'), 'location', tests.key('admin'), '{"name":"Store"}', record_id => tests.id('location', 'a'), original => '{"name":"Store a"}'),
  'saved', 'a draft can belong to a row that already exists'
);
select tests.sign_in_as('owner');
select is(
  public.start_draft(tests.id('draft', 'store 2'), tests.id('brand', 'a'), 'location', tests.key('owner'), '{}', record_id => tests.id('location', 'a')),
  'taken', 'one row has one draft'
);
select results_eq(
  $$ select original, can_edit from public.open_draft(tests.id('brand', 'a'), 'location', tests.key('owner'), record_id => tests.id('location', 'a')) $$,
  $$ values ('{"name":"Store a"}'::jsonb, false) $$,
  'the draft of a row is shared and remembers what the row looked like'
);
select is_empty(
  $$ select id from public.locations where name = 'Store' $$, 'a draft never changes the row itself'
);

select tests.sign_in_as('no_role');
select throws_ok(
  $$ select * from public.list_drafts(tests.id('brand', 'a')) $$, '42501', null, 'staff without a role see no drafts'
);

select tests.sign_in_as('cashier_a');
select is(
  public.start_draft(tests.id('draft', 'me'), tests.id('brand', 'a'), 'profile', tests.key('phone'), '{"phone":"0812"}', record_id => tests.id('staff', 'cashier_a')),
  'saved', 'everyone can draft their own profile'
);
select throws_ok(
  $$ select public.start_draft(tests.id('draft', 'y'), tests.id('brand', 'a'), 'profile', tests.key('phone'), '{}', record_id => tests.id('staff', 'finance_a_b')) $$,
  '42501', null, 'nobody can draft the profile of someone else'
);
select tests.sign_in_as('owner');
select is_empty(
  $$ select 1 from public.list_drafts(tests.id('brand', 'a')) where form_name = 'profile' $$,
  'not even an owner sees the profile draft of someone else'
);

select tests.sign_in_as('cashier_a');
select is(public.discard_draft(tests.id('draft', 'me'), tests.key('phone')), 'discarded', 'starting over throws the draft away');
select is(
  public.save_draft(tests.id('draft', 'me'), tests.key('phone'), '{"phone":"0813"}'),
  'gone', 'a late save does not bring it back'
);

select tests.let_time_pass('one', '15 days');
select is_empty(
  $$ select * from public.open_draft(tests.id('brand', 'a'), 'test_sale', tests.key('phone')) $$,
  'a draft nobody touched for two weeks is gone'
);
select is((tests.draft('one')).id, null, 'and it is really removed');

select * from finish();
rollback;
