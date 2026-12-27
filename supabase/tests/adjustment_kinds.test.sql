begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
\ir fixtures/reports.psql
select plan(27);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account');

create function tests.payday() returns date language sql
as $$ select tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7) $$;
create function tests.kind(name text, brand text default 'a') returns uuid language sql security definer
as $$
  select id from (
    select id, brand_id, addition_kinds.name from public.addition_kinds
    union all select id, brand_id, deduction_kinds.name from public.deduction_kinds
  ) as kinds where kinds.name = kind.name and kinds.brand_id = tests.id('brand', brand) limit 1
$$;
create function tests.adjust(worker text, direction text, amount bigint, kind text, brand text default 'a') returns void language sql
as $$
  select public.record_pay_adjustment(
    tests.id('brand', 'a'), tests.id('worker', worker), direction::public.pay_direction, amount, 'Example', tests.today(),
    kind_id => tests.kind(kind, brand)
  )
$$;
create function tests.adjust_staff(direction text, amount bigint, kind text) returns void language sql
as $$
  select public.record_salary_adjustment(
    tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), direction::public.pay_direction, amount, 'Example', tests.today(),
    kind_id => tests.kind(kind)
  )
$$;
create function tests.listed(
  search text default '', people uuid[] default '{}', recorders uuid[] default '{}', kinds uuid[] default '{}'
) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', worker_name, coalesce(kind_name, '-'), amount) from public.list_pay_adjustments(
      tests.id('brand', 'a'), search, only_person_ids => people, only_recorder_ids => recorders, only_kind_ids => kinds,
      sort => 'amount'
    )
  )
$$;
create function tests.people(of_staff boolean) returns text[] language sql
as $$
  select array(select concat_ws(' ', name, case when is_recorder then 'recorder' end)
  from public.list_adjustment_people(tests.id('brand', 'a'), of_staff))
$$;
create function tests.expenses() returns numeric language sql
as $$ select tests.report_total('profit', 'month', 'expenses') $$;
grant execute on all functions in schema tests to authenticated;

select results_eq(
  $$ select name from public.deduction_kinds where brand_id = tests.id('brand', 'a') order by name $$,
  $$ values ('Denda'), ('Ganti barang rusak'), ('Lainnya') $$, 'a new brand starts with the usual kinds'
);
select tests.sign_in_as('admin_a');
select public.save_name('addition_kinds', tests.id('kind', 'milk'), tests.id('brand', 'a'), ' Uang susu ');
select is(
  (select count(*) from public.list_names('addition_kinds', tests.id('brand', 'a'))), 7::bigint, 'and an admin adds to them'
);
select throws_ok(
  $$ select public.save_name('addition_kinds', tests.id('kind', 'x'), tests.id('brand', 'a'), 'bonus') $$, '23505', null,
  'each name once'
);
select tests.sign_in_as('sewing');
select throws_ok(
  $$ select public.save_name('deduction_kinds', tests.id('kind', 'x'), tests.id('brand', 'a'), 'Mine') $$, '42501', null,
  'not whoever pays the wages'
);

select tests.adjust('sari', 'addition', 30000, 'Uang susu');
select tests.adjust('sari', 'deduction', 5000, 'Denda');
select tests.adjust('rina', 'addition', 20000, 'Bonus');
select public.record_pay_adjustment(tests.id('brand', 'a'), tests.id('worker', 'rina'), 'addition', 1000, 'Without', tests.today());
select is(
  tests.listed(), array['Sari Uang susu 30000', 'Rina Bonus 20000', 'Sari Denda 5000', 'Rina - 1000'], 'the list tells the kinds'
);
select is(tests.listed('susu'), array['Sari Uang susu 30000'], 'finds them');
select is(tests.listed(kinds => array[tests.kind('Bonus'), tests.kind('Denda')]), array['Rina Bonus 20000', 'Sari Denda 5000'], 'narrows by them');
select is(tests.listed(people => array[tests.id('worker', 'rina')]), array['Rina Bonus 20000', 'Rina - 1000'], 'by worker');
select is(tests.listed(recorders => array[tests.id('staff', 'owner')]), '{}'::text[], 'and by who recorded them');
select is(tests.people(false), array['29 · Sari', '30 · Rina', 'sewing recorder'], 'from the people who are in it');
select throws_ok($$ select tests.people(true) $$, '42501', null, 'salaries stay closed');
select throws_ok(
  $$ select tests.adjust('sari', 'addition', 1, 'Denda') $$, '23503', null, 'a deduction is no kind of addition'
);
select throws_ok(
  $$ select tests.adjust('sari', 'addition', 2, 'Bonus', 'b') $$, '23503', null, 'nor is one of another brand'
);

select tests.sign_in_as('owner');
select is(tests.expenses(), null, 'nothing was paid yet');
select public.close_payroll(tests.id('brand', 'a'), tests.payday());
select results_eq(
  $$ select title from public.list_pay_items(
    tests.id('brand', 'a'), tests.id('worker', 'sari'), tests.payday(),
    (select id from public.wage_payments where worker_id = tests.id('worker', 'sari'))
  ) where title like '%Example' order by title $$,
  $$ values ('Denda: Example'), ('Uang susu: Example') $$, 'the slip names the kind before the reason'
);
select is(
  tests.report('wages', 'kind', '{times,extras}'),
  array['Bonus addition 1 20000', 'Denda deduction 1 -5000', 'Uang susu addition 1 30000', 'addition 1 1000'],
  'the wages report adds them up per kind'
);
select is(tests.expenses(), 46000::numeric, 'and the profit counts what no piece carries');

select public.save_salary_components(
  tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), date_trunc('month', tests.today())::date,
  '[{"kind": "base", "label": null, "amount": 1000000}]'
);
select tests.adjust_staff('addition', 70000, 'Bonus');
select tests.adjust_staff('deduction', 9000, 'Denda');
select results_eq(
  $$ select kind_name, amount from public.list_salary_adjustments(tests.id('brand', 'a'), 'bonus') $$,
  $$ values ('Bonus', 70000::bigint) $$, 'staff have the same kinds'
);
select results_eq(
  $$ select kind_name from public.list_salary_adjustments(tests.id('brand', 'a'), only_kind_ids => array[tests.kind('Denda')]) $$,
  $$ values ('Denda') $$, 'and the same filters'
);
select is_empty(
  $$ select * from public.list_salary_adjustments(tests.id('brand', 'a'), only_person_ids => array[tests.id('staff', 'owner')]) $$, 'by person'
);
select is(tests.people(true), array['cashier_a', 'owner recorder'], 'from the staff who are in it');
select public.pay_salaries(
  tests.id('brand', 'a'), date_trunc('month', tests.today())::date,
  jsonb_build_array(jsonb_build_object('staff_id', tests.id('staff', 'cashier_a'), 'repayment', 0)),
  tests.id('cash', 'bank'), tests.today(), 1061000
);
select set_eq(
  $$ select label from public.salary_payment_lines where kind in ('addition', 'deduction') $$,
  $$ values ('Bonus: Example'), ('Denda: Example') $$, 'the salary slip names them too'
);
select is(
  tests.report('wages', 'kind', '{wage_extras,salary_extras}', 'bonus'), array['Bonus addition 20000 70000'], 'and the report has both'
);
select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.people(true) $$, '42501', null, 'an admin needs the permission for salaries');
select is(
  tests.report('wages', 'kind', '{wage_extras,salary_extras}', 'bonus'), array['Bonus addition 20000 0'], 'also in the report'
);
select tests.sign_in_as('owner_b');
select is_empty('select * from public.addition_kinds where brand_id = ''' || tests.id('brand', 'a') || '''', 'kinds stay within the brand');
select throws_ok(
  $$ select * from public.list_adjustment_people(tests.id('brand', 'a'), false) $$, '42501', null, 'and so do the people'
);

select * from finish();
rollback;
