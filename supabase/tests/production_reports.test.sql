begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(14);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ'),
  (tests.id('brand', 'a'), 'cash_advance', 'KB'),
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.workers (id, brand_id, code, name) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari'),
  (tests.id('worker', 'budi'), tests.id('brand', 'a'), '30', 'Budi');
insert into public.wage_rates (brand_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), 'medium', 2000, tests.today());
insert into public.reject_reasons (id, brand_id, name, is_sewing_fault) values
  (tests.id('reason', 'crooked'), tests.id('brand', 'a'), 'Crooked seam', true);

create function tests.payday() returns date language sql
as $$ select tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7) $$;
create function tests.card(place integer) returns uuid language sql security definer
as $$ select id from public.sewing_cards where number like '%-' || lpad(place::text, 4, '0') $$;
create function tests.column() returns integer language sql
as $$ select case extract(isodow from tests.today()) when 7 then 1 else extract(isodow from tests.today()) end::integer $$;
create function tests.book(first_day date, last_day date) returns setof text language sql
as $$
  select concat_ws(
    ' ', worker_name, opening_balance, week ->> 'pays_on', week ->> 'wage', week ->> 'advance', week ->> 'repayment',
    week ->> 'balance'
  )
  from public.list_worker_books(tests.id('brand', 'a'), first_day, last_day)
  cross join jsonb_array_elements(weeks) as week
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut('one', jsonb_build_array(tests.uses('black', 6)), jsonb_build_array(tests.pieces('black', 30)));
select throws_ok(
  $$ select public.list_payroll_days(tests.id('brand', 'a'), tests.payday()) $$, '42501', null, 'other staff do not read the recap'
);
select throws_ok(
  $$ select public.get_production_receipt(tests.id('model', 'one')) $$, '42501', null, 'other staff do not read the receipt'
);
select throws_ok(
  $$ select public.list_worker_books(tests.id('brand', 'a'), tests.today(), tests.today()) $$, '42501', null, 'other staff do not read the books'
);

select tests.sign_in_as('cashier_a');
select public.issue_sewing_cards(tests.id('model', 'one'), tests.today(), 'medium', jsonb_build_array(
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 10, 'worker_id', tests.id('worker', 'sari')),
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 5, 'worker_id', tests.id('worker', 'sari')),
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 8)
));
select public.hand_in_sewing_card(tests.card(1), tests.id('worker', 'sari'), null, tests.today());
select public.hand_in_sewing_card(tests.card(2), tests.id('worker', 'sari'), null, tests.today());
select public.record_inspection(tests.card(1), tests.today(), (
  select jsonb_build_array(
    jsonb_build_object('sewing_card_item_id', item ->> 'id', 'outcome', 'passed', 'quantity', 8),
    jsonb_build_object('sewing_card_item_id', item ->> 'id', 'outcome', 'rejected', 'quantity', 2, 'reject_reason_id', tests.id('reason', 'crooked'))
  )
  from public.get_card_inspection(tests.card(1)) as inspection cross join jsonb_array_elements(inspection.items) as item
), null);

select results_eq(
  $$ select worker_id, wage_payment_id, level::text, weekday, pieces, wage
    from public.list_payroll_days(tests.id('brand', 'a'), tests.payday()) $$,
  $$ values (tests.id('worker', 'sari'), null::uuid, 'medium', tests.column(), 15, 30000::bigint) $$,
  'the recap counts pieces per level and day'
);
select results_eq(
  $$ select code like 'W-%' or code is not null, cut_on, cutter_name is not null, fabric_names is not null
    from public.get_production_receipt(tests.id('model', 'one')) $$,
  $$ values (true, tests.today(), true, true) $$, 'the receipt names the model, cutter and fabric'
);
select results_eq(
  $$ select size ->> 'name', line ->> 'maker_name', (line ->> 'quantity')::integer, (line ->> 'is_inspected')::boolean,
      (line ->> 'passed')::integer, (line ->> 'rejected')::integer, line ->> 'handed_in_on' is not null
    from public.get_production_receipt(tests.id('model', 'one'))
    cross join jsonb_array_elements(sizes) as size
    cross join jsonb_array_elements(size -> 'rows') as line $$,
  $$ values ('Size a', 'Sari', 10, true, 8, 2, true), ('Size a', 'Sari', 5, false, 0, 0, true), ('Size a', null, 8, false, 0, 0, false) $$,
  'the receipt has a line per card'
);

select public.record_cash_advance(tests.id('brand', 'a'), tests.id('worker', 'sari'), 'advance', 20000, tests.today() - 14);
select public.plan_repayment(tests.id('brand', 'a'), tests.id('worker', 'sari'), tests.payday(), 5000);
select public.record_pay_adjustment(
  tests.id('brand', 'a'), tests.id('worker', 'sari'), 'addition', 1000, 'Example bonus', tests.today()
);
select is_empty(
  $$ select from public.list_payroll_extras(tests.id('brand', 'a'), tests.payday()) $$, 'extras wait for a slip'
);
select public.close_payroll(tests.id('brand', 'a'), tests.payday());
select results_eq(
  $$ select wage_payment_id is not null, kind::text, title, amount
    from public.list_payroll_extras(tests.id('brand', 'a'), tests.payday()) where kind = 'addition' $$,
  $$ values (true, 'addition', 'Example bonus', 1000::bigint) $$, 'a slip names each extra'
);
select results_eq(
  $$ select wage_payment_id is not null, pieces from public.list_payroll_days(tests.id('brand', 'a'), tests.payday()) $$,
  $$ values (true, 15) $$, 'the recap stays the same after the week is closed'
);
select is_empty(
  $$ select from public.list_payroll_days(tests.id('brand', 'a'), tests.payday() - 7) $$, 'another week has its own recap'
);
select results_eq(
  $$ select tests.book(tests.payday() - 20, tests.payday()) $$,
  $$ select format('Sari 0 %s 0 20000 0 20000', tests.payday() - 14)
    union all select format('Sari 0 %s 31000 0 5000 15000', tests.payday()) $$,
  'the book follows every week'
);
select results_eq(
  $$ select tests.book(tests.payday() - 6, tests.payday()) $$,
  $$ select format('Sari 20000 %s 31000 0 5000 15000', tests.payday()) $$, 'a shorter book starts with what was owed before'
);
select is_empty(
  $$ select tests.book(tests.payday() - 60, tests.payday() - 30) $$, 'an empty stretch has no book'
);
select is_empty(
  $$ select from public.list_worker_books(tests.id('brand', 'a'), tests.payday() - 60, tests.payday(), tests.id('worker', 'budi')) $$,
  'a worker without wages has no book'
);

select * from finish();
rollback;
