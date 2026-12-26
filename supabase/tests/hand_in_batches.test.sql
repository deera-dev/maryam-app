begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(41);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ'), (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.workers (id, brand_id, code, name, does_sewing, archived_at) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari', true, null),
  (tests.id('worker', 'tuti'), tests.id('brand', 'a'), '30', 'Tuti', true, null),
  (tests.id('worker', 'gone'), tests.id('brand', 'a'), '31', 'Gone', true, now()),
  (tests.id('worker', 'b'), tests.id('brand', 'b'), '29', 'Sari', true, null);
insert into public.sewing_workshops (id, brand_id, code, name) values
  (tests.id('workshop', 'x'), tests.id('brand', 'a'), 'CMT 1', 'Example workshop');
insert into public.reject_reasons (id, brand_id, name, is_sewing_fault) values
  (tests.id('reason', 'crooked'), tests.id('brand', 'a'), 'Crooked seam', true),
  (tests.id('reason', 'stain'), tests.id('brand', 'a'), 'Stained fabric', false);
insert into public.wage_rates (brand_id, sewing_workshop_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), null, 'medium', 2000, tests.today()),
  (tests.id('brand', 'a'), tests.id('workshop', 'x'), 'medium', 2500, tests.today());

create function tests.card(place integer) returns uuid language sql security definer
as $$
  select id from public.sewing_cards
  where brand_id = tests.id('brand', 'a') and number like '%-' || lpad(place::text, 4, '0')
$$;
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
create function tests.back(card integer, variadic faults jsonb[] default '{}') returns jsonb language sql
as $$ select jsonb_build_object('sewing_card_id', tests.card(card), 'faults', to_jsonb(faults)) $$;
create function tests.only_back(card integer, note text default null) returns jsonb language sql
as $$
  select jsonb_build_object(
    'sewing_card_id', tests.card(card), 'faults', null, 'is_incomplete', note is not null, 'incomplete_note', note
  )
$$;
create function tests.save(cards jsonb[], worker text default 'tuti', workshop text default null, days integer default 0)
returns void language sql
as $$
  select public.record_hand_ins(
    tests.id('brand', 'a'), tests.today() + days, to_jsonb(cards), tests.id('worker', worker), tests.id('workshop', workshop)
  )
$$;
create function tests.refused(statement text) returns text language plpgsql
as $$
declare
  refused_card text;
begin
  execute statement;
  return 'saved';
exception when others then
  get stacked diagnostics refused_card = pg_exception_detail;
  return concat_ws(' ', sqlstate, nullif(right(refused_card, 4), ''));
end
$$;
create function tests.issue(model text) returns void language sql
as $$
  select public.issue_sewing_cards(tests.id('model', model), tests.today(), 'medium', (
    select jsonb_agg(jsonb_build_object(
      'size_id', tests.id('size', 'a'), 'quantity', bundle.quantity,
      'worker_id', tests.id('worker', bundle.worker), 'sewing_workshop_id', tests.id('workshop', bundle.workshop)
    ) order by bundle.place)
    from (values
      (1, 10, 'sari', null), (2, 10, null, null), (3, 10, null, 'x'), (4, 10, 'sari', null),
      (5, 10, 'sari', null), (6, 10, 'tuti', null), (7, 10, 'sari', null), (8, 10, 'sari', null)
    ) as bundle (place, quantity, worker, workshop)
  ))
$$;
create function tests.without_ids(row_data jsonb) returns jsonb language sql
as $$
  select row_data - '{id,number,sewing_card_id,sewing_card_item_id,cutting_result_id,inspection_id,product_model_id}'::text[]
$$;
create function tests.places(model text) returns table (id uuid, place integer) language sql security definer
as $$
  select cards.id, row_number() over (order by cards.number)::integer
  from public.sewing_cards as cards where cards.product_model_id = tests.id('model', model)
$$;
create function tests.cards_of(model text) returns setof text language sql security definer
as $$
  select places.place || ' ' || tests.without_ids(to_jsonb(cards))
  from tests.places(model) as places join public.sewing_cards as cards on cards.id = places.id
$$;
create function tests.inspections_of(model text) returns setof text language sql security definer
as $$
  select concat_ws(
    ' ', places.place, tests.without_ids(to_jsonb(inspections)), results.fabric_colorway_id,
    tests.without_ids(to_jsonb(lines))
  )
  from tests.places(model) as places
  join public.inspections on inspections.sewing_card_id = places.id
  join public.inspection_items as lines on lines.inspection_id = inspections.id
  join public.sewing_card_items as parts on parts.id = lines.sewing_card_item_id
  join public.cutting_results as results on results.id = parts.cutting_result_id
$$;
create function tests.deductions_of(model text) returns setof text language sql security definer
as $$
  select places.place || ' ' || tests.without_ids(to_jsonb(proposals))
  from tests.places(model) as places
  join public.inspections on inspections.sewing_card_id = places.id
  join public.deduction_proposals as proposals on proposals.inspection_id = inspections.id
$$;
create function tests.wages_of(model text) returns setof text language sql security definer
as $$
  select concat_ws(' ', places.place, items.kind, items.worker_id, items.day, items.quantity, items.unit_wage, items.amount)
  from tests.places(model) as places join private.pay_items as items on items.id = places.id
$$;
create function tests.finishing_of(model text) returns setof text language sql security definer
as $$
  select concat_ws(' ', products.fabric_colorway_id, items.arrived, items.last_arrived_on)
  from private.finishing_items as items
  join public.product_items as products on products.id = items.product_item_id
  where items.product_model_id = tests.id('model', model)
$$;
create function tests.history_of(model text) returns setof text language sql security definer
as $$
  select concat_ws(
    ' ', places.place, log.table_name, log.action, log.staff_id, log.reason,
    tests.without_ids(log.before_data), tests.without_ids(log.after_data)
  )
  from tests.places(model) as places
  join public.audit_log as log on log.record_id = places.id or log.parent_id = places.id or log.parent_id in (
    select inspections.id from public.inspections where inspections.sewing_card_id = places.id
  ) or log.record_id in (
    select proposals.id from public.deduction_proposals as proposals
    join public.inspections on inspections.id = proposals.inspection_id where inspections.sewing_card_id = places.id
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut(
  model, jsonb_build_array(tests.uses('black', 6), tests.uses('white', 6)),
  jsonb_build_array(tests.pieces('black', 40), tests.pieces('white', 40)), short_code => code
) from (values ('one', 'WLA'), ('two', 'WLB')) as cut (model, code);
select tests.sign_in_as('cashier_a');
select tests.issue('one');
select tests.issue('two');
select public.hand_in_sewing_card(tests.card(place), tests.id('worker', 'sari'), null, tests.today())
from unnest(array[4, 5, 12, 13]) as place;
select public.record_inspection(tests.card(place), tests.today(), jsonb_build_array(
  tests.line(place, 'black', 'passed', 5), tests.line(place, 'white', 'passed', 2), tests.line(place, 'white', 'repair', 3, 'crooked')
)) from unnest(array[5, 13]) as place;

select public.hand_in_sewing_card(tests.card(1), tests.id('worker', 'sari'), null, tests.today());
select public.record_inspection(tests.card(1), tests.today(), jsonb_build_array(
  tests.line(1, 'black', 'passed', 5), tests.line(1, 'white', 'passed', 5)
));
select public.hand_in_sewing_card(tests.card(2), tests.id('worker', 'tuti'), null, tests.today());
select public.record_inspection(tests.card(2), tests.today(), jsonb_build_array(
  tests.line(2, 'black', 'rejected', 2, 'crooked'), tests.line(2, 'black', 'rejected', 1, 'stain'),
  tests.line(2, 'black', 'passed', 2), tests.line(2, 'white', 'repair', 1, 'crooked'), tests.line(2, 'white', 'passed', 4)
));
select public.hand_in_sewing_card(tests.card(3), null, tests.id('workshop', 'x'), tests.today());
select public.record_inspection(tests.card(3), tests.today(), jsonb_build_array(
  tests.line(3, 'white', 'rejected', 5, 'crooked'), tests.line(3, 'black', 'passed', 5)
));
select public.record_inspection(tests.card(4), tests.today(), jsonb_build_array(
  tests.line(4, 'black', 'rejected', 1, 'crooked'), tests.line(4, 'black', 'passed', 4), tests.line(4, 'white', 'passed', 5)
));
select public.record_inspection(tests.card(5), tests.today(), jsonb_build_array(
  tests.line(5, 'white', 'rejected', 1, 'crooked'), tests.line(5, 'white', 'passed', 2)
));
select public.hand_in_sewing_card(tests.card(6), tests.id('worker', 'tuti'), null, tests.today(), true, ' Two sleeves ');

select tests.save(array[
  tests.back(9),
  tests.back(
    10, tests.line(10, 'black', 'rejected', 2, 'crooked'), tests.line(10, 'black', 'rejected', 1, 'stain'),
    tests.line(10, 'white', 'repair', 1, 'crooked')
  ),
  tests.back(11, tests.line(11, 'white', 'rejected', 5, 'crooked')),
  tests.back(12, tests.line(12, 'black', 'rejected', 1, 'crooked')),
  tests.back(13, tests.line(13, 'white', 'rejected', 1, 'crooked')),
  tests.only_back(14, ' Two sleeves ')
]);
select bag_eq(
  $$ select tests.cards_of('two') $$, $$ select tests.cards_of('one') $$, 'one save leaves the cards as one by one does'
);
select bag_eq(
  $$ select tests.inspections_of('two') $$, $$ select tests.inspections_of('one') $$, 'and their inspections'
);
select bag_eq(
  $$ select tests.deductions_of('two') $$, $$ select tests.deductions_of('one') $$, 'and the deductions that wait'
);
select bag_eq($$ select tests.wages_of('two') $$, $$ select tests.wages_of('one') $$, 'and the wages');
select bag_eq($$ select tests.finishing_of('two') $$, $$ select tests.finishing_of('one') $$, 'and what arrives at finishing');
select bag_eq($$ select tests.history_of('two') $$, $$ select tests.history_of('one') $$, 'and the history');
select is((select count(*)::integer from tests.deductions_of('two')), 3, 'three tailors ruined something');
select is((select count(*)::integer from tests.wages_of('two')), 5, 'five cards are paid to a tailor');
select cmp_ok((select count(*)::integer from tests.history_of('two')), '>', 30, 'the history was compared');
select results_eq(
  $$ select maker_code, wage_rate from public.get_sewing_card(tests.card(10)) $$,
  $$ values ('30', 2000::bigint) $$, 'a card without a sewer gets the chosen one'
);
select results_eq(
  $$ select maker_code, wage_rate from public.get_sewing_card(tests.card(11)) $$,
  $$ values ('CMT 1', 2500::bigint) $$, 'a card with a sewer keeps its own'
);

create temporary table before_refusals as
select tests.cards_of('two') as line union all select tests.history_of('two') union all select tests.inspections_of('two');
select is(
  tests.refused($$ select tests.save(array[tests.back(15), tests.back(9)]) $$), 'KJ009 0009',
  'a card that is finished refuses the save and is named'
);
select is(
  tests.refused($$ select tests.save(array[tests.back(15), tests.only_back(14)]) $$), 'KJ009 0014',
  'a card that came back is not handed in twice'
);
select is(
  tests.refused($$ select tests.save(array[tests.back(15), tests.back(15)]) $$), 'HI002 0015', 'a card is listed once'
);
select is(
  tests.refused($$ select tests.save(array[tests.back(15), tests.back(16, tests.line(16, 'black', 'repair', 6, 'crooked'))]) $$),
  'IN003 0016', 'no more faults than pieces'
);
select is(
  tests.refused($$ select tests.save(array[tests.back(15), tests.back(16, tests.line(15, 'black', 'repair', 1, 'crooked'))]) $$),
  'IN003 0016', 'nor faults of another card'
);
select is(
  tests.refused($$ select tests.save(array[tests.back(15), tests.back(16, tests.line(16, 'black', 'repair', 1))]) $$),
  '23514 0016', 'a fault has a reason'
);
select is(
  tests.refused($$ select tests.save(array[tests.back(15)], days => 1) $$), 'KJ010 0015', 'not tomorrow'
);
select is(
  tests.refused($$ select tests.save(array[tests.back(15)], days => -1) $$), 'KJ010 0015', 'not before it was taken'
);
select is(tests.refused($$ select tests.save('{}') $$), 'HI001', 'an empty list is refused');
select is(
  tests.refused($$ select tests.save(array(select tests.back(15) from generate_series(1, 201))) $$), 'HI001',
  'and so are more than 200 cards'
);
select set_eq(
  $$ select tests.cards_of('two') as line union all select tests.history_of('two') union all select tests.inspections_of('two') $$,
  $$ select line from before_refusals $$, 'a refused save changes nothing'
);

select public.void_sewing_card(tests.card(7), 'Miscounted');
select public.issue_sewing_cards(tests.id('model', 'one'), tests.today(), 'medium', jsonb_build_array(
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 5),
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 5)
));
select is(tests.refused($$ select tests.save(array[tests.back(8), tests.back(7)]) $$), 'KJ007 0007', 'a voided card is over');
select is(tests.refused($$ select tests.save(array[tests.back(17)], null) $$), 'KJ008 0017', 'a card comes back from someone');
select is(
  tests.refused($$ select tests.save(array[tests.back(17)], 'tuti', 'x') $$), 'KJ008 0017', 'and from one place only'
);
select is(tests.refused($$ select tests.save(array[tests.back(17)], 'gone') $$), 'KJ003 0017', 'not from someone who left');
select is(tests.refused($$ select tests.save(array[tests.back(17)], 'b') $$), 'KJ003 0017', 'nor from another brand');
select is(
  tests.refused($$ select tests.save(array[tests.only_back(17), tests.only_back(18)], null, 'x') $$), 'saved',
  'cards can come back without an inspection'
);
select is(
  (select array_agg(right(number, 2) order by number) from public.list_cards_to_inspect(tests.id('brand', 'a'))),
  '{02,06,10,14,17,18}', 'what was not inspected waits'
);

select public.close_payroll(
  tests.id('brand', 'a'), tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7)
);
select is(
  tests.refused($$ select tests.save(array[tests.only_back(14)]) $$), 'KJ009 0014', 'a paid card is not handed in again'
);
select is(
  tests.refused($$ select tests.save(array[tests.back(6), tests.back(14, tests.line(14, 'black', 'rejected', 1, 'crooked'))]) $$),
  'saved', 'but it can still be inspected'
);
select is(
  (select concat_ws(' ', worker_code, quantity, amount) from public.list_deductions(tests.id('brand', 'a'), search => '-0014')),
  '30 1 2000', 'and its deduction waits for the next wage'
);

select results_eq(
  $$ select right(number, 4), model_code, maker_code, status::text, is_handed_in, is_open, remaining
     from public.find_cards_to_hand_in(tests.id('brand', 'a'), '8') $$,
  $$ values ('0018', 'W-001-WLA', 'CMT 1', 'handed_in', true, true, 5), ('0008', 'W-001-WLA', '29', 'at_sewer', false, true, 10) $$,
  'the last digits find the cards that end with them'
);
select results_eq(
  $$ select right(number, 4), status::text, is_open from public.find_cards_to_hand_in(tests.id('brand', 'a'), '07') $$,
  $$ values ('0007', 'voided', false) $$, 'a card that is over says so'
);
select is(
  (select number from public.find_cards_to_hand_in(tests.id('brand', 'a'), to_char(tests.today(), 'YYMM') || '-0016')),
  'KJ-' || to_char(tests.today(), 'YYMM') || '-0016', 'a whole number finds one card'
);
select is_empty(
  $$ select from public.find_cards_to_hand_in(tests.id('brand', 'a'), '%') $$, 'anything else finds nothing'
);

select tests.sign_in_as('finance_a_b');
select is(tests.refused($$ select tests.save(array[tests.back(16)]) $$), '42501', 'finance takes no cards in');
select throws_ok(
  $$ select * from public.find_cards_to_hand_in(tests.id('brand', 'a'), '16') $$, '42501', null, 'nor looks for them here'
);
select tests.sign_in_as('admin_b');
select is(tests.refused($$ select tests.save(array[tests.back(16)]) $$), '42501', 'another brand is closed');
select is(
  tests.refused($$ select public.record_hand_ins(
    tests.id('brand', 'b'), tests.today(), jsonb_build_array(tests.back(16)), tests.id('worker', 'b')
  ) $$), '42501', 'and its cards are not named'
);
reset role;
select results_eq(
  $$ select roles::text from private.draft_forms where form_name = 'sewing_hand_in' $$, $$ values ('{sewing}') $$,
  'sewing staff continue each other''s drafts'
);

select * from finish();
rollback;
