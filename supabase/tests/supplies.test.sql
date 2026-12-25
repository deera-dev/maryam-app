begin;
\ir fixtures/two_brands.psql
select plan(52);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'purchase', 'BL'), (tests.id('brand', 'b'), 'purchase', 'BL');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'fabric_warehouse'),
  (tests.id('company', 'main'), tests.id('staff', 'admin_b'), tests.id('brand', 'a'), 'admin');
insert into public.suppliers (id, brand_id, name) values
  (tests.id('supplier', 'a'), tests.id('brand', 'a'), 'Thread shop'),
  (tests.id('supplier', 'second'), tests.id('brand', 'a'), 'Needle shop'),
  (tests.id('supplier', 'b'), tests.id('brand', 'b'), 'Shop b');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'a'), tests.id('brand', 'a'), 'Bank a', 'bank_account'),
  (tests.id('cash', 'b'), tests.id('brand', 'b'), 'Bank b', 'bank_account');
insert into public.supply_types (id, brand_id, name) values
  (tests.id('type', 'thread'), tests.id('brand', 'a'), 'Thread'),
  (tests.id('type', 'needle'), tests.id('brand', 'a'), 'Needle'),
  (tests.id('type', 'b'), tests.id('brand', 'b'), 'Thread');
insert into public.supplies (id, brand_id, supply_type_id, name, unit) values
  (tests.id('supply', 'b'), tests.id('brand', 'b'), tests.id('type', 'b'), 'Thread b', 'roll');

create function tests.today() returns date language sql
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function tests.save(
  supply text, name text, type text default 'thread', code text default null, unit public.supply_unit default 'roll',
  minimum numeric default null, brand text default 'a'
) returns void language sql
as $$
  select public.save_supply(tests.id('supply', supply), tests.id('brand', brand), tests.id('type', type), code, name, unit, minimum)
$$;
create function tests.buy(
  purchase text, supply text, quantity numeric, total_price bigint, payment public.purchase_payment default 'cash',
  supplier text default 'a', cash text default 'a', brand text default 'a', purchased_on date default tests.today()
) returns text language sql
as $$
  select public.record_supply_purchase(
    tests.id('purchase', purchase), tests.id('brand', brand), tests.id('supplier', supplier), tests.id('supply', supply),
    purchased_on, quantity, total_price, payment, tests.id('cash', cash), tests.today() + 30
  )
$$;
create function tests.money() returns table (cash bigint, debt bigint) language sql security definer
as $$
  select
    (select coalesce(sum(amount), 0)::bigint from public.cash_movements),
    (select coalesce(sum(amount) filter (where voided_at is null), 0)::bigint from public.payables)
$$;
create function tests.supplies(
  search text default '', only_type_ids uuid[] default '{}', only_levels public.supply_level[] default '{}',
  only_statuses public.master_status[] default '{}', sort public.supply_sort default 'name'
) returns text[] language sql
as $$
  select array(select name from public.list_supplies(
    tests.id('brand', 'a'), search, only_type_ids, only_levels, only_statuses, sort
  ))
$$;
create function tests.bought(
  search text default '', only_supplier_ids uuid[] default '{}', only_payments public.purchase_payment[] default '{}',
  only_statuses public.purchase_status[] default '{}', purchased_from date default null, purchased_until date default null,
  only_supply_id uuid default null, sort public.purchase_sort default 'newest'
) returns text[] language sql
as $$
  select array(select right(document_number, 4) from public.list_supply_purchases(
    tests.id('brand', 'a'), search, only_supplier_ids, only_payments, only_statuses,
    purchased_from, purchased_until, only_supply_id, sort
  ))
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select lives_ok($$ select tests.save('thread', ' White thread ', code => ' BNG ', minimum => 20) $$, 'an admin adds a supply');
select lives_ok($$ select tests.save('needle', 'Needle 90', 'needle', unit => 'box') $$, 'code and minimum are optional');
select lives_ok($$ select tests.save('label', 'Label', 'needle', unit => 'piece') $$, 'a third one');
select results_eq(
  $$ select name, code, minimum_quantity from public.supplies where id = tests.id('supply', 'thread') $$,
  $$ values ('White thread', 'BNG', 20.00) $$, 'spaces around the texts are dropped'
);
select throws_ok($$ select tests.save('x', 'white THREAD') $$, '23505', null, 'a name is used once');
select throws_ok($$ select tests.save('x', 'Other', code => 'bng') $$, '23505', null, 'and so is a code');
select throws_ok($$ select tests.save('x', 'Other', 'b') $$, '23503', null, 'a type of another brand is refused');
select throws_ok($$ select tests.save('x', 'Other', minimum => 0) $$, '23514', null, 'a minimum is more than nothing');
select throws_ok($$ select tests.save('x', 'Other', 'b', brand => 'b') $$, '42501', null, 'another brand is closed');

select matches(tests.buy('thread', 'thread', 120, 1440000), '^BL-[0-9]{4}-0001$', 'a purchase gets the next purchase number');
select results_eq('select * from tests.money()', 'values (-1440000::bigint, 0::bigint)', 'cash goes out at once');
select matches(tests.buy('needle', 'needle', 2, 50000, 'credit', 'second', purchased_on => tests.today() - 3), '0002$', 'supplies can be bought on credit');
select results_eq('select * from tests.money()', 'values (-1440000::bigint, 50000::bigint)', 'which adds a debt');
select throws_ok($$ select tests.buy('thread', 'thread', 120, 1440000) $$, '23505', null, 'pressing save twice records one purchase');
select throws_ok($$ select tests.buy('x', 'thread', 0, 1000) $$, '23514', null, 'a purchase needs a quantity');
select throws_ok($$ select tests.buy('x', 'thread', 1, 0) $$, '23514', null, 'and a price');
select throws_ok($$ select tests.buy('x', 'b', 1, 1000) $$, '42501', null, 'a supply of another brand is refused');
select throws_ok($$ select tests.buy('x', 'thread', 1, 1000, supplier => 'b') $$, '23503', null, 'so is its supplier');
select throws_ok($$ select tests.buy('x', 'thread', 1, 1000, purchased_on => tests.today() + 1) $$, 'PC001', null, 'and a day in the future');
select throws_ok(
  $$ update public.supplies set unit = 'piece' where id = tests.id('supply', 'thread') $$, 'SP001', null, 'a bought supply keeps its unit'
);
select lives_ok($$ select tests.save('label', 'Label', 'needle', unit => 'pack') $$, 'one that was never bought may change it');
select throws_ok('select total_price from public.supply_lots', '42501', null, 'prices cannot be read straight from the table');

select results_eq(
  $$ select name, remaining, level::text from public.list_supplies(tests.id('brand', 'a')) $$,
  $$ values ('Label', 0::numeric, 'used_up'), ('Needle 90', 2.00, 'enough'), ('White thread', 120.00, 'enough') $$, 'supplies show what is left'
);
select tests.save('thread', 'White thread', code => 'BNG', minimum => 120);
select is(tests.supplies(only_levels => '{low}'), '{"White thread"}', 'a supply at its minimum is running low');
select results_eq(
  $$ select minimum_quantity, last_price, last_purchased_on from public.list_supplies(tests.id('brand', 'a'), 'white') $$,
  $$ values (120.00, 12000::bigint, tests.today()) $$, 'next to its minimum and its last price'
);
select results_eq(
  $$ select price_per_unit from public.list_supply_purchases(tests.id('brand', 'a')) $$,
  'values (12000::bigint), (25000::bigint)', 'purchases show the price of one unit'
);
select results_eq(
  $$ select remaining, level::text from public.get_supply_stock(tests.id('supply', 'thread')) $$,
  $$ values (120.00, 'low') $$, 'which its own page shows too'
);
select is(tests.supplies(sort => 'least_stock'), '{Label,"Needle 90","White thread"}', 'the least stock can come first');
select is(tests.supplies('bng'), '{"White thread"}', 'supplies can be searched by code');
select is(tests.supplies(only_type_ids => array[tests.id('type', 'needle')]), '{Label,"Needle 90"}', 'or narrowed to a type');
select public.set_supply_archived(tests.id('supply', 'label'), true);
select is(tests.supplies(only_statuses => '{archived}'), '{Label}', 'an archived supply leaves the list');
select results_eq(
  $$ select name from public.list_supplies(tests.id('brand', 'a'), page_size => 1, after_id => tests.id('supply', 'needle')) $$,
  $$ values ('White thread') $$, 'the next page goes on after the last row'
);

select is(tests.bought(), '{0001,0002}', 'the newest purchases come first');
select is(tests.bought(sort => 'oldest'), '{0002,0001}', 'or the oldest');
select is(tests.bought(sort => 'price'), '{0001,0002}', 'or the most expensive');
select is(tests.bought('needle shop'), '{0002}', 'a supplier can be searched');
select is(tests.bought(only_payments => '{credit}', purchased_until => tests.today() - 1), '{0002}', 'purchases can be narrowed');
select is(tests.bought(only_supply_id => tests.id('supply', 'thread')), '{0001}', 'to one supply too');
select results_eq(
  $$ select total_price, lines -> 0 ->> 'name', lines -> 0 ->> 'unit_price' from public.get_purchase(tests.id('purchase', 'thread')) $$,
  $$ values (1440000::bigint, 'White thread', '12000') $$, 'a purchase shows the price of one unit'
);
select results_eq(
  $$ select supplier_id, payment::text from public.get_last_supply_purchase(tests.id('brand', 'a'), tests.id('supply', 'needle')) $$,
  $$ values (tests.id('supplier', 'second'), 'credit') $$, 'the last purchase fills in the next one'
);

select tests.sign_in_as('admin_b');
select results_eq(
  $$ select total_price from public.list_supply_purchases(tests.id('brand', 'a')) $$,
  'values (null::bigint), (null::bigint)', 'another admin sees no price'
);
select is_empty(
  $$ select id from public.list_supply_purchases(tests.id('brand', 'a')) where price_per_unit is not null $$, 'nor the price of one unit'
);
select is_empty(
  $$ select id from public.list_supplies(tests.id('brand', 'a')) where last_price is not null $$, 'nor the last price of a supply'
);
select tests.sign_in_as('finance_a_b');
select is((select total_price from public.get_purchase(tests.id('purchase', 'needle'))), 50000::bigint, 'finance sees every price');
select throws_ok($$ select tests.save('x', 'Other') $$, '42501', null, 'but adds no supplies');
select throws_ok($$ select tests.buy('x', 'thread', 1, 1000) $$, '42501', null, 'and buys none');
select tests.sign_in_as('no_role');
select is(tests.supplies(), '{}', 'the fabric warehouse sees no supplies');
select throws_ok($$ select tests.bought() $$, '42501', null, 'nor their purchases');
select throws_ok($$ select * from public.get_purchase(tests.id('purchase', 'thread')) $$, '42501', null, 'not even one of them');

select tests.sign_in_as('admin_a');
select public.void_purchase(tests.id('purchase', 'thread'), 'Wrong shop');
select results_eq('select * from tests.money()', 'values (0::bigint, 50000::bigint)', 'voiding brings the cash back');
select is(tests.supplies(only_levels => '{used_up}'), '{"White thread"}', 'and takes the supplies out of the stock');
select is(tests.bought(only_statuses => '{voided}'), '{0001}', 'the voided purchase can still be found');

select * from finish();
rollback;
