begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(42);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'opening_material', 'SA'), (tests.id('brand', 'a'), 'opening_payable', 'UL'),
  (tests.id('brand', 'a'), 'payable_payment', 'BT');
insert into public.suppliers (id, brand_id, name) values
  (tests.id('supplier', 'second'), tests.id('brand', 'a'), 'Second house');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'a'), tests.id('brand', 'a'), 'Bank a', 'bank_account');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'admin_b'), tests.id('brand', 'a'), 'fabric_warehouse');
insert into public.supply_types (id, brand_id, name) values (tests.id('type', 'thread'), tests.id('brand', 'a'), 'Thread');
insert into public.supplies (id, brand_id, supply_type_id, name, unit) values
  (tests.id('supply', 'white'), tests.id('brand', 'a'), tests.id('type', 'thread'), 'White thread', 'roll'),
  (tests.id('supply', 'black'), tests.id('brand', 'a'), tests.id('type', 'thread'), 'Black thread', 'roll');

create function tests.bought(colorway text, quantity numeric) returns jsonb language sql
as $$ select jsonb_build_object('colorway_id', tests.id('colorway', colorway), 'quantity', quantity) $$;
create function tests.buy(purchase text, payment public.purchase_payment) returns text language sql
as $$
  select public.record_fabric_purchase(
    tests.id('purchase', purchase), tests.id('brand', 'a'), tests.id('supplier', 'a'), tests.id('fabric', 'wolfis'),
    tests.today() - 1, jsonb_build_array(tests.bought('black', 10), tests.bought('white', 5)), 'yard', 20000, payment,
    tests.id('cash', 'a'), tests.today() + 30, 'First note'
  )
$$;
create function tests.lot_of(purchase text, item text) returns uuid language sql security definer
as $$
  select lots.id from (
    select fabric_lots.id, fabric_lots.purchase_id, fabric_lots.fabric_colorway_id as item_id from public.fabric_lots
    union all
    select supply_lots.id, supply_lots.purchase_id, supply_lots.supply_id from public.supply_lots
  ) as lots
  where lots.purchase_id = tests.id('purchase', purchase)
    and lots.item_id in (tests.id('colorway', item), tests.id('supply', item))
$$;
create function tests.line(purchase text, item text, quantity numeric, unit_price bigint default null, total_price bigint default null)
returns jsonb language sql
as $$
  select jsonb_build_object(
    'lot_id', tests.lot_of(purchase, item), 'quantity', quantity, 'unit_price', unit_price, 'total_price', total_price
  )
$$;
create function tests.correct(
  purchase text, lines jsonb, reason text default 'Typed wrong', supplier text default 'a', due_date date default null
) returns void language sql
as $$
  select public.correct_purchase(
    tests.id('purchase', purchase), lines, reason, tests.id('supplier', supplier), due_date, ' Second note '
  )
$$;
create function tests.kept(purchase text) returns text language sql security definer
as $$
  select concat_ws(' ', (select total_price from public.purchases where id = tests.id('purchase', purchase)), '=', (
    select string_agg(concat_ws('x', quantity, unit_price), ' ' order by code)
    from public.fabric_lots where purchase_id = tests.id('purchase', purchase)
  ))
$$;
create function tests.cash(purchase text) returns text language sql security definer
as $$
  select string_agg(movements.amount::text || ' ' || categories.source_key, ', ' order by movements.created_at)
  from public.cash_movements as movements
  join public.cash_categories as categories on categories.id = movements.cash_category_id
  where movements.source_id = tests.id('purchase', purchase)
$$;
create function tests.debt(purchase text) returns text language sql security definer
as $$
  select concat_ws(' ', suppliers.name, debts.amount, debts.paid, debts.due_date - tests.today())
  from private.payable_balances as debts join public.suppliers on suppliers.id = debts.supplier_id
  where debts.source_id = tests.id('purchase', purchase)
$$;
create function tests.pay(debt_id uuid, amount bigint) returns uuid language sql
as $$
  select public.record_payable_payment(
    tests.id('brand', 'a'), tests.id('supplier', 'second'), tests.id('cash', 'a'), tests.today(),
    jsonb_build_array(jsonb_build_object('payable_id', debt_id, 'amount', amount))
  )
$$;
create function tests.debt_of(purchase text) returns uuid language sql security definer
as $$ select id from public.payables where source_id = tests.id('purchase', purchase) $$;
create function tests.old_debt() returns uuid language sql security definer
as $$ select id from public.payables where source_type is null $$;
create function tests.age() returns void language sql security definer
as $$
  update public.purchases set created_at = created_at - interval '1 hour';
  update public.payables set created_at = created_at - interval '1 hour'
$$;
create function tests.reasons(table_changed text) returns bigint language sql security definer
as $$ select count(*) from public.audit_log where table_name = table_changed and reason = 'Typed wrong' $$;
create function tests.may_correct(purchase text) returns boolean language sql
as $$ select can_correct from public.get_purchase(tests.id('purchase', purchase)) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_b');
select tests.buy('cash', 'cash');
select tests.buy('credit', 'credit');
select is(tests.may_correct('cash'), true, 'who bought it may correct it for a short while');
select throws_ok(
  $$ select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 12, 20000)), '  ') $$, 'PC003', null, 'with a reason'
);
select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 12.5, 21000), tests.line('cash', 'white', 5, 20000)));
select is(tests.kept('cash'), '362500 = 12.50x21000 5.00x20000', 'the quantity and the price are corrected');
select is(tests.cash('cash'), '-300000 fabric_purchase, -62500 fabric_purchase', 'and the difference leaves the same account');
select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 10, 20000)));
select is(tests.cash('cash'), '-300000 fabric_purchase, -62500 fabric_purchase, 62500 fabric_purchase', 'or comes back to it');
select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 10, 20000)));
select is(tests.cash('cash'), '-300000 fabric_purchase, -62500 fabric_purchase, 62500 fabric_purchase', 'an unchanged total moves no money');
select results_eq(
  $$ select note, supplier_id from public.get_purchase(tests.id('purchase', 'cash')) $$,
  $$ values ('Second note', tests.id('supplier', 'a')) $$, 'the note can be corrected too'
);
select is(tests.reasons('fabric_lots'), 2::bigint, 'the history keeps each corrected lot with its reason');

select throws_ok(
  $$ select tests.correct('cash', jsonb_build_array(tests.line('credit', 'black', 1, 20000))) $$, '42501', null, 'a lot of another purchase is refused'
);
select throws_ok(
  $$ select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 10, 0))) $$, 'PC007', null, 'a price is above zero'
);
select throws_ok(
  $$ select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 10))) $$, 'PC007', null, 'and a known price is not emptied'
);
select throws_ok(
  $$ select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', -1, 20000))) $$, 'PC008', null, 'a quantity is not below zero'
);
select throws_ok(
  $$ select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 0), tests.line('cash', 'white', 0))) $$,
  'PC009', null, 'a purchase keeps at least one item'
);

select tests.sign_in_as('no_role');
select tests.cut('one', jsonb_build_array(tests.uses('black', 21)), jsonb_build_array(tests.pieces('black', 10)));
select tests.sign_in_as('admin_b');
select is(
  (select jsonb_path_query_array(lines, '$[*].used') from public.get_purchase(tests.id('purchase', 'cash'))),
  '[3.00, 0.00]', 'a purchase says how much of each lot was used'
);
select throws_ok(
  $$ select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 2.99, 20000))) $$, 'PC008', null, 'used fabric stays bought'
);
select throws_ok(
  $$ select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 0))) $$, 'PC008', null, 'and its line is not taken away'
);
select tests.sign_in_as('owner');
select is((select fabric_cost from public.get_product_costs(tests.id('model', 'one'))), 436000::bigint, 'the cut costs what its lots cost');
select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 3, 30000), tests.line('cash', 'white', 0)));
select is(tests.kept('cash'), '90000 = 3.00x30000', 'what never came is taken off the purchase');
select is((select fabric_cost from public.get_product_costs(tests.id('model', 'one'))), 466000::bigint, 'and the cost of the cut follows the right price');

select tests.sign_in_as('admin_b');
select tests.correct(
  'credit', jsonb_build_array(tests.line('credit', 'black', 10, 25000)), supplier => 'second', due_date => tests.today() + 7
);
select is(tests.debt('credit'), 'Second house 350000 0 7', 'a debt follows its purchase, with its supplier and due date');
select is(tests.cash('credit'), null, 'and moves no cash');
select throws_ok(
  $$ select tests.correct('credit', '[]', due_date => tests.today() - 9) $$, '23514', null, 'a debt is not due before the purchase'
);
select tests.sign_in_as('finance_a_b');
select tests.pay(tests.debt_of('credit'), 300000);
select is(tests.may_correct('credit'), false, 'finance corrects a purchase of others with the permission only');
select throws_ok($$ select tests.correct('credit', '[]') $$, '42501', null, 'which the server checks');
select tests.sign_in_as('admin_b');
select throws_ok(
  $$ select tests.correct('credit', jsonb_build_array(tests.line('credit', 'black', 1, 25000)), supplier => 'second') $$,
  'PP004', null, 'a purchase does not go below what was paid for it'
);
select throws_ok(
  $$ select tests.correct('credit', '[]', supplier => 'a') $$, 'PP005', null, 'a paid debt keeps its supplier'
);
select tests.correct('credit', jsonb_build_array(tests.line('credit', 'black', 8, 25000)), supplier => 'second');
select is(tests.debt('credit'), 'Second house 300000 300000 7', 'but down to it is fine');

select tests.age();
select is(tests.may_correct('cash'), false, 'after a while it takes the permission');
select throws_ok(
  $$ select tests.correct('cash', jsonb_build_array(tests.line('cash', 'black', 5, 20000))) $$, '42501', null, 'which the server checks as well'
);
select tests.sign_in_as('admin_a');
select is(tests.may_correct('cash'), false, 'an admin who does not see the price does not correct it');

select tests.sign_in_as('owner');
select public.buy_supplies(
  tests.id('purchase', 'thread'), tests.id('brand', 'a'), tests.id('supplier', 'a'), tests.today(),
  jsonb_build_array(
    jsonb_build_object('supply_id', tests.id('supply', 'white'), 'quantity', 10, 'total_price', 50000),
    jsonb_build_object('supply_id', tests.id('supply', 'black'), 'quantity', 4, 'total_price', 20000)
  ),
  'cash', cash_account_id => tests.id('cash', 'a')
);
select public.record_supply_usages(
  tests.id('brand', 'a'), tests.id('model', 'one'), tests.today(),
  jsonb_build_array(jsonb_build_object('id', tests.id('usage', 'x'), 'supply_id', tests.id('supply', 'white'), 'quantity', 5)), null
);
select throws_ok(
  $$ select tests.correct('thread', jsonb_build_array(tests.line('thread', 'white', 4, null, 50000))) $$, 'PC008', null, 'used supplies stay bought'
);
select tests.correct('thread', jsonb_build_array(tests.line('thread', 'white', 10, null, 60000), tests.line('thread', 'black', 0)));
select is(tests.cash('thread'), '-70000 supply_purchase, 10000 supply_purchase', 'supplies are corrected by their total');
select is((select supply_cost from public.get_product_costs(tests.id('model', 'one'))), 30000::bigint, 'and the cost of the model follows');

select public.record_opening_fabrics(
  tests.id('purchase', 'opening'), tests.id('brand', 'a'), tests.today(), jsonb_build_array(
    jsonb_build_object('fabric_id', tests.id('fabric', 'wolfis'), 'colorway_id', tests.id('colorway', 'black'), 'quantity', 5, 'unit', 'yard'),
    jsonb_build_object('fabric_id', tests.id('fabric', 'wolfis'), 'colorway_id', tests.id('colorway', 'white'), 'quantity', 5, 'unit_price', 10000, 'unit', 'yard')
  )
);
select tests.correct('opening', jsonb_build_array(tests.line('opening', 'black', 6), tests.line('opening', 'white', 7, 10000)));
select is(tests.kept('opening'), '70000 = 6.00 7.00x10000', 'opening stock is corrected, with or without a price');
select is(tests.cash('opening'), null, 'and moves no money');
select public.record_opening_supplies(
  tests.id('purchase', 'shelf'), tests.id('brand', 'a'), tests.today(),
  jsonb_build_array(jsonb_build_object('supply_id', tests.id('supply', 'white'), 'quantity', 3, 'unit_price', 1000))
);
select tests.correct('shelf', jsonb_build_array(tests.line('shelf', 'white', 2.5, 1500)));
select is((select total_price from public.get_purchase(tests.id('purchase', 'shelf'))), 3750::bigint, 'opening supplies by their price per unit');
select public.void_purchase(tests.id('purchase', 'opening'), 'Twice');
select throws_ok($$ select tests.correct('opening', '[]') $$, 'PC002', null, 'a voided one is left alone');

select public.void_supply_usage(tests.id('usage', 'x'), 'Not used');
select public.void_purchase(tests.id('purchase', 'thread'), 'Sent back');
select results_eq(
  $$ select sum(amount)::bigint from public.cash_movements where source_id = tests.id('purchase', 'thread') $$, 'values (0::bigint)',
  'voiding a corrected purchase gives everything back'
);

select public.record_opening_payables(tests.id('brand', 'a'), jsonb_build_array(jsonb_build_object(
  'supplier_id', tests.id('supplier', 'second'), 'document_number', 'N-1', 'amount', 1000,
  'incurred_on', tests.today() - 9, 'due_date', tests.today()
)));
select public.correct_opening_payable(tests.old_debt(), ' N-2 ', 1500, tests.today() + 5, 'Typed wrong');
select results_eq(
  $$ select document_number, amount, due_date - tests.today() from public.get_opening_payable(tests.old_debt()) $$,
  $$ values ('N-2', 1500::bigint, 5) $$, 'an old debt is corrected with its number, amount and due date'
);
select tests.pay(tests.old_debt(), 600);
select throws_ok(
  $$ select public.correct_opening_payable(tests.old_debt(), 'N-2', 599, tests.today(), 'Typed wrong') $$, 'PP004', null, 'down to what was paid'
);
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.correct_opening_payable(tests.old_debt(), 'N-2', 700, tests.today(), 'Typed wrong') $$, '42501', null, 'an admin does not see debts'
);
select tests.sign_in_as('owner_b');
select throws_ok($$ select tests.correct('cash', '[]') $$, '42501', null, 'another brand corrects nothing');

select * from finish();
rollback;
