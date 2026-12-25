begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(15);

insert into public.staff_permissions (company_id, staff_id, brand_id, permission, granted_by) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'edit_price', tests.id('staff', 'owner'));
update public.product_models
set photo_path = concat_ws('/', tests.id('brand', 'a'), tests.id('model', 'first'), tests.id('photo', 'one'))
where id = tests.id('model', 'first');
insert into public.product_prices (brand_id, product_model_id, size_id, price)
select tests.id('brand', 'a'), tests.id('model', 'first'), tests.id('size', name), price
from (values ('a', 250000), ('large', 275000)) as known (name, price);

create function tests.copy(target text, source text) returns void language sql
as $$ select public.copy_product_details(tests.id('model', target), tests.id('model', source)) $$;
create function tests.price_of(model text) returns text language sql
as $$ select prices -> 0 ->> 'price' from public.get_product(tests.id('model', model)) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select throws_ok($$ select tests.copy('second', 'first') $$, '42501', null, 'the cutter copies nothing');
select tests.sign_in_as('admin_b');
select throws_ok($$ select tests.copy('second', 'first') $$, '42501', null, 'nor does another brand');
select throws_ok($$ select tests.copy('unknown', 'first') $$, '42501', null, 'nor into what does not exist');

select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.copy('second', 'unknown') $$, '42501', null, 'the older code has to exist');
select throws_ok($$ select tests.copy('first', 'second') $$, 'PD002', null, 'and to have something');
select lives_ok($$ select tests.copy('second', 'first') $$, 'someone who may set prices copies them');
select is(tests.price_of('second'), '250000', 'for the size that both have');
select is(
  (select count(*) from public.product_prices where product_model_id = tests.id('model', 'second')), 1::bigint, 'and no other size'
);
select is((select photo_path from public.get_product(tests.id('model', 'second'))), null, 'but not the photo');

select tests.sign_in_as('sender');
select lives_ok($$ select tests.copy('second', 'first') $$, 'the warehouse copies the photo');
select is(
  (select photo_path from public.get_product(tests.id('model', 'second'))),
  (select photo_path from public.get_product(tests.id('model', 'first'))), 'which both codes share'
);

select tests.sign_in_as('owner');
select public.save_product_prices(
  tests.id('model', 'first'), jsonb_build_array(jsonb_build_object('size_id', tests.id('size', 'a'), 'price', 300000))
);
select throws_ok($$ select tests.copy('second', 'first') $$, 'PD002', null, 'what is already filled in stays');
select is(tests.price_of('second'), '250000', 'as it was');
select results_eq(
  $$ select permission_granted_by from public.list_record_history('product_models', tests.id('model', 'second'))
     where source_table = 'product_prices' $$, $$ values ('owner') $$, 'the history tells who allowed it'
);
select public.void_cutting(tests.id('model', 'second'), 'Wrong fabric');
select throws_ok($$ select tests.copy('second', 'first') $$, 'CT005', null, 'a voided cut takes nothing');

select * from finish();
rollback;
