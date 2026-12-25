begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(19);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ'),
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.workers (id, brand_id, code, name) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari');
insert into public.wage_rates (brand_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), 'medium', 2000, tests.today());

create function tests.payday(weeks integer default 0) returns date language sql
as $$ select tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7) + 7 * weeks $$;
create function tests.card(place integer) returns uuid language sql security definer
as $$ select id from public.sewing_cards where number like '%-' || lpad(place::text, 4, '0') $$;
create function tests.move(place integer, weeks integer) returns void language sql
as $$ select public.move_cards_to_payday(tests.id('brand', 'a'), array[tests.card(place)], tests.payday(weeks)) $$;
create function tests.wage(weeks integer) returns text language sql
as $$
  select string_agg(concat_ws(' ', status, pieces, sewing_wage), ', ' order by document_number nulls last)
  from public.list_payroll(tests.id('brand', 'a'), tests.payday(weeks))
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut(
  'one', jsonb_build_array(tests.uses('black', 6)), jsonb_build_array(tests.pieces('black', 40))
);
select tests.sign_in_as('cashier_a');
select public.issue_sewing_cards(tests.id('model', 'one'), tests.today(), 'medium', jsonb_build_array(
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 10, 'worker_id', tests.id('worker', 'sari')),
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 5, 'worker_id', tests.id('worker', 'sari')),
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 8, 'worker_id', tests.id('worker', 'sari'))
));
select public.hand_in_sewing_card(tests.card(1), tests.id('worker', 'sari'), null, tests.today());
select public.hand_in_sewing_card(tests.card(2), tests.id('worker', 'sari'), null, tests.today());

select tests.sign_in_as('finance_a_b');
select throws_ok($$ select tests.move(1, -1) $$, '42501', null, 'only sewing staff move a card');
select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select public.move_cards_to_payday(tests.id('brand', 'a'), array[tests.card(1)], tests.payday() - 1) $$,
  'WP007', null, 'a card moves to a Saturday'
);
select throws_ok($$ select tests.move(1, 1) $$, 'WP007', null, 'but not to a week that did not start');
select throws_ok($$ select tests.move(3, -1) $$, 'KJ012', null, 'a card still being sewn has no week');
select throws_ok(
  $$ select public.move_cards_to_payday(tests.id('brand', 'a'), array[tests.card(1), gen_random_uuid()], tests.payday(-1)) $$,
  '42501', null, 'an unknown card stops the whole move'
);
select throws_ok(
  $$ select public.move_cards_to_payday(tests.id('brand', 'a'), '{}', tests.payday(-1)) $$, '42501', null, 'something has to move'
);

select tests.move(1, -1);
select is(tests.wage(-1), 'open 10 20000', 'a moved card joins the week it moved to');
select is(tests.wage(0), 'open 5 10000', 'and leaves the week it came from');
select results_eq(
  $$ select pays_on, cards from public.list_moved_cards(tests.id('brand', 'a')) $$,
  $$ values (tests.payday(-1), 1) $$, 'moved cards that are not locked yet are remembered'
);
select results_eq(
  $$ select day from public.list_pay_items(tests.id('brand', 'a'), tests.id('worker', 'sari'), tests.payday(-1)) $$,
  $$ values (tests.payday(-1)) $$, 'a card does not look handed in after the week that pays it'
);
select results_eq(
  $$ select weekday, pieces, wage from public.list_payroll_days(tests.id('brand', 'a'), tests.payday(-1)) $$,
  $$ values (6, 10, 20000::bigint) $$, 'the weekly report follows the move'
);
select is(
  (select sum(pieces)::integer from public.list_payroll_days(tests.id('brand', 'a'), tests.payday())), 5, 'in both weeks'
);

select tests.move(1, 0);
select is(tests.wage(0), 'open 15 30000', 'a card can move back');
select is(tests.wage(-1), null, 'which empties the other week');

select tests.move(1, -1);
select public.close_payroll(tests.id('brand', 'a'), tests.payday(-1));
select is_empty($$ select from public.list_moved_cards(tests.id('brand', 'a')) $$, 'a locked card no longer waits');
select throws_ok($$ select tests.move(1, 0) $$, 'KJ014', null, 'a card on a slip stays in its week');
select public.close_payroll(tests.id('brand', 'a'), tests.payday());
select is(tests.wage(-1) || ' | ' || tests.wage(0), 'unpaid 10 20000 | unpaid 5 10000', 'every card is paid once');

select public.void_wage_payment((
  select wage_payment_id from public.list_payroll(tests.id('brand', 'a'), tests.payday(-1))
), 'Wrong week');
select is(tests.wage(-1), 'open 10 20000', 'a voided slip leaves the card in the week it was moved to');
select public.undo_sewing_card_hand_in(tests.card(1), 'Scanned wrong');
select public.hand_in_sewing_card(tests.card(1), tests.id('worker', 'sari'), null, tests.today());
select is(tests.wage(0), 'unpaid 5 10000, open 10 20000', 'a card handed in again starts in its own week');

select * from finish();
rollback;
