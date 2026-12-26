begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(63);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.workers (id, brand_id, code, name, does_sewing, does_finishing, archived_at) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari', true, false, null),
  (tests.id('worker', 'tuti'), tests.id('brand', 'a'), '30', 'Tuti', true, false, null),
  (tests.id('worker', 'gone'), tests.id('brand', 'a'), '31', 'Gone', true, false, now()),
  (tests.id('worker', 'packer'), tests.id('brand', 'a'), '32', 'Packer', false, true, null),
  (tests.id('worker', 'b'), tests.id('brand', 'b'), '29', 'Sari', true, false, null);
insert into public.sewing_workshops (id, brand_id, code, name) values
  (tests.id('workshop', 'x'), tests.id('brand', 'a'), 'CMT 1', 'Example workshop');

create function tests.bundle(
  quantity integer, colorway text default null, size text default 'a', worker text default null, workshop text default null
) returns jsonb language sql
as $$
  select jsonb_build_object(
    'size_id', tests.id('size', size), 'fabric_colorway_id', tests.id('colorway', colorway), 'quantity', quantity,
    'worker_id', tests.id('worker', worker), 'sewing_workshop_id', tests.id('workshop', workshop)
  )
$$;
create function tests.issue(model text, variadic cards jsonb[]) returns text[] language sql
as $$
  select array(select issued.number from public.issue_sewing_cards(
    tests.id('model', model), tests.today(), 'medium', to_jsonb(cards)
  ) as issued)
$$;
create function tests.card(place integer) returns uuid language sql security definer
as $$ select id from public.sewing_cards where number like '%-' || lpad(place::text, 4, '0') $$;
create function tests.colors(place integer) returns text language sql security definer
as $$
  select string_agg(colorways.code || ':' || items.quantity, ' ' order by colorways.code)
  from public.sewing_card_items as items
  join public.cutting_results as results on results.id = items.cutting_result_id
  join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
  where items.sewing_card_id = tests.card(place)
$$;
create function tests.wage(place integer) returns bigint language sql security definer
as $$ select wage_rate from public.sewing_cards where id = tests.card(place) $$;
create function tests.shown(
  search text default '', only_worker_ids uuid[] default '{}', only_workshop_ids uuid[] default '{}',
  only_statuses public.sewing_card_status[] default '{}', sort public.sewing_card_sort default 'newest'
) returns text[] language sql
as $$
  select array(select right(number, 1) from public.list_sewing_cards(
    tests.id('brand', 'a'), search, null, only_worker_ids, only_workshop_ids, '{}', only_statuses, sort => sort
  ))
$$;
create function tests.hand_in(
  place integer, worker text default 'sari', workshop text default null, days integer default 0,
  is_incomplete boolean default false, note text default null
) returns void language sql
as $$
  select public.hand_in_sewing_card(
    tests.card(place), tests.id('worker', worker), tests.id('workshop', workshop), tests.today() + days, is_incomplete, note
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut(
  'one', jsonb_build_array(tests.uses('black', 6), tests.uses('white', 6)),
  jsonb_build_array(tests.pieces('black', 20), tests.pieces('white', 10), tests.pieces('black', 9, 'large'))
);
select throws_ok($$ select tests.issue('one', tests.bundle(5)) $$, '42501', null, 'the cutting table hands out no cards');

select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.issue('one', tests.bundle(5)) $$, 'KJ002', null, 'a card needs its wage');

select tests.sign_in_as('admin_a');
select public.save_wage_rates(tests.id('brand', 'a'), tests.today(), 1000, 2000, 3000);
select public.save_wage_rates(tests.id('brand', 'a'), tests.today(), 1500, 2500, 3500, tests.id('workshop', 'x'));

select tests.sign_in_as('cashier_a');
select is(
  tests.issue('one', tests.bundle(9), tests.bundle(4, 'white'), tests.bundle(17)),
  array(select 'KJ-' || to_char(tests.today(), 'YYMM') || '-000' || place from generate_series(1, 3) as place),
  'every bundle becomes a numbered card'
);
select is(tests.colors(1), '1:6 2:3', 'a mixed bundle takes the colors by their share');
select is(tests.colors(2), '2:4', 'a bundle can hold one color');
select is(tests.colors(3), '1:14 2:3', 'the last bundle takes what is left');
select is(tests.wage(1), 2000::bigint, 'a card keeps the wage of its level');
select throws_ok($$ select tests.issue('one', tests.bundle(1)) $$, 'KJ006', null, 'no more cards than cut pieces');
select throws_ok($$ select tests.issue('one', tests.bundle(10, size => 'large')) $$, 'KJ006', null, 'counted per size');
select throws_ok($$ select tests.issue('one', tests.bundle(0, size => 'large')) $$, 'KJ006', null, 'an empty bundle is no card');
select throws_ok(
  $$ select tests.issue('one', tests.bundle(9, size => 'large', worker => 'gone')) $$, 'KJ003', null, 'a worker who left takes no card'
);
select throws_ok(
  $$ select tests.issue('one', tests.bundle(9, size => 'large', worker => 'packer')) $$, 'KJ003', null, 'nor does one who does not sew'
);
select throws_ok(
  $$ select tests.issue('one', tests.bundle(9, size => 'large', worker => 'b')) $$, 'KJ003', null, 'nor one of another brand'
);
select throws_ok(
  $$ select public.issue_sewing_cards(tests.id('model', 'one'), tests.today() + 1, 'medium', jsonb_build_array(tests.bundle(1))) $$,
  'KJ004', null, 'sewing does not start tomorrow'
);
select throws_ok(
  $$ select public.issue_sewing_cards(tests.id('model', 'one'), tests.today(), 'medium', '[]') $$, 'KJ005', null, 'nothing to make is an error'
);
select tests.issue('one', tests.bundle(5, size => 'large', workshop => 'x'), tests.bundle(4, size => 'large', worker => 'tuti'));
select is(tests.wage(4), 2500::bigint, 'an outside workshop has its own price');
select results_eq(
  $$ select code, wage_level::text, pieces, at_sewers, handed_in, sizes -> 0 ->> 'remaining', jsonb_array_length(sizes -> 0 -> 'colors')
     from public.get_model_to_sew(tests.id('model', 'one')) $$,
  $$ values ('W-001-WLF', 'medium', 39, 39, 0, '0', 2) $$, 'the model shows what is left to hand out'
);
select is_empty(
  $$ select * from public.list_models_to_sew(tests.id('brand', 'a'), '', true) $$, 'a model that is all on cards waits for nothing'
);
select results_eq(
  $$ select code, uncarded from public.list_models_to_sew(tests.id('brand', 'a')) $$, $$ values ('W-001-WLF', 0) $$, 'but stays in the list'
);

select throws_ok($$ select tests.hand_in(1, null) $$, 'KJ008', null, 'a card comes back from someone');
select throws_ok($$ select tests.hand_in(1, 'sari', 'x') $$, 'KJ008', null, 'and from one place only');
select throws_ok($$ select tests.hand_in(1, days => 1) $$, 'KJ010', null, 'not tomorrow');
select throws_ok($$ select tests.hand_in(1, days => -1) $$, 'KJ010', null, 'not before it was taken');
select lives_ok($$ select tests.hand_in(1, is_incomplete => true, note => ' Two sleeves ') $$, 'a card comes back with a part missing');
select results_eq(
  $$ select status::text, maker_code, quantity, wage_rate, incomplete_note, handed_in_by_name from public.get_sewing_card(tests.card(1)) $$,
  $$ values ('incomplete', '29', 9, 2000::bigint, 'Two sleeves', 'cashier_a') $$, 'the card tells who brought it'
);
select throws_ok($$ select tests.hand_in(1) $$, 'KJ009', null, 'a card is handed in once');
select throws_ok($$ select public.void_sewing_card(tests.card(1), 'Wrong') $$, 'KJ009', null, 'a card that came back is not voided');
select throws_ok(
  $$ select public.set_sewing_card_maker(tests.card(1), null, null) $$, 'KJ008', null, 'nor does it lose its sewer'
);
select public.complete_sewing_card(tests.card(1));
select results_eq(
  $$ select status::text, completed_on from public.get_sewing_card(tests.card(1)) $$,
  $$ values ('handed_in', tests.today()) $$, 'the rest came in'
);
select throws_ok($$ select public.complete_sewing_card(tests.card(1)) $$, 'KJ011', null, 'only once');
select tests.hand_in(2, null, 'x');
select is(tests.wage(2), 2500::bigint, 'the wage follows the one who brings it');
select throws_ok($$ select public.undo_sewing_card_hand_in(tests.card(2), ' ') $$, 'PC003', null, 'undoing needs a reason');
select public.undo_sewing_card_hand_in(tests.card(2), 'Wrong scan');
select is((select status::text from public.get_sewing_card(tests.card(2))), 'at_sewer', 'a wrong scan is undone');
select throws_ok($$ select public.undo_sewing_card_hand_in(tests.card(2), 'Again') $$, 'KJ012', null, 'only a card that came back');
select public.set_sewing_card_maker(tests.card(2), tests.id('worker', 'tuti'), null);
select results_eq(
  $$ select maker_name, wage_rate from public.get_sewing_card(tests.card(2)) $$, $$ values ('Tuti', 2000::bigint) $$, 'the sewer can be corrected'
);
select public.void_sewing_card(tests.card(3), 'Miscounted');
select throws_ok($$ select tests.hand_in(3) $$, 'KJ007', null, 'a voided card is over');
select is(
  (select uncarded from public.list_models_to_sew(tests.id('brand', 'a'))), 17, 'its pieces can go on another card'
);
select is(
  (select array_agg(code) from public.list_models_to_sew(tests.id('brand', 'a'), sort => 'quantity')), '{W-001-WLF}',
  'the models to sew can be sorted'
);

select is(tests.shown(), array['5', '4', '2', '1'], 'newest first, without the voided');
select is(tests.shown('29'), array['1'], 'found by the code of the sewer');
select is(tests.shown('-0004'), array['4'], 'or by number');
select is(tests.shown(only_statuses => '{voided}'), array['3'], 'the voided are a filter away');
select is(
  tests.shown(only_worker_ids => array[tests.id('worker', 'sari')], only_workshop_ids => array[tests.id('workshop', 'x')]),
  array['4', '1'], 'workers and workshops filter together'
);
select is(tests.shown(sort => 'size'), array['1', '2', '4', '5'], 'sorted by size, in the order of the sizes');
select results_eq(
  $$ select right(number, 1), size_name, jsonb_path_query_array(colors, '$[*].name')
     from public.list_sewing_cards(tests.id('brand', 'a'), only_size_ids => array[tests.id('size', 'large')], sort => 'size') $$,
  $$ values ('4', 'Large', '["1 · Black"]'::jsonb), ('5', 'Large', '["1 · Black"]'::jsonb) $$,
  'one size alone, each card with its colors'
);
select is(
  (select array_agg(right(number, 1)) from public.list_sewing_cards(tests.id('brand', 'a'), after_id => tests.card(4))),
  array['2', '1'], 'the next page starts after the last card'
);
select is(
  (select array_agg(right(number, 1)) from public.list_sewing_cards(
    tests.id('brand', 'a'), handed_in_from => tests.today(), handed_in_until => tests.today(), sort => 'last_handed_in'
  )),
  array['1'], 'what came back on a day can be listed'
);
select public.record_sewing_card_prints(array[tests.card(1), tests.card(2)]);
select results_eq(
  $$ select right(number, 1), cutter_name, print_count from public.list_sewing_cards_to_print(tests.id('model', 'one')) $$,
  $$ values ('2', 'Wawan', 1), ('4', 'Wawan', 0), ('5', 'Wawan', 0) $$, 'the cards still out are printed'
);
select is(
  (select array_agg(right(number, 1)) from public.list_sewing_cards_to_print(tests.id('model', 'one'), only_unprinted => true)),
  array['4', '5'], 'or only the new ones'
);
select results_eq(
  $$ select right(number, 1), period_label from public.list_sewing_cards_to_print(only_sewing_card_id => tests.card(1)) $$,
  $$ values ('1', to_char(tests.today(), 'YY')) $$, 'or a single one'
);
select throws_ok(
  $$ select public.save_model_wage(tests.id('model', 'one'), 'hard', null) $$, '42501', null, 'the wage of a model is for managers'
);

select tests.sign_in_as('admin_a');
select public.save_model_wage(tests.id('model', 'one'), 'hard', 4000);
select is(array[tests.wage(1), tests.wage(4)], array[4000, 3500]::bigint[], 'its own wage is for tailors, workshops keep their price');
select public.save_model_wage(tests.id('model', 'one'), 'hard', null);
select is(tests.wage(1), 3000::bigint, 'without one the level counts again');
select public.save_wage_rates(tests.id('brand', 'a'), tests.today(), 1000, 2000, 3100);
select is(array[tests.wage(1), tests.wage(4)], array[3100, 3500]::bigint[], 'a wage corrected the same day corrects its cards');
select tests.sign_in_as('no_role');
select throws_ok($$ select public.void_cutting(tests.id('model', 'one'), 'Wrong') $$, 'KJ001', null, 'a cut with cards stays');

select tests.sign_in_as('finance_a_b');
select is(cardinality(tests.shown()), 4, 'finance reads the cards');
select throws_ok($$ select tests.hand_in(2) $$, '42501', null, 'but does not take them in');
select tests.sign_in_as('admin_b');
select throws_ok($$ select * from public.get_sewing_card(tests.card(1)) $$, '42501', null, 'another brand sees nothing');
select throws_ok($$ select public.record_sewing_card_prints(array[tests.card(1)]) $$, '42501', null, 'and prints nothing');
select is_empty($$ select * from public.sewing_cards $$, 'the table is closed to them too');
select tests.sign_in_as('admin_a');
select isnt_empty(
  $$ select from public.list_record_history('sewing_cards', tests.card(2)) where reason = 'Wrong scan' $$, 'the history keeps the reason'
);
select throws_ok(
  $$ update public.sewing_cards set wage_rate = 1 $$, '42501', null, 'nobody writes to a card directly'
);
select tests.sign_in_anonymously();
select throws_ok(
  $$ select * from public.list_sewing_cards(tests.id('brand', 'a')) $$, '42501', null, 'visitors get nothing'
);

select * from finish();
rollback;
