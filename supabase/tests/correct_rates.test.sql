begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
select plan(45);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'payment_slip', 'NT');

create function tests.payday() returns date language sql
as $$ select tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7) $$;
create function tests.lines() returns text language sql
as $$
  select string_agg(concat_ws(' ',
    split_part(worker_name, ' ', 1), status, sewing_wage + finishing_wage + cutting_wage, '+', additions, '-', deductions, '=', transfer_amount
  ), ', ' order by worker_name, status)
  from public.list_payroll(tests.id('brand', 'a'), tests.payday())
$$;
create function tests.slip(name text) returns uuid language sql security definer
as $$
  select id from public.wage_payments where worker_id = tests.id('worker', name) and voided_at is null
  order by created_at desc, document_number desc limit 1
$$;
create function tests.levels(easy bigint, medium bigint, hard bigint, new_start date default tests.today()) returns void language sql
as $$
  select public.correct_wage_rates(
    tests.id('brand', 'a'), (select max(effective_from) from public.list_wage_rates(tests.id('brand', 'a'))),
    new_start, easy, medium, hard, 'Typed wrong'
  )
$$;
create function tests.ironing_rate() returns uuid language sql security definer
as $$ select id from public.finishing_rates where finishing_task_id = tests.id('task', 'ironing') and product_model_id is null $$;
create function tests.costs() returns text language sql
as $$ select concat_ws(' ', sewing_cost, finishing_cost) from public.get_product_costs(tests.id('model', 'one')) $$;
create function tests.extras(name text) returns text language sql
as $$
  select string_agg(concat_ws(' ', kind, title, detail, amount), ', ' order by kind, title)
  from public.list_pay_items(tests.id('brand', 'a'), tests.id('worker', name), tests.payday(), tests.slip(name))
  where kind::text like 'wage_correction%'
$$;
create function tests.adjust_up() returns void language sql
as $$
  select public.record_pay_adjustment(
    tests.id('brand', 'a'), tests.id('worker', 'sari'), 'addition', 20000, 'Example', tests.today()
  )
$$;
create function tests.work_again(quantity integer) returns void language sql
as $$ select tests.work(tests.did('ironing', 'rina', quantity)) $$;
create function tests.special(new_wage bigint, corrects_paid boolean) returns void language sql
as $$
  select public.save_model_wage(tests.id('model', 'one'), 'medium', new_wage, corrects_paid => special.corrects_paid)
$$;
create function tests.start_all() returns void language sql security definer
as $$ update public.finishing_rates set effective_from = tests.today() where effective_from > tests.today() $$;
create function tests.reasons(table_changed text) returns bigint language sql security definer
as $$ select count(*) from public.audit_log where table_name = table_changed and reason = 'Typed wrong' $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('finisher');
select tests.work_again(9);
select throws_ok($$ select tests.levels(1, 2, 3) $$, '42501', null, 'finishing corrects no sewing wage');
select throws_ok(
  $$ select public.correct_finishing_rate(tests.ironing_rate(), tests.today(), 1, 'Typed wrong') $$, '42501', null, 'nor its own'
);

select tests.sign_in_as('sewing');
select is(tests.lines(), 'Rina open 4500 + 0 - 0 = 4500, Sari open 24000 + 0 - 0 = 24000, Tuti open 16000 + 0 - 0 = 16000', 'the week as recorded');
select throws_ok($$ select tests.levels(1, 2, 3) $$, '42501', null, 'the sewing desk only reads the wages');

select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.correct_wage_rates(tests.id('brand', 'a'), tests.today(), tests.today(), 1, 2, 3, ' ') $$, 'PC003', null, 'a correction says why'
);
select throws_ok(
  $$ select public.correct_wage_rates(tests.id('brand', 'a'), tests.today() - 300, tests.today(), 1, 2, 3, 'Typed wrong') $$,
  'WG003', null, 'a day without rates cannot be corrected'
);
select throws_ok(
  $$ select public.correct_wage_rates(tests.id('brand', 'b'), tests.today(), tests.today(), 1, 2, 3, 'Typed wrong') $$,
  'WG003', null, 'every brand has its own rates'
);
select lives_ok($$ select tests.levels(1000, 2500, 3000) $$, 'an admin corrects what was typed');
select is(
  tests.lines(), 'Rina open 4500 + 0 - 0 = 4500, Sari open 30000 + 0 - 0 = 30000, Tuti open 20000 + 0 - 0 = 20000',
  'before the slips are closed the wages follow'
);
select ok(tests.reasons('wage_rates') > 0, 'the history keeps the reason');

select public.close_payroll(tests.id('brand', 'a'), tests.payday());
select is(
  tests.lines(), 'Rina unpaid 4500 + 0 - 0 = 4500, Sari unpaid 30000 + 0 - 0 = 30000, Tuti unpaid 20000 + 0 - 0 = 20000', 'the week is closed'
);
select is(tests.costs(), '50000 4500', 'the cost holds the same wages');
select tests.levels(1000, 3000, 3500);
select is(
  tests.lines(),
  'Rina unpaid 4500 + 0 - 0 = 4500, Sari open 0 + 6000 - 0 = 6000, Sari unpaid 30000 + 0 - 0 = 30000, '
    || 'Tuti open 0 + 4000 - 0 = 4000, Tuti unpaid 20000 + 0 - 0 = 20000',
  'a closed slip stays as it was and the difference waits for the next one'
);
select is(tests.costs(), '60000 4500', 'the cost follows at once');
select tests.levels(1000, 2500, 3500);
select is(
  tests.lines(), 'Rina unpaid 4500 + 0 - 0 = 4500, Sari unpaid 30000 + 0 - 0 = 30000, Tuti unpaid 20000 + 0 - 0 = 20000',
  'correcting it back leaves nothing to settle'
);
select tests.levels(1000, 3000, 3500);
select is(public.close_payroll(tests.id('brand', 'a'), tests.payday()), 2, 'the differences get their own slip');
select is(tests.extras('sari'), (
  select 'wage_correction ' || cards.number || ' W-001-WLF Size a 6000' from public.sewing_cards as cards
  where cards.worker_id = tests.id('worker', 'sari')
), 'which names the card');
select is(tests.costs(), '60000 4500', 'and does not add up twice');
select results_eq(
  $$ select kind::text, amount from public.list_payroll_extras(tests.id('brand', 'a'), tests.payday()) order by amount $$,
  $$ values ('wage_correction', 4000::bigint), ('wage_correction', 6000) $$, 'the printed slip lists them'
);

select tests.levels(1000, 2000, 3500);
select is(
  tests.lines() like '%open%', false, 'nobody pays money back on an empty slip'
);
select tests.adjust_up();
select is(
  (select transfer_amount from public.list_payroll(tests.id('brand', 'a'), tests.payday()) where status = 'open'),
  8000::bigint, 'it is taken from the next wage'
);
select public.close_payroll(tests.id('brand', 'a'), tests.payday());
select is(tests.extras('sari') like 'wage_correction_deduction %12000', true, 'as a deduction with its card');
select is(tests.costs(), '40000 4500', 'the cost holds the right wage');
select lives_ok($$ select public.void_wage_payment(tests.slip('sari'), 'Too early') $$, 'that slip can be opened again');
select is(
  (select concat_ws(' ', additions, deductions, transfer_amount)
   from public.list_payroll(tests.id('brand', 'a'), tests.payday()) where status = 'open'),
  '20000 12000 8000', 'and the correction is due again'
);

select lives_ok($$ select tests.special(2600, false) $$, 'a new wage for one code leaves the paid cards alone');
select is(tests.costs(), '40000 4500', 'so its cost stays');
select tests.special(2600, true);
select is(tests.costs(), '52000 4500', 'unless the paid cards were wrong too');
select tests.special(null, true);
select is(tests.costs(), '40000 4500', 'and can go back to its level');

select throws_ok(
  $$ select public.correct_finishing_rate(tests.ironing_rate(), tests.today(), 0, 'Typed wrong') $$, '23514', null, 'a rate is above zero'
);
select lives_ok(
  $$ select public.correct_finishing_rate(tests.ironing_rate(), tests.today() - 1, 700, 'Typed wrong') $$, 'a finishing rate is corrected the same way'
);
select is(tests.costs(), '40000 6300', 'its cost follows');
select is(
  (select concat_ws(' ', finishing_wage, additions, transfer_amount)
   from public.list_payroll(tests.id('brand', 'a'), tests.payday()) where status = 'open' and worker_name like 'Rina%'),
  '0 1800 1800', 'and the difference is due'
);
select tests.sign_in_as('finisher');
select tests.work_again(1);
select tests.sign_in_as('owner');
select is(
  (select concat_ws(' ', finishing_wage, additions, transfer_amount)
   from public.list_payroll(tests.id('brand', 'a'), tests.payday()) where status = 'open' and worker_name like 'Rina%'),
  '700 1800 2500', 'next to new work at the right rate'
);
select public.close_payroll(tests.id('brand', 'a'), tests.payday());
select is(tests.extras('rina'), 'wage_correction Ironing W-001-WLF 1800', 'the slip names the task');

select lives_ok($$ select public.save_wage_rates(tests.id('brand', 'a'), tests.today() + 3, 1000, 5000, 6000) $$, 'a raise starts later');
select throws_ok(
  $$ select public.correct_wage_rates(tests.id('brand', 'a'), tests.today() + 3, tests.today(), 1000, 5000, 6000, 'Typed wrong') $$,
  'WG004', null, 'two rates cannot start on one day'
);
select lives_ok(
  $$ select public.correct_wage_rates(tests.id('brand', 'a'), tests.today() + 3, tests.today() + 2, 1000, 5100, 6000, 'Typed wrong') $$,
  'its day can be corrected'
);
select results_eq(
  $$ select effective_from, medium from public.list_wage_rates(tests.id('brand', 'a')) order by effective_from desc limit 1 $$,
  $$ values (tests.today() + 2, 5100::bigint) $$, 'with its amounts'
);
select is(tests.costs(), '40000 7000', 'and the cards of today do not notice');

select public.save_finishing_rates(tests.id('brand', 'a'), tests.today() + 1, jsonb_build_array(
  jsonb_build_object('finishing_task_id', tests.id('task', 'ironing'), 'amount', 800)
));
select tests.start_all();
select results_eq(
  $$ select amount, is_past from public.list_finishing_rates(tests.id('brand', 'a')) $$, $$ values (800::bigint, false) $$,
  'the list shows the rate of today'
);
select results_eq(
  $$ select amount, is_past from public.list_finishing_rates(tests.id('brand', 'a'), with_past => true, sort => 'newest') $$,
  $$ values (800::bigint, false), (700, true) $$, 'and the earlier ones when asked, so they can be corrected'
);

select tests.sign_in_as('cashier_b');
select is_empty($$ select id from public.wage_corrections $$, 'another brand reads no corrections');
select tests.sign_in_as('finisher');
select is_empty($$ select id from public.wage_corrections $$, 'nor does finishing');
reset role;
select ok(exists (select from public.audit_log where table_name = 'wage_corrections' and action = 'create'), 'corrections are in the history');

select * from finish();
rollback;
