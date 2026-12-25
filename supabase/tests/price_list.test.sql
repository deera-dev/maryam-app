begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(18);

insert into public.staff_permissions (company_id, staff_id, brand_id, permission, granted_by) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'edit_price', tests.id('staff', 'owner'));
insert into public.product_prices (brand_id, product_model_id, size_id, price) values
  (tests.id('brand', 'a'), tests.id('model', 'first'), tests.id('size', 'a'), 250000);

create function tests.priced(model text, size text, price bigint) returns jsonb language sql
as $$
  select jsonb_build_object(
    'product_model_id', tests.id('model', model), 'size_id', tests.id('size', size), 'price', price
  )
$$;
create function tests.save(variadic prices jsonb[]) returns void language sql
as $$ select public.save_price_list(tests.id('brand', 'a'), to_jsonb(prices)) $$;
create function tests.prices() returns text[] language sql
as $$
  select array(
    select concat_ws(' ', model ->> 'code', size ->> 'name', size ->> 'price')
    from jsonb_array_elements(public.get_price_list(tests.id('brand', 'a')) -> 'models') as listed (model),
      jsonb_array_elements(model -> 'sizes') as sized (size)
    order by 1
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select is(public.can_edit_prices(tests.id('brand', 'a')), false, 'an admin without the permission edits no prices');
select throws_ok($$ select tests.prices() $$, '42501', null, 'and opens no price list');
select throws_ok($$ select tests.save(tests.priced('first', 'a', 1)) $$, '42501', null, 'nor saves one');

select tests.sign_in_as('cashier_a');
select is(public.can_edit_prices(tests.id('brand', 'a')), true, 'a cashier with the permission does');
select is(public.can_edit_prices(tests.id('brand', 'b')), false, 'but not in another brand');
select is(cardinality(tests.prices()), 3, 'the list has every size that was cut');
select is(
  (select count(*) from unnest(tests.prices()) as price where price like '% 250000'), 1::bigint, 'with the price of today'
);
select lives_ok(
  $$ select tests.save(tests.priced('first', 'large', 275000), tests.priced('second', 'a', 240000)) $$,
  'prices of several codes are saved at once'
);
select is(
  (select count(*) from unnest(tests.prices()) as price where price ~ ' (250000|275000|240000)$'), 3::bigint,
  'and what was not in the list stays'
);
select throws_ok(
  $$ select tests.save(tests.priced('first', 'a', 1000), tests.priced('second', 'a', null)) $$, '23514', null, 'an empty price is refused'
);
select throws_ok(
  $$ select tests.save(tests.priced('first', 'a', 1000), tests.priced('second', 'a', -5)) $$, '23514', null, 'so is one below zero'
);
select throws_ok(
  $$ select public.save_price_list(tests.id('brand', 'a'), '[]') $$, '23514', null, 'and an empty list'
);
select throws_ok(
  $$ select tests.save(tests.priced('first', 'a', 1000), tests.priced('unknown', 'a', 5)) $$, '42501', null, 'and an unknown code'
);
select is(
  (select count(*) from unnest(tests.prices()) as price where price like '% 250000'), 1::bigint, 'a refused list changes nothing'
);
select throws_ok(
  $$ select tests.save(tests.priced('first', 'b', 1000)) $$, '23503', null, 'a size of another brand is refused'
);
select results_eq(
  $$ select permission_granted_by from public.list_record_history('product_models', tests.id('model', 'second'))
     where source_table = 'product_prices' $$, $$ values ('owner') $$, 'the history tells who allowed it'
);

select tests.sign_in_as('owner');
select public.void_cutting(tests.id('model', 'second'), 'Wrong fabric');
select is(cardinality(tests.prices()), 2, 'a voided code leaves the list');
select throws_ok($$ select tests.save(tests.priced('second', 'a', 5)) $$, 'CT005', null, 'and takes no price');

select * from finish();
rollback;
