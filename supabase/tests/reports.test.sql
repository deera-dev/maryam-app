begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/store_sales.psql
\ir fixtures/reports.psql
select plan(42);

create function tests.day(age integer) returns timestamptz language sql
as $$ select (tests.today() - age + time '10:00') at time zone 'Asia/Jakarta' $$;
create function tests.sold_cash() returns numeric language sql security definer
as $$ select sum(amount) from public.cash_movements where source_type = 'sale' $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select tests.sell('one', jsonb_build_array(tests.set_of(1), tests.line('single_piece', 90000, tests.piece('black', 1))), 'cash', 1000);
select tests.sell('two', jsonb_build_array(tests.set_of(1)), 'transfer', 0, null, 'a', 'Mrs Tini');
select tests.sell('wrong', jsonb_build_array(tests.set_of(1)));
select public.void_sale(tests.id('sale', 'wrong'), 'Typed twice');
reset role;
update public.sales set created_at = tests.day(40) where id = tests.id('sale', 'two');
insert into public.sales_returns (id, brand_id, sale_id, location_id, document_number, refund_method, cash_account_id, total)
values (tests.id('return', 'one'), tests.id('brand', 'a'), tests.id('sale', 'one'), tests.id('location', 'a'), 'RT-1', 'cash', tests.id('account', 'drawer'), 89690);
insert into public.sales_return_items (brand_id, sales_return_id, sale_item_id, quantity)
values (tests.id('brand', 'a'), tests.id('return', 'one'), tests.sold_item('one', 'black', 2), 1);
insert into public.sales_orders (
  id, brand_id, kind, document_number, customer_name, address, location_id, ordered_on, discount, shipping_fee, sent_at, delivery_number
) values
  (tests.id('order', 'sent'), tests.id('brand', 'a'), 'online', 'PO-1', 'Mr Joko', 'Street', tests.id('location', 'warehouse'), tests.today() - 3, 10000, 20000, tests.day(2), 'SJ-1'),
  (tests.id('order', 'new'), tests.id('brand', 'a'), 'online', 'PO-2', 'Mr Joko', 'Street', tests.id('location', 'warehouse'), tests.today() - 3, 0, 0, null, null);
insert into public.sales_order_items (brand_id, sales_order_id, product_item_id, unit, quantity, price) values
  (tests.id('brand', 'a'), tests.id('order', 'sent'), tests.item('white', 'a', 'second'), 'single_piece', 2, 120000),
  (tests.id('brand', 'a'), tests.id('order', 'sent'), tests.item('black'), 'single_piece', 1, 110000),
  (tests.id('brand', 'a'), tests.id('order', 'new'), tests.item('black'), 'single_piece', 1, 110000);

select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.report('sales', 'day', '{amount}') $$, '42501', null, 'a cashier reads no reports');
select throws_ok($$ select tests.report('stock', 'place', '{closing}') $$, '42501', null, 'not of the stock either');
select tests.sign_in_as('admin_b');
select throws_ok($$ select tests.report('sales', 'day', '{amount}') $$, '42501', null, 'nor does another brand');

select tests.sign_in_as('admin_a');
select is(
  tests.report('sales', 'document', '{quantity,gross,discount,amount,shipping}', sort => 'amount'),
  array[
    'PO-1 3 350000 10000 340000 20000',
    (select document_number || ' 3 290000 1000 289000 0' from public.get_sale(tests.id('sale', 'one'))),
    (select document_number || ' 2 200000 0 200000 0' from public.get_sale(tests.id('sale', 'two'))),
    'RT-1 -1 -90000 -310 -89690 0'
  ],
  'every receipt, return and sent order, without the voided and the unsent'
);
select results_eq(
  $$ select record_kind, record_id, detail from public.get_report(tests.id('brand', 'a'), 'sales', 'document', 'joko') $$,
  $$ values ('sales_order', tests.id('order', 'sent'), 'Warehouse · Mr Joko') $$, 'a line knows the document it came from'
);
select is(
  tests.report('sales', 'day', '{documents,quantity,amount,shipping}', sort => 'newest'),
  array[
    tests.today() || ' 2 2 199310 0', tests.today() - 2 || ' 1 3 340000 20000', tests.today() - 40 || ' 1 2 200000 0'
  ],
  'a day adds up its sales and takes off what came back'
);
select is(
  tests.report('sales', 'day', '{amount}', from_day => tests.today() - 2, until_day => tests.today() - 1),
  array[tests.today() - 2 || ' 340000'], 'only the days asked for'
);
select is(
  tests.report('sales', 'place', '{quantity,amount,shipping}'), '{Store a 4 399310 0,Warehouse 3 340000 20000}',
  'or one line per place'
);
select is(
  tests.report('sales', 'place', '{amount}', places => array[tests.id('location', 'a')]), '{Store a 399310}', 'or one place'
);
select is(
  tests.report('sales', 'model', '{quantity,amount,shipping}'), '{W-001-WLF 5 506167 -,W-002-WLF 2 233143 -}',
  'a discount is shared over the goods, to the last rupiah'
);
select is(
  tests.report('sales', 'document', '{quantity,amount,shipping}', of_id => tests.id('model', 'second')), '{PO-1 2 233143 -}',
  'the documents of one model hold only its goods'
);
select is(
  tests.report('sales', 'day', '{amount}', 'w-002'), array[tests.today() - 2 || ' 233143'], 'a code can be looked up in any of them'
);
select is(cardinality(tests.report('sales', 'month', '{amount}')) between 2 and 3, true, 'months are lines too');
select is(
  array(select distinct tests.report_total('sales', counted, 'amount') from unnest(array['day', 'month', 'place', 'model', 'document']) as counted),
  '{739310}', 'every way of counting ends at the same total'
);
select is(
  tests.report_total('sales', 'day', 'amount', 'store a') + 89690, tests.sold_cash(), 'which is what the cash book took in'
);
select throws_ok($$ select tests.report('sales', 'worker', '{amount}') $$, '22023', null, 'sales are not counted per sewer');
select is(
  array(select name from public.get_report(tests.id('brand', 'a'), 'sales', 'place', sort => 'name', page_size => 1)), '{Store a}',
  'a long report comes in parts'
);
select results_eq(
  $$ select name, (totals ->> 'amount')::integer from public.get_report(tests.id('brand', 'a'), 'sales', 'place', sort => 'name', after_id => tests.id('location', 'a')::text) $$,
  $$ values ('Warehouse', 739310) $$, 'with the total of the whole on every part'
);

select throws_ok($$ select tests.report('profit', 'model', '{cost}') $$, '42501', null, 'an admin without the permission sees no costs');
select is(tests.report('stock', 'model', '{closing,cost_value}'), '{W-001-WLF 7 -}', 'not in the stock either');
reset role;
insert into public.staff_permissions (company_id, staff_id, brand_id, permission) values
  (tests.id('company', 'main'), tests.id('staff', 'admin_a'), tests.id('brand', 'a'), 'view_cost');
insert into public.document_prefixes (brand_id, document_type, prefix) values (tests.id('brand', 'a'), 'cash_entry', 'KU');
insert into public.cash_categories (id, brand_id, name, kind, is_business_expense) values
  (tests.id('category', 'rent'), tests.id('brand', 'a'), 'Rent', 'money_out', true),
  (tests.id('category', 'owner'), tests.id('brand', 'a'), 'To the owner', 'money_out', false);
select tests.sign_in_as('owner');
select public.record_cash_entry(tests.id('brand', 'a'), 'money_out', tests.id('account', 'bank'), tests.id('category', 'rent'), 50000, tests.today() - 1);
select public.record_cash_entry(tests.id('brand', 'a'), 'money_out', tests.id('account', 'bank'), tests.id('category', 'owner'), 70000, tests.today() - 1);
reset role;
insert into public.cash_movements (brand_id, cash_account_id, amount, occurred_on, document_number, source_type, source_id)
values (tests.id('brand', 'a'), tests.id('account', 'bank'), -30000, tests.today() - 1, 'GJ-1', 'salary_payment', tests.id('salary', 'one'));

select tests.sign_in_as('owner');
select is(
  array(select concat_ws(' ', code, status, unit_cost) from public.list_product_costs(tests.id('brand', 'a'), sort => 'code')),
  '{"W-001-WLF provisional 16667","W-002-WLF provisional 10000"}', 'the costs so far'
);
select is(
  tests.report('profit', 'model', '{quantity,amount,unit_cost,cost,gross_profit,margin,net_profit}'),
  '{W-001-WLF provisional 5 506167 16667 83335 422832 83.5 -,W-002-WLF provisional 2 233143 10000 20000 213143 91.4 -}',
  'a model earns its price less its cost'
);
select is(
  tests.report('profit', 'day', '{amount,cost,gross_profit,shipping,expenses,net_profit}', from_day => tests.today() - 5, sort => 'newest'),
  array[
    tests.today() || ' 199310 33334 165976 0 0 165976',
    tests.today() - 1 || ' 0 0 0 0 80000 -80000',
    tests.today() - 2 || ' 340000 36667 303333 20000 0 323333'
  ],
  'a day also pays its expenses, but not what the owner took'
);
select is(
  tests.report('profit', 'day', '{amount,expenses,net_profit}', 'w-002'), array[tests.today() - 2 || ' 233143 - -'],
  'part of the goods has no net profit'
);
select is(
  array(select distinct tests.report_total('profit', counted, 'gross_profit') from unnest(array['day', 'month', 'model']) as counted),
  '{635975}', 'every way of counting ends at the same profit'
);
select is(
  tests.report_total('profit', 'month', 'net_profit'),
  tests.report_total('sales', 'month', 'amount') + 20000 - tests.report_total('profit', 'model', 'cost') - 80000,
  'sales less costs less expenses'
);
select tests.sign_in_as('admin_a');
select is(
  tests.report('profit', 'day', '{expenses}', from_day => tests.today() - 1, until_day => tests.today() - 1),
  array[tests.today() - 1 || ' 50000'], 'salaries stay out for those who may not see them'
);

reset role;
alter table public.cutting_results disable trigger user;
update public.cutting_results set quantity = 0 where product_model_id = tests.id('model', 'second');
select tests.sign_in_as('owner');
select is(
  tests.report('profit', 'model', '{uncosted,amount,cost,gross_profit}', 'w-002'), '{W-002-WLF missing 2 233143 - 233143}',
  'a model without a cost says so'
);
reset role;
update public.cutting_results set quantity = 4 where product_model_id = tests.id('model', 'second');
alter table public.cutting_results enable trigger user;
insert into public.finishing_batches (id, brand_id, location_id, document_number, received_at) values
  (tests.id('batch', 'one'), tests.id('brand', 'a'), tests.id('location', 'warehouse'), 'SF-1', now());
insert into public.finishing_batch_items (brand_id, finishing_batch_id, product_item_id, quantity, received_quantity) values
  (tests.id('brand', 'a'), tests.id('batch', 'one'), tests.item('white', 'a', 'second'), 3, 3);
insert into public.reject_reasons (id, brand_id, name, is_sewing_fault) values
  (tests.id('reason', 'stain'), tests.id('brand', 'a'), 'Stained fabric', false);
insert into public.finishing_defects (brand_id, product_item_id, outcome, reject_reason_id, quantity, found_on) values
  (tests.id('brand', 'a'), tests.item('white', 'a', 'second'), 'rejected', tests.id('reason', 'stain'), 1, tests.today());
select tests.sign_in_as('owner');
select is(
  tests.report('profit', 'model', '{unit_cost,cost,gross_profit}', 'w-002'), '{W-002-WLF final 13333 26666 206477}',
  'a final cost changes the profit of what was already sold'
);

select is(
  tests.report('stock', 'place', '{opening,came_in,went_out,closing,price_value,cost_value}'),
  '{Store a 0 12 5 7 500000 116669}', 'a voided sale did not go out'
);
reset role;
alter table public.stock_movements disable trigger user;
update public.stock_movements set created_at = tests.day(10) where source_type = 'opening_stock';
alter table public.stock_movements enable trigger user;
select tests.sign_in_as('finance_a_b');
select is(
  tests.report('stock', 'model', '{opening,came_in,went_out,closing,cost_value}', from_day => tests.today() - 5),
  '{W-001-WLF 12 0 5 7 -}', 'what was there before the first day'
);
select is(
  tests.report('stock', 'model', '{opening,came_in,went_out,closing}', until_day => tests.today() - 5),
  '{W-001-WLF 0 12 0 12}', 'and what was there at the end of the last'
);
select is(tests.report('stock', 'model', '{closing}', until_day => tests.today() - 20), '{}', 'nothing before that');
select is(
  tests.report('stock', 'model', '{closing}', of_id => tests.id('location', 'second')), '{}', 'one place only shows its own'
);
select is(
  tests.report('stock', 'model', '{closing}', places => array[tests.id('location', 'a')]), '{W-001-WLF 7}', 'also as a filter'
);
select is(
  tests.report_total('stock', 'place', 'closing'),
  (select sum(quantity)::numeric from public.stock_movements where brand_id = tests.id('brand', 'a')),
  'the stock equals its ledger'
);
select tests.sign_in_as('owner');
select throws_ok($$ select tests.report('stock', 'day', '{closing}') $$, '22023', null, 'the stock is not counted per day');
select throws_ok($$ select tests.report('profit', 'place', '{amount}') $$, '22023', null, 'nor the profit per place');
select throws_ok(
  $$ select tests.report('sales', null, '{amount}') $$, '22023', null, 'a report has to be counted some way'
);
select throws_ok($$ select private.sale_facts(tests.id('brand', 'a'), null, null) $$, '42501', null, 'the facts themselves are closed');
select tests.sign_in_anonymously();
select throws_ok(
  $$ select public.get_report(tests.id('brand', 'a'), 'sales', 'day') $$, '42501', null, 'visitors read nothing'
);
select tests.sign_in_as('owner');
select is(
  array(select distinct tests.report_total('stock', counted, 'price_value') from unnest(array['place', 'model']) as counted), '{500000}',
  'the worth is the same per place and per model'
);

select * from finish();
rollback;
