begin;
\ir fixtures/two_brands.psql
select plan(73);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'purchase', 'BL'), (tests.id('brand', 'b'), 'purchase', 'BL');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'fabric_warehouse'),
  (tests.id('company', 'main'), tests.id('staff', 'cashier_b'), tests.id('brand', 'a'), 'fabric_warehouse');
insert into public.suppliers (id, brand_id, name) values
  (tests.id('supplier', 'a'), tests.id('brand', 'a'), 'House a'),
  (tests.id('supplier', 'second'), tests.id('brand', 'a'), 'Second house'),
  (tests.id('supplier', 'b'), tests.id('brand', 'b'), 'House b');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'a'), tests.id('brand', 'a'), 'Bank a', 'bank_account'),
  (tests.id('cash', 'b'), tests.id('brand', 'b'), 'Bank b', 'bank_account');
insert into public.fabric_types (id, brand_id, name) values
  (tests.id('type', 'a'), tests.id('brand', 'a'), 'Plain'), (tests.id('type', 'b'), tests.id('brand', 'b'), 'Plain');
insert into public.colors (id, brand_id, name) values
  (tests.id('color', 'black'), tests.id('brand', 'a'), 'Black'),
  (tests.id('color', 'white'), tests.id('brand', 'a'), 'White'),
  (tests.id('color', 'b'), tests.id('brand', 'b'), 'Black');
insert into public.fabrics (id, brand_id, supplier_id, fabric_type_id, vendor_code, name, short_code, unit) values
  (tests.id('fabric', 'wolfis'), tests.id('brand', 'a'), tests.id('supplier', 'a'), tests.id('type', 'a'), 'MJF 256', 'Wolfis', 'WLF', 'yard'),
  (tests.id('fabric', 'lace'), tests.id('brand', 'a'), tests.id('supplier', 'a'), tests.id('type', 'a'), null, 'Lace', 'LCE', 'panel'),
  (tests.id('fabric', 'b'), tests.id('brand', 'b'), tests.id('supplier', 'b'), tests.id('type', 'b'), null, 'Wolfis', 'WLF', 'yard');
insert into public.fabric_colorways (id, brand_id, fabric_id, color_id, code) values
  (tests.id('colorway', 'w1'), tests.id('brand', 'a'), tests.id('fabric', 'wolfis'), tests.id('color', 'black'), '1'),
  (tests.id('colorway', 'w2'), tests.id('brand', 'a'), tests.id('fabric', 'wolfis'), tests.id('color', 'white'), '2'),
  (tests.id('colorway', 'l1'), tests.id('brand', 'a'), tests.id('fabric', 'lace'), tests.id('color', 'black'), null),
  (tests.id('colorway', 'b'), tests.id('brand', 'b'), tests.id('fabric', 'b'), tests.id('color', 'b'), null);

create function tests.today() returns date language sql
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function tests.received(colorway text, quantity numeric) returns jsonb language sql
as $$ select jsonb_build_object('colorway_id', tests.id('colorway', colorway), 'quantity', quantity) $$;
create function tests.buy(
  purchase text, colorways jsonb, unit public.quantity_unit default 'yard', unit_price bigint default 20000,
  payment public.purchase_payment default 'cash', fabric text default 'wolfis', purchased_on date default tests.today() - 1,
  cash text default 'a', supplier text default 'a', brand text default 'a', due_date date default tests.today() + 30
) returns text language sql
as $$
  select public.record_fabric_purchase(
    tests.id('purchase', purchase), tests.id('brand', brand), tests.id('supplier', supplier), tests.id('fabric', fabric),
    purchased_on, colorways, unit, unit_price, payment, tests.id('cash', cash), due_date, ' First note '
  )
$$;
create function tests.money() returns table (cash bigint, debt bigint) language sql security definer
as $$
  select
    (select coalesce(sum(amount), 0)::bigint from public.cash_movements),
    (select coalesce(sum(amount) filter (where voided_at is null), 0)::bigint from public.payables)
$$;
create function tests.age(purchase text, age interval) returns void language sql security definer
as $$ update public.purchases set created_at = created_at - age where id = tests.id('purchase', purchase) $$;
create function tests.codes(
  search text default '', only_supplier_ids uuid[] default '{}', only_payments public.purchase_payment[] default '{}',
  only_stock public.stock_level[] default '{}', only_statuses public.purchase_status[] default '{}',
  purchased_from date default null, purchased_until date default null, only_fabric_id uuid default null,
  sort public.purchase_sort default 'newest'
) returns text[] language sql
as $$
  select array(select right(code, 6) from public.list_fabric_lots(
    tests.id('brand', 'a'), search, only_supplier_ids, only_payments, only_stock, only_statuses,
    purchased_from, purchased_until, only_fabric_id, sort
  ))
$$;
create function tests.fabrics(
  search text default '', only_color_ids uuid[] default '{}', only_units public.fabric_unit[] default '{}',
  only_stock public.stock_level[] default '{}', only_statuses public.master_status[] default '{}',
  sort public.fabric_sort default 'code', only_supplier_ids uuid[] default '{}', only_type_ids uuid[] default '{}'
) returns text[] language sql
as $$
  select array(select name from public.list_fabrics(
    tests.id('brand', 'a'), search, only_type_ids, only_supplier_ids, only_color_ids, only_units, only_stock, only_statuses, sort
  ))
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select results_eq(
  $$ select * from public.preview_fabric_purchase('{91.44,10}', 'meter', 20000) $$,
  $$ values (110.94::numeric, 2218800::bigint) $$, 'meters are turned into yards before the price is worked out'
);
select results_eq(
  $$ select total_quantity from public.preview_fabric_purchase('{9144}', 'centimeter', 1) $$,
  $$ values (100.00::numeric) $$, 'and so are centimeters'
);
select matches(
  tests.buy('cash', jsonb_build_array(tests.received('w1', 10), tests.received('w2', 5.5))),
  '^BL-[0-9]{4}-0001$', 'the warehouse records a purchase and gets its number'
);
select results_eq(
  $$ select right(code, 6), quantity, fabric_colorway_id from public.fabric_lots order by code $$,
  $$ values ('0001-1', 10.00, tests.id('colorway', 'w1')), ('0001-2', 5.50, tests.id('colorway', 'w2')) $$,
  'each color becomes a lot with its own code'
);
select results_eq('select * from tests.money()', 'values (-310000::bigint, 0::bigint)', 'cash goes out at once');
select matches(
  tests.buy('credit', jsonb_build_array(tests.received('l1', 4)), 'panel', 50000, 'credit', 'lace', tests.today(), supplier => 'second'),
  '0002$', 'panels can be bought on credit'
);
select results_eq('select * from tests.money()', 'values (-310000::bigint, 200000::bigint)', 'which adds a debt and leaves the cash alone');
select throws_ok(
  $$ select tests.buy('cash', jsonb_build_array(tests.received('w1', 10))) $$, '23505', null, 'pressing save twice records one purchase'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('l1', 4)), fabric => 'lace') $$, 'FB003', null, 'a panel fabric is not counted in yards'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('w1', 4)), 'panel') $$, 'FB003', null, 'nor a yard fabric in panels'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('w1', 4)), purchased_on => tests.today() + 1) $$,
  'PC001', null, 'a purchase cannot be in the future'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('l1', 4))) $$, '23503', null, 'a color of another fabric is refused'
);
select throws_ok($$ select tests.buy('x', '[]') $$, '23514', null, 'a purchase needs a quantity');
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('w1', -4))) $$, '23514', null, 'that is more than nothing'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('w1', 4)), cash => 'b') $$, '23503', null, 'cash of another brand is refused'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('w1', 4)), supplier => 'b') $$, '23503', null, 'so is a supplier of another brand'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('b', 4)), fabric => 'b') $$, '42501', null, 'and a fabric of another brand'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('w1', 4)), payment => 'credit', due_date => tests.today() - 9) $$,
  '23514', null, 'a debt is not due before the purchase'
);
select results_eq('select * from tests.money()', 'values (-310000::bigint, 200000::bigint)', 'refused purchases leave no money behind');
select throws_ok(
  $$ update public.fabrics set unit = 'panel' where id = tests.id('fabric', 'wolfis') $$, 'FB001', null, 'a received fabric keeps its unit'
);
select throws_ok('select total_price from public.purchases', '42501', null, 'prices cannot be read straight from the table');
select throws_ok('select unit_price from public.fabric_lots', '42501', null, 'nor those of a lot');
select is_empty('select id from public.cash_movements', 'the warehouse does not see the cash');

select is(tests.codes(), '{0002-1,0001-1,0001-2}', 'the newest lots come first');
select is(tests.codes(sort => 'oldest'), '{0001-1,0001-2,0002-1}', 'or the oldest');
select is(tests.codes(sort => 'quantity'), '{0001-1,0001-2,0002-1}', 'or the largest');
select is(tests.codes(sort => 'price'), '{0001-1,0002-1,0001-2}', 'or the most expensive');
select is(tests.codes('mjf 256 / 2'), '{0001-2}', 'a full vendor code finds one color');
select is(tests.codes('second'), '{0002-1}', 'a supplier can be searched');
select is(tests.codes(only_supplier_ids => array[tests.id('supplier', 'a')]), '{0001-1,0001-2}', 'lots can be narrowed to a supplier');
select is(tests.codes(only_payments => '{credit}'), '{0002-1}', 'to a way of paying');
select is(tests.codes(purchased_from => tests.today()), '{0002-1}', 'to purchases since a day');
select is(tests.codes(purchased_until => tests.today() - 1), '{0001-1,0001-2}', 'or until a day');
select is(tests.codes(only_stock => '{used_up}'), '{}', 'to lots that are used up');
select is(tests.codes(only_fabric_id => tests.id('fabric', 'lace')), '{0002-1}', 'and to one fabric');
select results_eq(
  $$ select right(code, 6) from public.list_fabric_lots(tests.id('brand', 'a'), page_size => 1, after_id => (select id from public.fabric_lots where code like '%0001-1')) $$,
  $$ values ('0001-2') $$, 'the next page goes on after the last row'
);
select throws_ok(
  $$ select * from public.list_fabric_lots(tests.id('brand', 'b')) $$, '42501', null, 'lots of another brand stay hidden'
);

select is(tests.fabrics(), '{Lace,Wolfis}', 'fabrics are listed by code, or by name without one');
select is(tests.fabrics(sort => 'stock'), '{Wolfis,Lace}', 'the largest stock can come first');
select is(tests.fabrics(sort => 'last_purchase'), '{Lace,Wolfis}', 'or the last one received');
select is(tests.fabrics('wlf'), '{Wolfis}', 'fabrics can be searched by their short code');
select is(tests.fabrics(only_color_ids => array[tests.id('color', 'white')]), '{Wolfis}', 'narrowed to a color');
select is(tests.fabrics(only_units => '{panel}'), '{Lace}', 'or to a unit');
select results_eq(
  $$ select name, remaining from public.list_fabrics(tests.id('brand', 'a'), only_stock => '{in_stock}') $$,
  $$ values ('Lace', 4.00), ('Wolfis', 15.50) $$, 'and show what is left'
);
select results_eq(
  $$ select supplier_name, colors, last_price, unused_capital from public.list_fabrics(tests.id('brand', 'a'), 'wolfis') $$,
  $$ values ('House a', '[
    {"name": "1 Black", "remaining": 10.00, "lowest_price": 20000, "highest_price": 20000, "is_unpriced": false},
    {"name": "2 White", "remaining": 5.50, "lowest_price": 20000, "highest_price": 20000, "is_unpriced": false}
  ]'::jsonb, 20000::bigint, null::bigint) $$,
  'with the colors and their prices next to it, but no capital'
);
select results_eq(
  $$ select right(code, 6), price_per_unit from public.list_fabric_lots(tests.id('brand', 'a')) $$,
  $$ values ('0002-1', 50000::bigint), ('0001-1', 20000::bigint), ('0001-2', 20000::bigint) $$, 'lots show the price of one unit'
);
select results_eq(
  $$ select code, color_name, remaining from public.get_fabric_stock(tests.id('fabric', 'wolfis')) $$,
  $$ values ('1', 'Black', 10.00), ('2', 'White', 5.50) $$, 'what is left is known per color'
);
select results_eq(
  $$ select supplier_id, payment::text, unit_price from public.get_last_fabric_purchase(tests.id('brand', 'a'), tests.id('fabric', 'wolfis')) $$,
  $$ values (tests.id('supplier', 'a'), 'cash', 20000::bigint) $$, 'the last purchase fills in the next one'
);
select results_eq(
  $$ select total_price, can_void, own_void_until is not null, note, lines -> 1 ->> 'total_price' from public.get_purchase(tests.id('purchase', 'cash')) $$,
  $$ values (310000::bigint, true, true, 'First note', '110000') $$, 'whoever recorded a purchase sees its price and can take it back'
);
select is_empty($$ select * from public.get_fabric_capital(tests.id('brand', 'a')) $$, 'but not the capital in total');

select tests.sign_in_as('cashier_b');
select results_eq(
  $$ select total_price, can_void, lines -> 0 ->> 'unit_price' from public.get_purchase(tests.id('purchase', 'cash')) $$,
  $$ values (null::bigint, false, null::text) $$, 'a colleague sees no price'
);
select is(tests.codes(sort => 'price'), '{0001-1,0001-2,0002-1}', 'and cannot find it out by sorting');
select is_empty(
  $$ select id from public.list_fabric_lots(tests.id('brand', 'a')) where price_per_unit is not null $$, 'nor from the price of one unit'
);
select is_empty(
  $$ select id from public.list_fabrics(tests.id('brand', 'a')) where coalesce(last_price, unused_capital) is not null $$,
  'nor from the list of fabrics'
);
select is(
  (select unit_price from public.get_last_fabric_purchase(tests.id('brand', 'a'), tests.id('fabric', 'wolfis'))), null,
  'nor from the next purchase'
);
select results_eq(
  $$ select hidden_columns from public.list_record_history('purchases', tests.id('purchase', 'cash')) where source_table = 'purchases' $$,
  $$ values ('{total_price}'::text[]) $$, 'nor from its history'
);
select throws_ok(
  $$ select public.void_purchase(tests.id('purchase', 'cash'), 'Mine') $$, '42501', null, 'a colleague needs the permission to void it'
);

select is_empty(
  $$ select from public.list_fabrics(tests.id('brand', 'a')), jsonb_array_elements(colors) as color
     where color ->> 'lowest_price' is not null or (color ->> 'is_unpriced')::boolean $$,
  'nor from the colors of a fabric, not even which one has no price'
);

select tests.sign_in_as('finance_a_b');
select results_eq(
  $$ select color ->> 'lowest_price', (color ->> 'is_unpriced')::boolean
     from public.list_fabrics(tests.id('brand', 'b')), jsonb_array_elements(colors) as color $$,
  $$ values (null::text, true) $$, 'finance sees that a fabric nobody bought yet has no price'
);
select is(
  (select total_price from public.get_purchase(tests.id('purchase', 'credit'))), 200000::bigint, 'finance sees every price'
);
select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select * from public.get_purchase(tests.id('purchase', 'cash')) $$, '42501', null, 'a cashier opens no purchase'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.received('w1', 4))) $$, '42501', null, 'and records none'
);

select tests.sign_in_as('no_role');
select throws_ok(
  $$ select public.void_purchase(tests.id('purchase', 'cash'), '  ') $$, 'PC003', null, 'voiding needs a reason'
);
select tests.age('credit', '16 minutes');
select throws_ok(
  $$ select public.void_purchase(tests.id('purchase', 'credit'), 'Late') $$, '42501', null, 'after fifteen minutes it takes the permission'
);
select public.void_purchase(tests.id('purchase', 'cash'), 'Wrong fabric');
select results_eq('select * from tests.money()', 'values (0::bigint, 200000::bigint)', 'voiding brings the cash back');
select throws_ok(
  $$ select public.void_purchase(tests.id('purchase', 'cash'), 'Again') $$, 'PC002', null, 'a purchase is voided once'
);
select is(tests.codes(), '{0002-1}', 'its lots leave the list');
select is(tests.codes(only_statuses => '{voided}'), '{0001-1,0001-2}', 'unless they are asked for');
select results_eq(
  $$ select action::text, reason from public.list_record_history('purchases', tests.id('purchase', 'cash')) limit 1 $$,
  $$ values ('void', 'Wrong fabric') $$, 'the reason is part of the history'
);

select tests.sign_in_as('owner');
select results_eq(
  $$ select * from public.get_fabric_capital(tests.id('brand', 'a')) $$,
  $$ values (200000::bigint, 0::bigint, 200000::bigint, 0) $$, 'the owner sees the capital, without voided purchases'
);
select results_eq(
  $$ select name, last_price, unused_capital from public.list_fabrics(tests.id('brand', 'a')) $$,
  $$ values ('Lace', 50000::bigint, 200000::bigint), ('Wolfis', null::bigint, 0::bigint) $$, 'per fabric too, and a voided price is forgotten'
);
select results_eq(
  $$ select name, remaining from public.list_fabrics(tests.id('brand', 'a'), sort => 'stock') $$,
  $$ values ('Lace', 4.00), ('Wolfis', 0::numeric) $$, 'in the chosen order'
);
select public.void_purchase(tests.id('purchase', 'credit'), 'Sent back');
select results_eq('select * from tests.money()', 'values (0::bigint, 0::bigint)', 'an owner can void any purchase, and its debt goes with it');

select * from finish();
rollback;
