begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
select plan(24);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'cash_advance', 'KB'), (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'wages'), tests.id('brand', 'a'), 'Wages', 'bank_account');

create function tests.payday() returns date language sql
as $$ select tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7) $$;
create function tests.lines() returns setof text language sql
as $$
  select concat_ws(
    ' ', worker_name, status, card_count, pieces, sewing_wage, finishing_pieces, finishing_wage, additions, deductions,
    repayment, '=', transfer_amount
  )
  from public.list_payroll(tests.id('brand', 'a'), tests.payday())
$$;
create function tests.slip(name text) returns uuid language sql security definer
as $$ select id from public.wage_payments where worker_id = tests.id('worker', name) and voided_at is null $$;
create function tests.set_rate(amount bigint) returns void language sql security definer
as $$ update public.finishing_rates set amount = set_rate.amount where finishing_task_id = tests.id('task', 'ironing') $$;
create function tests.late() returns integer language sql security definer
as $$ select private.count_late_wages(tests.id('brand', 'a')) $$;
create function tests.age_work() returns void language sql security definer
as $$ update public.finishing_work_logs set worked_on = worked_on - 8 $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('finisher');
select tests.work(tests.did('ironing', 'rina', 9), tests.did('ironing', 'sari', 3));
select tests.found('rejected', 'white', 1, 'crooked', 1);
select throws_ok($$ select tests.lines() $$, '42501', null, 'finishing does not see the payroll');

select tests.sign_in_as('sewing');
select results_eq(
  $$ select tests.lines() $$,
  $$ values ('Rina open 0 0 0 9 4500 0 0 0 = 4500'), ('Sari open 1 12 24000 3 1500 0 0 0 = 25500'),
       ('Tuti open 1 8 16000 0 0 0 0 0 = 16000') $$,
  'sewing and finishing wages meet in one line per worker'
);
select results_eq(
  $$ select kind::text, title, detail, quantity, unit_wage, amount
     from public.list_pay_items(tests.id('brand', 'a'), tests.id('worker', 'rina'), tests.payday()) $$,
  $$ values ('finishing', 'Ironing', 'W-001-WLF', 9, 500::bigint, 4500::bigint) $$, 'finishing work is listed by task'
);
select results_eq(
  $$ select kind::text, model_code, size_name
     from public.list_pay_items(tests.id('brand', 'a'), tests.id('worker', 'sari'), tests.payday()) $$,
  $$ values ('card', 'W-001-WLF', 'Size a'), ('finishing', 'W-001-WLF', null) $$, 'the code and the size stand apart'
);
select results_eq(
  $$ select reasons, inspected_on, quantity, amount from public.list_deductions(tests.id('brand', 'a')) $$,
  $$ values ('Crooked seam', tests.today(), 1, 2000::bigint) $$, 'a reject found in finishing waits for the owner'
);
select tests.sign_in_as('owner');
select public.decide_deduction((select id from public.list_deductions(tests.id('brand', 'a'))), 'deduct');
select tests.sign_in_as('sewing');
select is(
  (select tests.lines() offset 1 limit 1), 'Sari open 1 12 24000 3 1500 0 2000 0 = 23500', 'and is taken off once decided'
);
select public.record_cash_advance(tests.id('brand', 'a'), tests.id('worker', 'rina'), 'advance', 9000, tests.today(), tests.id('cash', 'wages'));
select throws_ok(
  $$ select public.plan_repayment(tests.id('brand', 'a'), tests.id('worker', 'rina'), tests.payday(), 4600) $$,
  'WP008', null, 'finishing wages limit a repayment'
);
select public.plan_repayment(tests.id('brand', 'a'), tests.id('worker', 'rina'), tests.payday(), 4000);
select is((select tests.lines() limit 1), 'Rina open 0 0 0 9 4500 0 0 4000 = 500', 'and can pay one');

select is(public.close_payroll(tests.id('brand', 'a'), tests.payday()), 3, 'three slips are made');
select is(
  (select tests.lines() offset 1 limit 1), 'Sari unpaid 1 12 24000 3 1500 0 2000 0 = 23500', 'the slip keeps both wages'
);
select results_eq(
  $$ select sewing_wage, finishing_wage, deductions, transfer_amount from public.get_wage_payment(tests.slip('sari')) $$,
  $$ values (24000::bigint, 1500::bigint, 2000::bigint, 23500::bigint) $$, 'also when it is opened'
);
select is_empty(
  $$ select title from public.list_payroll_extras(tests.id('brand', 'a'), tests.payday()) where kind = 'finishing' $$,
  'finishing work is no extra'
);
select is(
  (select (weeks -> 0 ->> 'wage')::integer from public.list_worker_books(tests.id('brand', 'a'), tests.payday(), tests.payday(), tests.id('worker', 'rina'))),
  4500, 'the book of a worker counts it'
);
select tests.sign_in_as('finisher');
select throws_ok(
  $$ select public.void_finishing_work(tests.log('ironing', 'rina'), 'Wrong') $$, 'FN007', null, 'work on a slip stays'
);
select throws_ok(
  $$ select public.void_finishing_defect(tests.defect('rejected'), 'Wrong') $$, 'WP001', null, 'so does a deducted reject'
);
select is(
  (select slip_number like 'NT-%' and status = 'on_slip' from public.list_finishing_work(tests.id('brand', 'a')) limit 1), true, 'the list names the slip'
);
select is((select sum(unpaid_wage) from public.list_finishing_workers(tests.id('brand', 'a'))), 0::numeric, 'nothing runs any more');

reset role;
select tests.set_rate(800);
select is((select rate from public.finishing_work_logs where worker_id = tests.id('worker', 'rina')), 500::bigint, 'a new rate leaves the slip alone');
select tests.sign_in_as('sewing');
select public.pay_wages(array[tests.slip('sari')], tests.id('cash', 'wages'), tests.today());
select is(
  (select status::text from public.list_finishing_work(tests.id('brand', 'a'), only_worker_ids => array[tests.id('worker', 'sari')])), 'paid', 'paid work reads as paid'
);
select public.void_wage_payment(tests.slip('rina'), 'Counted wrong');
select is((select tests.lines() limit 1), 'Rina open 0 0 0 9 7200 0 0 4000 = 3200', 'an opened slip follows the rate again');
select is(tests.late(), 0, 'this week is not late');
reset role;
select tests.age_work();
select is(tests.late(), 1, 'work of last week is');

select tests.sign_in_as('finisher');
select results_eq(
  $$ select kind::text, amount from public.my_waiting_work(tests.id('brand', 'a')) $$,
  $$ values ('finishing_work', 1) $$, 'pieces wait for finishing staff'
);
select tests.hand_over('one', 6, 5);
select tests.sign_in_as('keeper');
select results_eq(
  $$ select kind::text, amount from public.my_waiting_work(tests.id('brand', 'a')) $$,
  $$ values ('finishing_goods', 1) $$, 'then goods wait for the warehouse'
);

select * from finish();
rollback;
