begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(62);

insert into public.staff_permissions (company_id, staff_id, brand_id, permission, granted_by) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'edit_price', tests.id('staff', 'owner'));

create function tests.photo(model text, photo text default 'one', brand text default 'a') returns text language sql
as $$ select concat_ws('/', tests.id('brand', brand), tests.id('model', model), tests.id('photo', photo)) $$;
create function tests.add_file(file_name text) returns void language sql
as $$ insert into storage.objects (bucket_id, name) values ('product-photos', file_name) $$;
create function tests.price(model text, prices jsonb) returns void language sql
as $$
  select public.save_product_prices(tests.id('model', model), (
    select jsonb_agg(jsonb_build_object('size_id', tests.id('size', key), 'price', value)) from jsonb_each(prices)
  ))
$$;
create function tests.prices(model text) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', size ->> 'name', coalesce(size ->> 'price', '-'))
    from public.get_product(tests.id('model', model)) as product
    cross join jsonb_array_elements(product.prices) with ordinality as priced (size, place) order by place
  )
$$;
create function tests.products(
  search text default '', levels public.product_level[] default '{}', places uuid[] default '{}', sizes uuid[] default '{}',
  colors uuid[] default '{}', gaps public.product_gap[] default '{}', statuses public.product_model_status[] default '{}',
  sort public.product_sort default 'code'
) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', code, level, quantity)
    from public.list_products(
      tests.id('brand', 'a'), search, levels, places, sizes, colors, gaps, only_statuses => statuses, sort => sort
    )
  )
$$;
grant execute on all functions in schema tests to authenticated;

select is(public, false, 'photos are only for staff') from storage.buckets where id = 'product-photos';

select tests.sign_in_as('sender');
select throws_ok(
  $$ select public.set_product_photo(tests.id('model', 'first'), tests.id('photo', 'one')) $$, 'PD001', null,
  'a photo is stored before it is shown'
);
select lives_ok($$ select tests.add_file(tests.photo('first') || '/large.jpg') $$, 'the warehouse adds a photo');
select throws_ok(
  $$ select public.set_product_photo(tests.id('model', 'first'), tests.id('photo', 'one')) $$, 'PD001', null, 'in both widths'
);
select lives_ok($$ select tests.add_file(tests.photo('first') || '/small.jpg') $$, 'also the small one');
select lives_ok($$ select public.set_product_photo(tests.id('model', 'first'), tests.id('photo', 'one')) $$, 'then it is shown');
select is(
  (select photo_path from public.get_product(tests.id('model', 'first'))), tests.photo('first'), 'on the page of the product'
);
select throws_ok(
  $$ select tests.add_file(tests.photo('first') || '/huge.jpg') $$, '42501', null, 'other files are refused'
);
select throws_ok($$ select tests.add_file('photo.jpg') $$, '42501', null, 'also outside a product');
select throws_ok(
  $$ select tests.add_file(tests.photo('unknown') || '/large.jpg') $$, '42501', null, 'or of a product that does not exist'
);
select throws_ok(
  $$ select tests.add_file(tests.photo('first', 'two', 'b') || '/large.jpg') $$, '42501', null, 'or in the folder of another brand'
);
update storage.objects set name = 'moved' where bucket_id = 'product-photos';
select is((select count(*) from storage.objects where name = 'moved'), 0::bigint, 'nobody replaces a photo');

select tests.sign_in_as('no_role');
select is((select count(*) from storage.objects where bucket_id = 'product-photos'), 2::bigint, 'the cutter sees it');
select throws_ok(
  $$ select tests.add_file(tests.photo('first', 'two') || '/large.jpg') $$, '42501', null, 'but adds none'
);
select throws_ok(
  $$ select public.set_product_photo(tests.id('model', 'first'), null) $$, '42501', null, 'and takes none away'
);
select tests.sign_in_as('admin_b');
select is((select count(*) from storage.objects where bucket_id = 'product-photos'), 0::bigint, 'another brand sees none');
select is_empty(
  $$ select * from public.product_prices $$, 'nor any price'
);
select throws_ok(
  $$ select public.set_product_photo(tests.id('model', 'first'), null) $$, '42501', null, 'and changes nothing'
);
select tests.sign_in_anonymously();
select is_empty($$ select * from storage.objects where bucket_id = 'product-photos' $$, 'visitors see no photo');

select tests.sign_in_as('admin_a');
select is(
  (select array_agg(source_table || ' ' || (after_data ->> 'photo_path')) from public.list_record_history('product_models', tests.id('model', 'first')) where after_data ? 'photo_path' and before_data is not null),
  array['product_models ' || tests.photo('first')], 'the history has the new photo'
);
select throws_ok(
  $$ select tests.price('first', '{"a": 250000}') $$, '42501', null, 'an admin needs the permission to set prices'
);

select tests.sign_in_as('cashier_a');
select is(tests.prices('first'), '{"Size a -","Large -"}', 'a product has the sizes that were cut, without a price');
select is(tests.prices('second'), '{"Size a -"}', 'only those');
select lives_ok($$ select tests.price('first', '{"a": 250000, "large": null}') $$, 'someone with the permission sets a price');
select is(tests.prices('first'), '{"Size a 250000","Large -"}', 'per size');
select is((select count(*) from public.product_prices), 1::bigint, 'an empty size stays out of the records');
select lives_ok($$ select tests.price('first', '{"a": 250000, "large": 275000}') $$, 'and changes it later');
select lives_ok($$ select tests.price('first', '{"large": null}') $$, 'or empties it');
select is(tests.prices('first'), '{"Size a 250000","Large -"}', 'which touches no other size');
select throws_ok($$ select tests.price('first', '{"a": 0}') $$, '23514', null, 'a price is never zero');
select throws_ok($$ select tests.price('first', '{"b": 1000}') $$, '23503', null, 'nor of a size of another brand');
select throws_ok(
  $$ insert into public.product_prices (brand_id, product_model_id, size_id, price)
     values (tests.id('brand', 'a'), tests.id('model', 'first'), tests.id('size', 'a'), 1) $$,
  '42501', null, 'prices change only through the function'
);
select results_eq(
  $$ select action::text, after_data ->> 'size_id' = tests.id('size', 'large')::text, after_data ->> 'price', permission_granted_by
     from public.list_record_history('product_models', tests.id('model', 'first')) where source_table = 'product_prices' $$,
  $$ values ('update', true, null, 'owner'), ('create', true, '275000', 'owner'), ('create', false, '250000', 'owner') $$,
  'every change is in the history, with its size and who allowed it'
);
select results_eq(
  $$ select can_edit_photo, can_edit_prices from public.get_product(tests.id('model', 'first')) $$, $$ values (false, true) $$,
  'the page knows what the cashier may change'
);
select tests.sign_in_as('sender');
select results_eq(
  $$ select can_edit_photo, can_edit_prices from public.get_product(tests.id('model', 'first')) $$, $$ values (true, false) $$,
  'and the warehouse'
);

select is(tests.products(), '{"W-001-WLF not_stocked","W-002-WLF not_stocked"}', 'every code is a product, in stock or not');
select tests.open_stock('one', 'first', jsonb_build_array(tests.goods('black', 5), tests.goods('white', 3, 'large')));
select tests.open_stock('two', 'first', jsonb_build_array(tests.goods('black', 1)), 'a');
select is(tests.products(), '{"W-001-WLF in_stock 9","W-002-WLF not_stocked"}', 'with what is left everywhere');
select results_eq(
  $$ select place ->> 'name', (place ->> 'quantity')::integer
     from public.list_products(tests.id('brand', 'a'), 'w-001') as product
     cross join jsonb_array_elements(product.places) with ordinality as listed (place, place_order) order by place_order $$,
  $$ values ('Warehouse', 8), ('Store a', 1) $$, 'per place, the warehouse first'
);
select results_eq(
  $$ select photo_path, pieces, sizes -> 0 ->> 'name', (sizes -> 0 ->> 'price')::integer, main_fabric_name
     from public.list_products(tests.id('brand', 'a'), 'w-001') $$,
  $$ values (tests.photo('first'), 18, 'Size a', 250000, 'MJF 256 Wolfis') $$, 'with its photo, sizes and prices'
);
select is(tests.products(levels => '{not_stocked}'), '{"W-002-WLF not_stocked"}', 'those that never came in can be found');
select is(tests.products(places => array[tests.id('location', 'a')]), '{"W-001-WLF in_stock 1"}', 'or what one place has');
select is(
  tests.products(levels => '{not_stocked}', places => array[tests.id('location', 'second')]),
  '{"W-001-WLF not_stocked","W-002-WLF not_stocked"}', 'or never had'
);
select is(tests.products(sizes => array[tests.id('size', 'large')]), '{"W-001-WLF in_stock 3"}', 'or one size');
select is(
  tests.products(colors => array[tests.id('color', 'white')]), '{"W-001-WLF in_stock 3","W-002-WLF not_stocked"}', 'or one color'
);
select is(tests.products('blac'), '{"W-001-WLF in_stock 9"}', 'a color can be searched');
select is(tests.products('002'), '{"W-002-WLF not_stocked"}', 'and a code');
select is(tests.products(gaps => '{photo}'), '{"W-002-WLF not_stocked"}', 'products without a photo can be found');
select is(
  tests.products(gaps => '{price}'), '{"W-001-WLF in_stock 9","W-002-WLF not_stocked"}', 'and those where a size has no price'
);
select is(tests.products(gaps => '{photo,price}'), '{"W-002-WLF not_stocked"}', 'or both');
select is((tests.products(sort => 'quantity'))[1], 'W-001-WLF in_stock 9', 'most stock first');
select is((tests.products(sort => 'newest'))[1], 'W-002-WLF not_stocked', 'or the newest first');
select is((tests.products(sort => 'oldest'))[1], 'W-001-WLF in_stock 9', 'or the oldest');
select is(
  (select array_agg(code) from public.list_products(tests.id('brand', 'a'), after_id => (
    select id from public.list_products(tests.id('brand', 'a'), page_size => 1)
  ))), '{W-001-WLF}', 'page by page'
);
select public.void_opening_stock(tests.id('opening', 'one'), 'Wrong shelf');
select public.void_opening_stock(tests.id('opening', 'two'), 'Wrong shelf');
select is(tests.products('w-001'), '{"W-001-WLF not_stocked"}', 'stock that was taken back never came in');

select tests.sign_in_as('no_role');
select is(tests.products(), '{W-001-WLF,W-002-WLF}', 'the cutter sees the products without their stock');
select is(
  tests.products(levels => '{in_stock}', places => array[tests.id('location', 'a')]), '{W-001-WLF,W-002-WLF}',
  'which no filter gives away'
);
select public.void_cutting(tests.id('model', 'second'), 'Wrong fabric');
select is(tests.products(), '{W-001-WLF}', 'a voided cut is no product any more');
select is(tests.products(statuses => '{voided}'), '{W-002-WLF}', 'but can still be found');
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.set_product_photo(tests.id('model', 'second'), null) $$, 'CT005', null, 'and takes no photo'
);

select tests.sign_in_as('admin_b');
select throws_ok($$ select tests.products() $$, '42501', null, 'another brand is closed');
select throws_ok($$ select * from public.get_product(tests.id('model', 'first')) $$, '42501', null, 'with its products');
select is_empty($$ select * from public.get_product(tests.id('model', 'unknown')) $$, 'what does not exist is not found');

select * from finish();
rollback;
