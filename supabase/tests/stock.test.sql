begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(87);

create function tests.stock(
  search text default '', locations uuid[] default '{}', sizes uuid[] default '{}', colors uuid[] default '{}',
  levels public.stock_level[] default '{}', sort public.stock_sort default 'code'
) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', code, quantity, set_count)
    from public.list_stock(tests.id('brand', 'a'), search, locations, sizes, colors, levels, sort)
  )
$$;
create function tests.finish(model text, pieces jsonb, source text, location text default 'warehouse') returns void
language sql security definer
as $$
  select private.receive_finished_goods(
    tests.id('brand', 'a'), tests.id('location', location), tests.id('model', model), pieces, tests.id('source', source), 'FN-1'
  )
$$;
create function tests.unfinish(source text) returns void language sql security definer
as $$ select private.reverse_stock_movements('production', tests.id('source', source)) $$;
create function tests.movements() returns text[] language sql
as $$
  select array(
    select concat_ws(' ', model_code, source_type, is_reversal, location_name, quantity)
    from public.list_stock_movements(tests.id('brand', 'a'))
  )
$$;
create function tests.age_opening(opening text) returns void language sql security definer
as $$
  update public.stock_openings set created_at = created_at - interval '20 minutes' where id = tests.id('opening', opening)
$$;
create function tests.past(
  model text, number integer, cutter text default 'wawan', fabric text default 'wolfis', cut_on date default tests.today(),
  brand text default 'a'
) returns text language sql
as $$
  select public.record_past_model(
    tests.id('model', model), tests.id('brand', brand), tests.id('cutter', cutter), number, tests.id('fabric', fabric),
    cut_on, ' Old code '
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('sender');
select is(
  tests.on_hand('first'), '{"1 · Black Size a 0","1 · Black Large 0","2 · White Size a 0","2 · White Large 0"}',
  'a cut makes an item of every color and size'
);
select is(tests.stock(), '{}', 'which are not in stock yet');

select lives_ok(
  $$ select tests.open_stock('one', 'first', jsonb_build_array(
    tests.goods('black', 5), tests.goods('white', 3), tests.goods('black', 2, 'large')
  )) $$, 'the warehouse records what is already there'
);
select is(
  tests.on_hand('first', 'warehouse'), '{"1 · Black Size a 5","1 · Black Large 2","2 · White Size a 3","2 · White Large 0"}',
  'every color and size goes up'
);
select is(tests.on_hand('first', 'a'), '{"1 · Black Size a 0","1 · Black Large 0","2 · White Size a 0","2 · White Large 0"}', 'only there');
select is(tests.stock(), '{"W-001-WLF 10 3"}', 'the model has ten pieces and three complete sets');
select results_eq(
  $$ select place ->> 'name', (place ->> 'quantity')::integer, size.value ->> 'name', (size.value ->> 'set_count')::integer,
       color.value ->> 'name', (color.value ->> 'quantity')::integer, (color.value ->> 'is_missing')::boolean
     from public.get_product_stock(tests.id('model', 'first')) as stock
     cross join jsonb_array_elements(stock.places) as place
     cross join jsonb_array_elements(place -> 'sizes') with ordinality as size
     cross join jsonb_array_elements(size.value -> 'colors') with ordinality as color
     order by size.ordinality, color.ordinality $$,
  $$ values
    ('Warehouse', 10, 'Size a', 3, '1 · Black', 5, false), ('Warehouse', 10, 'Size a', 3, '2 · White', 3, true),
    ('Warehouse', 10, 'Large', 0, '1 · Black', 2, false), ('Warehouse', 10, 'Large', 0, '2 · White', 0, true) $$,
  'the color that stops another set is known'
);
select results_eq(
  $$ select code, period_name is not null, main_fabric_name, quantity, set_count from public.get_product_stock(tests.id('model', 'first')) $$,
  $$ values ('W-001-WLF', true, 'MJF 256 Wolfis', 10, 3) $$, 'with the total of the model'
);
select throws_ok(
  $$ select tests.open_stock('again', 'first', jsonb_build_array(tests.goods('black', 1))) $$, '23505', null,
  'the same model is opened once per location'
);
select lives_ok(
  $$ select tests.open_stock('store', 'first', jsonb_build_array(tests.goods('black', 1), tests.goods('white', 1)), 'a') $$,
  'another location has its own'
);
select is(tests.stock(), '{"W-001-WLF 12 4"}', 'the list adds them up');
select is(tests.stock(locations => array[tests.id('location', 'a')]), '{"W-001-WLF 2 1"}', 'or shows one location');
select is(tests.stock(sizes => array[tests.id('size', 'large')]), '{"W-001-WLF 2 0"}', 'or one size');
select is(tests.stock(colors => array[tests.id('color', 'white')]), '{"W-001-WLF 4 4"}', 'or one color');
select is(tests.stock('whi'), '{"W-001-WLF 12 4"}', 'a color can be searched');
select is(tests.stock('w-001'), '{"W-001-WLF 12 4"}', 'so can a code');
select is(tests.stock('w-009'), '{}', 'nothing else is found');

select is(
  (select array_agg(code || ' ' || quantity) from public.list_stock_models(tests.id('brand', 'a'))),
  '{"W-002-WLF 0","W-001-WLF 12"}', 'any model can be picked, the newest first'
);
select is(
  (select array_agg(code || ' ' || quantity) from public.list_stock_models(tests.id('brand', 'a'), in_stock_at => tests.id('location', 'a'))),
  '{"W-001-WLF 2"}', 'or only those a location has'
);
select is(
  (select array_agg(code) from public.list_stock_models(tests.id('brand', 'a'), 'w-002')), '{W-002-WLF}', 'by their code'
);
select is(
  (select count(*)::integer from public.list_stock_models(tests.id('brand', 'a'), after_id => (
    select id from public.list_stock_models(tests.id('brand', 'a'), page_size => 1)
  ))), 1, 'page by page'
);

select throws_ok($$ select tests.open_stock('x', 'second', '[]') $$, 'ST005', null, 'opening stock needs pieces');
select throws_ok(
  $$ select tests.open_stock('x', 'second', jsonb_build_array(tests.goods('white', 0))) $$, 'ST005', null, 'more than zero'
);
select throws_ok(
  $$ select tests.open_stock('x', 'second', jsonb_build_array(tests.goods('black', 1))) $$, 'ST003', null, 'of a color that was cut'
);
select throws_ok(
  $$ select tests.open_stock('x', 'second', jsonb_build_array(tests.goods('white', 1, kind => 'color'))) $$, 'ST003', null,
  'a cut model takes no loose color'
);
select throws_ok(
  $$ select tests.open_stock('x', 'second', jsonb_build_array(tests.goods('white', 1)), 'fabric') $$, 'ST007', null,
  'the fabric warehouse holds no finished goods'
);
select throws_ok(
  $$ select tests.open_stock('x', 'second', jsonb_build_array(tests.goods('white', 1)), 'b') $$, '42501', null, 'nor does another brand'
);
select throws_ok(
  $$ select tests.open_stock('x', 'second', jsonb_build_array(tests.goods('white', 1)), 'b', 'b') $$, '42501', null, 'which is closed'
);

select set_eq(
  $$ select unnest(tests.movements()) $$,
  $$ values ('W-001-WLF opening_stock f Store a 2'), ('W-001-WLF opening_stock f Warehouse 10') $$,
  'the movements show one line per event and location'
);
select is(
  (select lines from public.list_stock_movements(tests.id('brand', 'a'), only_location_ids => array[tests.id('location', 'a')])),
  jsonb_build_array(
    jsonb_build_object('name', '1 · Black', 'quantity', 1, 'sizes', jsonb_build_array(
      jsonb_build_object('id', tests.id('size', 'a'), 'name', 'Size a', 'quantity', 1))),
    jsonb_build_object('name', '2 · White', 'quantity', 1, 'sizes', jsonb_build_array(
      jsonb_build_object('id', tests.id('size', 'a'), 'name', 'Size a', 'quantity', 1)))
  ), 'with its colors and sizes'
);

select throws_ok($$ select public.void_opening_stock(tests.id('opening', 'store'), ' ') $$, 'PC003', null, 'voiding needs a reason');
select results_eq(
  $$ select model_code, location_name, quantity, note, created_by_name, can_void, own_void_until is not null, jsonb_array_length(lines)
     from public.get_opening_stock(tests.id('opening', 'store')) $$,
  $$ values ('W-001-WLF', 'Store a', 2, 'Shelf two', 'sender', true, true, 2) $$, 'the page of an opening shows what was counted'
);
select lives_ok($$ select public.void_opening_stock(tests.id('opening', 'store'), 'Wrong store') $$, 'an own opening is taken back');
select is(tests.stock(locations => array[tests.id('location', 'a')]), '{}', 'which empties the store');
select is(
  tests.stock(locations => array[tests.id('location', 'a')], levels => '{used_up}'), '{"W-001-WLF 0 0"}', 'and can be found as used up'
);
select throws_ok(
  $$ select public.void_opening_stock(tests.id('opening', 'store'), 'Again') $$, 'ST008', null, 'it can be voided once'
);
select is(
  (select quantity from public.get_opening_stock(tests.id('opening', 'store'))), 2, 'its page still shows what it was'
);
select results_eq(
  $$ select status::text, count(*)::integer from public.list_opening_stock(
       tests.id('brand', 'a'), only_statuses => '{recorded,voided}'
     ) group by status order by status $$,
  $$ values ('recorded', 1), ('voided', 1) $$, 'both are in the list'
);
select is(
  (select array_agg(location_name) from public.list_opening_stock(tests.id('brand', 'a'))), '{Warehouse}', 'which hides voided ones'
);
select lives_ok(
  $$ select tests.open_stock('store-again', 'first', jsonb_build_array(tests.goods('black', 1)), 'a') $$,
  'after voiding it can be recorded again'
);
select tests.age_opening('store-again');
select throws_ok(
  $$ select public.void_opening_stock(tests.id('opening', 'store-again'), 'Late') $$, '42501', null, 'after a while it needs permission'
);

select throws_ok(
  $$ select private.receive_finished_goods(null, null, null, null, null) $$, '42501', null, 'nobody can add finished goods by hand'
);
select throws_ok(
  $$ insert into public.stock_movements (brand_id, product_item_id, location_id, quantity, source_type, source_id)
     select brand_id, product_item_id, location_id, 5, source_type, source_id from public.stock_movements limit 1 $$,
  '42501', null, 'nor write a movement'
);
select throws_ok('update public.stock_movements set quantity = 9', '42501', null, 'nor change one');
select throws_ok('delete from public.stock_movements', '42501', null, 'nor remove one');

select lives_ok(
  $$ select tests.finish('second', jsonb_build_array(tests.goods('white', 4)), 'batch') $$, 'finishing hands over passed goods'
);
select is(tests.stock('w-002'), '{"W-002-WLF 4 4"}', 'which are in stock');
select throws_ok(
  $$ select tests.finish('second', jsonb_build_array(tests.goods('white', 1, 'large')), 'x') $$, 'ST003', null,
  'only colors and sizes of that cut'
);
select throws_ok(
  $$ select tests.finish('second', jsonb_build_array(tests.goods('white', 1)), 'x', 'fabric') $$, 'ST007', null, 'and only where goods are kept'
);
select is(
  (select document_number from public.list_stock_movements(tests.id('brand', 'a'), 'fn-1')), 'FN-1', 'found by its document number'
);
select is(
  (select count(*)::integer from public.list_stock_movements(tests.id('brand', 'a'), only_sources => '{production}')), 1, 'or by its kind'
);
select is(
  (select count(*)::integer from public.list_stock_movements(tests.id('brand', 'a'), moved_from => tests.today() + 1)), 0, 'or by its day'
);
select is(
  (select count(*)::integer from public.list_stock_movements(tests.id('brand', 'a'), only_product_model_id => tests.id('model', 'second'))),
  1, 'or by its model'
);
select is(
  (select count(*)::integer from public.list_stock_movements(tests.id('brand', 'a'), page_size => 10, after_id => (
    select id from public.list_stock_movements(tests.id('brand', 'a'), page_size => 1)
  ))), (select count(*)::integer - 1 from public.list_stock_movements(tests.id('brand', 'a'))), 'the next page goes on after the last row'
);
select is(
  (select array_agg(abs(quantity)) from public.list_stock_movements(tests.id('brand', 'a'), sort => 'quantity')),
  (select array_agg(abs(quantity) order by abs(quantity) desc) from public.list_stock_movements(tests.id('brand', 'a'))),
  'the biggest movements can go first'
);
select is(
  (select array_agg(model_code) from public.list_stock_movements(tests.id('brand', 'a'), sort => 'code')),
  (select array_agg(model_code order by model_code) from public.list_stock_movements(tests.id('brand', 'a'))),
  'or they go by model'
);
select is(
  (select array_agg(quantity) from public.list_opening_stock(tests.id('brand', 'a'), only_statuses => '{recorded,voided}', sort => 'quantity')),
  (select array_agg(quantity order by quantity desc) from public.list_opening_stock(tests.id('brand', 'a'), only_statuses => '{recorded,voided}')),
  'opening stock is sorted by pieces too'
);
select is(tests.stock(sort => 'quantity'), '{"W-001-WLF 11 3","W-002-WLF 4 4"}', 'the most pieces first');
select is(
  (select array_agg(code) from public.list_stock(tests.id('brand', 'a'), after_id => tests.id('model', 'first'))), '{W-002-WLF}',
  'the stock list pages too'
);
select throws_ok(
  $$ select public.void_cutting(tests.id('model', 'second'), 'Wrong') $$, '42501', null, 'the sender voids no cuts'
);
select tests.sign_in_as('no_role');
select throws_ok(
  $$ select public.void_cutting(tests.id('model', 'second'), 'Wrong') $$, 'ST004', null, 'a cut whose goods are in stock stays'
);
select throws_ok('select tests.stock()', '42501', null, 'a cutter sees no stock');
select throws_ok(
  $$ select * from public.list_stock_models(tests.id('brand', 'a')) $$, '42501', null, 'nor picks models for it'
);
select is_empty('select * from public.stock_movements', 'nor its movements');
select tests.unfinish('batch');
select lives_ok(
  $$ select public.void_cutting(tests.id('model', 'second'), 'Wrong') $$, 'it can go once the goods are taken back'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select tests.open_stock('x', 'second', jsonb_build_array(tests.goods('white', 1))) $$, 'CT005', null, 'a voided cut takes no stock'
);
select throws_ok(
  $$ select public.set_location_archived(tests.id('location', 'warehouse'), true) $$, 'ST006', null, 'a location with stock stays open'
);
select throws_ok(
  $$ update public.locations set kind = 'fabric_warehouse' where id = tests.id('location', 'warehouse') $$, 'ST006', null, 'and keeps its kind'
);
select lives_ok($$ select public.set_location_archived(tests.id('location', 'second'), true) $$, 'an empty one can be archived');
select throws_ok(
  $$ select tests.open_stock('x', 'first', jsonb_build_array(tests.goods('black', 1)), 'second') $$, 'ST007', null, 'and takes nothing then'
);

select is(tests.past('old', 124), 'W-124-WLF', 'an old code keeps its number');
select throws_ok($$ select tests.past('twin', 124) $$, '23505', null, 'which is used once');
select throws_ok($$ select tests.past('x', 125, cut_on => tests.today() + 1) $$, 'CT002', null, 'and was not cut in the future');
select throws_ok($$ select tests.past('x', 125, 'b') $$, '42501', null, 'by a cutter of this brand');
select is(
  (select code from public.preview_cutting(
    tests.id('brand', 'a'), jsonb_build_array(tests.uses('black', 1)), tests.id('cutter', 'wawan')
  )), 'W-002-WLF', 'a number that was given back is used first'
);
select tests.sign_in_as('sender');
select throws_ok($$ select tests.past('x', 125) $$, '42501', null, 'the warehouse adds no codes');
select is(tests.on_hand('old'), '{}', 'an old code has no items yet');
select throws_ok(
  $$ select tests.open_stock('x', 'old', jsonb_build_array(tests.goods('black', 1))) $$, 'ST003', null, 'nor colors of a cut'
);
select lives_ok(
  $$ select tests.open_stock('old', 'old', jsonb_build_array(
    tests.goods('black', 2, kind => 'color'), tests.goods('white', 1, kind => 'color')
  )) $$, 'its colors are chosen when it is counted'
);
select is(tests.on_hand('old'), '{"Black Size a 2","White Size a 1"}', 'and become its items');
select is(tests.stock('w-124'), '{"W-124-WLF 3 1"}', 'with its sets');
select throws_ok(
  $$ select tests.open_stock('x', 'old', jsonb_build_array(tests.goods('b', 1, kind => 'color')), 'a') $$, '23503', null,
  'a color of another brand is refused'
);

select tests.sign_in_as('cashier_a');
select isnt(tests.stock(), '{}', 'a cashier sees the stock');
select throws_ok(
  $$ select tests.open_stock('x', 'old', jsonb_build_array(tests.goods('black', 1, kind => 'color')), 'a') $$, '42501', null, 'but opens none'
);
select tests.sign_in_as('admin_b');
select throws_ok('select tests.stock()', '42501', null, 'staff of another brand see nothing');
select is_empty(
  $$ select * from public.product_items $$, 'not even the items'
);
reset role;
select is(
  (select count(*)::integer from public.audit_log where table_name = 'stock_openings' and record_id = tests.id('opening', 'store')), 2,
  'the history keeps both sides of an opening'
);

select * from finish();
rollback;
