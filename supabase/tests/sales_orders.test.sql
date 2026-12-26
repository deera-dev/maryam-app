begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(97);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'delivery_note', 'SJ'), (tests.id('brand', 'a'), 'sales_order', 'PS');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('account', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account'),
  (tests.id('account', 'b'), tests.id('brand', 'b'), 'Bank', 'bank_account');
insert into public.product_prices (brand_id, product_model_id, size_id, price) values
  (tests.id('brand', 'a'), tests.id('model', 'first'), tests.id('size', 'a'), 100000),
  (tests.id('brand', 'a'), tests.id('model', 'first'), tests.id('size', 'large'), 120000);

create function tests.item(color text, size text default 'a', model text default 'first') returns uuid
language sql security definer
as $$
  select id from public.product_items
  where product_model_id = tests.id('model', model) and size_id = tests.id('size', size)
    and fabric_colorway_id = tests.id('colorway', color)
$$;
create function tests.piece(
  color text, quantity integer, unit text default 'single_piece', size text default 'a', price bigint default null,
  model text default 'first'
) returns jsonb language sql
as $$
  select jsonb_build_object(
    'product_item_id', tests.item(color, size, model), 'unit', unit, 'quantity', quantity, 'price', price
  )
$$;
create function tests.sets(amount integer, size text default 'a', price bigint default null) returns jsonb language sql
as $$
  select jsonb_build_array(
    tests.piece('black', amount, 'color_set', size, price), tests.piece('white', amount, 'color_set', size, price)
  )
$$;
create function tests.order_goods(
  name text, lines jsonb, total bigint, kind public.sales_order_kind default 'regional', discount bigint default 0,
  shipping_fee bigint default 0, paid_into text default null, reseller text default 'sari', location text default 'warehouse',
  ordered_on date default tests.today()
) returns void language sql
as $$
  select public.save_sales_order(
    sales_order_id => tests.id('order', name), brand_id => tests.id('brand', 'a'), kind => kind,
    location_id => tests.id('location', location), ordered_on => ordered_on, lines => lines, total_price => total,
    reseller_id => case when kind = 'regional' then tests.id('reseller', reseller) end,
    customer_name => ' Ibu Ani ', phone => '0812 0000 0002', address => ' Jalan Dua ',
    discount => discount, shipping_fee => shipping_fee, note => ' Call first ',
    paid_into => case when paid_into is not null then tests.id('account', paid_into) end
  )
$$;
create function tests.pay(payment text, name text, amount bigint, account text default 'bank', paid_on date default tests.today())
returns void language sql
as $$
  select public.record_order_payment(
    tests.id('payment', payment), tests.id('order', name), tests.id('account', account), amount, paid_on
  )
$$;
create function tests.found(name text) returns text language sql
as $$
  select concat_ws(' ', status, payment_status, quantity, total_price, paid)
  from public.get_sales_order(tests.id('order', name))
$$;
create function tests.black() returns integer language sql
as $$
  select quantity from public.list_model_items(tests.id('model', 'first'), tests.id('location', 'warehouse'))
  where id = tests.item('black')
$$;
create function tests.cash() returns bigint language sql security definer
as $$
  select coalesce(sum(amount), 0)::bigint from public.cash_movements
  where cash_account_id = tests.id('account', 'bank') and source_type = 'sales_order'
$$;
create function tests.orders(
  search text default '', kinds public.sales_order_kind[] default '{}', statuses public.sales_order_status[] default '{}',
  payments public.order_payment_status[] default '{}', regions text[] default '{}', sort public.sales_order_sort default 'oldest',
  after_id uuid default null
) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', customer_name, status, payment_status, total_price) from public.list_sales_orders(
      tests.id('brand', 'a'), search, kinds, statuses, payments, regions, sort => sort, after_id => orders.after_id
    )
  )
$$;
create function tests.waiting() returns text[] language sql
as $$ select array(select concat_ws(' ', kind, amount) from public.my_waiting_work(tests.id('brand', 'a'))) $$;
create function tests.age_order(name text) returns void language sql security definer
as $$
  update public.sales_orders set
    created_at = created_at - interval '20 minutes', sent_at = sent_at - interval '20 minutes'
  where id = tests.id('order', name)
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('sender');
select tests.open_stock('one', 'first', jsonb_build_array(
  tests.goods('black', 10), tests.goods('white', 8), tests.goods('black', 2, 'large')
));

select lives_ok(
  $$ select public.save_reseller(tests.id('reseller', 'sari'), tests.id('brand', 'a'), ' Sari ', ' Makassar ', '0812 0000 0001', ' Jalan Satu ') $$,
  'distribution adds a reseller'
);
select results_eq(
  $$ select name, region, phone, unpaid from public.list_resellers(tests.id('brand', 'a')) $$,
  $$ values ('Sari', 'Makassar', '0812 0000 0001', 0::bigint) $$, 'who is on the list'
);
select throws_ok(
  $$ select public.save_reseller(gen_random_uuid(), tests.id('brand', 'a'), 'sari', 'makassar') $$, '23505', null, 'once per region'
);
select lives_ok(
  $$ select public.save_reseller(tests.id('reseller', 'medan'), tests.id('brand', 'a'), 'Sari', 'Medan') $$,
  'another region may have the same name'
);
select throws_ok(
  $$ select public.save_reseller(gen_random_uuid(), tests.id('brand', 'b'), 'Sari', 'Medan') $$, '42501', null,
  'not in another brand'
);
select results_eq(
  $$ select public.list_reseller_regions(tests.id('brand', 'a')) $$, $$ values ('Makassar'), ('Medan') $$, 'regions are remembered'
);

select throws_ok($$ select tests.order_goods('x', '[]', 0) $$, 'ST005', null, 'an order needs goods');
select throws_ok(
  $$ select tests.order_goods('x', jsonb_build_array(tests.piece('black', 0)), 0) $$, 'ST005', null, 'more than zero of each'
);
select throws_ok(
  $$ select tests.order_goods('x', jsonb_build_array(tests.piece('black', 1)), 100000, location => 'fabric') $$, 'ST007', null,
  'from where finished goods are'
);
select throws_ok(
  $$ select tests.order_goods('x', jsonb_build_array(tests.piece('black', 1)), 100000, reseller => 'nobody') $$, '42501', null,
  'for a known reseller'
);
select throws_ok(
  $$ select tests.order_goods('x', jsonb_build_array(tests.piece('black', 1)), 100000, ordered_on => tests.today() + 1) $$, 'WP002',
  null, 'not ordered tomorrow'
);
select throws_ok(
  $$ select tests.order_goods('x', jsonb_build_array(tests.piece('white', 1, model => 'second')), 1) $$, 'OR003', null,
  'a size without a price needs one'
);
select throws_ok(
  $$ select tests.order_goods('x', jsonb_build_array(tests.piece('black', 2, 'color_set'), tests.piece('white', 1, 'color_set')), 300000) $$,
  'OR002', null, 'a set has as many of every color'
);
select throws_ok(
  $$ select tests.order_goods('x', jsonb_build_array(jsonb_build_object('product_item_id', gen_random_uuid(), 'unit', 'single_piece', 'quantity', 1)), 1) $$,
  'ST003', null, 'only goods of the brand'
);
select throws_ok(
  $$ select tests.order_goods('x', tests.sets(1), 200000, discount => 200001) $$, 'OR004', null, 'no discount above the goods'
);
select throws_ok($$ select tests.order_goods('x', tests.sets(1), 199999) $$, 'OR005', null, 'the total has to be the one shown');
select is(tests.orders(), '{}', 'nothing of this was kept');

select lives_ok(
  $$ select tests.order_goods(
    'one', tests.sets(3) || jsonb_build_array(tests.piece('black', 2), tests.piece('black', 1, size => 'large', price => 110000)),
    895000, discount => 25000, shipping_fee => 10000
  ) $$, 'sets and single pieces in one order'
);
select is(tests.found('one'), 'new unpaid 9 895000 0', 'it is new and not paid');
select results_eq(
  $$ select document_number like 'PS-%', customer_name, region, phone, address, location_name, note, goods_price, can_change, can_void
     from public.get_sales_order(tests.id('order', 'one')) $$,
  $$ values (true, 'Sari', 'Makassar', '0812 0000 0001', 'Jalan Satu', 'Warehouse', 'Call first', 910000::bigint, true, true) $$,
  'the reseller gives name and address'
);
select results_eq(
  $$ select model ->> 'code', line ->> 'size_name', (line ->> 'set_count')::integer, (line ->> 'pieces')::integer,
       (line ->> 'price')::bigint, line -> 'left_out'
     from public.get_sales_order(tests.id('order', 'one')) as found
     cross join jsonb_array_elements(found.models) as model cross join jsonb_array_elements(model -> 'sets') as line $$,
  $$ values ('W-001-WLF', 'Size a', 3, 6, 100000::bigint, '[]'::jsonb) $$, 'sets stay together'
);
select results_eq(
  $$ select line ->> 'color_name', line ->> 'size_name', (line ->> 'quantity')::integer, (line ->> 'price')::bigint
     from public.get_sales_order(tests.id('order', 'one')) as found
     cross join jsonb_array_elements(found.models) as model cross join jsonb_array_elements(model -> 'singles') as line $$,
  $$ values ('1 · Black', 'Size a', 2, 100000::bigint), ('1 · Black', 'Large', 1, 110000::bigint) $$, 'next to the single pieces'
);
select results_eq(
  $$ select line ->> 'color_name', line ->> 'size_name', (line ->> 'sent')::integer, (line ->> 'in_stock')::integer
     from public.get_sales_order(tests.id('order', 'one')) as found
     cross join jsonb_array_elements(found.models) as model cross join jsonb_array_elements(model -> 'items') as line $$,
  $$ values ('1 · Black', 'Size a', 5, 10), ('1 · Black', 'Large', 1, 2), ('2 · White', 'Size a', 3, 8) $$, 'and add up per item'
);
select is(tests.black(), 10, 'stock waits until the order is sent');
select results_eq(
  $$ select color_name, size_name, quantity, promised, price
     from public.list_sellable_items(tests.id('model', 'first'), tests.id('location', 'warehouse')) $$,
  $$ values
    ('1 · Black', 'Size a', 10, 5, 100000::bigint), ('1 · Black', 'Large', 2, 1, 120000::bigint),
    ('2 · White', 'Size a', 8, 3, 100000::bigint), ('2 · White', 'Large', 0, 0, 120000::bigint) $$,
  'but the next order sees what is promised'
);
select is(
  (
    select sum(promised) from public.list_sellable_items(
      tests.id('model', 'first'), tests.id('location', 'warehouse'), tests.id('order', 'one')
    )
  ), 0::bigint, 'the order itself is left out while it is changed'
);
select is(tests.waiting(), '{"unsent_order 1"}', 'it waits to be sent');

select lives_ok(
  $$ select tests.order_goods('one', jsonb_build_array(tests.piece('black', 4, 'color_set'), tests.piece('white', 2)), 600000) $$,
  'a new order can change'
);
select is(tests.found('one'), 'new unpaid 6 600000 0', 'into other goods');
select results_eq(
  $$ select line #>> '{left_out,0,name}' from public.get_sales_order(tests.id('order', 'one')) as found
     cross join jsonb_array_elements(found.models) as model cross join jsonb_array_elements(model -> 'sets') as line $$,
  $$ values ('2 · White') $$, 'a set may miss a color'
);

select throws_ok($$ select tests.pay('x', 'one', 600001) $$, 'OR006', null, 'no more than the order costs');
select throws_ok($$ select tests.pay('x', 'one', 0) $$, 'OR006', null, 'and no less than something');
select throws_ok($$ select tests.pay('x', 'one', 1, 'b') $$, '23503', null, 'into an account of the brand');
select throws_ok($$ select tests.pay('x', 'one', 1, paid_on => tests.today() + 1) $$, 'WP002', null, 'not tomorrow');
select lives_ok($$ select tests.pay('first', 'one', 200000) $$, 'a part is paid ahead');
select is(tests.found('one'), 'new partly_paid 6 600000 200000', 'the order shows it');
select is(tests.cash(), 200000::bigint, 'and so does the cash');
select throws_ok(
  $$ select tests.order_goods('one', jsonb_build_array(tests.piece('black', 1)), 100000) $$, 'OR007', null,
  'an order cannot cost less than was paid'
);

select throws_ok($$ select public.receive_sales_order(tests.id('order', 'one')) $$, 'OR001', null, 'nothing was sent yet');
select lives_ok($$ select public.pack_sales_order(tests.id('order', 'one')) $$, 'the order is packed');
select is(tests.found('one'), 'packed partly_paid 6 600000 200000', 'which it shows');
select throws_ok($$ select public.pack_sales_order(tests.id('order', 'one')) $$, 'OR001', null, 'once');
select throws_ok($$ select tests.order_goods('one', tests.sets(1), 200000) $$, 'OR001', null, 'a packed order does not change');
select lives_ok($$ select public.step_back_sales_order(tests.id('order', 'one')) $$, 'unless it is unpacked');
select is(tests.found('one'), 'new partly_paid 6 600000 200000', 'and new again');
select is(tests.waiting(), '{"unsent_order 1"}', 'still waiting');
select throws_ok($$ select public.step_back_sales_order(tests.id('order', 'one')) $$, 'OR001', null, 'there is nothing before new');
select public.pack_sales_order(tests.id('order', 'one'));

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.set_location_archived(tests.id('location', 'warehouse'), true) $$, null, null, 'a place with open orders stays open'
);
select tests.sign_in_as('sender');
select lives_ok(
  $$ select public.send_sales_order(tests.id('order', 'one'), ' JNE ', ' RESI1 ') $$, 'the order leaves'
);
select is(tests.found('one'), 'sent partly_paid 6 600000 200000', 'it is on its way');
select is(tests.black(), 6, 'and out of stock');
select results_eq(
  $$ select delivery_number like 'SJ-%', courier, tracking_number, can_take_back
     from public.get_sales_order(tests.id('order', 'one')) $$,
  $$ values (true, 'JNE', 'RESI1', true) $$, 'with a delivery note'
);
select is(tests.waiting(), '{}', 'nothing waits');
select results_eq(
  $$ select source_type::text, quantity from public.list_stock_movements(tests.id('brand', 'a'), only_sources => '{sales_order}') $$,
  $$ values ('sales_order', -6) $$, 'the stock book tells why'
);

select throws_ok($$ select public.step_back_sales_order(tests.id('order', 'one')) $$, 'PC003', null, 'taking it back needs a reason');
select lives_ok($$ select public.step_back_sales_order(tests.id('order', 'one'), 'Wrong bag') $$, 'then it comes back');
select is(tests.black(), 10, 'into stock');
select lives_ok($$ select public.send_sales_order(tests.id('order', 'one')) $$, 'and leaves again');
select is(tests.black(), 6, 'out of stock once');
select results_eq(
  $$ select count(distinct delivery_number) from public.sales_orders $$, $$ values (1::bigint) $$, 'under the same delivery note'
);
select tests.age_order('one');
select throws_ok(
  $$ select public.step_back_sales_order(tests.id('order', 'one'), 'Too late') $$, '42501', null, 'later it needs a permission'
);
select lives_ok($$ select public.receive_sales_order(tests.id('order', 'one')) $$, 'the reseller has it');
select is(tests.found('one'), 'received partly_paid 6 600000 200000', 'which closes the way');

select tests.sign_in_as('finance_a_b');
select throws_ok($$ select public.receive_sales_order(tests.id('order', 'one')) $$, '42501', null, 'finance moves no orders');
select throws_ok($$ select tests.order_goods('x', tests.sets(1), 200000) $$, '42501', null, 'nor takes them');
select lives_ok($$ select tests.pay('rest', 'one', 400000) $$, 'but records the rest of the money');
select is(tests.found('one'), 'received paid 6 600000 600000', 'the order is paid');
select is(tests.cash(), 600000::bigint, 'in cash');
select results_eq(
  $$ select distinct categories.name, categories.kind::text from public.cash_movements as movements
     join public.cash_categories as categories on categories.id = movements.cash_category_id
     where movements.source_type = 'sales_order' $$,
  $$ values ('Penjualan pesanan', 'money_in') $$,
  'under its own category'
);
select throws_ok($$ select tests.pay('more', 'one', 1) $$, 'OR006', null, 'and nothing is left to pay');
select throws_ok($$ select public.void_order_payment(tests.id('payment', 'rest'), ' ') $$, 'PC003', null, 'taking money out needs a reason');
select lives_ok($$ select public.void_order_payment(tests.id('payment', 'rest'), 'Bounced') $$, 'a payment can be undone');
select is(tests.cash(), 200000::bigint, 'the cash follows');
select throws_ok($$ select public.void_order_payment(tests.id('payment', 'rest'), 'Bounced') $$, 'WP005', null, 'once');
select results_eq(
  $$ select unpaid from public.list_resellers(tests.id('brand', 'a'), only_unpaid => true) $$, $$ values (400000::bigint) $$,
  'the reseller still owes the rest'
);

select tests.sign_in_as('sender');
select throws_ok(
  $$ select public.void_sales_order(tests.id('order', 'one'), 'Sent back') $$, '42501', null, 'an old order needs a permission to void'
);
select tests.sign_in_as('owner');
select lives_ok($$ select public.void_sales_order(tests.id('order', 'one'), 'Sent back') $$, 'the owner reverses it');
select is(tests.found('one'), 'voided unpaid 6 600000 0', 'the order is void');
select is(tests.black(), 10, 'its goods are back');
select is(tests.cash(), 0::bigint, 'and its money is out');
select throws_ok($$ select tests.pay('late', 'one', 1) $$, 'OR001', null, 'a void order takes no money');

select tests.sign_in_as('sender');
select lives_ok(
  $$ select tests.order_goods('two', tests.sets(1), 215000, 'online', shipping_fee => 15000, paid_into => 'bank') $$,
  'an online order, paid at once'
);
select is(tests.found('two'), 'new paid 2 215000 215000', 'is paid');
select results_eq(
  $$ select customer_name, region, phone, address from public.get_sales_order(tests.id('order', 'two')) $$,
  $$ values ('Ibu Ani', null::text, '0812 0000 0002', 'Jalan Dua') $$, 'for whoever ordered'
);
select tests.order_goods('three', jsonb_build_array(tests.piece('black', 40)), 4000000, reseller => 'medan');
select throws_ok(
  $$ select public.send_sales_order(tests.id('order', 'three')) $$, 'ST001', null, 'an order leaves only when it is in stock'
);
select is(tests.found('three'), 'new unpaid 40 4000000 0', 'until then it waits');

select is(tests.orders(), '{"Ibu Ani new paid 215000","Sari new unpaid 4000000"}', 'the list hides void orders');
select is(tests.orders(statuses => '{voided}'), '{"Sari voided unpaid 600000"}', 'unless they are asked for');
select is(tests.orders(kinds => '{online}'), '{"Ibu Ani new paid 215000"}', 'by kind');
select is(tests.orders(payments => '{unpaid}', regions => '{medan}'), '{"Sari new unpaid 4000000"}', 'by payment and region');
select is(tests.orders('w-001', sort => 'total'), '{"Sari new unpaid 4000000","Ibu Ani new paid 215000"}', 'by code and total');
select is(
  tests.orders(sort => 'customer', after_id => tests.id('order', 'two')), '{"Sari new unpaid 4000000"}', 'page by page'
);
select results_eq(
  $$ select kind::text, title, detail from public.search_everything(tests.id('brand', 'a'), 'medan') order by kind $$,
  $$ values ('reseller', 'Sari', 'Medan'), ('sales_order', 'Sari', 'Medan') $$, 'the search finds both'
);

select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.orders() $$, '42501', null, 'a cashier sees no orders');
select is_empty($$ select id from public.resellers union all select id from public.sales_orders
  union all select id from public.sales_order_items union all select id from public.sales_order_payments $$, 'nor their tables');
select tests.sign_in_as('admin_b');
select is_empty($$ select id from public.resellers union all select id from public.sales_orders
  union all select id from public.sales_order_items union all select id from public.sales_order_payments $$, 'nor does another brand');

reset role;
select results_eq(
  $$ select distinct table_name from public.audit_log
     where table_name in ('resellers', 'sales_orders', 'sales_order_items', 'sales_order_payments') order by 1 $$,
  $$ values ('resellers'), ('sales_order_items'), ('sales_order_payments'), ('sales_orders') $$, 'every change is in the history'
);

select * from finish();
rollback;
