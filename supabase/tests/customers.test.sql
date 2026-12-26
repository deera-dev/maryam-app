begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/store_sales.psql
select plan(78);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'delivery_note', 'SJ'), (tests.id('brand', 'a'), 'sales_order', 'PS'),
  (tests.id('brand', 'a'), 'order_return', 'RP');

create function tests.order_for(
  name text, customer text default null, phone text default null, address text default null, picked uuid default null,
  reseller text default null, shipping_fee bigint default 0
) returns void language sql
as $$
  select public.save_sales_order(
    sales_order_id => tests.id('order', name), brand_id => tests.id('brand', 'a'),
    kind => case when reseller is null then 'online' else 'regional' end::public.sales_order_kind,
    location_id => tests.id('location', 'a'), ordered_on => tests.today(),
    lines => jsonb_build_array(jsonb_build_object(
      'product_item_id', tests.item('black'), 'unit', 'single_piece', 'quantity', 1, 'price', 100000
    )),
    total_price => 100000 + order_for.shipping_fee, shipping_fee => order_for.shipping_fee,
    reseller_id => case when reseller is not null then tests.id('reseller', reseller) end,
    customer_name => order_for.customer, phone => order_for.phone, address => order_for.address,
    customer_id => order_for.picked
  )
$$;
create function tests.buy(
  sale text, customer text default null, phone text default null, picked uuid default null
) returns void language sql
as $$
  select public.record_sale(
    tests.id('sale', sale), tests.id('brand', 'a'), tests.id('location', 'a'),
    jsonb_build_array(tests.line('single_piece', 100000, tests.piece('black', 1))), 'cash',
    customer_name => customer, customer_phone => phone, customer_id => picked
  )
$$;
create function tests.person(name text) returns uuid language sql security definer
as $$ select id from public.customers where customers.name = person.name and brand_id = tests.id('brand', 'a') $$;
create function tests.customers(
  search text default '', channels public.customer_channel[] default '{}', regions text[] default '{}',
  statuses public.master_status[] default '{}', unpaid boolean default false,
  sort public.customer_sort default 'name', after_id uuid default null
) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', name, phone, purchases, total, unpaid) from public.list_customers(
      tests.id('brand', 'a'), customers.search, customers.channels, customers.regions, customers.statuses,
      customers.unpaid, customers.sort, customers.after_id
    )
  )
$$;
create function tests.buyer_of(name text) returns text language sql security definer
as $$
  select customers.name from public.sales_orders as orders join public.customers on customers.id = orders.customer_id
  where orders.id = tests.id('order', buyer_of.name)
$$;
create function tests.typed(words text) returns text[] language sql
as $$
  select array(
    select concat_ws('|', name, phone, phone_ending, address) from public.find_customers(tests.id('brand', 'a'), words)
  )
$$;
grant execute on all functions in schema tests to authenticated;

select is(private.phone_key(typed), '81234567', 'the same number however it is typed: ' || typed)
from unnest(array['081234567', '+62 812-345-67', '6281234567', '0062 81234567', '0812 345 67', '+62 0812 34567']) as typed;
select isnt(private.phone_key('+65 8123 4567'), private.phone_key('0658 1234 567'), 'a foreign number is another number');
select is(private.phone_key(' '), null, 'no number, no key');

select tests.sign_in_as('sender');
select lives_ok(
  $$ select tests.order_for('ani', ' Ani ', '0812 0000 1111', ' Jalan Satu ', shipping_fee => 10000) $$,
  'an online buyer orders'
);
select is(tests.customers(), '{"Ani 0812 0000 1111 1 0 110000"}', 'and is on the list, before anything is sent');
select tests.order_for('ani again', 'Ibu Ani', '+62 81200001111', 'Jalan Dua');
select is(tests.buyer_of('ani again'), 'Ani', 'the same number is the same buyer');
select results_eq(
  $$ select name, address from public.customers $$, $$ values ('Ani', 'Jalan Satu') $$,
  'what is known of a recognised buyer stays'
);
select is((select customer_name from public.get_sales_order(tests.id('order', 'ani again'))), 'Ibu Ani', 'the order keeps what was typed');
select tests.order_for('ani picked', 'Ani', '0812 0000 9999', 'Jalan Tiga', tests.person('Ani'));
select results_eq(
  $$ select name, phone, address from public.customers $$, $$ values ('Ani', '0812 0000 9999', 'Jalan Tiga') $$,
  'a buyer picked by hand takes the newest number and address'
);
select tests.order_for('budi', 'Budi');
select is(tests.buyer_of('budi'), null, 'a name alone is nobody in particular');
select tests.order_for('sri', 'Sri', null, 'Jalan  Mawar 1');
select tests.order_for('sri again', 'sri', null, 'jalan mawar 1');
select is(tests.buyer_of('sri again'), 'Sri', 'a name with the same address is the same buyer');
select tests.order_for('other sri', 'Sri', null, 'Jalan Melati 2');
select is((select count(*) from public.customers where name = 'Sri'), 2::bigint, 'the same name elsewhere is someone else');
select throws_ok($$ select tests.order_for('x', '', '0812 7777 7777') $$, 'CU001', null, 'a new number needs a name');

select public.save_reseller(tests.id('reseller', 'dewi'), tests.id('brand', 'a'), 'Dewi', 'Medan', '0812 5555 0001', 'Pasar');
select is(tests.customers('dewi'), '{"Dewi 0812 5555 0001 0 0 0"}', 'a reseller is on the list without being entered twice');
select public.save_reseller(tests.id('reseller', 'dewi'), tests.id('brand', 'a'), 'Dewi Sari', 'Medan', '0812 5555 0002', 'Pasar Baru');
select results_eq(
  $$ select name, phone, address from public.customers where id = (select customer_id from public.resellers) $$,
  $$ values ('Dewi Sari', '0812 5555 0002', 'Pasar Baru') $$, 'and follows what the reseller list says'
);
select is((select count(*) from public.customers where name like 'Dewi%'), 1::bigint, 'as one entry');
select tests.order_for('dewi', reseller => 'dewi');
select is(tests.buyer_of('dewi'), 'Dewi Sari', 'an order of a reseller counts for that person');
select tests.order_for('dewi online', 'Dewi', '081255550002', 'Rumah', tests.person('Dewi Sari'));
select is(
  (select address from public.customers where name = 'Dewi Sari'), 'Pasar Baru', 'an online order does not change a reseller'
);
select throws_ok(
  $$ select public.save_reseller(tests.id('reseller', 'dewi'), tests.id('brand', 'a'), 'Dewi Sari', 'Medan', '0812 0000 9999') $$,
  '23505', null, 'a reseller cannot take the number of someone else'
);
select public.save_reseller(tests.id('reseller', 'ani'), tests.id('brand', 'a'), 'Ani', 'Solo', '0812 0000 9999');
select is(
  (select customer_id from public.resellers where region = 'Solo'), tests.person('Ani'),
  'a buyer who becomes a reseller stays one person'
);
select is((select address from public.customers where name = 'Ani'), 'Jalan Tiga', 'with the address already known');

select public.send_sales_order(tests.id('order', 'ani'));
select results_eq(
  $$ select purchases, total, unpaid from public.get_customer(tests.person('Ani')) $$,
  $$ values (3, 100000::bigint, 310000::bigint) $$, 'what was sent counts, without the shipping fee'
);

reset role;
select tests.sign_in_as('cashier_a');
select lives_ok($$ select tests.buy('plain') $$, 'a sale needs no buyer');
select tests.buy('named', 'Ani');
select is(
  (select customer_id from public.sales where id = tests.id('sale', 'named')), null, 'a name alone stays on the sale'
);
select is(tests.typed('ani'), '{"Ani|999"}', 'a cashier sees a name and the end of the number');
select is(tests.typed('0812'), '{}', 'and cannot look through the numbers');
select is(tests.typed('+62 812 0000 9999'), '{"Ani|999"}', 'only a whole number finds its owner');
select is(tests.typed('a'), '{}', 'one letter is too little');
select tests.buy('ani', picked => (select id from public.find_customers(tests.id('brand', 'a'), 'ani')));
select results_eq(
  $$ select customer_name, customer_id is not null from public.sales where id = tests.id('sale', 'ani') $$,
  $$ values ('Ani', true) $$, 'a picked buyer is on the sale'
);
select tests.buy('ani by number', null, '081200009999');
select is((select customer_name from public.get_sale(tests.id('sale', 'ani by number'))), 'Ani', 'and so is a known number');
select throws_ok($$ select tests.buy('x', null, '0812 3333 3333') $$, 'CU001', null, 'a new number needs a name here too');
select tests.buy('citra', 'Citra', '0812 3333 3333');
select is(tests.typed('citra'), '{"Citra|333"}', 'a new buyer at the counter is on the list');
select throws_ok($$ select tests.buy('x', picked => tests.id('customer', 'nobody')) $$, '42501', null, 'nobody made up');
select is_empty($$ select id from public.customers $$, 'cashiers read no contacts');
select throws_ok($$ select tests.customers() $$, '42501', null, 'not in the list');
select throws_ok($$ select * from public.get_customer((select customer_id from public.sales where id = tests.id('sale', 'ani'))) $$, '42501', null, 'not on a page');
select throws_ok(
  $$ select * from public.list_customer_purchases((select customer_id from public.sales where id = tests.id('sale', 'ani'))) $$,
  '42501', null, 'nor what someone bought'
);
select throws_ok(
  $$ select public.save_customer(gen_random_uuid(), tests.id('brand', 'a'), 'New') $$, '42501', null, 'and change nothing'
);
select throws_ok(
  $$ select * from public.list_record_history('customers', (select customer_id from public.sales where id = tests.id('sale', 'ani'))) $$,
  '42501', null, 'the history neither'
);
select public.record_sales_return(
  tests.id('return', 'ani'), tests.id('sale', 'ani'),
  jsonb_build_array(jsonb_build_object('sale_item_id', tests.sold_item('ani', 'black'), 'quantity', 1)), 'cash'
);

select tests.sign_in_as('sender');
select results_eq(
  $$ select purchases, total, unpaid, returned from public.get_customer(tests.person('Ani')) $$,
  $$ values (5, 200000::bigint, 310000::bigint, 100000::bigint) $$, 'orders and store purchases together, less what came back'
);
select results_eq(
  $$ select kind::text, sum(amount)::bigint, count(*) from public.list_customer_purchases(tests.person('Ani')) group by 1 order by 1 $$,
  $$ values ('order', 310000::bigint, 3::bigint), ('sale', 200000::bigint, 2::bigint), ('sale_return', -100000::bigint, 1::bigint) $$,
  'each with its document'
);
select is(
  (select count(*) from public.list_customer_purchases(tests.person('Ani'), 'w-001', '{sale_return}')), 1::bigint, 'found by code and kind'
);
select is(
  (select count(*) from public.list_customer_purchases(tests.person('Ani'), only_unpaid => true)), 3::bigint, 'or by what is not paid'
);
select is(
  (select count(*) from public.list_customer_purchases(
    tests.person('Ani'), sort => 'total', page_size => 5,
    after_id => (select id from public.list_customer_purchases(tests.person('Ani'), sort => 'total', page_size => 1))
  )), 5::bigint, 'page by page'
);
select is((tests.customers(sort => 'total'))[1], 'Ani 0812 0000 9999 5 200000 310000', 'the best buyer first');
select is((tests.customers(sort => 'unpaid'))[1], 'Ani 0812 0000 9999 5 200000 310000', 'or who owes most');
select is(tests.customers(channels => '{store}'), '{"Ani 0812 0000 9999 5 200000 310000","Citra 0812 3333 3333 1 100000 0"}', 'who bought at a store');
select is(tests.customers(regions => '{medan}'), '{"Dewi Sari 0812 5555 0002 2 0 200000"}', 'who is in a region');
select is(tests.customers('0812-3333'), '{"Citra 0812 3333 3333 1 100000 0"}', 'by part of a number, however it is typed');
select is(tests.customers(sort => 'name', after_id => tests.person('Citra')), (tests.customers(sort => 'name'))[3:], 'and page by page');
select is(tests.typed('ani'), '{"Ani|0812 0000 9999|999|Jalan Tiga"}', 'who takes orders sees the contact');

select throws_ok(
  $$ select public.save_customer(gen_random_uuid(), tests.id('brand', 'a'), 'Eka', '+62 812 3333 3333') $$, '23505', null,
  'one entry per number'
);
select throws_ok(
  $$ select public.save_customer(tests.person('Dewi Sari'), tests.id('brand', 'a'), 'Dewi') $$, 'CU002', null,
  'a reseller is changed in its own list'
);
select public.save_customer(tests.id('customer', 'citra home'), tests.id('brand', 'a'), 'Citra Rumah', '0812 4444 4444', 'Jalan Lima');
select tests.order_for('citra', 'Citra Rumah', '0812 4444 4444');
select is(public.merge_customers(tests.person('Citra'), tests.id('customer', 'citra home')), tests.person('Citra'), 'two entries become one');
select results_eq(
  $$ select name, address, purchases, merged_entries -> 0 ->> 'phone' from public.get_customer(tests.id('customer', 'citra home')) $$,
  $$ values ('Citra', 'Jalan Lima', 2, '0812 4444 4444') $$, 'with everything both had'
);
select tests.order_for('citra later', 'Citra', '081244444444');
select is((select purchases from public.get_customer(tests.person('Citra'))), 3, 'and is still recognised by the other number');
select throws_ok(
  $$ select public.merge_customers(tests.person('Citra'), tests.id('customer', 'citra home')) $$, 'CU003', null, 'not twice'
);
select throws_ok($$ select public.merge_customers(tests.person('Citra'), tests.person('Citra')) $$, 'CU004', null, 'nor with itself');
select public.separate_customer(tests.id('customer', 'citra home'));
select results_eq(
  $$ select name, purchases from public.get_customer(tests.person('Citra')) $$, $$ values ('Citra', 1) $$, 'a mistake is taken apart again'
);
select is(
  public.merge_customers(tests.person('Citra'), tests.person('Dewi Sari')), tests.person('Dewi Sari'), 'the reseller is the one who stays'
);
select public.set_reseller_archived(tests.id('reseller', 'dewi'), true);
select is(tests.customers('dewi'), '{}', 'a reseller who is archived leaves the list of buyers too');
select public.set_reseller_archived(tests.id('reseller', 'dewi'), false);
select is(cardinality(tests.customers('dewi')), 1, 'and is back when restored');
select public.set_customer_archived(tests.person('Ani'), true);
select is(tests.customers('ani'), '{}', 'an archived buyer leaves the list');
select tests.order_for('ani returns', 'Ani', '081200009999');
select is(cardinality(tests.customers('ani')), 1, 'and is back when buying again');
select is(
  (select count(*) from public.search_everything(tests.id('brand', 'a'), 'sri') where kind = 'customer'), 2::bigint, 'the search finds buyers'
);
select results_eq(
  $$ select distinct source_table from public.list_record_history('customers', tests.person('Dewi Sari')) $$,
  $$ values ('customers') $$, 'every change is in the history'
);
select tests.order_for('returned', 'Gina', '0812 6666 0001', shipping_fee => 5000);
select public.send_sales_order(tests.id('order', 'returned'));
select public.record_order_return(
  order_return_id => tests.id('return', 'gina'), sales_order_id => tests.id('order', 'returned'),
  location_id => tests.id('location', 'a'), reason => 'Too small',
  items => (
    select jsonb_agg(jsonb_build_object('sales_order_item_id', id, 'quantity', quantity))
    from public.sales_order_items where sales_order_id = tests.id('order', 'returned')
  )
);
select results_eq(
  $$ select total, unpaid, returned from public.get_customer(tests.person('Gina')) $$,
  $$ values (0::bigint, 5000::bigint, 100000::bigint) $$, 'goods of an order that came back count off too'
);
select results_eq(
  $$ select kind::text, amount, pieces from public.list_customer_purchases(tests.person('Gina'), 'w-001', sort => 'total') $$,
  $$ values ('order', 105000::bigint, 1), ('order_return', -100000::bigint, -1) $$, 'next to the order as it was'
);

select tests.sign_in_as('finance_a_b');
select isnt(tests.customers(), '{}', 'finance reads the list');
select throws_ok(
  $$ select public.merge_customers(tests.person('Ani'), tests.person('Dewi Sari')) $$, '42501', null, 'without changing it'
);
select tests.sign_in_as('admin_b');
select is_empty($$ select id from public.customers $$, 'another brand has its own buyers');
select throws_ok($$ select tests.customers() $$, '42501', null, 'and its own list');
select throws_ok(
  $$ select public.save_customer(tests.person('Ani'), tests.id('brand', 'b'), 'Taken') $$, '42501', null, 'nobody is taken over'
);

select * from finish();
rollback;
