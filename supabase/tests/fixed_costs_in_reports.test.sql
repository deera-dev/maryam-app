begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/store_sales.psql
\ir fixtures/reports.psql
insert into public.document_prefixes (brand_id, document_type, prefix) values (tests.id('brand', 'a'), 'cash_entry', 'KU');
insert into public.cash_categories (id, brand_id, name, kind, is_business_expense) values
  (tests.id('category', 'rent'), tests.id('brand', 'a'), 'Rent of the place', 'money_out', true);
select plan(6);

create function tests.profit() returns text[] language sql
as $$
  select tests.report('profit', 'month', '{amount,cost,gross_profit,expenses,net_profit}')
    || tests.report('profit', 'model', '{unit_cost,cost,gross_profit}')
$$;
create function tests.cost_so_far() returns bigint language sql
as $$ select cost_so_far from public.get_product_costs(tests.id('model', 'first')) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select tests.sell('one', jsonb_build_array(tests.set_of(1)));
select tests.sign_in_as('owner');
select public.record_cash_entry(
  tests.id('brand', 'a'), 'money_out', tests.id('account', 'drawer'), tests.id('category', 'rent'), 7000, tests.today(), null
);

create temporary table before_costs as select tests.profit() as rows, tests.report_total('profit', 'month', 'net_profit') as net;
select is(tests.report_total('profit', 'month', 'expenses'), 7000::numeric, 'rent paid from the cash book is an expense once');
select isnt((select net from before_costs), null, 'there is a profit to compare');
select lives_ok(
  $$ select public.save_fixed_costs(tests.id('brand', 'a'), tests.today() - 30, 500, jsonb_build_array(
    jsonb_build_object('name', 'Rent', 'yearly_total', 84000, 'yearly_pieces', 12), jsonb_build_object('name', 'Salaries', 'amount', 1500)
  )) $$, 'the same rent is spread over the pieces'
);
select is(
  tests.cost_so_far(),
  (select unit_cost + 8500 from public.get_product_costs(tests.id('model', 'first'))), 'the cost of production grows with it'
);
select is(tests.profit(), (select rows from before_costs), 'the profit report does not move, so nothing counts twice');
select is(
  (select profit_this_month from public.get_key_numbers(tests.id('brand', 'a'))), (select net from before_costs)::bigint,
  'neither does the profit on the home page'
);

select * from finish();
rollback;
