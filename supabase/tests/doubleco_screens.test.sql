begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(66);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ'),
  (tests.id('brand', 'a'), 'cash_advance', 'KB'),
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'sewing'),
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.workers (id, brand_id, code, name) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari'),
  (tests.id('worker', 'budi'), tests.id('brand', 'a'), '30', 'Budi');
insert into public.sewing_workshops (id, brand_id, code, name) values
  (tests.id('workshop', 'x'), tests.id('brand', 'a'), 'CMT 1', 'Example workshop');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'wages'), tests.id('brand', 'a'), 'Wages', 'bank_account');
insert into public.reject_reasons (id, brand_id, name, is_sewing_fault) values
  (tests.id('reason', 'crooked'), tests.id('brand', 'a'), 'Crooked seam', true);
insert into public.wage_rates (brand_id, sewing_workshop_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), null, 'easy', 1000, tests.today()),
  (tests.id('brand', 'a'), null, 'medium', 2000, tests.today()),
  (tests.id('brand', 'a'), null, 'hard', 3000, tests.today()),
  (tests.id('brand', 'a'), tests.id('workshop', 'x'), 'medium', 5000, tests.today());

create function tests.payday() returns date language sql
as $$ select tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7) $$;
create function tests.save(
  name text, cutter text default 'wawan ', fabric text default 'WOLFIS', code text default null,
  sizes text[] default '{size a}', level text default 'medium', combination text default null
) returns text language sql
as $$
  select public.save_doubleco_order(
    tests.id('order', name), tests.id('brand', 'a'), cutter, tests.today(), fabric, code, combination, sizes,
    'p-1', null, 'Example', level::public.wage_level
  )
$$;
create function tests.bundles(name text, sizes text[], quantities integer[]) returns integer language sql
as $$
  select cardinality(public.record_doubleco_bundles(tests.id('order', name), tests.today(), (
    select jsonb_agg(jsonb_build_object('size', bundle.size, 'quantity', bundle.quantity) order by bundle.place)
    from unnest(sizes, quantities) with ordinality as bundle (size, quantity, place)
  )))
$$;
create function tests.shown_order(name text) returns text language sql
as $$
  select concat_ws(' ', shown ->> 'code', shown ->> 'status', shown ->> 'level', shown ->> 'own_wage', shown ->> 'cut',
    shown ->> 'assigned', shown ->> 'submitted', shown ->> 'cards', shown -> 'colors')
  from public.get_doubleco_order(tests.id('order', name)) as shown
$$;
create function tests.listed(status text default 'all', search text default '', sort text default 'number_desc')
returns text language sql
as $$
  select string_agg(item ->> 'code', ' ')
  from jsonb_array_elements(public.list_doubleco_orders(
    tests.id('brand', 'a'), status, search, sort => sort
  ) -> 'orders') as item
$$;
create function tests.card(place integer) returns uuid language sql security definer
as $$
  select id from public.sewing_cards
  where brand_id = tests.id('brand', 'a') and number like '%-' || lpad(place::text, 4, '0')
$$;
create function tests.cards(status text default 'all', search text default '', only_to_inspect boolean default false)
returns text language sql
as $$
  select string_agg(right(item ->> 'number', 1), ' ')
  from jsonb_array_elements(public.list_doubleco_cards(
    tests.id('brand', 'a'), status, search, only_to_inspect => only_to_inspect
  ) -> 'cards') as item
$$;
create function tests.shown_card(place integer) returns text language sql
as $$
  select concat_ws(' ', shown ->> 'step', shown ->> 'quantity', shown ->> 'wage_rate', shown ->> 'maker_name',
    shown ->> 'inspection_step', shown ->> 'level', shown ->> 'code')
  from public.list_doubleco_cards(tests.id('brand', 'a'), page_size => 100) as listed
  cross join jsonb_array_elements(listed -> 'cards') as shown
  where shown ->> 'id' = tests.card(place)::text
$$;
create function tests.lines() returns setof text language sql
as $$
  select concat_ws(' ', worker_name, status, sewing_wage, additions, new_advances, repayment, transfer_amount)
  from public.list_payroll(tests.id('brand', 'a'), tests.payday())
$$;
create function tests.advances() returns text language sql
as $$
  select string_agg(concat_ws(' ', item ->> 'name', item ->> 'borrowed', item ->> 'repaid', item ->> 'balance'), ', '
    order by item ->> 'name')
  from jsonb_array_elements(public.list_doubleco_advances(tests.id('brand', 'a'))) as item
$$;
create function tests.movement(kind text) returns uuid language sql
as $$
  select id from public.cash_advance_movements as movements
  where movements.kind = movement.kind::public.cash_advance_kind and voided_at is null
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select is(tests.save('one'), 'W-001-WLF', 'an order takes the number the app gives, names are matched loosely');
select is(tests.shown_order('one'), 'W-001-WLF draft medium 0 0 0 0 []', 'an uncut order is a draft and keeps its level');
select throws_ok($$ select tests.save('two', cutter => 'Slamet') $$, 'DS001', null, 'a new cutter needs an admin');
select throws_ok($$ select tests.save('two', sizes => '{Jumbo}') $$, 'DS001', null, 'a new size needs an admin');
select throws_ok($$ select tests.save('two', fabric => 'Satin') $$, 'DS001', null, 'a new fabric needs the warehouse or an admin');
select throws_ok(
  $$ select public.save_doubleco_wage(tests.id('order', 'one'), 'hard', 2500) $$, '42501', null,
  'a wage of its own is for an admin'
);

select tests.sign_in_as('admin_a');
select is(
  tests.save('two', cutter => 'Slamet', fabric => 'Satin Example', sizes => '{Size a,Jumbo}', level => null, combination => 'lining'),
  'S-001-STN', 'an admin adds a cutter, a fabric and a size while typing the order'
);
select is(
  (select jsonb_path_query_array(shown, '$.sizes[*].name') || jsonb_path_query_array(shown, '$.combinations[*].name')
    from public.get_doubleco_order(tests.id('order', 'two')) as shown),
  '["Size a", "Jumbo", "Lining"]', 'the order keeps its sizes and combination'
);
select throws_ok($$ select tests.bundles('two', '{Jumbo}', '{5}') $$, 'DS002', null, 'cards need a wage level first');
select is(public.save_doubleco_wage(tests.id('order', 'two'), 'hard', 2500), 0, 'an admin gives the order its own wage');
select is(tests.shown_order('two'), 'S-001-STN draft hard 2500 0 0 0 0 []', 'the wage waits on the order');
select is(tests.save('two', cutter => 'Slamet', fabric => 'Satin Example', code => 'STT', sizes => null, level => null),
  'S-001-STT', 'an order can carry another fabric code');
select is(
  (select jsonb_path_query_array(shown, '$.sizes[*].name') from public.get_doubleco_order(tests.id('order', 'two')) as shown),
  '["Size a", "Jumbo"]', 'sizes stay when they are not given'
);
select throws_ok(
  $$ select public.set_doubleco_photo(tests.id('order', 'two'), tests.id('photo', 'x')) $$, 'PD001', null, 'a photo has to be stored first'
);
reset role;
insert into storage.objects (bucket_id, name)
select 'product-photos', concat_ws('/', tests.id('brand', 'a'), record.id, tests.id('photo', 'x'), width || '.jpg')
from unnest('{large,small}'::text[]) as width
cross join (values (tests.id('order', 'two')), (tests.id('model', 'real'))) as record (id);
select tests.sign_in_as('admin_a');
select lives_ok($$ select public.set_doubleco_photo(tests.id('order', 'two'), tests.id('photo', 'x')) $$, 'an order gets its photo');
select is(tests.bundles('two', '{Jumbo,"size a",Jumbo}', '{5,4,6}'), 3, 'every bundle becomes a card');
select is(tests.shown_order('two'), 'S-001-STT sewing hard 2500 15 15 0 3 []', 'the cut follows the bundles');
select is(tests.shown_card(1), 'taken 5 2500 pending hard S-001-STT', 'a card takes the wage of its order');
select is(
  (select level || ' ' || own_wage from public.product_model_wages
    where product_model_id = (public.get_doubleco_order(tests.id('order', 'two')) ->> 'product_model_id')::uuid),
  'hard 2500', 'the wage went along to the cut'
);
select is(public.save_doubleco_wage(tests.id('order', 'two'), null, 2600), 3, 'a new wage reaches the open cards');
select is(tests.shown_card(1), 'taken 5 2600 pending hard S-001-STT', 'and the card shows it');

select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.bundles('one', '{"Size a"}', '{5}') $$, '42501', null, 'a first cut needs a cutting role');
select tests.sign_in_as('no_role');
select throws_ok(
  $$ select public.record_doubleco_bundles(tests.id('order', 'one'), tests.today() + 1, '[{"size":"Size a","quantity":1}]') $$,
  'KJ004', null, 'nothing is cut tomorrow'
);
select throws_ok($$ select tests.bundles('one', '{"Size a"}', '{0}') $$, 'KJ005', null, 'a bundle needs pieces');
select is(tests.bundles('one', '{"Size a","Size a"}', '{12,9}'), 2, 'sewing and cutting together record the bundles');
select is(tests.shown_order('one'), 'W-001-WLF sewing medium 21 21 0 2 []', 'the unknown color is not shown');
select lives_ok($$ select public.void_sewing_card(tests.card(5), 'Example') $$, 'a mistyped card is voided');
select is(tests.shown_order('one'), 'W-001-WLF sewing medium 21 12 0 1 []', 'its pieces are free again');
select is(tests.bundles('one', '{"Size a"}', '{10}'), 1, 'the free pieces are used first');
select is(tests.shown_order('one'), 'W-001-WLF sewing medium 22 22 0 2 []', 'only the missing piece is added to the cut');

select lives_ok($$
  select public.record_cutting(
    tests.id('model', 'real'), tests.id('brand', 'a'), tests.id('cutter', 'rudi'), tests.today(),
    tests.id('fabric', 'wolfis'), 'WLF', jsonb_build_array(tests.uses('black', 4), tests.uses('white', 4)),
    jsonb_build_array(tests.pieces('black', 6), tests.pieces('white', 4))
  )
$$, 'a cut recorded in Maryam');
select is(
  (select concat_ws(' ', shown ->> 'code', shown ->> 'status', shown ->> 'cut', shown -> 'colors', shown ->> 'has_fabric')
    from public.get_doubleco_order(tests.id('model', 'real')) as shown),
  'R-001-WLF cutting 10 ["Black", "White"] true', 'shows as an order with its colors'
);

select tests.sign_in_as('admin_a');
select lives_ok($$ select public.set_doubleco_photo(tests.id('model', 'real'), tests.id('photo', 'x')) $$, 'so does a cut');
select is(
  (select count(*) from jsonb_array_elements(public.list_doubleco_orders(tests.id('brand', 'a'), 'all') -> 'orders') as item
    where item ->> 'photo_path' like '%' || tests.id('photo', 'x')),
  2::bigint, 'the photo of an order goes along to its cut'
);
select tests.sign_in_as('no_role');

select is(tests.listed(), 'W-001-WLF S-001-STT R-001-WLF', 'orders are listed by number');
select is(tests.listed('active', 'w001'), 'W-001-WLF', 'a code is found without its dashes');
select is(tests.listed('cutting'), 'R-001-WLF', 'and by status');
select is(
  public.list_doubleco_orders(tests.id('brand', 'a'), 'active', page => 2, page_size => 2) - 'orders',
  '{"summary": {"active": 3, "done": 0, "cancelled": 0, "all": 3}, "total": 3}', 'the counts do not follow the page'
);

select lives_ok(
  $$ select public.correct_doubleco_card(tests.card(4), 14, tests.id('worker', 'sari'), null, 'Example') $$,
  'a card gets other pieces and a sewer'
);
select is(tests.shown_card(4), 'taken 14 2000 Sari pending medium W-001-WLF', 'both are kept');
select is(tests.shown_order('one'), 'W-001-WLF sewing medium 24 24 0 2 []', 'the cut follows the card');
select throws_ok(
  $$ select public.correct_doubleco_card(tests.card(4), 0, tests.id('worker', 'sari'), null, 'Example') $$, 'KJ015', null,
  'a card keeps at least one piece'
);
select lives_ok($$
  select public.issue_sewing_cards(tests.id('model', 'real'), tests.today(), 'medium',
    jsonb_build_array(jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 10)))
$$, 'a card with two colors');
select lives_ok(
  $$ select public.correct_doubleco_card(tests.card(7), 3, null, tests.id('workshop', 'x'), 'Example') $$,
  'fewer pieces are taken off the largest color first'
);
select is(tests.shown_card(7), 'taken 3 5000 Example workshop pending medium R-001-WLF', 'a workshop has its own price');
select lives_ok($$
  select public.hand_in_sewing_card(tests.card(4), tests.id('worker', 'sari'), null, tests.today());
  select public.hand_in_sewing_card(tests.card(6), tests.id('worker', 'budi'), null, tests.today(), true, 'Two sleeves');
  select public.hand_in_sewing_card(tests.card(7), null, tests.id('workshop', 'x'), tests.today())
$$, 'three cards come back');
select is(tests.cards(), '6 7 4 3 2 1', 'unfinished cards come first');
select is(
  concat_ws(' | ', tests.cards('taken'), tests.cards('submitted'), tests.cards('paid'), tests.cards('unfinished'), tests.cards('cancelled')),
  '3 2 1 | 6 4 | 7 | 6 | 5', 'every tab holds its cards, a workshop card is settled at once'
);
select is(tests.cards('all', 'sari'), '4', 'cards are found by the sewer');
select is(tests.cards('all', 's001'), '3 2 1', 'and by the code');
select is(tests.cards('all', '', true), '6 7 4', 'or when they wait for an inspection');
select is(
  public.get_doubleco_card(tests.id('brand', 'a'), 'KJ-0000-0000'), null, 'an unknown number finds nothing'
);

select lives_ok(
  $$ select public.save_doubleco_samples(tests.id('brand', 'a'), tests.id('worker', 'sari'), tests.today(), 2, 1);
     select public.save_doubleco_samples(tests.id('brand', 'a'), tests.id('worker', 'sari'), tests.today(), 1, 3);
     select public.record_cash_advance(tests.id('brand', 'a'), tests.id('worker', 'sari'), 'advance', 50000, tests.today()) $$,
  'samples are counted again and an advance is given'
);
select results_eq(
  'select tests.lines()',
  array['Budi open 20000 0 0 0 20000', 'Sari open 28000 250000 50000 0 328000'], 'the last count of samples holds'
);
select lives_ok($$
  select public.correct_doubleco_advance(tests.movement('advance'), 70000, tests.today(), 'Example', null, 'Example')
$$, 'an advance is corrected');
select is(tests.advances(), 'Budi 0 0 0, Rudi 0 0 0, Sari 70000 0 70000, Slamet 0 0 0, Wawan 0 0 0', 'only the new amount is owed');
select is(
  (select sum((item ->> 'amount')::bigint) filter (where item ->> 'kind' = 'card')
    from jsonb_array_elements(public.list_doubleco_pay_items(tests.id('brand', 'a'), tests.payday())) as item),
  48000::numeric, 'the items add up to the wages'
);
select is(public.close_payroll(tests.id('brand', 'a'), tests.payday()), 2, 'the week is closed');
select is(tests.shown_card(4), 'paid 14 2000 Sari pending medium W-001-WLF', 'its cards are paid');
select throws_ok(
  $$ select public.void_doubleco_order(tests.id('order', 'one'), 'Example', true) $$, 'DS004', null,
  'an order with paid cards stays'
);
select lives_ok($$
  select public.pay_wages(array(select id from public.wage_payments where voided_at is null), tests.id('cash', 'wages'), tests.today())
$$, 'the wages are paid');
select is(
  public.reopen_doubleco_payroll(tests.id('brand', 'a'), tests.payday(), 'Example'), 2, 'the week opens again, paid or not'
);
select results_eq(
  'select tests.lines()',
  array['Budi open 20000 0 0 0 20000', 'Sari open 28000 250000 70000 0 348000'], 'with the same amounts'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.void_doubleco_order(tests.id('order', 'one'), 'Example') $$, 'DS003', null, 'an order with cards is not voided by mistake'
);
select tests.sign_in_as('owner');
select lives_ok(
  $$ select public.void_doubleco_order(tests.id('order', 'one'), 'Example', true) $$, 'an owner voids it with its cards'
);
select is(tests.shown_order('one'), 'W-001-WLF cancelled medium 0 0 0 0 []', 'and the number is free again');

select * from finish();
rollback;
