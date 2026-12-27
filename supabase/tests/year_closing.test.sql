begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(28);

create function tests.current_period(brand text default 'a') returns uuid language sql security definer
as $$ select id from public.fiscal_periods where brand_id = tests.id('brand', brand) and ends_on is null $$;
create function tests.year(added integer default 0) returns text language sql
as $$ select (extract(year from tests.today())::integer + added)::text $$;
create function tests.label(added integer default 0) returns text language sql
as $$ select ' (' || right(tests.year(added), 2) || ')' $$;
create function tests.periods() returns text[] language sql
as $$
  select array(
    select concat_ws(' ', name, codes, uncut_orders, next_name, case when can_reopen then 'can reopen' end, case when ends_on is not null then 'closed' end)
    from public.list_fiscal_periods(tests.id('brand', 'a'))
  )
$$;
create function tests.order(name text) returns text language sql
as $$
  select public.save_work_order(
    tests.id('order', name), tests.id('brand', 'a'), tests.id('cutter', 'wawan'), tests.today(), tests.id('fabric', 'wolfis'),
    '{}', array[tests.id('size', 'a')], null, null, null, null, null
  )
$$;
create function tests.past(model text, number integer, cut_on date) returns text language sql
as $$
  select public.record_past_model(
    tests.id('model', model), tests.id('brand', 'a'), tests.id('cutter', 'wawan'), number, tests.id('fabric', 'wolfis'), cut_on
  )
$$;
create function tests.model_period(model text) returns text language sql security definer
as $$
  select periods.name from public.product_models as models
  join public.fiscal_periods as periods on periods.id = models.fiscal_period_id
  where models.id = tests.id('model', model)
$$;
create function tests.end_period(name text, ends_on date) returns void language sql security definer
as $$
  update public.fiscal_periods as periods set ends_on = end_period.ends_on, starts_on = end_period.ends_on - 300
  where periods.name = end_period.name and periods.brand_id = tests.id('brand', 'a')
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select is(tests.cut('first', jsonb_build_array(tests.uses('black', 1)), jsonb_build_array(tests.pieces('black', 5))), 'W-001-WLF', 'a cut opens the first period');
select is(tests.order('waiting'), 'W-002-WLF', 'and a work order takes the next number');
select throws_ok($$ select tests.periods() $$, '42501', null, 'an admin does not close the books');
select throws_ok($$ select public.close_fiscal_period(tests.current_period()) $$, '42501', null, 'not even by asking the server');
select throws_ok($$ select public.reopen_fiscal_period(tests.current_period()) $$, '42501', null, 'nor open them again');

select tests.sign_in_as('owner');
select is(tests.periods(), array[concat_ws(' ', tests.year(), 2, 1, tests.year(1))], 'the owner sees what is numbered and what still waits');
select throws_ok($$ select public.reopen_fiscal_period(tests.current_period()) $$, 'FP003', null, 'there is nothing to open again');
select lives_ok($$ select public.close_fiscal_period(tests.current_period()) $$, 'the owner closes the books');
select is(
  tests.periods(),
  array[concat_ws(' ', tests.year(1), 0, 0, tests.year(2), 'can reopen'), concat_ws(' ', tests.year(), 2, 1, 'closed')],
  'the next period starts empty'
);
select throws_ok($$ select public.close_fiscal_period(tests.current_period()) $$, 'FP002', null, 'a second press closes nothing more');
select throws_ok(
  $$ select public.close_fiscal_period((select id from public.list_fiscal_periods(tests.id('brand', 'a')) where ends_on is not null)) $$,
  'FP001', null, 'nor does a page that was still open elsewhere'
);
select lives_ok($$ select public.reopen_fiscal_period(tests.current_period()) $$, 'a mistake can be taken back');
select is(tests.periods(), array[concat_ws(' ', tests.year(), 2, 1, tests.year(1))], 'and everything is as it was');
select lives_ok($$ select public.close_fiscal_period(tests.current_period()) $$, 'then closed for good');

select tests.sign_in_as('admin_a');
select is(
  tests.cut('second', jsonb_build_array(tests.uses('black', 1)), jsonb_build_array(tests.pieces('black', 5))),
  'W-001-WLF', 'numbers start again from 001'
);
select is(tests.model_period('second'), tests.year(1), 'in the new period');
select is(
  public.record_cutting(
    tests.id('model', 'waiting'), tests.id('brand', 'a'), tests.id('cutter', 'wawan'), tests.today(), tests.id('fabric', 'wolfis'),
    'WLF', jsonb_build_array(tests.uses('black', 1)), jsonb_build_array(tests.pieces('black', 5)), null,
    work_order_id => tests.id('order', 'waiting')
  ), 'W-002-WLF', 'a work order of last year keeps its code'
);
select is(tests.model_period('waiting'), tests.year(), 'and its period');
select is(tests.order('new'), 'W-002-WLF', 'while the new period gives out the same number');

select set_eq(
  $$ select code from public.list_models_to_sew(tests.id('brand', 'a')) $$,
  array['W-001-WLF' || tests.label(), 'W-001-WLF' || tests.label(1), 'W-002-WLF'],
  'only codes that exist twice show their year'
);
select set_eq(
  $$ select code from public.list_work_orders(tests.id('brand', 'a'), only_statuses => '{uncut,cut}') $$,
  array['W-002-WLF' || tests.label(), 'W-002-WLF' || tests.label(1)], 'work orders too'
);
select set_eq(
  $$ select code from public.list_models_for_supplies(tests.id('brand', 'a')) $$,
  array['W-001-WLF' || tests.label(), 'W-001-WLF' || tests.label(1), 'W-002-WLF'], 'also when supplies are recorded'
);
select is(
  (select code from public.get_production_receipt(tests.id('model', 'waiting'))), 'W-002-WLF · ' || right(tests.year(), 2),
  'a printed receipt always carries the year'
);
select set_eq(
  $$ select title from public.search_everything(tests.id('brand', 'a'), 'W-001-WLF') where kind = 'product' $$,
  array['W-001-WLF · ' || right(tests.year(), 2), 'W-001-WLF · ' || right(tests.year(1), 2)], 'the search tells them apart'
);

select tests.sign_in_as('owner');
select throws_ok($$ select public.reopen_fiscal_period(tests.current_period()) $$, 'FP003', null, 'a period with codes stays');
select tests.end_period(tests.year(), tests.today() - 30);
select tests.sign_in_as('admin_a');
select is(tests.past('older', 90, tests.today() - 60), 'W-090-WLF', 'an old code can still be added');
select is(tests.model_period('older'), tests.year(), 'to the period it was cut in');
select is(
  (select tests.past('recent', 91, tests.today() - 5) || ' ' || tests.model_period('recent')), 'W-091-WLF ' || tests.year(1),
  'and a recent one to the current period'
);

select * from finish();
rollback;
