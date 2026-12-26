begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(74);

insert into public.document_prefixes (brand_id, document_type, prefix) values (tests.id('brand', 'a'), 'delivery_note', 'SJ');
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
create function tests.line(
  color text, quantity integer, reason text default null, note text default null, size text default 'a', model text default 'first'
) returns jsonb language sql
as $$
  select jsonb_build_object('product_item_id', tests.item(color, size, model), 'quantity', quantity, 'reason', reason, 'note', note)
$$;
create function tests.send(
  delivery text, pieces jsonb, destination text default 'a', origin text default 'warehouse', brand text default 'a'
) returns void language sql
as $$
  select public.send_goods(
    tests.id('delivery', delivery), tests.id('brand', brand), tests.id('location', origin), tests.id('location', destination),
    pieces, ' Morning van '
  )
$$;
create function tests.receive(delivery text, lines jsonb) returns void language sql
as $$ select public.receive_goods(tests.id('delivery', delivery), lines) $$;
create function tests.settle(delivery text, color text, settlement public.difference_settlement) returns void language sql
as $$ select public.settle_delivery_difference(tests.id('delivery', delivery), tests.item(color), settlement) $$;
create function tests.deliveries(
  search text default '', origins uuid[] default '{}', destinations uuid[] default '{}',
  statuses public.delivery_status[] default '{}', sent_from date default null
) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', from_name, to_name, status, quantity)
    from public.list_delivery_notes(tests.id('brand', 'a'), search, origins, destinations, statuses, sent_from)
  )
$$;
create function tests.waiting() returns text[] language sql
as $$ select array(select concat_ws(' ', kind, amount) from public.my_waiting_work(tests.id('brand', 'a')) where kind::text like '%deliver%') $$;
create function tests.black(location text) returns integer language sql
as $$
  select quantity from public.list_model_items(tests.id('model', 'first'), tests.id('location', location))
  where id = tests.item('black')
$$;
create function tests.age_delivery(delivery text) returns void language sql security definer
as $$
  update public.delivery_notes set created_at = created_at - interval '20 minutes' where id = tests.id('delivery', delivery)
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('sender');
select tests.open_stock('one', 'first', jsonb_build_array(tests.goods('black', 10), tests.goods('white', 8)));

select throws_ok($$ select tests.send('x', '[]') $$, 'ST005', null, 'a delivery needs goods');
select throws_ok(
  $$ select tests.send('x', jsonb_build_array(tests.line('black', 0))) $$, 'ST005', null, 'more than zero of each'
);
select throws_ok(
  $$ select tests.send('x', jsonb_build_array(tests.line('black', 11))) $$, 'ST001', null, 'no more than there is'
);
select throws_ok(
  $$ select tests.send('x', jsonb_build_array(tests.line('black', 1)), 'warehouse') $$, 'DN001', null, 'to another location'
);
select throws_ok(
  $$ select tests.send('x', jsonb_build_array(tests.line('black', 1)), 'fabric') $$, 'ST007', null, 'that keeps finished goods'
);
select throws_ok(
  $$ select tests.send('x', jsonb_build_array(tests.line('black', 1)), 'b') $$, '42501', null, 'of the same brand'
);
select lives_ok(
  $$ select tests.send('one', jsonb_build_array(tests.line('black', 5), tests.line('white', 4))) $$, 'the warehouse sends goods'
);
select is(tests.black('warehouse'), 5, 'they leave the warehouse');
select is(tests.black('a'), 0, 'and are not in the store yet');
select is(public.count_goods_in_transit(tests.id('model', 'first')), 9, 'but on their way');
select is(tests.deliveries(), '{"Warehouse Store a sent 9"}', 'as the delivery note says');
select results_eq(
  $$ select document_number like 'SJ-%', from_name, to_name, status::text, quantity, note, can_receive, can_settle, can_void
     from public.get_delivery_note(tests.id('delivery', 'one')) $$,
  $$ values (true, 'Warehouse', 'Store a', 'sent', 9, 'Morning van', false, false, true) $$, 'its page shows what was sent'
);
select results_eq(
  $$ select model ->> 'code', (model ->> 'sent')::integer, item.value ->> 'color_name', (item.value ->> 'sent')::integer
     from public.get_delivery_note(tests.id('delivery', 'one')) as delivery
     cross join jsonb_array_elements(delivery.models) as model
     cross join jsonb_array_elements(model -> 'items') with ordinality as item order by item.ordinality $$,
  $$ values ('W-001-WLF', 9, '1 · Black', 5), ('W-001-WLF', 9, '2 · White', 4) $$, 'per color and size'
);
select throws_ok(
  $$ select tests.receive('one', jsonb_build_array(tests.line('black', 5), tests.line('white', 4))) $$, '42501', null,
  'the sender does not receive for the store'
);
select is(tests.waiting(), '{}', 'nor waits for it');

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.set_location_archived(tests.id('location', 'a'), true) $$, 'ST006', null, 'a store that awaits goods stays open'
);
select is(tests.waiting(), '{}', 'a delivery on its way is no work for the admin');

select tests.sign_in_as('cashier_a');
select is(tests.waiting(), '{"incoming_delivery 1"}', 'the store sees it coming');
select throws_ok(
  $$ select tests.receive('one', jsonb_build_array(tests.line('black', 5))) $$, 'DN003', null, 'every line is counted'
);
select throws_ok(
  $$ select tests.receive('one', jsonb_build_array(tests.line('black', 5), tests.line('white', 2))) $$, 'SC003', null,
  'a difference needs a reason'
);
select throws_ok(
  $$ select tests.receive('one', jsonb_build_array(tests.line('black', 5), tests.line('white', 2, 'other', ' '))) $$, 'SC003', null,
  'another reason has to be told'
);
select throws_ok(
  $$ select tests.receive('one', jsonb_build_array(tests.line('black', -1), tests.line('white', 4))) $$, '23514', null, 'not below zero'
);
select lives_ok(
  $$ select tests.receive('one', jsonb_build_array(tests.line('black', 6, 'misrecorded'), tests.line('white', 2, 'lost'))) $$,
  'the store receives what really came'
);
select is(tests.black('a'), 6, 'which is its stock now');
select is(public.count_goods_in_transit(tests.id('model', 'first')), 0, 'nothing is on its way any more');
select is(tests.deliveries(), '{"Warehouse Store a difference 9"}', 'the note shows a difference');
select is(tests.waiting(), '{}', 'the store is done');
select throws_ok(
  $$ select tests.receive('one', jsonb_build_array(tests.line('black', 5), tests.line('white', 4))) $$, 'DN002', null, 'goods are received once'
);
select throws_ok($$ select tests.settle('one', 'white', 'accepted') $$, '42501', null, 'a cashier settles no difference');

select tests.sign_in_as('sender');
select throws_ok(
  $$ select public.void_delivery(tests.id('delivery', 'one'), 'Wrong') $$, 'DN002', null, 'received goods are not called back'
);
select tests.sign_in_as('admin_a');
select is(tests.waiting(), '{"delivery_difference 1"}', 'the admin has a difference to settle');
select lives_ok($$ select tests.settle('one', 'black', 'back_at_sender') $$, 'one more came, so the warehouse has one less');
select is(tests.black('warehouse'), 4, 'its stock follows');
select is(tests.waiting(), '{"delivery_difference 1"}', 'the other one is still open');
select throws_ok($$ select tests.settle('one', 'black', 'accepted') $$, 'DN004', null, 'a difference is settled once');
select lives_ok($$ select tests.settle('one', 'white', 'accepted') $$, 'lost goods are accepted as lost');
select is(tests.waiting(), '{}', 'and nothing waits');
select is(tests.deliveries(), '{"Warehouse Store a received 9"}', 'the note is done');
select is(
  tests.on_hand('first'), '{"1 · Black Size a 10","1 · Black Large 0","2 · White Size a 6","2 · White Large 0"}',
  'two white ones are gone, nothing else'
);
select results_eq(
  $$ select location_name, quantity from public.list_stock_movements(tests.id('brand', 'a'), 'sj-') order by location_name, quantity $$,
  $$ values ('Store a', 8), ('Warehouse', -9), ('Warehouse', -1) $$, 'every step is in the movements'
);

select tests.sign_in_as('sender');
select tests.send('two', jsonb_build_array(tests.line('black', 1)), 'second');
select tests.sign_in_as('cashier_a');
select is(tests.waiting(), '{}', 'another store does not wait for this cashier');
select throws_ok(
  $$ select tests.receive('two', jsonb_build_array(tests.line('black', 1))) $$, '42501', null, 'who cannot receive it either'
);
select throws_ok(
  $$ select public.void_delivery(tests.id('delivery', 'two'), 'No') $$, '42501', null, 'nor call it back'
);
select throws_ok(
  $$ select tests.send('x', jsonb_build_array(tests.line('black', 1)), 'a') $$, '42501', null, 'nor send from the warehouse'
);
select lives_ok(
  $$ select tests.send('back', jsonb_build_array(tests.line('black', 2)), 'warehouse', 'a') $$, 'but a store can send goods back'
);
select tests.sign_in_as('sender');
select is(tests.waiting(), '{"incoming_delivery 1"}', 'for which the warehouse waits');
select lives_ok(
  $$ select tests.receive('back', jsonb_build_array(tests.line('black', 2, 'lost'))) $$, 'and receives them'
);
select is(
  (select count(*)::integer from public.delivery_note_items where delivery_note_id = tests.id('delivery', 'back') and reason is null), 1,
  'a line without a difference takes no reason'
);
select throws_ok(
  $$ select public.void_delivery(tests.id('delivery', 'two'), ' ') $$, 'PC003', null, 'calling back needs a reason'
);
select lives_ok($$ select public.void_delivery(tests.id('delivery', 'two'), 'Van broke') $$, 'the sender calls goods back');
select is(tests.black('warehouse'), 6, 'they are in the warehouse again');
select throws_ok($$ select public.void_delivery(tests.id('delivery', 'two'), 'Again') $$, 'DN002', null, 'once');
select tests.send('late', jsonb_build_array(tests.line('white', 1)));
select tests.age_delivery('late');
select throws_ok(
  $$ select public.void_delivery(tests.id('delivery', 'late'), 'Late') $$, '42501', null, 'after a while it needs permission'
);

select is(tests.deliveries(statuses => '{voided}'), '{"Warehouse Store second voided 1"}', 'voided notes can be found');
select is(cardinality(tests.deliveries()), 3, 'and are hidden otherwise');
select is(
  tests.deliveries(origins => array[tests.id('location', 'a')]), '{"Store a Warehouse received 2"}', 'by where they left'
);
select is(
  cardinality(tests.deliveries(destinations => array[tests.id('location', 'a')])), 2, 'or where they went'
);
select is(tests.deliveries('w-009'), '{}', 'or their model');
select is(cardinality(tests.deliveries('w-001')), 3, 'which finds them all');
select is(tests.deliveries(sent_from => tests.today() + 1), '{}', 'or their day');
select is(
  (select count(*)::integer from public.list_delivery_notes(tests.id('brand', 'a'), after_id => (
    select id from public.list_delivery_notes(tests.id('brand', 'a'), page_size => 1)
  ))), 2, 'page by page'
);
select is(
  (select array_agg(quantity) from public.list_delivery_notes(tests.id('brand', 'a'), sort => 'quantity')),
  (select array_agg(quantity order by quantity desc) from public.list_delivery_notes(tests.id('brand', 'a'))),
  'the biggest delivery can go first'
);
select is(
  (select array_agg(document_number) from public.list_delivery_notes(tests.id('brand', 'a'), sort => 'code')),
  (select array_agg(document_number order by document_number) from public.list_delivery_notes(tests.id('brand', 'a'))),
  'or they go by number'
);

select tests.sign_in_as('admin_b');
select isnt(tests.deliveries(), '{}', 'finishing sees the notes');
select tests.sign_in_as('no_role');
select throws_ok('select tests.deliveries()', '42501', null, 'a cutter does not');
select is_empty('select * from public.delivery_notes', 'nor their rows');
select is_empty('select * from public.delivery_note_items', 'nor their goods');
select is(public.count_goods_in_transit(tests.id('model', 'first')), 0, 'nor what is on its way');
select tests.sign_in_as('admin_a');
select throws_ok('update public.delivery_note_items set received_quantity = 1', '42501', null, 'nobody writes a note by hand');

select tests.sign_in_as('sender');
select tests.open_stock('second', 'second', jsonb_build_array(tests.goods('white', 3)));
select tests.send('there', jsonb_build_array(tests.line('white', 3, model => 'second')));
select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.void_cutting(tests.id('model', 'second'), 'Wrong') $$, 'ST004', null, 'a cut on its way to a store stays'
);
select tests.receive('there', jsonb_build_array(tests.line('white', 3, model => 'second')));
select throws_ok(
  $$ select public.void_cutting(tests.id('model', 'second'), 'Wrong') $$, 'ST004', null, 'and one that arrived'
);
select tests.send('home', jsonb_build_array(tests.line('white', 3, model => 'second')), 'warehouse', 'a');
select tests.receive('home', jsonb_build_array(tests.line('white', 3, model => 'second')));
select throws_ok(
  $$ select public.void_cutting(tests.id('model', 'second'), 'Wrong') $$, 'ST004', null, 'also once the goods are back'
);
select lives_ok($$ select public.void_opening_stock(tests.id('opening', 'second'), 'Wrong') $$, 'until they leave the stock');
select lives_ok(
  $$ select public.void_cutting(tests.id('model', 'second'), 'Wrong') $$, 'then its deliveries do not keep the cut'
);

select * from finish();
rollback;
