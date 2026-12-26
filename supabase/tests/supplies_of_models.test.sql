begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(14);

insert into public.staff_permissions (company_id, staff_id, brand_id, permission) values
  (tests.id('company', 'main'), tests.id('staff', 'admin_a'), tests.id('brand', 'a'), 'void_transaction'),
  (tests.id('company', 'main'), tests.id('staff', 'admin_a'), tests.id('brand', 'a'), 'view_cost');
insert into public.supply_types (id, brand_id, name) values
  (tests.id('supply_type', 'a'), tests.id('brand', 'a'), 'Thread'), (tests.id('supply_type', 'b'), tests.id('brand', 'b'), 'Thread');
insert into public.supplies (id, brand_id, supply_type_id, name, unit) values
  (tests.id('supply', 'label'), tests.id('brand', 'a'), tests.id('supply_type', 'a'), 'Label', 'piece'),
  (tests.id('supply', 'button'), tests.id('brand', 'a'), tests.id('supply_type', 'a'), 'Button', 'dozen');
insert into public.purchases (id, brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price, created_by)
values (
  tests.id('purchase', 'supplies'), tests.id('brand', 'a'), 'supply', 'supplies', tests.id('supplier', 'a'),
  tests.today() - 5, 'credit', tests.today() + 30, 210000, tests.id('staff', 'admin_a')
);
insert into public.supply_lots (id, brand_id, purchase_id, supply_id, quantity, total_price) values
  (tests.id('supply_lot', 'label'), tests.id('brand', 'a'), tests.id('purchase', 'supplies'), tests.id('supply', 'label'), 100, 100000),
  (tests.id('supply_lot', 'button'), tests.id('brand', 'a'), tests.id('purchase', 'supplies'), tests.id('supply', 'button'), 10, 110000);

create function tests.takes(model text, supply text, quantity numeric) returns jsonb language sql
as $$
  select jsonb_build_object(
    'product_model_id', tests.id('model', model),
    'supply_id', tests.id('supply', supply), 'quantity', quantity
  )
$$;
create function tests.record(save text, variadic usages jsonb[]) returns void language sql
as $$
  select public.record_model_supplies(tests.id('brand', 'a'), tests.id('save', save), tests.today(), to_jsonb(usages))
$$;
create function tests.models() returns text language sql
as $$
  select string_agg(concat_ws(' ', listed.pieces, listed.has_supplies), ', ' order by listed.pieces)
  from public.list_models_for_supplies(tests.id('brand', 'a')) as listed
$$;
create function tests.left_over() returns text language sql
as $$
  select string_agg(supplies.name || ' ' || trim_scale(listed.remaining), ', ' order by supplies.name)
  from public.list_supplies_left(tests.id('brand', 'a')) as listed join public.supplies using (id)
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut('first', jsonb_build_array(tests.uses('black', 10)), jsonb_build_array(tests.pieces('black', 7)));
select tests.cut('second', jsonb_build_array(tests.uses('white', 2)), jsonb_build_array(tests.pieces('white', 4)));
select throws_ok('select tests.models()', '42501', null, 'a cutter sees no list for supplies');
select throws_ok('select tests.left_over()', '42501', null, 'nor what is left');
select throws_ok($$ select tests.record('save 1', tests.takes('first', 'label', 1)) $$, '42501', null, 'nor records supplies');

select tests.sign_in_as('admin_a');
select is(tests.models(), '4 f, 7 f', 'every cut is listed with its pieces');
select lives_ok($$
  select tests.record('first', tests.takes('first', 'label', 7), tests.takes('first', 'button', 3.5), tests.takes('second', 'label', 4)
  )
$$, 'several models are recorded in one save');
select is(tests.left_over(), 'Button 6.5, Label 89', 'the stock goes down for all of them');
select is(tests.models(), '4 t, 7 t', 'and they count as recorded');
select is(
  (select supply_cost from public.get_product_costs(tests.id('model', 'first'))),
  45500::bigint, 'each model carries its own supplies'
);
select throws_ok($$
  select tests.record('save 3', tests.takes('second', 'label', 1), tests.takes('first', 'button', 7))
$$, 'SP002', null, 'too little of one supply saves nothing');
select is(tests.left_over(), 'Button 6.5, Label 89', 'not even the others');
select throws_ok($$ select tests.record('first', tests.takes('first', 'label', 7)) $$, '23505', null, 'the same save counts once');
select throws_ok($$ select tests.record('save 5', variadic array[]::jsonb[]) $$, 'SP002', null, 'an empty save is refused');
select public.void_cutting(tests.id('model', 'second'), 'Wrong');
select is(tests.models(), '7 t', 'a voided cut leaves the list');
select throws_ok($$ select tests.record('save 6', tests.takes('second', 'label', 1)) $$, 'CT005', null, 'and takes no supplies');

select * from finish();
rollback;
