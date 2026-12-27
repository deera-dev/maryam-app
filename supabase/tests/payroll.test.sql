begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(72);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ'),
  (tests.id('brand', 'a'), 'cash_advance', 'KB'),
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.workers (id, brand_id, code, name) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari'),
  (tests.id('worker', 'budi'), tests.id('brand', 'a'), '30', 'Budi'),
  (tests.id('worker', 'b'), tests.id('brand', 'b'), '1', 'Other');
insert into public.worker_payment_accounts (brand_id, worker_id, kind, provider, account_number, account_holder) values
  (tests.id('brand', 'a'), tests.id('worker', 'sari'), 'bank', 'Example bank', '000111222', 'Sari');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'wages'), tests.id('brand', 'a'), 'Wages', 'bank_account'),
  (tests.id('cash', 'b'), tests.id('brand', 'b'), 'Wages', 'bank_account');
insert into public.reject_reasons (id, brand_id, name, is_sewing_fault) values
  (tests.id('reason', 'crooked'), tests.id('brand', 'a'), 'Crooked seam', true);
insert into public.wage_rates (brand_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), 'medium', 2000, tests.today()),
  (tests.id('brand', 'a'), 'hard', 3000, tests.today());

create function tests.payday() returns date language sql
as $$ select tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7) $$;
create function tests.card(place integer) returns uuid language sql security definer
as $$ select id from public.sewing_cards where number like '%-' || lpad(place::text, 4, '0') $$;
create function tests.advance(name text, kind text, amount bigint, account text default null) returns void language sql
as $$
  select public.record_cash_advance(
    tests.id('brand', 'a'), tests.id('worker', name), kind::public.cash_advance_kind, amount, tests.today(),
    tests.id('cash', account), ' Example '
  )
$$;
create function tests.adjust(name text, direction text, amount bigint) returns void language sql
as $$
  select public.record_pay_adjustment(
    tests.id('brand', 'a'), tests.id('worker', name), direction::public.pay_direction, amount, ' Example ', tests.today()
  )
$$;
create function tests.lines(statuses public.pay_line_status[] default '{}') returns setof text language sql
as $$
  select concat_ws(' ', worker_name, status, pieces, sewing_wage, additions, deductions, new_advances, repayment, '=', transfer_amount, 'owes', balance_after)
  from public.list_payroll(tests.id('brand', 'a'), tests.payday(), '', statuses)
$$;
create function tests.balance(name text) returns bigint language sql
as $$ select balance from public.get_cash_advance(tests.id('brand', 'a'), tests.id('worker', name)) $$;
create function tests.plan(name text, amount bigint) returns void language sql
as $$ select public.plan_repayment(tests.id('brand', 'a'), tests.id('worker', name), tests.payday(), amount) $$;
create function tests.slip(name text) returns uuid language sql security definer
as $$
  select id from public.wage_payments
  where worker_id = tests.id('worker', name) and voided_at is null order by created_at desc, document_number desc limit 1
$$;
create function tests.cash() returns bigint language sql security definer
as $$ select coalesce(sum(amount), 0)::bigint from public.cash_movements where cash_account_id = tests.id('cash', 'wages') $$;
create function tests.late() returns integer language sql
as $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'unpaid_wage' $$;
create function tests.movement(name text, moved bigint) returns uuid language sql security definer
as $$
  select id from public.cash_advance_movements
  where worker_id = tests.id('worker', name) and voided_at is null and amount = moved
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select throws_ok(
  $$ select tests.advance('sari', 'advance', 1000) $$, '42501', null, 'only sewing staff record an advance'
);
select throws_ok(
  $$ select tests.lines() $$, '42501', null, 'other staff do not read the payroll'
);
select tests.cut(
  'one', jsonb_build_array(tests.uses('black', 6)), jsonb_build_array(tests.pieces('black', 40))
);

select tests.sign_in_as('cashier_a');
select public.issue_sewing_cards(tests.id('model', 'one'), tests.today(), 'medium', jsonb_build_array(
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 10, 'worker_id', tests.id('worker', 'sari')),
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 5, 'worker_id', tests.id('worker', 'sari')),
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 8, 'worker_id', tests.id('worker', 'budi')),
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 7, 'worker_id', tests.id('worker', 'sari'))
));
select throws_ok(
  $$ select public.close_payroll(tests.id('brand', 'a'), tests.payday()) $$, 'WP010', null, 'cards still being sewn are not paid'
);
select public.hand_in_sewing_card(tests.card(1), tests.id('worker', 'sari'), null, tests.today());
select public.hand_in_sewing_card(tests.card(2), tests.id('worker', 'sari'), null, tests.today());
select results_eq(
  $$ select tests.lines() $$, $$ values ('Sari open 15 30000 0 0 0 0 = 30000 owes 0') $$, 'every card that came back is paid in full'
);

select throws_ok($$ select tests.advance('sari', 'opening', 5000) $$, '42501', null, 'only an owner records an old advance');
select throws_ok($$ select tests.advance('sari', 'repayment', 1, 'wages') $$, 'WP003', null, 'nobody repays more than they owe');
select throws_ok($$ select tests.advance('b', 'advance', 1000) $$, '42501', null, 'a worker of another brand gets no advance');
select throws_ok($$ select tests.advance('sari', 'advance', 1000, 'b') $$, '23503', null, 'an advance does not leave the cash of another brand');
select throws_ok(
  $$ select public.record_cash_advance(tests.id('brand', 'a'), tests.id('worker', 'sari'), 'advance', 1000, tests.today() + 1) $$,
  'WP002', null, 'an advance is not dated in the future'
);
select tests.advance('sari', 'advance', 20000, 'wages');
select is(tests.balance('sari'), 20000::bigint, 'an advance handed over is owed');
select is(tests.cash(), -20000::bigint, 'an advance handed over leaves the cash');
select results_eq(
  $$ select tests.lines() $$, $$ values ('Sari open 15 30000 0 0 0 0 = 30000 owes 20000') $$, 'an advance already handed over does not join the wage'
);
select tests.advance('sari', 'advance', 5000);
select is(tests.cash(), -20000::bigint, 'an advance paid with the wage leaves no cash yet');
select results_eq(
  $$ select tests.lines() $$, $$ values ('Sari open 15 30000 0 0 5000 0 = 35000 owes 25000') $$, 'a waiting advance joins the wage'
);
select throws_ok($$ select tests.advance('sari', 'repayment', 1000) $$, 'WP004', null, 'a repayment names its cash account');
select tests.advance('sari', 'repayment', 4000, 'wages');
select is(tests.balance('sari'), 21000::bigint, 'a repayment lowers what is owed');
select is(tests.cash(), -16000::bigint, 'a repayment enters the cash');
select public.void_cash_advance(tests.movement('sari', 4000), 'Typed wrong');
select is(tests.balance('sari'), 25000::bigint, 'a voided repayment is owed again');
select is(tests.cash(), -20000::bigint, 'a voided repayment leaves the cash again');
select throws_ok($$ select tests.advance('sari', 'write_off', 1000) $$, '42501', null, 'only an owner forgives an advance');

select throws_ok($$ select tests.plan('sari', 25001) $$, 'WP003', null, 'a deduction stops at what is owed');
select tests.advance('sari', 'advance', 50000);
select throws_ok($$ select tests.plan('sari', 30001) $$, 'WP008', null, 'a deduction stops at the wage');
select public.void_cash_advance(tests.movement('sari', 50000), 'Typed wrong');
select tests.plan('sari', 9000);
select tests.plan('sari', 10000);
select tests.adjust('sari', 'addition', 3000);
select tests.adjust('sari', 'deduction', 1000);
select tests.adjust('budi', 'deduction', 1500);
select results_eq(
  $$ select tests.lines() $$, $$ values ('Sari open 15 30000 3000 1000 5000 10000 = 27000 owes 15000') $$,
  'additions, deductions and the repayment change the transfer, and a deduction alone makes no slip'
);
select tests.adjust('sari', 'deduction', 60000);
select results_eq(
  $$ select deductions, waiting_deductions from public.list_payroll(tests.id('brand', 'a'), tests.payday()) $$,
  $$ values (1000::bigint, 60000::bigint) $$, 'a deduction bigger than the wage waits'
);
select results_eq(
  $$ select kind::text, amount, fits from public.list_pay_items(tests.id('brand', 'a'), tests.id('worker', 'sari'), tests.payday()) $$,
  $$ values ('card', 20000::bigint, true), ('card', 10000, true), ('addition', 3000, true), ('deduction', 1000, true),
    ('deduction', 60000, false), ('advance', 5000, true) $$,
  'every part of the wage is listed'
);

select throws_ok(
  $$ select public.close_payroll(tests.id('brand', 'a'), tests.payday() - 1) $$, 'WP007', null, 'wages close on a Saturday'
);
select throws_ok(
  $$ select public.close_payroll(tests.id('brand', 'a'), tests.payday() + 7) $$, 'WP007', null, 'next week is not closed yet'
);
select throws_ok(
  $$ select public.close_payroll(tests.id('brand', 'b'), tests.payday()) $$, '42501', null, 'another brand stays closed'
);
select is(public.close_payroll(tests.id('brand', 'a'), tests.payday()), 1, 'closing makes one slip per worker');
select results_eq(
  $$ select tests.lines() $$, $$ values ('Sari unpaid 15 30000 3000 1000 5000 10000 = 27000 owes 15000') $$, 'the slip keeps the numbers'
);
select is(tests.balance('sari'), 15000::bigint, 'the repayment is taken when the week closes');
select throws_ok(
  $$ select public.close_payroll(tests.id('brand', 'a'), tests.payday()) $$, 'WP010', null, 'nothing is paid twice'
);
select throws_ok(
  $$ select public.undo_sewing_card_hand_in(tests.card(1), 'Scanned wrong') $$, 'KJ014', null, 'a card on a slip stays handed in'
);
select throws_ok(
  $$ select public.void_cash_advance((select id from public.cash_advance_movements where amount = 5000), 'Wrong') $$,
  'WP001', null, 'an advance on a slip is not voided alone'
);
select tests.sign_in_as('admin_a');
select public.save_model_wage(tests.id('model', 'one'), 'hard', null);
select tests.sign_in_as('cashier_a');
select results_eq(
  $$ select tests.lines() $$, $$ values ('Sari unpaid 15 30000 3000 1000 5000 10000 = 27000 owes 15000') $$, 'a new level leaves a closed slip alone'
);

select public.void_wage_payment(tests.slip('sari'), 'Wrong level');
select results_eq(
  $$ select tests.lines() $$, $$ values ('Sari open 15 45000 3000 1000 5000 10000 = 42000 owes 15000') $$,
  'a voided slip gives everything back, with the wage of now'
);
select is(tests.balance('sari'), 25000::bigint, 'a voided slip gives the repayment back');
select results_eq(
  $$ select tests.lines('{voided}') $$, $$ values ('Sari voided 0 30000 3000 1000 5000 10000 = 27000 owes 15000') $$, 'a voided slip stays readable'
);
select is(public.close_payroll(tests.id('brand', 'a'), tests.payday(), array[tests.id('worker', 'sari')]), 1, 'one worker can be closed alone');

select throws_ok(
  $$ select public.pay_wages(array[tests.slip('sari')], tests.id('cash', 'b'), tests.today()) $$, '42501', null, 'wages do not leave the cash of another brand'
);
select public.pay_wages(array[tests.slip('sari')], tests.id('cash', 'wages'), tests.today());
select is(tests.cash(), -62000::bigint, 'paying takes the transfer out of the cash');
select throws_ok(
  $$ select public.pay_wages(array[tests.slip('sari')], tests.id('cash', 'wages'), tests.today()) $$, 'WP011', null, 'a slip is paid once'
);
select throws_ok(
  $$ select public.void_wage_payment(tests.slip('sari'), 'Wrong') $$, 'WP011', null, 'a paid slip is not voided'
);
select public.undo_wage_paid(tests.slip('sari'), 'Transfer bounced');
select is(tests.cash(), -20000::bigint, 'an undone payment comes back');
select throws_ok($$ select public.undo_wage_paid(tests.slip('sari'), 'Again') $$, 'WP012', null, 'only a paid slip is undone');
select public.pay_wages(array[tests.slip('sari')], tests.id('cash', 'wages'), tests.today());
select results_eq(
  $$ select document_number like 'NT-%', account_number, transfer_amount, paid_by_name is not null
    from public.get_wage_payment(tests.slip('sari')) $$,
  $$ values (true, '000111222', 42000::bigint, true) $$, 'the slip keeps where the money went'
);

select public.hand_in_sewing_card(tests.card(4), tests.id('worker', 'sari'), null, tests.today());
select results_eq(
  $$ select tests.lines('{open}') $$, $$ values ('Sari open 7 21000 0 0 0 0 = 21000 owes 15000') $$,
  'a card after the slip waits for a second one, without a second repayment'
);

select public.record_inspection(tests.card(1), tests.today(), (
  select jsonb_build_array(
    jsonb_build_object('sewing_card_item_id', item ->> 'id', 'outcome', 'passed', 'quantity', 8),
    jsonb_build_object('sewing_card_item_id', item ->> 'id', 'outcome', 'rejected', 'quantity', 2, 'reject_reason_id', tests.id('reason', 'crooked'))
  )
  from public.get_card_inspection(tests.card(1)) as inspection cross join jsonb_array_elements(inspection.items) as item
), null);
select results_eq(
  $$ select tests.lines('{open}') $$, $$ values ('Sari open 7 21000 0 0 0 0 = 21000 owes 15000') $$, 'a deduction waits for the owner'
);
reset role;
update public.deduction_proposals set
  decision = 'deduct', decided_at = now(), decided_by = tests.id('staff', 'owner')
where worker_id = tests.id('worker', 'sari');
delete from public.pay_adjustments where amount = 60000;
select tests.sign_in_as('cashier_a');
select results_eq(
  $$ select tests.lines('{open}') $$, $$ values ('Sari open 7 21000 0 6000 0 0 = 15000 owes 15000') $$, 'an agreed deduction comes off the next wage'
);
select is(
  (select array_agg(transfer_amount) from public.list_payroll(tests.id('brand', 'a'), tests.payday(), sort => 'transfer')),
  (select array_agg(transfer_amount order by transfer_amount desc) from public.list_payroll(tests.id('brand', 'a'), tests.payday())),
  'the biggest transfer can go first'
);
select public.close_payroll(tests.id('brand', 'a'), tests.payday());
select throws_ok(
  $$ select public.void_inspection((select id from public.inspections), 'Wrong') $$, 'WP001', null, 'an inspection already deducted stays'
);

select is(tests.late(), null, 'this week is not late');
reset role;
update public.wage_payments set pays_on = pays_on - 7 where paid_on is null and voided_at is null;
select tests.sign_in_as('cashier_a');
select is(tests.late(), 1, 'an unpaid slip after its Saturday waits');
select is(
  public.start_draft(gen_random_uuid(), tests.id('brand', 'a'), 'cash_advance', gen_random_uuid(), '{}'), 'saved', 'sewing opens the advance form'
);
select tests.sign_in_as('finance_a_b');
select is(
  public.start_draft(gen_random_uuid(), tests.id('brand', 'a'), 'pay_adjustment', gen_random_uuid(), '{}'), 'saved', 'finance opens the bonus form'
);
select is(tests.late(), null, 'the reminder is for sewing staff');

select tests.sign_in_as('cashier_a');
select results_eq(
  $$ select worker_name, balance from public.list_cash_advances(tests.id('brand', 'a'), 'sar', '{running}', 'largest') $$,
  $$ values ('Sari', 15000::bigint) $$, 'advances are listed by worker'
);
select is_empty(
  $$ select from public.list_cash_advances(tests.id('brand', 'a'), '', '{settled}') $$, 'nobody is settled yet'
);
select is_empty(
  $$ select from public.list_cash_advances(tests.id('brand', 'a'), moved_from => tests.today() + 30) $$,
  'the last day someone borrowed or paid back narrows the list'
);
select results_eq(
  $$ select name, advance from public.list_workers(tests.id('brand', 'a'), only_with_advance => true) $$,
  $$ values ('Sari', 15000::bigint) $$, 'the workers who still owe can be picked out'
);
select is(
  (select name from public.list_workers(tests.id('brand', 'a'), sort => 'largest_advance') limit 1), 'Sari', 'and come first when sorted'
);
select public.record_cash_advance(
  tests.id('brand', 'a'), tests.id('worker', 'budi'), 'advance', 7000, tests.today() - 1
);
select tests.advance('budi', 'repayment', 2000, 'wages');
select results_eq(
  $$ select kind::text, amount, balance, cash_account_name
    from public.list_cash_advance_movements(tests.id('brand', 'a'), tests.id('worker', 'budi')) $$,
  $$ values ('repayment', 2000::bigint, 5000::bigint, 'Wages'), ('advance', 7000, 7000, null) $$,
  'the book shows the balance after each entry'
);
select results_eq(
  $$ select amount, balance
    from public.list_cash_advance_movements(tests.id('brand', 'a'), tests.id('worker', 'budi'), sort => 'amount') $$,
  $$ values (7000::bigint, 7000::bigint), (2000, 5000) $$, 'which stays the same in another order'
);
select results_eq(
  $$ select kind::text, balance from public.list_cash_advance_movements(
       tests.id('brand', 'a'), tests.id('worker', 'budi'), 'wages', '{repayment}', tests.today()
     ) $$,
  $$ values ('repayment', 5000::bigint) $$, 'or with some entries left out'
);
select is(
  (select count(*)::integer from public.list_cash_advance_movements(
    tests.id('brand', 'a'), tests.id('worker', 'budi'), sort => 'oldest', after_id => (
      select id from public.list_cash_advance_movements(
        tests.id('brand', 'a'), tests.id('worker', 'budi'), sort => 'oldest', page_size => 1
      )
    )
  )), 1, 'page by page'
);
select is(
  (select array_agg(amount) from public.list_pay_adjustments(tests.id('brand', 'a'), sort => 'amount')),
  (select array_agg(amount order by amount desc) from public.list_pay_adjustments(tests.id('brand', 'a'))),
  'adjustments can go by amount'
);
select is(
  (select array_agg(worker_name) from public.list_pay_adjustments(tests.id('brand', 'a'), sort => 'name')),
  (select array_agg(worker_name order by lower(worker_name)) from public.list_pay_adjustments(tests.id('brand', 'a'))),
  'or by name'
);
select is_empty(
  $$ select from public.list_pay_adjustments(tests.id('brand', 'a'), occurred_from => tests.today() + 1) $$, 'or by their day'
);
select results_eq(
  $$ select worker_name, direction::text, amount, status::text, slip_number like 'NT-%'
    from public.list_pay_adjustments(tests.id('brand', 'a'), 'exam', '{}', '{waiting,used}') order by amount $$,
  $$ values ('Sari', 'deduction', 1000::bigint, 'used', true), ('Budi', 'deduction', 1500, 'waiting', null),
    ('Sari', 'addition', 3000, 'used', true) $$, 'adjustments say whether they were used'
);
select throws_ok(
  $$ select public.void_pay_adjustment((select id from public.pay_adjustments where amount = 3000), 'Wrong') $$,
  'WP001', null, 'a used adjustment stays'
);
select public.void_pay_adjustment((select id from public.pay_adjustments where amount = 1500), 'Wrong');
select is(
  (select void_reason from public.list_pay_adjustments(tests.id('brand', 'a'), '', '{}', '{voided}')), 'Wrong', 'a waiting adjustment is voided with a reason'
);

select tests.sign_in_as('owner');
select tests.advance('sari', 'write_off', 15000);
select is(tests.balance('sari'), 0::bigint, 'an owner forgives what is left');

select * from finish();
rollback;
