begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
insert into public.cash_accounts (id, brand_id, name, kind) values (tests.id('cash', 'a'), tests.id('brand', 'a'), 'Drawer', 'bank_account');
insert into public.document_prefixes (brand_id, document_type, prefix) values (tests.id('brand', 'a'), 'payment_slip', 'UP');
select plan(55);

create function tests.payday() returns date language sql
as $$ select tests.today() + (13 - extract(isodow from tests.today())::integer) % 7 $$;
create function tests.cut_spread(
  model text, spreads integer, pieces integer, own_rate bigint default null, cut_on date default tests.today(), colorway text default 'black'
) returns text language sql
as $$
  select public.record_cutting(
    tests.id('model', model), tests.id('brand', 'a'), tests.id('cutter', 'wawan'), cut_on, tests.id('fabric', 'wolfis'), 'WLF',
    jsonb_build_array(tests.uses(colorway, 1)), jsonb_build_array(tests.pieces(colorway, pieces)),
    spreads => cut_spread.spreads, own_rate => cut_spread.own_rate
  )
$$;
create function tests.correct(model text, pieces integer, spreads integer default null, own_rate bigint default null) returns void language sql
as $$
  select public.correct_cutting(
    tests.id('model', model), tests.today(), jsonb_build_array(tests.uses('black', 1)),
    jsonb_build_array(tests.pieces('black', pieces)), 'Counted again', spreads => correct.spreads, own_rate => correct.own_rate
  )
$$;
create function tests.save_rates(rates jsonb, starts_on date default tests.today()) returns void language sql
as $$
  select public.save_cutting_rates(tests.id('brand', 'a'), starts_on, (
    select jsonb_agg(jsonb_build_object('spreads', key::integer, 'amount', value)) from jsonb_each(rates)
  ))
$$;
create function tests.wage(model text) returns text language sql security definer
as $$
  select concat_ws(' ', spreads || 'x', rate, case when has_own_rate then 'own' end)
  from public.cutting_wages where product_model_id = tests.id('model', model)
$$;
create function tests.pay_line() returns text language sql
as $$
  select concat_ws(' ', status, cutting_pieces, cutting_wage, 'less', deductions, '=', transfer_amount)
  from public.list_payroll(tests.id('brand', 'a'), tests.payday()) where status <> 'paid'
$$;
create function tests.slip() returns uuid language sql
as $$
  select wage_payment_id from public.list_payroll(tests.id('brand', 'a'), tests.payday())
  where wage_payment_id is not null order by status = 'paid', document_number desc limit 1
$$;
create function tests.cutting_cost(model text) returns text language sql
as $$
  select concat_ws(' ', cutting_spreads, cutting_rate, cutting_cost, total_cost - fabric_cost, 'cutting' = any (gaps))
  from public.get_product_costs(tests.id('model', model))
$$;
grant execute on all functions in schema tests to authenticated;

select results_eq(
  $$ select workers.code, workers.does_cutting, workers.does_sewing from public.workers
     join public.cutters on cutters.worker_id = workers.id where cutters.id = tests.id('cutter', 'wawan') $$,
  $$ values ('W', true, false) $$, 'every cutter is a worker who can be paid'
);
insert into public.workers (brand_id, code, name) values (tests.id('brand', 'a'), 'Z', 'Zaki');
insert into public.cutters (id, brand_id, name, initials) values (tests.id('cutter', 'zul'), tests.id('brand', 'a'), 'Zul', 'Z');
select is(
  (select workers.code from public.workers join public.cutters on cutters.worker_id = workers.id where cutters.initials = 'Z'),
  'Z CUT', 'with a code of their own when the initials are taken'
);

select tests.sign_in_as('no_role');
select lives_ok($$ select tests.cut_spread('early', 2, 50) $$, 'a cut may be recorded before there are rates');
select is(tests.wage('early'), '2x', 'its wage waits for them');
select lives_ok($$ select tests.cut_spread('bare', null, 5) $$, 'the spreads may be filled in later');
select is(tests.wage('bare'), null, 'nothing is guessed');
select throws_ok($$ select tests.save_rates('{"2": 4000}') $$, '42501', null, 'a cutter sets no rates');
select throws_ok($$ select tests.cut_spread('own', 2, 5, 9000) $$, '42501', null, 'nor an own rate');

select tests.sign_in_as('owner');
select is(tests.cutting_cost('early'), '2 0 0 t', 'without a rate the cost of cutting is missing');
select throws_ok($$ select tests.save_rates('{"2": 4000}', tests.today() - 7) $$, 'WG001', null, 'the first rates start this week at the earliest');
select lives_ok($$ select tests.save_rates('{"2": 4000, "3": 5000}') $$, 'an admin sets a rate for every number of spreads');
select is(tests.wage('early'), '2x 4000', 'the cut that waited has its wage');
select is(tests.cutting_cost('early'), '2 4000 200000 200000 f', 'the wage is a part of the cost of the model');
select throws_ok($$ select tests.save_rates('{"2": 1}', tests.today() - 1) $$, 'WG001', null, 'later changes never go back');
select is(tests.pay_line(), 'open 50 200000 less 0 = 200000', 'the cutter is on the payroll of the week');
select public.void_cutting(tests.id('model', 'early'), 'Example');
select is(tests.pay_line(), null, 'a voided cut pays nothing');

select tests.sign_in_as('no_role');
select tests.cut_spread('two', 2, 100);
select tests.cut_spread('three', 3, 100);
select tests.sign_in_as('owner');
select is(tests.pay_line(), 'open 200 900000 less 0 = 900000', '100 pieces at 4,000 and 100 pieces at 5,000 are 900,000');
select results_eq(
  $$ select title, detail, quantity, unit_wage, amount from public.list_pay_items(
       tests.id('brand', 'a'), (select worker_id from public.cutters where id = tests.id('cutter', 'wawan')), tests.payday()
     ) order by title $$,
  $$ select code, spreads, 100, rate, rate * 100 from (values
       ((select code from public.product_models where id = tests.id('model', 'two')), '2', 4000::bigint),
       ((select code from public.product_models where id = tests.id('model', 'three')), '3', 5000)
     ) as cut (code, spreads, rate) order by code $$, 'every cut is named with its spreads, rate and pieces'
);
select results_eq(
  $$ select without_spreads, without_rate from public.count_unpriced_cuts(tests.id('brand', 'a'), tests.payday()) $$,
  $$ values (1, 0) $$, 'a cut without spreads is pointed out before paying'
);

select lives_ok($$ select tests.save_rates('{"2": 4500, "3": 5000}', tests.today() + 1) $$, 'a new rate may start tomorrow');
select is(tests.wage('two'), '2x 4000', 'and leaves the earlier cuts as they were');
select results_eq(
  $$ select status::text, rates -> 0 ->> 'amount' from public.list_cutting_rates(tests.id('brand', 'a')) $$,
  $$ values ('upcoming', '4500'), ('current', '4000') $$, 'both are listed'
);
select results_eq(
  $$ select spreads, amount from public.find_cutting_rates(tests.id('brand', 'a'), tests.today() + 1) $$,
  $$ values (2, 4500::bigint), (3, 5000) $$, 'every day finds its own rates'
);
select lives_ok($$ select public.cancel_cutting_rates(tests.id('brand', 'a'), tests.today() + 1) $$, 'what has not started can be cancelled');
select throws_ok($$ select public.cancel_cutting_rates(tests.id('brand', 'a'), tests.today()) $$, 'WG002', null, 'what has started cannot');

select tests.sign_in_as('no_role');
select results_eq(
  $$ select pieces, cutter_name from public.list_cuts_without_spreads(tests.id('brand', 'a')) $$, $$ values (5, 'Wawan') $$,
  'cuts without spreads are listed'
);
select lives_ok(
  $$ select public.set_cutting_spreads(tests.id('brand', 'a'), jsonb_build_array(
    jsonb_build_object('product_model_id', tests.id('model', 'bare'), 'spreads', 3)
  )) $$, 'and filled in many at once'
);
select is(tests.wage('bare'), '3x 5000', 'the rate comes by itself');
select throws_ok(
  $$ select public.set_cutting_spreads(tests.id('brand', 'a'), jsonb_build_array(
    jsonb_build_object('product_model_id', tests.id('model', 'bare'), 'spreads', 9)
  )) $$, 'CW003', null, 'what is known is only corrected with a reason'
);
select throws_ok(
  $$ select public.set_cutting_spreads(tests.id('brand', 'b'), '[]') $$, '42501', null, 'another brand stays closed'
);

select tests.sign_in_as('owner');
select lives_ok($$ select tests.correct('two', 90) $$, 'pieces are counted again before paying');
select is(tests.pay_line(), 'open 195 885000 less 0 = 885000', 'and the wage follows');
select tests.correct('two', 100, 2);
select public.void_cutting(tests.id('model', 'bare'), 'Example');
select is(public.close_payroll(tests.id('brand', 'a'), tests.payday()), 1, 'the wage is closed with the others');
select is(tests.pay_line(), 'unpaid 200 900000 less 0 = 900000', 'on one slip');
select results_eq(
  $$ select spreads, rate, pieces, amount from public.list_payroll_cuts(tests.id('brand', 'a'), tests.payday()) order by spreads $$,
  $$ values (2, 4000::bigint, 100, 400000::bigint), (3, 5000, 100, 500000) $$, 'the printed slip lists every cut'
);
select is((select cutting_wage from public.get_wage_payment(tests.slip())), 900000::bigint, 'the slip keeps the sum');
select throws_ok($$ select public.close_payroll(tests.id('brand', 'a'), tests.payday()) $$, 'WP010', null, 'nothing is paid twice');

select lives_ok($$ select public.void_wage_payment(tests.slip(), 'Too early') $$, 'a slip can be opened again');
select is(tests.pay_line(), 'open 200 900000 less 0 = 900000', 'and all of it is due again');
select public.close_payroll(tests.id('brand', 'a'), tests.payday());
select public.pay_wages(array[tests.slip()], tests.id('cash', 'a'), tests.today());

select lives_ok($$ select tests.correct('two', 110) $$, 'pieces can still be counted again after paying');
select is(tests.pay_line(), 'open 0 40000 less 0 = 40000', 'the difference goes on the next slip');
select is(tests.cutting_cost('two'), '2 4000 440000 440000 f', 'and the cost has the right amount');
select lives_ok($$ select tests.correct('two', 95) $$, 'fewer pieces too');
select is(tests.pay_line(), null, 'nobody pays money back on an empty slip');
select tests.cut_spread('next', 2, 10, colorway => 'white');
select is(tests.pay_line(), 'open 10 40000 less 20000 = 20000', 'it is taken from the next wage');
select is(public.close_payroll(tests.id('brand', 'a'), tests.payday()), 1, 'and closes with it');
select results_eq(
  $$ select kind::text, amount from public.list_payroll_extras(tests.id('brand', 'a'), tests.payday()) $$,
  $$ values ('cutting_deduction', 20000::bigint) $$, 'the slip names the correction'
);
select is(tests.pay_line(), 'unpaid 10 40000 less 20000 = 20000', 'after that nothing is left');

select lives_ok($$ select tests.cut_spread('own', 2, 10, 9000, colorway => 'white') $$, 'an admin may give one cut its own rate');
select is(tests.wage('own'), '2x 9000 own', 'it stays with the cut');
select tests.save_rates('{"2": 4200}');
select is(tests.wage('own'), '2x 9000 own', 'whatever the table says');
select is(tests.wage('two'), '2x 4000', 'what was paid keeps its rate');
select is(
  (select get_cutting ->> 'own_rate' from public.get_cutting(tests.id('model', 'own'))), '9000', 'the form shows it to an admin'
);

select tests.sign_in_as('no_role');
select is((select get_cutting ->> 'own_rate' from public.get_cutting(tests.id('model', 'own'))), null, 'not to a cutter');
select throws_ok($$ select tests.pay_line() $$, '42501', null, 'who does not open the payroll either');

select * from finish();
rollback;
