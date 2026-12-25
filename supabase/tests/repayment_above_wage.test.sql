begin;
\ir fixtures/two_brands.psql
select plan(19);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'cash_advance', 'KB'),
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.workers (id, brand_id, code, name) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari'),
  (tests.id('worker', 'budi'), tests.id('brand', 'a'), '30', 'Budi');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'wages'), tests.id('brand', 'a'), 'Wages', 'bank_account');

create function tests.today() returns date language sql
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function tests.payday() returns date language sql
as $$ select tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7) $$;
create function tests.adjust(name text, direction text, amount bigint) returns void language sql
as $$
  select public.record_pay_adjustment(
    tests.id('brand', 'a'), tests.id('worker', name), direction::public.pay_direction, amount, 'Example', tests.today()
  )
$$;
create function tests.advance(name text, amount bigint, account text default null) returns void language sql
as $$
  select public.record_cash_advance(
    tests.id('brand', 'a'), tests.id('worker', name), 'advance', amount, tests.today(), tests.id('cash', account)
  )
$$;
create function tests.plan(name text, amount bigint, is_confirmed boolean default false) returns void language sql
as $$
  select public.plan_repayment(tests.id('brand', 'a'), tests.id('worker', name), tests.payday(), amount, is_confirmed)
$$;
create function tests.line(name text) returns text language sql
as $$
  select concat_ws(' ', status, sewing_wage + additions - deductions, new_advances, repayment, '=', transfer_amount, 'owes', balance_after)
  from public.list_payroll(tests.id('brand', 'a'), tests.payday(), name)
$$;
create function tests.slip(name text) returns uuid language sql security definer
as $$ select id from public.wage_payments where worker_id = tests.id('worker', name) and voided_at is null $$;
create function tests.cash() returns bigint language sql security definer
as $$ select coalesce(sum(amount), 0)::bigint from public.cash_movements where cash_account_id = tests.id('cash', 'wages') $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select tests.advance('sari', 100000, 'wages');
select throws_ok($$ select tests.plan('sari', 1000, true) $$, 'WP010', null, 'without a wage there is nothing to plan');
select tests.adjust('sari', 'addition', 30000);
select throws_ok($$ select tests.plan('sari', 50000) $$, 'WP008', null, 'more than the wage needs a confirmation');
select throws_ok($$ select tests.plan('sari', 100001, true) $$, 'WP003', null, 'a confirmation does not go past what is owed');
select is(tests.line('sari'), 'open 30000 0 0 = 30000 owes 100000', 'a refused plan changes nothing');

select tests.plan('sari', 50000, true);
select is(tests.line('sari'), 'open 30000 0 50000 = -20000 owes 50000', 'a confirmed plan leaves the worker to bring the rest');
select tests.adjust('sari', 'addition', 5000);
select is(tests.line('sari'), 'open 35000 0 50000 = -15000 owes 50000', 'more wage lowers what the worker brings');
select tests.plan('sari', 20000, true);
select tests.adjust('sari', 'deduction', 25000);
select is(tests.line('sari'), 'open 10000 0 10000 = 0 owes 90000', 'a plan within the wage never turns into a debt by itself');
select tests.plan('sari', 50000, true);

select tests.adjust('budi', 'addition', 40000);
select tests.advance('budi', 60000);
select tests.plan('budi', 50000, true);
select is(tests.line('budi'), 'open 40000 60000 50000 = 50000 owes 10000', 'a new advance can carry the repayment');

select is(public.close_payroll(tests.id('brand', 'a'), tests.payday()), 2, 'the week closes with both');
select is(tests.line('sari'), 'unpaid 10000 0 50000 = -40000 owes 50000', 'the slip keeps what the worker brings');
select is(tests.cash(), -100000::bigint, 'nothing moves before it is marked');

select public.pay_wages(array[tests.slip('sari'), tests.slip('budi')], tests.id('cash', 'wages'), tests.today());
select is(tests.cash(), -100000 + 40000 - 50000::bigint, 'money from a worker enters the cash, a wage leaves it');
select is(
  (select cash_account_name from public.get_wage_payment(tests.slip('sari'))), 'Wages', 'the slip knows where the money went'
);
select public.undo_wage_paid(tests.slip('sari'), 'Never arrived');
select is(tests.cash(), -150000::bigint, 'an undone payment takes the money out again');

select public.void_wage_payment(tests.slip('sari'), 'Wrong');
select is(tests.line('sari'), 'open 10000 0 50000 = -40000 owes 50000', 'a voided slip keeps the confirmed plan');
select tests.plan('sari', 10000);
select is(tests.line('sari'), 'open 10000 0 10000 = 0 owes 90000', 'which can still be lowered');

select tests.sign_in_as('finance_a_b');
select throws_ok($$ select tests.plan('sari', 1000) $$, '42501', null, 'only sewing staff plan a repayment');
reset role;
select throws_ok(
  $$ insert into public.wage_payments (
       brand_id, worker_id, pays_on, document_number, sewing_wage, additions, deductions, repayment, new_advances, balance_after
     ) values (tests.id('brand', 'a'), tests.id('worker', 'sari'), tests.payday(), 'X', 1000, 0, 2000, 500, 0, 0) $$,
  '23514', null, 'only a repayment makes a slip negative'
);
select is(
  (select amount from public.cash_advance_movements where worker_id = tests.id('worker', 'budi') and kind = 'repayment'),
  50000::bigint, 'the whole repayment comes off the advance'
);

select * from finish();
rollback;
