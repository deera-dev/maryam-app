begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(63);

insert into public.document_prefixes (brand_id, document_type, prefix) values (tests.id('brand', 'a'), 'stock_count', 'SO');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'admin_b'), tests.id('brand', 'a'), 'finishing');
insert into public.staff_locations (company_id, staff_id, brand_id, location_id) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), tests.id('location', 'a'));

create function tests.item(color text, size text default 'a', model text default 'first') returns uuid
language sql security definer
as $$
  select id from public.product_items
  where product_model_id = tests.id('model', model) and size_id = tests.id('size', size)
    and fabric_colorway_id = tests.id('colorway', color)
$$;
create function tests.counted(color text, quantity integer, size text default 'a', model text default 'first') returns jsonb
language sql
as $$ select jsonb_build_object('product_item_id', tests.item(color, size, model), 'quantity', quantity) $$;
create function tests.start(count text, location text default 'warehouse', brand text default 'a') returns void
language sql
as $$
  select public.start_stock_count(tests.id('count', count), tests.id('brand', brand), tests.id('location', location), ' Monthly ')
$$;
create function tests.save_count(count text, pieces jsonb, model text default 'first') returns void language sql
as $$ select public.save_counted_model(tests.id('count', count), tests.id('model', model), pieces) $$;
create function tests.because(color text, reason text, note text default null, size text default 'a') returns jsonb
language sql
as $$ select jsonb_build_object('product_item_id', tests.item(color, size), 'reason', reason, 'note', note) $$;
create function tests.counts(
  search text default '', locations uuid[] default '{}', statuses public.stock_count_status[] default '{}',
  differs boolean default false, sort public.stock_count_sort default 'newest'
) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', location_name, status, model_count, difference)
    from public.list_stock_counts(tests.id('brand', 'a'), search, locations, statuses, differs, sort => sort)
  )
$$;
create function tests.age_count(count text) returns void language sql security definer
as $$
  update public.stock_counts set finished_at = finished_at - interval '20 minutes' where id = tests.id('count', count)
$$;
create function tests.finish_goods(pieces jsonb) returns void language sql security definer
as $$
  select private.receive_finished_goods(
    tests.id('brand', 'a'), tests.id('location', 'warehouse'), tests.id('model', 'first'), pieces, tests.id('source', 'batch')
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('sender');
select tests.open_stock('one', 'first', jsonb_build_array(
  tests.goods('black', 5), tests.goods('white', 3), tests.goods('black', 2, 'large')
));
select tests.open_stock('store', 'first', jsonb_build_array(tests.goods('black', 4)), 'a');

select lives_ok($$ select tests.start('one') $$, 'the warehouse starts a count');
select throws_ok($$ select tests.start('twin') $$, '23505', null, 'one count at a time per location');
select throws_ok($$ select tests.start('x', 'fabric') $$, 'ST007', null, 'only where finished goods are kept');
select throws_ok($$ select tests.start('x', 'b', 'b') $$, '42501', null, 'not in another brand');
select is(tests.counts(), '{"Warehouse open 0 0"}', 'it shows as open');

select throws_ok($$ select tests.save_count('one', '[]') $$, 'ST005', null, 'a count needs quantities');
select throws_ok(
  $$ select tests.save_count('one', jsonb_build_array(tests.counted('black', -1))) $$, 'ST005', null, 'not below zero'
);
select throws_ok(
  $$ select tests.save_count('one', jsonb_build_array(tests.counted('white', 1, model => 'second'))) $$, 'ST003', null,
  'of goods of that model'
);
select throws_ok(
  $$ select tests.save_count('one', jsonb_build_array(tests.counted('black', 5), tests.counted('white', 3))) $$, 'SC002', null,
  'recorded goods cannot be skipped'
);
select lives_ok(
  $$ select tests.save_count('one', jsonb_build_array(
    tests.counted('black', 4), tests.counted('white', 3), tests.counted('black', 0, 'large')
  )) $$, 'every recorded color and size is counted'
);
select is(tests.counts(), '{"Warehouse open 1 3"}', 'the difference is known right away');
select lives_ok(
  $$ select tests.save_count('one', jsonb_build_array(
    tests.counted('black', 5), tests.counted('white', 3), tests.counted('black', 0, 'large')
  )) $$, 'a model can be counted again'
);
select is(tests.counts(), '{"Warehouse open 1 2"}', 'and the last count holds');
select tests.save_count('one', jsonb_build_array(
  tests.counted('black', 4), tests.counted('white', 3), tests.counted('black', 0, 'large')
));
select results_eq(
  $$ select model ->> 'code', (model ->> 'counted')::integer, (model ->> 'difference')::integer,
       item.value ->> 'color_name', item.value ->> 'size_name', (item.value ->> 'recorded')::integer, (item.value ->> 'counted')::integer
     from public.get_stock_count(tests.id('count', 'one')) as stock_count
     cross join jsonb_array_elements(stock_count.models) as model
     cross join jsonb_array_elements(model -> 'items') with ordinality as item
     order by item.ordinality $$,
  $$ values
    ('W-001-WLF', 7, 3, '1 · Black', 'Size a', 5, 4), ('W-001-WLF', 7, 3, '1 · Black', 'Large', 2, 0),
    ('W-001-WLF', 7, 3, '2 · White', 'Size a', 3, 3), ('W-001-WLF', 7, 3, '2 · White', 'Large', 0, 0) $$,
  'with what was recorded beside it'
);
select is(tests.on_hand('first', 'warehouse'), '{"1 · Black Size a 5","1 · Black Large 2","2 · White Size a 3","2 · White Large 0"}',
  'counting alone changes no stock');
select results_eq(
  $$ select document_number like 'SO-%', location_name, status::text, note, can_count, can_finish, can_void
     from public.get_stock_count(tests.id('count', 'one')) $$,
  $$ values (true, 'Warehouse', 'open', 'Monthly', true, false, true) $$, 'the counter can go on but not finish'
);
select throws_ok(
  $$ select public.finish_stock_count(tests.id('count', 'one'), '[]') $$, '42501', null, 'the warehouse does not approve its own losses'
);
select lives_ok(
  $$ select tests.save_count('one', jsonb_build_array(tests.counted('white', 4, model => 'second')), 'second') $$,
  'goods that were never recorded are counted too'
);
select is(tests.counts('w-002'), '{"Warehouse open 2 7"}', 'a model finds its count');
select lives_ok(
  $$ select public.remove_counted_model(tests.id('count', 'one'), tests.id('model', 'second')) $$, 'a wrong model is taken out'
);
select is(tests.counts('w-002'), '{}', 'and is gone');
select is_empty($$ select * from public.my_waiting_work(tests.id('brand', 'a')) $$, 'nothing waits for the warehouse');

select tests.sign_in_as('admin_a');
select results_eq(
  $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'stock_count' $$, $$ values (1) $$,
  'the admin sees a count waiting'
);
select throws_ok($$ select public.finish_stock_count(tests.id('count', 'one'), '[]') $$, 'SC003', null, 'every difference needs a reason');
select throws_ok(
  $$ select public.finish_stock_count(tests.id('count', 'one'), jsonb_build_array(tests.because('black', 'lost'))) $$, 'SC003', null,
  'all of them'
);
select throws_ok(
  $$ select public.finish_stock_count(tests.id('count', 'one'), jsonb_build_array(
    tests.because('black', 'lost'), tests.because('black', 'other', ' ', 'large')
  )) $$, 'SC003', null, 'another reason has to be told'
);
select lives_ok(
  $$ select public.finish_stock_count(tests.id('count', 'one'), jsonb_build_array(
    tests.because('black', 'lost'), tests.because('black', 'other', ' Given away ', 'large'), tests.because('white', 'lost')
  )) $$, 'the admin finishes it with reasons'
);
select is(tests.on_hand('first', 'warehouse'), '{"1 · Black Size a 4","1 · Black Large 0","2 · White Size a 3","2 · White Large 0"}',
  'stock follows the count');
select is(tests.on_hand('first', 'a'), '{"1 · Black Size a 4","1 · Black Large 0","2 · White Size a 0","2 · White Large 0"}',
  'other locations stay');
select results_eq(
  $$ select quantity, document_number like 'SO-%' from public.list_stock_movements(tests.id('brand', 'a'), only_sources => '{stock_count}') $$,
  $$ values (-3, true) $$, 'the movements carry its number'
);
select results_eq(
  $$ select item ->> 'reason', item ->> 'reason_note'
     from public.get_stock_count(tests.id('count', 'one')) as stock_count
     cross join jsonb_array_elements(stock_count.models -> 0 -> 'items') as item
     where item ->> 'counted' <> item ->> 'recorded' $$,
  $$ values ('lost', null), ('other', 'Given away') $$, 'the reasons stay with the count'
);
select is(
  (select count(*)::integer from public.stock_count_items where reason is not null), 2, 'lines without a difference take no reason'
);
select is_empty(
  $$ select * from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'stock_count' $$, 'no count waits any more'
);
select throws_ok(
  $$ select tests.save_count('one', jsonb_build_array(tests.counted('black', 1))) $$, 'SC001', null, 'a finished count is closed'
);
select throws_ok($$ select public.finish_stock_count(tests.id('count', 'one'), '[]') $$, 'SC001', null, 'and is not finished twice');
select throws_ok(
  $$ select public.remove_counted_model(tests.id('count', 'one'), tests.id('model', 'first')) $$, 'SC001', null, 'nor emptied'
);

select lives_ok($$ select tests.start('two') $$, 'the next count can start');
select throws_ok($$ select public.finish_stock_count(tests.id('count', 'two'), '[]') $$, 'SC004', null, 'an empty count is not finished');
select tests.save_count('two', jsonb_build_array(tests.counted('black', 4), tests.counted('white', 5)));
select lives_ok(
  $$ select tests.finish_goods(jsonb_build_array(tests.goods('white', 1))) $$, 'stock moves on while counting'
);
select lives_ok(
  $$ select public.finish_stock_count(tests.id('count', 'two'), jsonb_build_array(tests.because('white', 'misrecorded'))) $$,
  'more goods than recorded go in'
);
select is(tests.on_hand('first', 'warehouse'), '{"1 · Black Size a 4","1 · Black Large 0","2 · White Size a 6","2 · White Large 0"}',
  'on top of what came in meanwhile');
select is(
  tests.counts(sort => 'difference'), '{"Warehouse finished 1 3","Warehouse finished 1 2"}', 'the largest difference first'
);
select is(tests.counts(differs => true, statuses => '{open}'), '{}', 'a filter on differences');
select throws_ok(
  $$ select public.void_stock_count(tests.id('count', 'two'), ' ') $$, 'PC003', null, 'voiding needs a reason'
);
select lives_ok($$ select public.void_stock_count(tests.id('count', 'two'), 'Counted twice') $$, 'a finished count is taken back');
select is(tests.on_hand('first', 'warehouse'), '{"1 · Black Size a 4","1 · Black Large 0","2 · White Size a 4","2 · White Large 0"}',
  'which restores the stock');
select throws_ok($$ select public.void_stock_count(tests.id('count', 'two'), 'Again') $$, 'SC001', null, 'once');
select is(tests.counts(statuses => '{voided}'), '{"Warehouse voided 1 2"}', 'it stays in the list of voided ones');
select is(tests.counts(), '{"Warehouse finished 1 3"}', 'which are hidden otherwise');
select is(
  (select count(*)::integer from public.list_stock_counts(tests.id('brand', 'a'), only_statuses => '{open,finished,voided}', after_id => (
    select id from public.list_stock_counts(tests.id('brand', 'a'), only_statuses => '{open,finished,voided}', page_size => 1)
  ))), 1, 'the list pages'
);

select tests.age_count('one');
select tests.sign_in_as('sender');
select throws_ok(
  $$ select public.void_stock_count(tests.id('count', 'one'), 'Late') $$, '42501', null, 'the warehouse cannot undo an approved count'
);

select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.start('x') $$, '42501', null, 'a cashier does not count the warehouse');
select lives_ok($$ select tests.start('store', 'a') $$, 'but their own store');
select lives_ok(
  $$ select tests.save_count('store', jsonb_build_array(tests.counted('black', 1))) $$, 'model by model'
);
select throws_ok(
  $$ select tests.start('x', 'second') $$, '42501', null, 'not somebody else''s store'
);
select lives_ok($$ select public.void_stock_count(tests.id('count', 'store'), 'Not now') $$, 'and can call it off');

select tests.sign_in_as('admin_b');
select isnt(tests.counts(), '{}', 'finishing sees the counts');
select throws_ok($$ select tests.start('x') $$, '42501', null, 'but starts none');
select tests.sign_in_as('no_role');
select throws_ok($$ select tests.counts() $$, '42501', null, 'a cutter sees no counts');
select is_empty('select * from public.stock_counts', 'nor their rows');
select is_empty('select * from public.stock_count_items', 'nor what was counted');
select tests.sign_in_as('admin_a');
select throws_ok(
  'update public.stock_count_items set counted_quantity = 1', '42501', null, 'nobody writes a count by hand'
);
reset role;
select is(
  (select count(*)::integer from public.audit_log where table_name = 'stock_counts' and record_id = tests.id('count', 'two')), 3,
  'the history keeps every step'
);

select * from finish();
rollback;
