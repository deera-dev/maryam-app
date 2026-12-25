begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(46);

insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'admin_b'), tests.id('brand', 'a'), 'admin');
insert into public.supply_types (id, brand_id, name) values
  (tests.id('supply_type', 'a'), tests.id('brand', 'a'), 'Thread'), (tests.id('supply_type', 'b'), tests.id('brand', 'b'), 'Thread');
insert into public.supplies (id, brand_id, supply_type_id, name, unit, minimum_quantity) values
  (tests.id('supply', 'thread'), tests.id('brand', 'a'), tests.id('supply_type', 'a'), 'Thread', 'roll', 90),
  (tests.id('supply', 'button'), tests.id('brand', 'a'), tests.id('supply_type', 'a'), 'Button', 'piece', null),
  (tests.id('supply', 'b'), tests.id('brand', 'b'), tests.id('supply_type', 'b'), 'Thread', 'roll', null);
insert into public.purchases (id, brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price, created_by)
select
  tests.id('purchase', purchase.name), tests.id('brand', 'a'), 'supply', purchase.name, tests.id('supplier', 'a'),
  tests.today() - purchase.age, 'credit', tests.today() + 30, purchase.price, tests.id('staff', 'admin_a')
from (values ('thread-old', 5, 1440000), ('thread-new', 1, 140000), ('button', 3, 100000)) as purchase (name, age, price);
insert into public.supply_lots (id, brand_id, purchase_id, supply_id, quantity, total_price)
select
  tests.id('supply_lot', lot.purchase), tests.id('brand', 'a'), tests.id('purchase', lot.purchase),
  tests.id('supply', lot.supply), lot.quantity, lot.price
from (values
  ('thread-new', 'thread', 10, 140000), ('thread-old', 'thread', 120, 1440000), ('button', 'button', 300, 100000)
) as lot (purchase, supply, quantity, price);

create function tests.takes_supply(usage text, supply text, quantity numeric) returns jsonb language sql
as $$ select jsonb_build_object('id', tests.id('usage', usage), 'supply_id', tests.id('supply', supply), 'quantity', quantity) $$;
create function tests.use(
  model text, usages jsonb, brand text default 'a', used_on date default tests.today()
) returns void language sql
as $$
  select public.record_supply_usages(tests.id('brand', brand), tests.id('model', model), used_on, usages, ' For the seams ')
$$;
create function tests.supply_left(supply text) returns numeric language sql
as $$ select remaining from public.get_supply_stock(tests.id('supply', supply)) $$;
create function tests.used(model text default null, supply text default null) returns text[] language sql
as $$
  select array(
    select model_code || ' ' || supply_name || ' ' || trim_scale(quantity) from public.list_supply_usages(
      tests.id('brand', 'a'), case when model is not null then tests.id('model', model) end,
      case when supply is not null then tests.id('supply', supply) end
    ) order by 1
  )
$$;
create function tests.age_usage(usage text) returns void language sql security definer
as $$ update public.supply_usages set created_at = created_at - interval '20 minutes' where id = tests.id('usage', usage) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut('first', jsonb_build_array(tests.uses('black', 10)), jsonb_build_array(tests.pieces('black', 7)));
select tests.cut('second', jsonb_build_array(tests.uses('white', 2)), jsonb_build_array(tests.pieces('white', 4)));
select throws_ok(
  $$ select tests.use('first', jsonb_build_array(tests.takes_supply('x', 'thread', 1))) $$, '42501', null, 'a cutter records no supplies'
);
select throws_ok('select tests.used()', '42501', null, 'nor sees them');

select tests.sign_in_as('admin_a');
select lives_ok(
  $$ select tests.use('first', jsonb_build_array(tests.takes_supply('thread', 'thread', 40), tests.takes_supply('button', 'button', 70))) $$,
  'an admin records several supplies of one model at once'
);
select is(tests.supply_left('thread'), 90.00, 'the thread goes down');
select is((select level::text from public.get_supply_stock(tests.id('supply', 'thread'))), 'low', 'and runs low');
select is(tests.supply_left('button'), 230.00, 'the buttons go down too');
select throws_ok(
  $$ select tests.use('first', jsonb_build_array(tests.takes_supply('thread', 'thread', 40))) $$, '23505', null,
  'pressing save twice records it once'
);
select lives_ok(
  $$ select tests.use('second', jsonb_build_array(tests.takes_supply('split', 'thread', 85.5))) $$, 'a usage may need two purchases'
);
select results_eq(
  $$ select source.value ->> 'document_number', (source.value ->> 'quantity')::numeric
     from public.list_supply_usages(tests.id('brand', 'a'), tests.id('model', 'second')) as usage
     cross join jsonb_array_elements(usage.sources) as source (value) $$,
  $$ values ('thread-old', 80::numeric), ('thread-new', 5.5) $$, 'the oldest one goes first'
);
select throws_ok(
  $$ select tests.use('second', jsonb_build_array(tests.takes_supply('x', 'thread', 4.51))) $$, 'SP002', null, 'more than is left is refused'
);
select throws_ok(
  $$ select tests.use('second', jsonb_build_array(tests.takes_supply('x', 'thread', 3), tests.takes_supply('y', 'thread', 2))) $$,
  'SP002', null, 'also when it is asked for in two lines'
);
select is(tests.supply_left('thread'), 4.50, 'and a refused usage takes nothing');
select throws_ok($$ select tests.use('second', '[]') $$, 'SP002', null, 'a usage needs supplies');
select throws_ok(
  $$ select tests.use('second', jsonb_build_array(tests.takes_supply('x', 'thread', 0))) $$, '23514', null, 'and a quantity'
);
select throws_ok(
  $$ select tests.use('second', jsonb_build_array(tests.takes_supply('x', 'thread', 1)), used_on => tests.today() + 1) $$,
  'SP003', null, 'but no day in the future'
);
select throws_ok(
  $$ select tests.use('second', jsonb_build_array(tests.takes_supply('x', 'b', 1))) $$, '23503', null, 'nor a supply of another brand'
);
select throws_ok(
  $$ select tests.use('second', jsonb_build_array(tests.takes_supply('x', 'b', 1)), 'b') $$, '42501', null, 'nor another brand at all'
);

select is(tests.used(), '{"W-001-WLF Button 70","W-001-WLF Thread 40","W-002-WLF Thread 85.5"}', 'every usage is listed');
select is(tests.used('first'), '{"W-001-WLF Button 70","W-001-WLF Thread 40"}', 'or those of one model');
select is(tests.used(supply => 'thread'), '{"W-001-WLF Thread 40","W-002-WLF Thread 85.5"}', 'or of one supply');
select is((
  select count(*)::integer from public.list_supply_usages(tests.id('brand', 'a'), page_size => 2, after_id => (
    select id from public.list_supply_usages(tests.id('brand', 'a'), page_size => 1)
  ))
), 2, 'the next page goes on after the last row');
select results_eq(
  $$ select distinct supply_name from public.list_supply_usages(tests.id('brand', 'a'), search => 'thread') $$,
  $$ values ('Thread') $$, 'usages can be searched by supply'
);
select results_eq(
  $$ select distinct model_code from public.list_supply_usages(tests.id('brand', 'a'), search => 'w-002') $$,
  $$ values ('W-002-WLF') $$, 'or by model'
);
select is_empty(
  $$ select id from public.list_supply_usages(tests.id('brand', 'a'), used_until => '2000-01-01') $$, 'and narrowed to days'
);
select results_eq(
  $$ select trim_scale(quantity), total_cost from public.list_supply_usages(tests.id('brand', 'a'), sort => 'quantity') limit 1 $$,
  $$ values (85.5, null::bigint) $$, 'the largest can come first, without its cost'
);
select results_eq(
  $$ select note, created_by_name is not null, can_void, own_void_until is not null, sources -> 0 ->> 'total_price'
     from public.list_supply_usages(tests.id('brand', 'a'), tests.id('model', 'second')) $$,
  $$ values ('For the seams', true, true, true, null::text) $$, 'an admin may take back an own usage, without seeing its cost'
);
select is_empty($$ select * from public.get_product_model_cost(tests.id('model', 'first')) $$, 'the cost of a model stays hidden too');
select throws_ok(
  $$ select public.void_purchase(tests.id('purchase', 'button'), 'Wrong shop') $$, 'PC004', null, 'a used purchase cannot be voided'
);

select tests.sign_in_as('owner');
select results_eq(
  $$ select * from public.get_product_model_cost(tests.id('model', 'first')) $$,
  $$ values (7, 200000::bigint, 503333::bigint, 703333::bigint, 100476::bigint) $$, 'an owner sees fabric and supplies together'
);
select is(
  (select unit_cost from public.list_product_models(tests.id('brand', 'a'), 'W-001')), 100476::bigint, 'as the list does'
);
select results_eq(
  $$ select supply_cost, total_cost from public.get_product_model_cost(tests.id('model', 'second')) $$,
  $$ values (1037000::bigint, 1077000::bigint) $$, 'each purchase counts at its own price'
);
select is((
  select sources -> 1 ->> 'total_price' from public.list_supply_usages(tests.id('brand', 'a'), tests.id('model', 'second'))
), '77000', 'and can be followed back to it');
select results_eq(
  $$ select total_cost from public.list_supply_usages(tests.id('brand', 'a'), sort => 'price') limit 1 $$,
  $$ select max((
       select sum((source.value ->> 'total_price')::bigint)::bigint from jsonb_array_elements(usage.sources) as source (value)
     )) from public.list_supply_usages(tests.id('brand', 'a')) as usage $$,
  'the most expensive usage can come first'
);

select tests.sign_in_as('admin_b');
select throws_ok(
  $$ select public.void_supply_usage(tests.id('usage', 'thread'), 'Wrong') $$, '42501', null, 'another admin cannot take it back'
);
select is((select bool_or(can_void) from public.list_supply_usages(tests.id('brand', 'a'))), false, 'and is not offered to');
select tests.sign_in_as('admin_a');
select throws_ok($$ select public.void_supply_usage(tests.id('usage', 'thread'), ' ') $$, 'PC003', null, 'voiding needs a reason');
select lives_ok($$ select public.void_supply_usage(tests.id('usage', 'thread'), 'Wrong count') $$, 'an own usage is taken back');
select is(tests.supply_left('thread'), 44.50, 'which returns the supply');
select is(tests.used('first'), '{"W-001-WLF Button 70"}', 'and leaves the list');
select throws_ok($$ select public.void_supply_usage(tests.id('usage', 'thread'), 'Again') $$, 'SP004', null, 'only once');
select tests.age_usage('button');
select throws_ok(
  $$ select public.void_supply_usage(tests.id('usage', 'button'), 'Late') $$, '42501', null, 'after a while it needs permission'
);

select tests.sign_in_as('no_role');
select public.void_cutting(tests.id('model', 'second'), 'Wrong size');
select tests.sign_in_as('finance_a_b');
select is(tests.supply_left('thread'), 130.00, 'voiding the cut returns its supplies too');
select is(tests.used(supply => 'thread'), '{}', 'they are no longer used by it');
select is(tests.used('second'), '{"W-002-WLF Thread 85.5"}', 'but its own page still shows them');
select throws_ok(
  $$ select tests.use('first', jsonb_build_array(tests.takes_supply('x', 'thread', 1))) $$, '42501', null, 'finance only looks'
);
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select tests.use('second', jsonb_build_array(tests.takes_supply('x', 'thread', 1))) $$, 'CT005', null, 'a voided cut takes no supplies'
);

select * from finish();
rollback;
