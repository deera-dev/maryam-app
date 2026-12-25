begin;
\ir fixtures/two_brands.psql
select plan(23);

insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'cutting');

create function tests.save(cutter text, name text, initials text, brand text default 'a') returns void language sql
as $$ select public.save_cutter(tests.id('cutter', cutter), tests.id('brand', brand), name, initials) $$;
create function tests.cutters(
  search text default '', only_statuses public.master_status[] default '{}', sort public.name_sort default 'name'
) returns text[] language sql
as $$ select array(select name from public.list_cutters(tests.id('brand', 'a'), search, only_statuses, sort)) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select is(public.suggest_initials(tests.id('brand', 'a'), 'Wawan'), 'W', 'the first letter is suggested');
select lives_ok($$ select tests.save('wawan', ' Wawan ', ' w ') $$, 'an admin adds a cutter');
select results_eq(
  $$ select name, initials from public.cutters $$, $$ values ('Wawan', 'W') $$, 'name and initials are tidied up'
);
select is(public.suggest_initials(tests.id('brand', 'a'), 'Wira'), 'WI', 'a taken letter gets a second one');
select lives_ok($$ select tests.save('wira', 'Wira', 'WI') $$, 'which is accepted');
select is(public.suggest_initials(tests.id('brand', 'a'), 'Wi'), null, 'nothing is suggested when every option is taken');
select is(public.suggest_initials(tests.id('brand', 'a'), ' 12 '), null, 'nor without a letter');
select throws_ok($$ select tests.save('x', 'Wulan', 'W') $$, '23505', null, 'initials are used once');
select throws_ok($$ select tests.save('x', 'wawan', 'Q') $$, '23505', null, 'and so is a name');
select throws_ok($$ select tests.save('x', 'Wulan', 'WUL') $$, '23514', null, 'three letters are too many');
select throws_ok($$ select tests.save('x', 'Wulan', 'W1') $$, '23514', null, 'and digits are refused');
select throws_ok($$ select tests.save('x', 'Wulan', 'WU', 'b') $$, '42501', null, 'another brand stays closed');

select public.set_cutter_archived(tests.id('cutter', 'wawan'), true);
select throws_ok(
  $$ select tests.save('x', 'Wulan', 'W') $$, '23505', null, 'initials of an archived cutter stay taken, old codes carry them'
);
select is(tests.cutters(), '{Wira}', 'an archived cutter leaves the list');
select is(tests.cutters(only_statuses => '{archived}'), '{Wawan}', 'unless it is asked for');
select public.set_cutter_archived(tests.id('cutter', 'wawan'), false);
select is(tests.cutters(), '{Wawan,Wira}', 'and comes back when restored');
select is(tests.cutters('wi'), '{Wira}', 'initials can be searched');
select results_eq(
  $$ select name from public.list_cutters(tests.id('brand', 'a'), page_size => 1, after_id => tests.id('cutter', 'wawan')) $$,
  $$ values ('Wira') $$, 'the next page goes on after the last row'
);
select results_eq(
  $$ select action::text from public.list_record_history('cutters', tests.id('cutter', 'wawan')) $$,
  $$ values ('restore'), ('archive'), ('create') $$, 'every change is part of the history'
);

select tests.sign_in_as('no_role');
select is(tests.cutters(), '{Wawan,Wira}', 'cutting staff see the cutters');
select throws_ok($$ select tests.save('x', 'Tono', 'T') $$, '42501', null, 'but do not add them');
select throws_ok(
  $$ select public.set_cutter_archived(tests.id('cutter', 'wira'), true) $$, '42501', null, 'nor archive them'
);
select tests.sign_in_as('cashier_b');
select is(tests.cutters(), '{}', 'staff of another brand see nothing');

select * from finish();
rollback;
