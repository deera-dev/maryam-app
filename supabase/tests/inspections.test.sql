begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(50);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.workers (id, brand_id, code, name, does_sewing) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari', true);
insert into public.sewing_workshops (id, brand_id, code, name) values
  (tests.id('workshop', 'x'), tests.id('brand', 'a'), 'CMT 1', 'Example workshop');
insert into public.reject_reasons (id, brand_id, name, is_sewing_fault) values
  (tests.id('reason', 'crooked'), tests.id('brand', 'a'), 'Crooked seam', true),
  (tests.id('reason', 'stain'), tests.id('brand', 'a'), 'Stained fabric', false),
  (tests.id('reason', 'b'), tests.id('brand', 'b'), 'Crooked seam', true);
insert into public.wage_rates (brand_id, sewing_workshop_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), null, 'medium', 2000, tests.today()),
  (tests.id('brand', 'a'), tests.id('workshop', 'x'), 'medium', 2500, tests.today());

create function tests.card(place integer) returns uuid language sql security definer
as $$ select id from public.sewing_cards where number like '%-' || lpad(place::text, 4, '0') $$;
create function tests.line(card integer, colorway text, outcome text, pieces integer, reason text default null)
returns jsonb language sql security definer
as $$
  select jsonb_build_object(
    'sewing_card_item_id', items.id, 'outcome', outcome, 'quantity', pieces, 'reject_reason_id', tests.id('reason', reason)
  )
  from public.sewing_card_items as items
  join public.cutting_results as results on results.id = items.cutting_result_id
  where items.sewing_card_id = tests.card(card) and results.fabric_colorway_id = tests.id('colorway', colorway)
$$;
create function tests.inspect(card integer, variadic lines jsonb[]) returns void language sql
as $$ select public.record_inspection(tests.card(card), tests.today(), to_jsonb(lines), ' Seen twice ') $$;
create function tests.left_to_inspect(card integer) returns text language sql
as $$
  select string_agg(item ->> 'remaining', ' ' order by item ->> 'name')
  from public.get_card_inspection(tests.card(card)) as inspection
  cross join jsonb_array_elements(inspection.items) as item
$$;
create function tests.last_round(card integer) returns uuid language sql security definer
as $$
  select id from public.inspections
  where sewing_card_id = tests.card(card) and voided_at is null order by round desc limit 1
$$;
create function tests.deductions(decisions public.deduction_decision[] default '{}') returns setof text language sql
as $$
  select concat_ws(' ', right(card_number, 1), worker_code, quantity, amount, decision, reasons)
  from public.list_deductions(tests.id('brand', 'a'), decisions)
$$;
create function tests.deduction() returns uuid language sql security definer
as $$ select id from public.deduction_proposals where voided_at is null $$;
create function tests.queue(
  search text default '', in_repair boolean default null, sort public.quantity_sort default 'oldest', since date default null
) returns text[] language sql
as $$
  select array(
    select right(number, 1)
    from public.list_cards_to_inspect(tests.id('brand', 'a'), search, in_repair, handed_in_from => since, sort => sort)
  )
$$;
create function tests.unchecked() returns integer language sql
as $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'uninspected_cards' $$;
create function tests.is_checked(card integer) returns boolean language sql
as $$ select is_inspected from public.list_sewing_cards(tests.id('brand', 'a')) as cards where cards.id = tests.card(card) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut(
  'one', jsonb_build_array(tests.uses('black', 6), tests.uses('white', 6)),
  jsonb_build_array(tests.pieces('black', 10), tests.pieces('white', 10))
);
select tests.sign_in_as('cashier_a');
select public.issue_sewing_cards(tests.id('model', 'one'), tests.today(), 'medium', jsonb_build_array(
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 12, 'worker_id', tests.id('worker', 'sari')),
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 8, 'sewing_workshop_id', tests.id('workshop', 'x'))
));
select throws_ok(
  $$ select tests.inspect(1, tests.line(1, 'black', 'passed', 6)) $$, 'KJ012', null, 'a card is inspected after it came back'
);
select public.hand_in_sewing_card(tests.card(1), tests.id('worker', 'sari'), null, tests.today());
select public.hand_in_sewing_card(tests.card(2), null, tests.id('workshop', 'x'), tests.today());
select results_eq(
  $$ select right(number, 1), remaining, is_in_repair from public.list_cards_to_inspect(tests.id('brand', 'a')) $$,
  $$ values ('1', 12, false), ('2', 8, false) $$, 'cards that came back wait for inspection'
);
select throws_ok(
  $$ select public.record_inspection(tests.card(1), tests.today() + 1, jsonb_build_array(tests.line(1, 'black', 'passed', 1))) $$,
  'IN001', null, 'not tomorrow'
);
select throws_ok(
  $$ select public.record_inspection(tests.card(1), tests.today(), '[]') $$, 'IN002', null, 'nothing inspected is an error'
);
select throws_ok(
  $$ select tests.inspect(1, tests.line(1, 'black', 'passed', 7)) $$, 'IN003', null, 'no more than the card holds'
);
select throws_ok(
  $$ select tests.inspect(1, tests.line(1, 'black', 'passed', 4), tests.line(1, 'black', 'repair', 3, 'crooked')) $$,
  'IN003', null, 'counted over all outcomes of a color'
);
select throws_ok(
  $$ select tests.inspect(1, tests.line(2, 'black', 'passed', 1)) $$, 'IN003', null, 'pieces of another card do not count'
);
select throws_ok(
  $$ select tests.inspect(1, tests.line(1, 'black', 'rejected', 1)) $$, '23514', null, 'a rejected piece needs a reason'
);
select throws_ok(
  $$ select tests.inspect(1, tests.line(1, 'black', 'rejected', 1, 'b')) $$, '23503', null, 'of the same brand'
);

select is_empty(
  $$ select from public.list_sewing_cards(tests.id('brand', 'a'), only_with_rejects => true) $$, 'no card has rejects yet'
);
select tests.inspect(
  1, tests.line(1, 'black', 'passed', 4), tests.line(1, 'black', 'repair', 2, 'crooked'), tests.line(1, 'white', 'passed', 6)
);
select is(tests.left_to_inspect(1), '2 0', 'what is repaired is inspected again');
select is(tests.unchecked(), 2, 'so two cards wait on the home page, the repair included');
select is(tests.is_checked(1), false, 'and the list does not call it inspected');
select results_eq(
  $$ select right(number, 1), remaining, is_in_repair from public.list_cards_to_inspect(tests.id('brand', 'a')) $$,
  $$ values ('1', 2, true), ('2', 8, false) $$, 'and waits as a repair'
);
select is(tests.queue(sort => 'quantity'), array['2', '1'], 'the card with the most pieces can go first');
select is(tests.queue('29'), array['1'], 'a card is found by its sewer');
select is(tests.queue(in_repair => false), array['2'], 'repairs can be left out');
select is(tests.queue(since => tests.today() + 1), '{}', 'or other days');
select is(
  (select array_agg(right(number, 1)) from public.list_cards_to_inspect(tests.id('brand', 'a'), after_id => tests.card(1))),
  array['2'], 'the queue goes on after the last row'
);
select is_empty($$ select tests.deductions() $$, 'a repair costs the sewer nothing');
select throws_ok(
  $$ select public.undo_sewing_card_hand_in(tests.card(1), 'Wrong') $$, 'KJ013', null, 'an inspected card stays handed in'
);
select throws_ok(
  $$ select public.set_sewing_card_maker(tests.card(1), null, tests.id('workshop', 'x')) $$, 'KJ013', null, 'with its sewer'
);
select tests.inspect(1, tests.line(1, 'black', 'passed', 1), tests.line(1, 'black', 'rejected', 1, 'crooked'));
select is(
  array(select id from public.list_sewing_cards(tests.id('brand', 'a'), only_with_rejects => true)), array[tests.card(1)],
  'cards with a rejected piece can be picked out'
);
select is(tests.left_to_inspect(1), '0 0', 'the second round finishes the card');
select is(tests.unchecked(), 1, 'which leaves the home page');
select is(tests.is_checked(1), true, 'and reads as inspected in the list');
select is(tests.is_checked(2), false, 'the other one does not');
select results_eq(
  $$ select tests.deductions() $$, $$ values ('1 29 1 2000 pending Crooked seam') $$, 'a ruined piece asks for a deduction'
);
select tests.inspect(2, tests.line(2, 'black', 'rejected', 1, 'crooked'), tests.line(2, 'black', 'rejected', 1, 'stain'));
select is(cardinality(array(select tests.deductions())), 1, 'an outside workshop is not deducted');
select results_eq(
  $$ select (rounds -> 1 ->> 'round')::integer, rounds -> 1 -> 'lines' -> 1 ->> 'reason', rounds -> 1 -> 'deduction' ->> 'decision',
       rounds -> 0 ->> 'note'
     from public.get_card_inspection(tests.card(1)) $$,
  $$ values (2, 'Crooked seam', 'pending', 'Seen twice') $$, 'the card tells its rounds'
);
select throws_ok(
  $$ select public.decide_deduction(tests.deduction(), 'deduct') $$, '42501', null, 'the sewing table does not decide'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.decide_deduction(tests.deduction(), 'deduct') $$, '42501', null, 'nor does an admin'
);
select tests.sign_in_as('owner');
select results_eq(
  $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'deduction' $$, $$ values (1) $$, 'it waits for the owner'
);
select public.decide_deduction(tests.deduction(), 'deduct', ' Agreed ');
select results_eq(
  $$ select decision::text, decided_by_name, note from public.list_deductions(tests.id('brand', 'a')) $$,
  $$ values ('deduct', 'owner', 'Agreed') $$, 'the owner decides'
);
select is_empty(
  $$ select from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'deduction' $$, 'and nothing waits any more'
);
select is_empty($$ select tests.deductions('{pending}') $$, 'decisions can be filtered');
select is(
  (select count(*)::integer from public.list_deductions(tests.id('brand', 'a'), search => 'sari', sort => 'amount')),
  1, 'a deduction is found by its sewer'
);
select is_empty(
  $$ select from public.list_deductions(tests.id('brand', 'a'), search => 'nobody') $$, 'and by nobody else'
);
select is_empty(
  $$ select from public.list_deductions(tests.id('brand', 'a'), inspected_until => tests.today() - 1) $$, 'or by its day'
);
select public.decide_deduction(tests.deduction(), 'waive');
select is((select decision::text from public.list_deductions(tests.id('brand', 'a'))), 'waive', 'and changed before they are paid');

select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select public.void_inspection((select id from public.inspections where round = 1 and sewing_card_id = tests.card(1)), 'Wrong') $$,
  'IN005', null, 'the latest round goes first'
);
select throws_ok($$ select public.void_inspection(tests.last_round(1), '') $$, 'PC003', null, 'with a reason');
select public.void_inspection(tests.last_round(1), 'Miscounted');
select is(tests.left_to_inspect(1), '2 0', 'its pieces wait again');
select is_empty($$ select tests.deductions() $$, 'and its deduction is gone');
select tests.inspect(1, tests.line(1, 'black', 'passed', 2));
select is(tests.left_to_inspect(1), '0 0', 'the round can be done again');

select throws_ok(
  $$ select public.save_reject_reason(gen_random_uuid(), tests.id('brand', 'a'), 'Loose', true) $$, '42501', null, 'reasons are for managers'
);
select tests.sign_in_as('admin_a');
select public.save_reject_reason(tests.id('reason', 'loose'), tests.id('brand', 'a'), ' Loose thread ', true);
select throws_ok(
  $$ select public.save_reject_reason(gen_random_uuid(), tests.id('brand', 'a'), 'loose THREAD', false) $$, '23505', null, 'a name is used once'
);
select public.set_reject_reason_archived(tests.id('reason', 'stain'), true);
select results_eq(
  $$ select name from public.list_reject_reasons(tests.id('brand', 'a')) $$,
  $$ values ('Crooked seam'), ('Loose thread') $$, 'archived reasons leave the list'
);
select tests.sign_in_as('admin_b');
select throws_ok($$ select * from public.get_card_inspection(tests.card(1)) $$, '42501', null, 'another brand sees nothing');
select throws_ok($$ select tests.inspect(1, tests.line(1, 'black', 'passed', 1)) $$, '42501', null, 'and inspects nothing');

select * from finish();
rollback;
