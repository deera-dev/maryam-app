begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/reports.psql
select plan(60);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'opening_material', 'SA');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'admin_b'), tests.id('brand', 'a'), 'fabric_warehouse');
insert into public.supply_types (id, brand_id, name) values (tests.id('type', 'thread'), tests.id('brand', 'a'), 'Thread');
insert into public.supplies (id, brand_id, supply_type_id, name, unit) values
  (tests.id('supply', 'white'), tests.id('brand', 'a'), tests.id('type', 'thread'), 'White thread', 'roll');

create function tests.counted(colorway text, quantity numeric, unit_price bigint default null, unit text default 'yard', fabric text default 'wolfis')
returns jsonb language sql
as $$
  select jsonb_build_object(
    'fabric_id', tests.id('fabric', fabric), 'colorway_id', tests.id('colorway', colorway), 'quantity', quantity,
    'unit_price', unit_price, 'unit', unit
  )
$$;
create function tests.open_fabrics(
  opening text, lines jsonb, new_fabrics jsonb default '[]', counted_on date default tests.today(), brand text default 'a'
) returns text language sql
as $$
  select public.record_opening_fabrics(tests.id('opening', opening), tests.id('brand', brand), counted_on, lines, new_fabrics, ' Counted ')
$$;
create function tests.open_supplies(opening text, lines jsonb, new_supplies jsonb default '[]') returns text language sql
as $$
  select public.record_opening_supplies(tests.id('opening', opening), tests.id('brand', 'a'), tests.today(), lines, new_supplies)
$$;
create function tests.kept(supply text, quantity numeric, unit_price bigint default null) returns jsonb language sql
as $$ select jsonb_build_object('supply_id', tests.id('supply', supply), 'quantity', quantity, 'unit_price', unit_price) $$;
create function tests.lots(opening text) returns text[] language sql security definer
as $$
  select array(
    select concat_ws(' ', right(lots.code, 6), fabrics.name, colors.name, lots.quantity, coalesce(lots.unit_price::text, '-'), coalesce(lots.total_price::text, '-'))
    from public.fabric_lots as lots
    join public.fabrics on fabrics.id = lots.fabric_id
    join public.fabric_colorways as colorways on colorways.id = lots.fabric_colorway_id
    join public.colors on colors.id = colorways.color_id
    where lots.purchase_id = tests.id('opening', opening)
    order by lots.code
  )
$$;
create function tests.supply_lots(opening text) returns text[] language sql security definer
as $$
  select array(
    select concat_ws(' ', supplies.name, lots.quantity, coalesce(lots.total_price::text, '-'))
    from public.supply_lots as lots join public.supplies on supplies.id = lots.supply_id
    where lots.purchase_id = tests.id('opening', opening) order by supplies.name, lots.quantity
  )
$$;
create function tests.lot_of(opening text, colorway text) returns uuid language sql security definer
as $$
  select lots.id from public.fabric_lots as lots
  where lots.purchase_id = tests.id('opening', opening) and lots.fabric_colorway_id = tests.id('colorway', colorway)
$$;
create function tests.price(opening text, lot_id uuid, unit_price bigint) returns void language sql
as $$
  select public.save_opening_prices(
    tests.id('opening', opening), jsonb_build_array(jsonb_build_object('lot_id', lot_id, 'unit_price', unit_price))
  )
$$;
create function tests.money_moved() returns bigint language sql security definer
as $$ select (select count(*) from public.cash_movements) + (select count(*) from public.payables) $$;
create function tests.total(opening text) returns bigint language sql security definer
as $$ select total_price from public.purchases where id = tests.id('opening', opening) $$;
create function tests.age() returns void language sql security definer
as $$ update public.purchases set created_at = now() - interval '1 hour' where payment = 'opening' $$;
create function tests.openings(kind text, search text default '', only_unpriced boolean default false) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', right(listed.document_number, 4), listed.names, listed.lines, listed.unpriced, coalesce(listed.total_price::text, '-'))
    from public.list_opening_materials(tests.id('brand', 'a'), kind::public.purchase_kind, search, only_unpriced => only_unpriced) as listed
    order by listed.document_number
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_b');
select matches(
  tests.open_fabrics('first', jsonb_build_array(
    tests.counted('black', 91.44, 21000, 'meter'), tests.counted('black', 5, 25000), tests.counted('white', 30),
    tests.counted('lace', 3, 40000, 'panel', 'lace')
  )),
  '^SA-[0-9]{4}-0001$', 'the warehouse records many fabrics under one number'
);
select is(
  tests.lots('first'),
  '{0001-1 Wolfis Black 100.00 21000 2100000,0001-2 Wolfis Black 5.00 25000 125000,0001-3 Wolfis White 30.00 - -,0001-4 Lace White 3.00 40000 120000}',
  'meters become yards, one color may have two prices, and an unknown price stays unknown'
);
select results_eq(
  $$ select color_name, lowest_price, highest_price, is_unpriced from public.get_fabric_stock(tests.id('fabric', 'wolfis')) $$,
  $$ values ('Black', 21000::bigint, 25000::bigint, false), ('White', null::bigint, null::bigint, true) $$,
  'a color shows the lowest and highest price of what is left, and what still lacks one'
);
select is(tests.total('first'), 2345000::bigint, 'the total adds up what has a price');
select is(tests.money_moved(), 0::bigint, 'no money leaves and nothing is owed');
select results_eq(
  $$ select supplier_name, payment::text, can_void, can_price, note from public.get_purchase(tests.id('opening', 'first')) $$,
  $$ values (null::text, 'opening', true, true, 'Counted') $$, 'it is told apart from a purchase'
);
select results_eq(
  $$ select line ->> 'code', (line ->> 'is_unpriced')::boolean from public.get_purchase(tests.id('opening', 'first')), jsonb_array_elements(lines) as line
     where line ->> 'detail' = '2 White' $$,
  $$ select max(code), true from public.fabric_lots where id = tests.lot_of('first', 'white') $$, 'a line says that its price is missing'
);

select is(
  tests.lots('added'), '{}', 'nothing is there yet'
);
select tests.open_fabrics('added', jsonb_build_array(jsonb_build_object(
  'fabric_id', tests.id('fabric', 'new'), 'quantity', 4, 'unit', 'yard', 'color_code', '7', 'color_name', 'Sage'
)), jsonb_build_array(jsonb_build_object(
  'id', tests.id('fabric', 'new'), 'fabric_type_id', tests.id('type', 'a'), 'name', ' Crepe ', 'short_code', 'crp', 'unit', 'yard'
)));
select is(tests.lots('added'), '{0002-1 Crepe Sage 4.00 - -}', 'a new fabric and color are made on the way');
select results_eq(
  $$ select suppliers.name from public.fabrics join public.suppliers on suppliers.id = fabrics.supplier_id where fabrics.id = tests.id('fabric', 'new') $$,
  $$ values ('Belum dicatat') $$, 'an unknown supplier is said to be unknown'
);
select tests.open_fabrics('second', jsonb_build_array(jsonb_build_object(
  'fabric_id', tests.id('fabric', 'satin'), 'quantity', 4, 'unit', 'yard', 'unit_price', 1000, 'color_name', 'Sage'
)), jsonb_build_array(jsonb_build_object(
  'id', tests.id('fabric', 'satin'), 'supplier_id', tests.id('supplier', 'a'), 'fabric_type_id', tests.id('type', 'a'),
  'name', 'Satin', 'short_code', 'STN', 'unit', 'yard'
)));
select results_eq(
  $$ select supplier_id from public.fabrics where id = tests.id('fabric', 'satin') $$, $$ values (tests.id('supplier', 'a')) $$,
  'a known one is kept'
);
select is(tests.total('added'), null, 'without any price there is no total');

select throws_ok($$ select tests.open_fabrics('late', jsonb_build_array(tests.counted('black', 1)), counted_on => tests.today() + 1) $$, 'PC005', null, 'not counted in the future');
select throws_ok($$ select tests.open_fabrics('none', '[]') $$, 'PC006', null, 'not without a line');
select throws_ok($$ select tests.open_fabrics('unit', jsonb_build_array(tests.counted('lace', 1, 1, 'yard', 'lace'))) $$, 'FB003', null, 'a panel is no yard');
select throws_ok($$ select tests.open_fabrics('other', jsonb_build_array(tests.counted('b', 1, 1, 'yard', 'b'))) $$, '42501', null, 'not the fabric of another brand');
select throws_ok($$ select tests.open_supplies('thread', jsonb_build_array(tests.kept('white', 1))) $$, '42501', null, 'the warehouse keeps no supplies');
select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.open_fabrics('cashier', jsonb_build_array(tests.counted('black', 1))) $$, '42501', null, 'a cashier opens nothing');
select throws_ok($$ select tests.openings('fabric') $$, '42501', null, 'nor reads it');
select tests.sign_in_as('no_role');
select throws_ok($$ select tests.open_fabrics('cutting', jsonb_build_array(tests.counted('black', 1))) $$, '42501', null, 'cutting staff do not enter it');
select is(tests.openings('fabric', 'lace'), '{0001 Lace\, MJF 256 Wolfis 4 1 -}', 'but see it, without the money');
select throws_ok($$ select tests.price('first', tests.lot_of('first', 'white'), 1) $$, '42501', null, 'and set no prices');
select results_eq(
  $$ select distinct lowest_price, highest_price, is_unpriced from public.get_fabric_stock(tests.id('fabric', 'wolfis')) $$,
  $$ values (null::bigint, null::bigint, false) $$, 'nor read them per color'
);
select is_empty(
  $$ select from public.list_fabrics(tests.id('brand', 'a')), jsonb_array_elements(colors) as color
     where color ->> 'lowest_price' is not null or (color ->> 'is_unpriced')::boolean $$, 'or in the list of fabrics'
);

select tests.sign_in_as('admin_a');
select matches(
  tests.open_supplies('thread', jsonb_build_array(
    tests.kept('white', 10, 12000), tests.kept('white', 2, 12000), tests.kept('white', 3), tests.kept('button', 1.5, 1001)
  ), jsonb_build_array(jsonb_build_object(
    'id', tests.id('supply', 'button'), 'supply_type_id', tests.id('type', 'thread'), 'name', 'Button', 'unit', 'dozen'
  ))),
  '^SA-[0-9]{4}-0004$', 'supplies share the numbering'
);
select is(
  tests.supply_lots('thread'), '{Button 1.50 1502,White thread 3.00 -,White thread 12.00 144000}',
  'equal prices are added up, the unknown one stays apart'
);
select is(tests.openings('supply'), '{0004 Button\, White thread 3 1 145502}', 'supplies have their own list');
select is(tests.openings('fabric', only_unpriced => true), '{0001 Lace\, MJF 256 Wolfis 4 1 -,0002 Crepe 1 1 -}', 'what has no price yet can be asked for');
select is(
  (select count(*) from public.list_supply_purchases(tests.id('brand', 'a'))), 0::bigint, 'the purchases do not hold it'
);
select results_eq(
  $$ select supplier_name, payment::text, quantity, is_unpriced from public.list_supply_purchases(tests.id('brand', 'a'), only_supply_id => tests.id('supply', 'white'), sort => 'quantity') $$,
  $$ values (null::text, 'opening', 12.00, false), (null, 'opening', 3.00, true) $$, 'the page of a supply does'
);
select is((select last_purchased_on from public.list_supplies(tests.id('brand', 'a'), 'white')), null, 'it was not bought that day');
select results_eq(
  $$ select supplier_name, remaining, is_unpriced from public.list_fabric_lots(tests.id('brand', 'a'), only_payments => '{opening}', only_unpriced => true, only_supplier_ids => array[tests.id('supplier', 'a')]) $$,
  $$ values ('House a', 30.00, true) $$, 'a lot goes by the supplier of its fabric'
);
select is_empty($$ select * from public.get_last_supply_purchase(tests.id('brand', 'a'), tests.id('supply', 'white')) $$, 'the next purchase is not filled in from it');

select tests.sign_in_as('no_role');
select tests.cut('one', jsonb_build_array(tests.uses('white', 15)), jsonb_build_array(tests.pieces('white', 10)));
select is(tests.left_over('white'), '{0.00}', 'older cloth goes first');
select results_eq(
  $$ select (usage ->> 'quantity')::numeric, (usage ->> 'is_unpriced')::boolean, usage ->> 'unit_price' from public.get_product_model(tests.id('model', 'one')), jsonb_array_elements(usages) as usage order by 1 desc $$,
  $$ values (12.00, false, null), (3.00, true, null) $$, 'the cut shows which cloth has no price, but never the price'
);
select tests.sign_in_as('owner');
select results_eq(
  $$ select fabric_cost, unit_cost, unpriced from public.get_product_costs(tests.id('model', 'one')) $$,
  $$ values (240000::bigint, null::bigint, 1) $$, 'the cost per piece is not guessed'
);
select results_eq(
  $$ select unit_cost, unpriced from public.list_product_costs(tests.id('brand', 'a')) $$, $$ values (null::bigint, 1) $$, 'the list says so too'
);
select is(tests.report('materials', 'fabric', '{quantity,cost,unpriced}'), '{Wolfis yard 15.00 240000 1}', 'and the report');
select is(
  (select unpriced from public.get_fabric_capital(tests.id('brand', 'a'))), 2, 'the money held in cloth counts what it leaves out'
);
select throws_ok($$ select tests.price('first', tests.lot_of('first', 'white'), 0) $$, 'PC007', null, 'a price is above zero');
select throws_ok($$ select tests.price('added', tests.lot_of('first', 'white'), 1) $$, '42501', null, 'a lot stays with its own record');
select throws_ok($$ select public.void_purchase(tests.id('opening', 'first'), 'Wrong') $$, 'PC004', null, 'used cloth is not voided');

select tests.age();
select tests.sign_in_as('admin_b');
select tests.price('first', tests.lot_of('first', 'white'), 20000);
select is((tests.lots('first'))[3], '0001-3 Wolfis White 30.00 20000 600000', 'the warehouse fills in the price later');
select is(tests.total('first'), 2945000::bigint, 'and the total follows');
select throws_ok($$ select tests.price('first', tests.lot_of('first', 'white'), 21000) $$, '42501', null, 'a known price needs the permission to void');
select throws_ok($$ select public.void_purchase(tests.id('opening', 'added'), 'Wrong') $$, '42501', null, 'so does voiding after a while');
select tests.sign_in_as('owner');
select results_eq(
  $$ select fabric_cost, unit_cost, unpriced from public.get_product_costs(tests.id('model', 'one')) $$,
  $$ values (300000::bigint, 30000::bigint, 0) $$, 'the cost of the finished cut is whole again'
);
select tests.price('first', tests.lot_of('first', 'white'), 21000);
select is(tests.total('first'), 2975000::bigint, 'the owner corrects a price');
select isnt_empty(
  $$ select from public.audit_log where table_name = 'fabric_lots' and record_id = tests.lot_of('first', 'white') and after_data ->> 'unit_price' = '21000' $$,
  'and the history keeps it'
);
select is(tests.money_moved(), 0::bigint, 'still no money has moved');

select public.void_purchase(tests.id('opening', 'added'), 'Counted twice');
select is(
  (select max(value -> 'first_data' ->> 'payment')
   from public.list_history(tests.id('brand', 'a'), only_actions => '{void}'), jsonb_array_elements(entries)
   where value ->> 'source_table' = 'purchases' and value ->> 'action' = 'void'),
  'opening', 'the whole history still knows it as opening stock'
);
select is(tests.openings('fabric', 'crepe'), '{}', 'a voided one leaves the list');
select is((select sum(remaining) from public.get_fabric_stock(tests.id('fabric', 'new'))), 0::numeric, 'and the stock');
select throws_ok($$ select tests.price('added', tests.lot_of('added', 'white'), 1) $$, 'PC002', null, 'it takes no more prices');
select throws_ok($$ select tests.price('old', tests.id('lot', 'white'), 1) $$, '42501', null, 'the price of a purchase is not touched');
select is(
  array(select concat_ws(' ', kind, title, state) from public.search_everything(tests.id('brand', 'a'), 'SA-') where code like 'SA-%' order by code),
  '{fabric_opening Lace\, MJF 256 Wolfis in_use,fabric_opening Crepe voided,fabric_opening Satin in_use,supply_opening Button\, White thread in_use}',
  'the search finds them'
);

select tests.sign_in_as('admin_a');
select lives_ok(
  $$ select public.record_supply_usages(tests.id('brand', 'a'), tests.id('model', 'one'), tests.today(), jsonb_build_array(jsonb_build_object('id', tests.id('usage', 'one'), 'supply_id', tests.id('supply', 'white'), 'quantity', 15))) $$, 'supplies are used'
);
select tests.sign_in_as('owner');
select results_eq(
  $$ select supply_cost, unit_cost, unpriced from public.get_product_costs(tests.id('model', 'one')) $$,
  $$ values (144000::bigint, null::bigint, 1) $$, 'a supply without a price holds the cost open as well'
);
select results_eq(
  $$ select total_cost from public.list_supply_usages(tests.id('brand', 'a')) $$, $$ values (null::bigint) $$, 'the usage has no whole cost'
);
select tests.sign_in_as('admin_c');
select throws_ok($$ select public.save_opening_prices(tests.id('opening', 'thread'), '[]') $$, '42501', null, 'another company changes nothing');

select * from finish();
rollback;
