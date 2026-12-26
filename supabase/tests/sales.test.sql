begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/store_sales.psql
select plan(67);

create function tests.sales(
  search text default '', stores uuid[] default '{}', methods public.payment_method[] default '{}',
  kinds public.sale_unit[] default '{}', statuses public.sale_status[] default '{}', sort public.sale_sort default 'oldest'
) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', location_name, customer_name, payment_method, status, pieces, total)
    from public.list_sales(tests.id('brand', 'a'), search, stores, '{}', methods, kinds, statuses, null, null, sort)
  )
$$;
create function tests.age_sale(sale text) returns void language sql security definer
as $$ update public.sales set created_at = created_at - interval '20 minutes' where id = tests.id('sale', sale) $$;
create function tests.sellable(search text default '', sort public.sellable_sort default 'best_selling') returns text[]
language sql
as $$
  select array(
    select concat_ws(' ', models.code, models.sold_today, size.value ->> 'name', size.value ->> 'price', size.value ->> 'set_count', size.value ->> 'quantity')
    from public.list_sellable_models(tests.id('brand', 'a'), tests.id('location', 'a'), search, '{}', '{}', sort) as models
    cross join jsonb_array_elements(models.sizes) with ordinality as size (value, place)
    order by models.code, size.place
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select is(
  tests.sellable(), '{"W-001-WLF 0 Size a 100000 4 10","W-001-WLF 0 Large 0 2"}',
  'the store sells what it has, with its price and its full sets'
);
select is(tests.sellable('w001'), tests.sellable(), 'a code is found without its dashes');
select is(cardinality(tests.sellable('black')), 2, 'or by its color');
select is(tests.sellable('zzz'), '{}', 'other words find nothing');

select throws_ok($$ select tests.sell('x', '[]') $$, 'SA001', null, 'a sale needs goods');
select throws_ok($$ select tests.sell('x', null) $$, 'SA001', null, 'and says which');
select throws_ok($$ select tests.sell('x', jsonb_build_array(tests.set_of(0))) $$, 'SA001', null, 'more than zero of each');
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.line('single_piece', null, tests.piece('black', 1)))) $$, 'SA002', null,
  'goods without a price are not sold'
);
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.line('color_set', 100000, tests.piece('black', 2), tests.piece('white', 1)))) $$,
  'SA003', null, 'a set has as many of every color'
);
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.line('single_piece', 100000, tests.piece('black', 1), tests.piece('black', 1, 'large')))) $$,
  'SA003', null, 'a line is one size'
);
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(jsonb_build_object('unit', 'single_piece', 'price', 1, 'items',
    jsonb_build_array(jsonb_build_object('product_item_id', tests.id('item', 'nowhere'), 'quantity', 1))))) $$,
  '42501', null, 'of this brand'
);
select throws_ok($$ select tests.sell('x', jsonb_build_array(tests.set_of(5))) $$, 'ST001', null, 'no more than there is');
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.set_of(1)), 'cash', 200000) $$, 'SA006', null, 'a discount stays below the price'
);
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.set_of(1)), 'cash', -1) $$, 'SA006', null, 'and is no extra charge'
);
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.set_of(1)), 'cash', 0, 199999) $$, 'SA007', null, 'the cash covers the price'
);
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.set_of(1)), 'cash', 0, null, 'second') $$, '42501', null,
  'a cashier sells at their own store'
);
select is(tests.on_hand('first', 'a'), '{"1 · Black Size a 6","1 · Black Large 2","2 · White Size a 4","2 · White Large 0"}', 'nothing left so far');

select lives_ok(
  $$ select tests.sell('one', jsonb_build_array(tests.set_of(2), tests.line('single_piece', 90000, tests.piece('black', 1))), 'cash', 10000, 500000, 'a', ' Mrs Tini ') $$,
  'two sets and one piece are sold, with a changed price and a discount'
);
select is(tests.on_hand('first', 'a'), '{"1 · Black Size a 3","1 · Black Large 2","2 · White Size a 2","2 · White Large 0"}', 'the store has less');
select is(tests.balance('drawer'), 480000::bigint, 'the drawer has more, without the change');
select results_eq(
  $$ select document_number like 'ST-%', location_name, customer_name, payment_method::text, account_name, subtotal, discount, total,
       cash_received, change, status::text, can_return, can_void
     from public.get_sale(tests.id('sale', 'one')) $$,
  $$ values (true, 'Store a', 'Mrs Tini', 'cash', 'Drawer', 490000::bigint, 10000::bigint, 480000::bigint, 500000::bigint, 20000::bigint, 'paid', true, true) $$,
  'the receipt shows it all'
);
select results_eq(
  $$ select line.value ->> 'unit', line.value ->> 'code', line.value ->> 'size_name', (line.value ->> 'price')::integer,
       (line.value ->> 'listed_price')::integer, (line.value ->> 'quantity')::integer, (line.value ->> 'set_count')::integer,
       (line.value ->> 'amount')::integer, jsonb_array_length(line.value -> 'items')
     from public.get_sale(tests.id('sale', 'one')) as sale
     cross join jsonb_array_elements(sale.lines) with ordinality as line (value, place) order by line.place $$,
  $$ values ('color_set', 'W-001-WLF', 'Size a', 100000, 100000, 4, 2, 400000, 2),
       ('single_piece', 'W-001-WLF', 'Size a', 90000, 100000, 1, null, 90000, 1) $$,
  'a set is one line with its colors'
);
select is(tests.sellable(), '{"W-001-WLF 5 Size a 100000 2 5","W-001-WLF 5 Large 0 2"}', 'the store sees what sells today');
select throws_ok(
  $$ select tests.sell('one', jsonb_build_array(tests.set_of(1))) $$, '23505', null, 'the same sale is saved once'
);
select results_eq(
  $$ select source_type::text, quantity, location_name from public.list_stock_movements(tests.id('brand', 'a'), 'ST-') $$,
  $$ values ('sale', -5, 'Store a') $$, 'the stock records tell why'
);

select lives_ok($$ select tests.sell('two', jsonb_build_array(tests.set_of(1)), 'transfer') $$, 'a transfer goes to the only bank account');
select is(tests.balance('bank'), 200000::bigint, 'which has more now');
select is(
  (select row(cash_received, change)::text from public.get_sale(tests.id('sale', 'two'))), '(,)', 'without any change'
);
reset role;
insert into public.cash_accounts (id, brand_id, name, kind) values (tests.id('account', 'bank2'), tests.id('brand', 'a'), 'Bank two', 'bank_account');
select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.set_of(1)), 'qris') $$, 'SA005', null, 'with two banks the store has to choose one'
);
select throws_ok(
  $$ select public.save_store_accounts(tests.id('location', 'a'), null, tests.id('account', 'bank2')) $$, '42501', null, 'a cashier does not choose'
);
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.save_store_accounts(tests.id('location', 'a'), null, tests.id('account', 'bank_b')) $$, '42501', null, 'not a bank of another brand'
);
select throws_ok(
  $$ select public.save_store_accounts(tests.id('location', 'a'), null, tests.id('account', 'drawer')) $$, '42501', null, 'nor a drawer'
);
select throws_ok(
  $$ select public.save_store_accounts(tests.id('location', 'warehouse'), null, null) $$, 'ST007', null, 'a warehouse takes no payments'
);
select lives_ok(
  $$ select public.save_store_accounts(tests.id('location', 'a'), null, tests.id('account', 'bank')) $$, 'an admin chooses'
);
select lives_ok(
  $$ select public.save_store_accounts(tests.id('location', 'a'), tests.id('account', 'bank'), tests.id('account', 'bank2')) $$, 'and chooses again'
);
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.set_of(1)), 'cash', 0, null, 'second') $$, 'SA004', null, 'a store without a drawer takes no cash'
);
select throws_ok(
  $$ select tests.sell('x', jsonb_build_array(tests.set_of(1)), 'cash', 0, null, 'warehouse') $$, 'ST007', null, 'a warehouse has no counter'
);
select tests.sign_in_as('cashier_a');
select lives_ok($$ select tests.sell('three', jsonb_build_array(tests.set_of(1)), 'qris') $$, 'QRIS goes to its own account');
select is(tests.balance('bank2'), 200000::bigint, 'as the store has set');

select is(
  tests.sales(),
  '{"Store a Mrs Tini cash paid 5 480000","Store a transfer paid 2 200000","Store a qris paid 2 200000"}', 'the store sees its sales'
);
select is(cardinality(tests.sales('tini')), 1, 'by customer');
select is(cardinality(tests.sales('w-001')), 3, 'by code');
select is(cardinality(tests.sales('', '{}', '{qris}')), 1, 'by payment');
select is(cardinality(tests.sales('', '{}', '{}', '{single_piece}')), 1, 'by how it was sold');
select is(cardinality(tests.sales('', array[tests.id('location', 'second')])), 0, 'by store');
select is((tests.sales('', '{}', '{}', '{}', '{}', 'total'))[1], 'Store a Mrs Tini cash paid 5 480000', 'the largest first');
select is(
  (select count(*)::integer from public.list_sales(tests.id('brand', 'a'), sort => 'total', after_id => tests.id('sale', 'one'))), 2,
  'and page by page'
);
select is(array(select name from public.list_sale_staff(tests.id('brand', 'a'))), '{cashier_a}', 'with everyone who sold');

select throws_ok($$ select public.void_sale(tests.id('sale', 'two'), ' ') $$, 'PC003', null, 'voiding needs a reason');
select lives_ok($$ select public.void_sale(tests.id('sale', 'two'), 'Wrong size') $$, 'a cashier takes back their own fresh sale');
select is(tests.balance('bank'), 0::bigint, 'the money leaves again');
select is(tests.on_hand('first', 'a'), '{"1 · Black Size a 2","1 · Black Large 2","2 · White Size a 1","2 · White Large 0"}', 'and the goods are back');
select throws_ok($$ select public.void_sale(tests.id('sale', 'two'), 'Again') $$, 'SA008', null, 'a sale is voided once');
select is(cardinality(tests.sales()), 2, 'a voided sale leaves the list');
select is(tests.sales('', '{}', '{}', '{}', '{voided}'), '{"Store a transfer voided 2 200000"}', 'unless asked for');
select tests.age_sale('three');
select throws_ok($$ select public.void_sale(tests.id('sale', 'three'), 'Late') $$, '42501', null, 'an older one needs the permission');
select is((select can_void from public.get_sale(tests.id('sale', 'three'))), false, 'as its page says');

select tests.sign_in_as('finance_a_b');
select is(cardinality(tests.sales()), 2, 'finance reads every sale');
select is((select can_return from public.get_sale(tests.id('sale', 'one'))), false, 'but sells nothing');
select throws_ok($$ select tests.sell('x', jsonb_build_array(tests.set_of(1))) $$, '42501', null, 'at any store');
select tests.sign_in_as('sender');
select throws_ok($$ select tests.sales() $$, '42501', null, 'the warehouse does not read sales');
select is_empty($$ select id from public.sales $$, 'nor their table');
select is(cardinality(tests.sellable()), 2, 'but may see what a store can sell');

reset role;
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_b'), tests.id('brand', 'a'), 'cashier');
insert into public.staff_locations (company_id, staff_id, brand_id, location_id) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_b'), tests.id('brand', 'a'), tests.id('location', 'second'));
select tests.sign_in_as('cashier_b');
select is(tests.sales(), '{}', 'the cashier of another store sees none of them');
select is_empty($$ select id from public.get_sale(tests.id('sale', 'one')) $$, 'and cannot open one');
select is_empty($$ select id from public.sale_items $$, 'nor its items');

reset role;
select ok(
  (select count(*) >= 2 from public.audit_log where table_name = 'sales' and record_id = tests.id('sale', 'two')),
  'the history keeps the sale and its voiding'
);
select * from finish();
rollback;
