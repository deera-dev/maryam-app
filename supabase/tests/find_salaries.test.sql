begin;
\ir fixtures/two_brands.psql
select plan(12);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account');
update public.staff set full_name = 'Rina Contoh' where id = tests.id('staff', 'cashier_a');

create function tests.month(shift integer default 0) returns date language sql
as $$ select (date_trunc('month', now() at time zone 'Asia/Jakarta') + make_interval(months => shift))::date $$;
create function tests.found(search text) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', records.kind, records.title, records.detail, records.state)
    from public.search_everything(tests.id('brand', 'a'), found.search) as records
    where records.kind in ('staff_salary', 'salary_payment')
  )
$$;
create function tests.waiting() returns integer language sql
as $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'unpaid_salary' $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select is(tests.waiting(), null, 'nothing waits before salaries are set');
select public.save_salary_components(
  tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), tests.month(-1),
  '[{"kind": "base", "label": null, "amount": 3000000}]'
);
select is(tests.waiting(), 1, 'the salary of last month waits');
select results_eq(
  $$ select month from public.get_salary_month(tests.id('brand', 'a')) $$, $$ values (tests.month(-1)) $$,
  'and the page opens on that month'
);
select is(tests.found('rina'), '{staff_salary Rina Contoh in_use}', 'a salary is found by name');

select public.pay_salaries(
  tests.id('brand', 'a'), tests.month(-1),
  jsonb_build_array(jsonb_build_object('staff_id', tests.id('staff', 'cashier_a'), 'repayment', 0)),
  tests.id('cash', 'bank'), (now() at time zone 'Asia/Jakarta')::date, 3000000
);
select is(tests.waiting(), null, 'a paid salary waits no more');
select is(
  tests.found('rina'), '{staff_salary Rina Contoh in_use,salary_payment Rina Contoh in_use}', 'its slip is found too'
);
select is(
  (select code like 'NT%' from public.search_everything(tests.id('brand', 'a'), 'rina') where kind = 'salary_payment'),
  true, 'with its number'
);
select public.void_salary_payment(
  (select id from public.search_everything(tests.id('brand', 'a'), 'rina') where kind = 'salary_payment'), 'Example'
);
select is(tests.waiting(), 1, 'a voided one waits again');

select tests.sign_in_as('finance_a_b');
select is(tests.waiting(), 1, 'finance with the permission is told');
reset role;
delete from public.staff_permissions where staff_id = tests.id('staff', 'finance_a_b');
select tests.sign_in_as('finance_a_b');
select is(tests.found('rina'), '{}', 'finance without the permission finds no salaries');
select is(tests.waiting(), null, 'and is not told that they wait');
select tests.sign_in_as('cashier_a');
select is(tests.found('rina'), '{}', 'staff do not find their own salary');

select * from finish();
rollback;
