begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
\ir fixtures/reports.psql
select plan(24);

create function tests.costs_sum() returns numeric language sql security definer
as $$ select sum(fabric_cost + supply_cost) from private.product_model_costs where brand_id = tests.id('brand', 'a') $$;
create function tests.loss_of(model text, lost integer) returns numeric language sql security definer
as $$
  select round(lost * total_cost::numeric / pieces) from private.product_model_costs
  where product_model_id = tests.id('model', model)
$$;
grant execute on all functions in schema tests to authenticated;
insert into public.supply_types (id, brand_id, name) values (tests.id('type', 'thread'), tests.id('brand', 'a'), 'Thread');
insert into public.supplies (id, brand_id, supply_type_id, name, unit, minimum_quantity) values
  (tests.id('supply', 'thread'), tests.id('brand', 'a'), tests.id('type', 'thread'), 'White thread', 'roll', 9),
  (tests.id('supply', 'zip'), tests.id('brand', 'a'), tests.id('type', 'thread'), 'Zip', 'piece', null),
  (tests.id('supply', 'button'), tests.id('brand', 'a'), tests.id('type', 'thread'), 'Button', 'piece', 5);
insert into public.purchases (id, brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price) values
  (tests.id('purchase', 'supplies'), tests.id('brand', 'a'), 'supply', 'BL-S', tests.id('supplier', 'a'), tests.today() - 3, 'credit', tests.today() + 9, 190000);
insert into public.supply_lots (id, brand_id, purchase_id, supply_id, quantity, total_price) values
  (tests.id('supply_lot', 'thread'), tests.id('brand', 'a'), tests.id('purchase', 'supplies'), tests.id('supply', 'thread'), 10, 90000),
  (tests.id('supply_lot', 'button'), tests.id('brand', 'a'), tests.id('purchase', 'supplies'), tests.id('supply', 'button'), 100, 100000);
insert into public.supply_usages (id, brand_id, product_model_id, supply_id, quantity, used_on) values
  (tests.id('usage', 'thread'), tests.id('brand', 'a'), tests.id('model', 'one'), tests.id('supply', 'thread'), 2, tests.today());
insert into public.supply_usage_lots (brand_id, supply_usage_id, supply_lot_id, quantity) values
  (tests.id('brand', 'a'), tests.id('usage', 'thread'), tests.id('supply_lot', 'thread'), 2);

select tests.sign_in_as('no_role');
select tests.cut(
  'two', jsonb_build_array(tests.uses('black', 4)), jsonb_build_array(tests.pieces('black', 5)), cut_on => tests.today() - 40
);
select tests.sign_in_as('finisher');
select tests.found('rejected', 'white', 1, 'stain');
select tests.sign_in_as('sewing');
select tests.inspect(2, 3, 3, 1);

select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.report('materials', 'fabric', '{cost}') $$, '42501', null, 'costs need their own permission');
select is(
  tests.report('rejects', 'reason', '{quantity,sewing_faults,loss}'), '{"Crooked seam sewing_fault 1 1 -","Stained fabric 1 0 -"}',
  'the rejects are counted without them'
);
select throws_ok($$ select * from public.get_key_numbers(tests.id('brand', 'a')) $$, '42501', null, 'the key numbers are for the owner');
select tests.sign_in_as('sewing');
select throws_ok($$ select tests.report('rejects', 'reason', '{quantity}') $$, '42501', null, 'sewing reads no reports');

select tests.sign_in_as('owner');
select is(
  tests.report('materials', 'fabric', '{quantity,models,cost}'),
  '{"Wolfis yard 16.00 2 320000"}', 'a fabric counts the yards and what they cost'
);
select is(tests.report('materials', 'supply', '{quantity,models,cost}'), '{"White thread roll 2.00 1 18000"}', 'a supply counts what was taken');
select is(
  tests.report('materials', 'model', '{fabric_cost,supply_cost,cost}'),
  '{W-001-WLF 240000 18000 258000,W-002-WLF 80000 0 80000}', 'a model counts both'
);
select is(tests.report_total('materials', 'model', 'cost'), tests.costs_sum(), 'the same as the costs of the models');
select is(
  array(select distinct tests.report_total('materials', counted, 'cost') from unnest(array['month', 'model']) as counted),
  array[tests.report_total('materials', 'fabric', 'cost') + 18000], 'fabrics and supplies together make the whole'
);
select is(
  tests.report('materials', 'model', '{cost}', of_id => tests.id('supply', 'thread')), '{W-001-WLF 18000}', 'a supply opens to its models'
);
select is(tests.report('materials', 'model', '{supply_cost}', from_day => tests.today() - 1), '{W-001-WLF 18000}', 'within the days asked for');
select throws_ok($$ select tests.report('materials', 'worker', '{cost}') $$, '22023', null, 'not per worker');

select is(
  tests.report('rejects', 'worker', '{quantity,loss}'),
  array['31 · Tuti 1 ' || tests.loss_of('one', 1), '1 ' || tests.loss_of('one', 1)],
  'per sewer, also when nobody noted who sewed it'
);
select is(
  tests.report('rejects', 'supplier', '{quantity,loss}'), array['House a 2 ' || 2 * tests.loss_of('one', 1)], 'the loss per fabric supplier'
);
select is(tests.report('rejects', 'model', '{quantity}'), '{W-001-WLF 2}', 'per model');
select is(
  array(select distinct tests.report_total('rejects', counted, 'loss') from unnest(array['worker', 'reason', 'supplier', 'model', 'month', 'document']) as counted),
  array[2 * tests.loss_of('one', 1)], 'every way of counting ends at the same loss'
);
select results_eq(
  $$ select record_kind, detail from public.get_report(tests.id('brand', 'a'), 'rejects', 'document', of_id => tests.id('worker', 'tuti')) $$,
  $$ values ('sewing_card', 'W-001-WLF · Crooked seam · 31 · Tuti') $$, 'a sewer opens to the cards'
);
select is(tests.report('rejects', 'reason', '{quantity}', until_day => tests.today() - 1), '{}', 'nothing before');
select is(tests.report('rejects', 'month', '{quantity}', 'stain'), array[date_trunc('month', tests.today())::date || ' 1'], 'a reason can be looked up');
select throws_ok($$ select tests.report('rejects', 'place', '{loss}') $$, '22023', null, 'not per place');

select results_eq(
  $$ select * from public.get_key_numbers(tests.id('brand', 'a')) $$, $$ values (0::bigint, 0::bigint, 2, 0, 0::bigint) $$,
  'two supplies are low or used up'
);
reset role;
insert into public.cash_accounts (id, brand_id, name, kind) values (tests.id('account', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account');
insert into public.cash_movements (brand_id, cash_account_id, amount, occurred_on, document_number, source_type, source_id)
values (tests.id('brand', 'a'), tests.id('account', 'bank'), -30000, tests.today(), 'GJ-1', 'salary_payment', tests.id('salary', 'one'));
select tests.sign_in_as('owner');
select results_eq(
  $$ select cash, profit_this_month from public.get_key_numbers(tests.id('brand', 'a')) $$, $$ values (-30000::bigint, -30000::bigint) $$,
  'an expense takes from the cash and the profit'
);
select throws_ok($$ select * from public.get_key_numbers(tests.id('brand', 'other')) $$, '42501', null, 'not of a brand that is not theirs');
select tests.sign_in_anonymously();
select throws_ok($$ select * from public.get_key_numbers(tests.id('brand', 'a')) $$, '42501', null, 'nor for visitors');

select * from finish();
rollback;
