begin;
\ir fixtures/two_brands.psql
select no_plan();

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'cash_advance', 'KB'),
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account'),
  (tests.id('cash', 'b'), tests.id('brand', 'b'), 'Bank', 'bank_account');
insert into public.staff_locations (company_id, staff_id, brand_id, location_id) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), tests.id('location', 'a'));
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'sewing');

create function tests.today() returns date language sql
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function tests.month(shift integer default 0) returns date language sql
as $$ select (date_trunc('month', now() at time zone 'Asia/Jakarta') + make_interval(months => shift))::date $$;
create function tests.part(kind text, amount bigint, name text default null) returns jsonb language sql
as $$ select jsonb_build_object('kind', kind, 'label', name, 'amount', amount) $$;
create function tests.set_parts(person text, shift integer, variadic parts jsonb[]) returns void language sql
as $$
  select public.save_salary_components(
    tests.id('brand', 'a'), tests.id('staff', person), tests.month(shift), to_jsonb(parts)
  )
$$;
create function tests.lines(shift integer default 0, statuses public.salary_status[] default '{}') returns setof text
language sql
as $$
  select concat_ws(
    ' ', staff_name, status, base, allowances, fixed_deductions, additions, deductions, 'waits', waiting_deductions,
    'repays', repayment, '=', amount, 'owes', balance
  )
  from public.list_salaries(tests.id('brand', 'a'), tests.month(shift), '', statuses)
  where status <> 'unset'
$$;
create function tests.adjust(person text, direction text, amount bigint, on_day date default null) returns void language sql
as $$
  select public.record_salary_adjustment(
    tests.id('brand', 'a'), tests.id('staff', person), direction::public.pay_direction, amount, ' Example ',
    coalesce(on_day, tests.today())
  )
$$;
create function tests.advance(person text, kind text, amount bigint, on_day date default null) returns void language sql
as $$
  select public.record_staff_cash_advance(
    tests.id('brand', 'a'), tests.id('staff', person), kind::public.cash_advance_kind, amount,
    coalesce(on_day, tests.today()), tests.id('cash', 'bank'), ' Example '
  )
$$;
create function tests.pay(person text, repayment bigint, total bigint, shift integer default 0) returns integer language sql
as $$
  select public.pay_salaries(
    tests.id('brand', 'a'), tests.month(shift),
    jsonb_build_array(jsonb_build_object('staff_id', tests.id('staff', person), 'repayment', repayment)),
    tests.id('cash', 'bank'), tests.today(), total
  )
$$;
create function tests.slip(person text) returns uuid language sql security definer
as $$
  select payments.id from public.salary_payments as payments
  join public.staff_salaries as salaries on salaries.id = payments.staff_salary_id
  where salaries.staff_id = tests.id('staff', person) and payments.voided_at is null
$$;
create function tests.cash() returns bigint language sql security definer
as $$ select coalesce(sum(amount), 0)::bigint from public.cash_movements where cash_account_id = tests.id('cash', 'bank') $$;
create function tests.movement(moved bigint) returns uuid language sql security definer
as $$ select id from public.cash_advance_movements where amount = moved and voided_at is null $$;
create function tests.adjustment(changed bigint) returns uuid language sql security definer
as $$ select id from public.salary_adjustments where amount = changed and voided_at is null $$;
create function tests.salary(person text) returns uuid language sql security definer
as $$ select id from public.staff_salaries where staff_id = tests.id('staff', person) $$;
create function tests.balance(person text) returns bigint language sql
as $$ select balance from public.get_staff_salary(tests.id('brand', 'a'), tests.id('staff', person)) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('finance_a_b');
select tests.set_parts(
  'cashier_a', 0,
  tests.part('base', 3000000), tests.part('allowance', 500000, ' Meals '), tests.part('allowance', 200000, 'Travel'),
  tests.part('fixed_deduction', 100000, 'Insurance')
);
select results_eq(
  $$ select * from tests.lines() $$,
  array['cashier_a unpaid 3000000 700000 100000 0 0 waits 0 repays 0 = 3600000 owes 0'],
  'a salary is its base and allowances without its fixed deductions'
);
select is(
  (select count(*) from public.list_salaries(tests.id('brand', 'a'), tests.month()) where status = 'unset'), 3::bigint,
  'active staff of the brand without a salary are listed too'
);
select is_empty($$ select tests.lines(-1) $$, 'a salary starts in the month it was set for');

select tests.set_parts('cashier_a', 1, tests.part('base', 3500000), tests.part('allowance', 500000, 'Meals'));
select results_eq(
  $$ select * from tests.lines() $$,
  array['cashier_a unpaid 3000000 700000 100000 0 0 waits 0 repays 0 = 3600000 owes 0'],
  'a raise for next month leaves this month alone'
);
select results_eq(
  $$ select * from tests.lines(1) $$,
  array['cashier_a unpaid 3500000 500000 0 0 0 waits 0 repays 0 = 4000000 owes 0'],
  'the raise counts from its own month'
);
select is(
  (select next_change from public.get_staff_salary(tests.id('brand', 'a'), tests.id('staff', 'cashier_a'))),
  tests.month(1), 'the next change is announced'
);
select tests.set_parts(
  'cashier_a', 0,
  tests.part('base', 3000000), tests.part('allowance', 500000, 'Meals'), tests.part('allowance', 200000, 'Travel'),
  tests.part('fixed_deduction', 100000, 'Insurance')
);
select results_eq(
  $$ select * from tests.lines(1) $$,
  array['cashier_a unpaid 3000000 700000 100000 0 0 waits 0 repays 0 = 3600000 owes 0'],
  'saving again replaces everything from that month on'
);
select results_eq(
  $$ select label, amount from public.list_salary_items(tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), tests.month()) $$,
  $$ values (null, 3000000::bigint), ('Meals', 500000), ('Travel', 200000), ('Insurance', 100000) $$,
  'every part is listed with its name'
);
select throws_ok(
  $$ select tests.set_parts('cashier_a', 0, tests.part('base', 100), tests.part('fixed_deduction', 101, 'Insurance')) $$,
  'SL003', null, 'fixed deductions never exceed the salary'
);
select throws_ok(
  $$ select tests.set_parts('cashier_a', 0, tests.part('base', 100), tests.part('base', 100)) $$,
  'SL004', null, 'there is one base'
);
select throws_ok(
  $$ select tests.set_parts('cashier_a', 0, tests.part('addition', 100, 'Bonus')) $$,
  '23514', null, 'a bonus is not a fixed part'
);
select throws_ok(
  $$ select public.save_salary_components(tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), tests.month() + 1, '[]') $$,
  'SL001', null, 'a salary starts on the first of a month'
);
select throws_ok(
  $$ select tests.set_parts('admin_c', 0, tests.part('base', 100)) $$,
  '42501', null, 'staff of another company get no salary here'
);

select tests.adjust('cashier_a', 'addition', 250000);
select tests.adjust('cashier_a', 'deduction', 50000);
select tests.advance('cashier_a', 'advance', 1000000, tests.today() - 1);
select is(tests.cash(), -1000000::bigint, 'an advance leaves the cash at once');
select results_eq(
  $$ select * from tests.lines() $$,
  array['cashier_a unpaid 3000000 700000 100000 250000 50000 waits 0 repays 0 = 3800000 owes 1000000'],
  'bonuses and fines wait for the salary'
);
select tests.adjust('cashier_a', 'deduction', 9000000);
select results_eq(
  $$ select * from tests.lines() $$,
  array['cashier_a unpaid 3000000 700000 100000 250000 50000 waits 9000000 repays 0 = 3800000 owes 1000000'],
  'a fine above the salary waits'
);
select public.void_salary_adjustment(tests.adjustment(9000000), 'Typed wrong');
select throws_ok(
  $$ select public.record_staff_cash_advance(
    tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), 'advance', 1000, tests.today()
  ) $$, 'WP004', null, 'an advance names the cash account'
);
select throws_ok(
  $$ select tests.advance('cashier_a', 'repayment', 1000001) $$, 'WP003', null, 'nobody pays back more than they owe'
);
select throws_ok(
  $$ select tests.advance('cashier_a', 'opening', 1000) $$, '42501', null, 'only an owner records an old balance'
);
select throws_ok(
  $$ select tests.adjust('cashier_a', 'addition', 1000, tests.today() + 1) $$, 'WP002', null, 'a bonus is not for tomorrow'
);

select throws_ok(
  $$ select tests.pay('cashier_a', 1000001, 2799999) $$, 'WP003', null, 'the repayment stays within what is owed'
);
select throws_ok(
  $$ select tests.pay('cashier_a', 300000, 3800000) $$, 'SL005', null, 'a total that no longer fits stops the payment'
);
select is(tests.cash(), -1000000::bigint, 'a stopped payment leaves no cash behind');
select throws_ok(
  $$ select tests.pay('cashier_a', 0, 3600000, 1) $$, 'SL001', null, 'next month is not paid yet'
);
select throws_ok(
  $$ select tests.pay('admin_a', 0, 0) $$, 'WP010', null, 'staff without a salary are not paid'
);
select throws_ok(
  $$ select public.pay_salaries(
    tests.id('brand', 'a'), tests.month(),
    jsonb_build_array(jsonb_build_object('staff_id', tests.id('staff', 'cashier_a'))), null, tests.today(), 3800000
  ) $$, 'WP004', null, 'a payment names the cash account'
);
select is(tests.pay('cashier_a', 300000, 3500000), 1, 'one person is paid');
select is(tests.cash(), -4500000::bigint, 'the salary leaves the cash in the same step');
select results_eq(
  $$ select * from tests.lines() $$,
  array['cashier_a paid 3000000 700000 100000 250000 50000 waits 0 repays 300000 = 3500000 owes 700000'],
  'the paid month keeps its numbers'
);
select results_eq(
  $$ select document_number like 'NT-%', amount, balance_after, jsonb_array_length(lines), cash_account_name
     from public.get_salary_payment(tests.slip('cashier_a')) $$,
  $$ values (true, 3500000::bigint, 700000::bigint, 6, 'Bank') $$, 'the slip holds every line'
);
select throws_ok(
  $$ select tests.pay('cashier_a', 0, 3500000) $$, 'WP011', null, 'a month is paid once'
);
select tests.set_parts('cashier_a', 0, tests.part('base', 1));
select is(
  (select amount from public.get_salary_payment(tests.slip('cashier_a'))), 3500000::bigint,
  'later changes leave a paid slip alone'
);
select tests.set_parts(
  'cashier_a', 0,
  tests.part('base', 3000000), tests.part('allowance', 700000, 'Meals'), tests.part('fixed_deduction', 100000, 'Insurance')
);
select results_eq(
  $$ select * from tests.lines(1) $$,
  array['cashier_a unpaid 3000000 700000 100000 0 0 waits 0 repays 300000 = 3300000 owes 700000'],
  'the last repayment is offered again and used bonuses are gone'
);
select throws_ok(
  $$ select public.void_salary_adjustment(tests.adjustment(250000), 'Wrong') $$, 'WP001', null,
  'a bonus on a slip stays'
);
select throws_ok(
  $$ select public.void_staff_cash_advance(tests.movement(300000), 'Wrong') $$, 'WP001', null,
  'a repayment on a slip stays'
);
select throws_ok(
  $$ select public.void_staff_cash_advance(tests.movement(1000000), 'Wrong') $$, 'WP006', null,
  'an advance that was partly paid back stays'
);
select results_eq(
  $$ select kind::text, balance from public.list_staff_cash_advance_movements(
    tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), sort => 'oldest'
  ) $$,
  $$ values ('advance', 1000000::bigint), ('repayment', 700000) $$, 'the book adds up'
);
select results_eq(
  $$ select staff_name, balance from public.list_staff_cash_advances(
       tests.id('brand', 'a'), 'cash', '{running}', 'largest', moved_until => tests.today()
     ) $$,
  $$ values ('cashier_a', 700000::bigint) $$, 'staff who owe are listed'
);
select results_eq(
  $$ select reason, status::text, slip_number is not null from public.list_salary_adjustments(
    tests.id('brand', 'a'), 'example', '{addition}', '{used}', tests.today(), tests.today(), 'amount'
  ) $$,
  $$ values ('Example', 'used', true) $$, 'bonuses can be searched and filtered'
);
select results_eq(
  $$ select amount from public.list_salary_payments(tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), 'nt') $$,
  array[3500000::bigint], 'the slips of one person are listed'
);
select is(
  (select count(*) from public.list_record_history('staff_salaries', tests.salary('cashier_a'), page_size => 100)
   where source_table in ('salary_components', 'salary_payments', 'salary_adjustments', 'cash_advance_movements')) > 8,
  true, 'the history of a salary holds its parts, slips, bonuses and advances'
);

select public.void_salary_payment(tests.slip('cashier_a'), 'Wrong month');
select is(tests.cash(), -1000000::bigint, 'voiding brings the money back');
select is(tests.balance('cashier_a'), 1000000::bigint, 'voiding brings the debt back');
select results_eq(
  $$ select * from tests.lines() $$,
  array['cashier_a unpaid 3000000 700000 100000 250000 50000 waits 0 repays 0 = 3800000 owes 1000000'],
  'the month waits to be paid again with its bonuses'
);
select throws_ok(
  $$ select tests.pay('cashier_a', 1000001, 0) $$, 'WP003', null, 'the limit holds after voiding'
);
select tests.advance('cashier_a', 'repayment', 400000);
select is(tests.cash(), -600000::bigint, 'money paid back goes into the cash');
select public.void_staff_cash_advance(tests.movement(400000), 'Typed wrong');
select is(tests.cash(), -1000000::bigint, 'voiding it takes the money out again');

select tests.set_parts('admin_a', 0, tests.part('base', 100000));
select tests.advance('admin_a', 'advance', 500000);
select throws_ok(
  $$ select tests.pay('admin_a', 100001, 0) $$, 'SL002', null, 'the repayment stays within the salary'
);
select is(
  public.pay_salaries(
    tests.id('brand', 'a'), tests.month(),
    jsonb_build_array(
      jsonb_build_object('staff_id', tests.id('staff', 'cashier_a'), 'repayment', 0),
      jsonb_build_object('staff_id', tests.id('staff', 'admin_a'), 'repayment', 100000)
    ), tests.id('cash', 'bank'), tests.today(), 3800000
  ), 2, 'many people are paid at once'
);
select is(tests.cash(), -5300000::bigint, 'a salary that is all repayment moves no cash');
select results_eq(
  $$ select staff_name from public.list_salaries(tests.id('brand', 'a'), tests.month(), '', '{paid}', '{}', 'amount') $$,
  array['cashier_a', 'admin_a'], 'paid salaries sort by amount'
);
select results_eq(
  $$ select staff_name from public.list_salaries(
    tests.id('brand', 'a'), tests.month(), '', '{}', array[tests.id('location', 'a')]
  ) $$, array['cashier_a'], 'salaries narrow down to a store'
);
select is(
  (select balance from public.list_cash_accounts(tests.id('brand', 'a')) where id = tests.id('cash', 'bank')),
  -5300000::bigint, 'the cash balance counts salaries'
);

select public.set_pay_day(tests.id('brand', 'a'), 1);
select results_eq(
  $$ select month, due_on, pay_day::integer from public.get_salary_month(tests.id('brand', 'a')) $$,
  $$ values (tests.month(), tests.month(), 1) $$, 'the month whose payday came is opened'
);
select throws_ok(
  $$ select public.set_pay_day(tests.id('brand', 'a'), 32) $$, '23514', null, 'a payday is a day of the month'
);

select tests.sign_in_as('owner');
select tests.advance('admin_a', 'opening', 70000);
select tests.advance('admin_a', 'write_off', 20000);
select is(tests.balance('admin_a'), 450000::bigint, 'an owner records an old balance and forgives a part');
select is(tests.cash(), -5300000::bigint, 'neither of them moves cash');

select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.lines() $$, '42501', null, 'an admin without the permission sees no salaries');
select throws_ok($$ select tests.balance('admin_a') $$, '42501', null, 'not even their own');
select throws_ok($$ select tests.set_parts('admin_a', 0, tests.part('base', 1)) $$, '42501', null, 'nor changes them');
select throws_ok($$ select tests.adjust('admin_a', 'addition', 1) $$, '42501', null, 'nor adds a bonus');
select throws_ok($$ select tests.advance('admin_a', 'advance', 1) $$, '42501', null, 'nor hands out an advance');
select throws_ok($$ select tests.pay('admin_a', 0, 0) $$, '42501', null, 'nor pays');
select throws_ok(
  $$ select public.void_salary_payment(tests.slip('admin_a'), 'Wrong') $$, '42501', null, 'nor voids a slip'
);
select throws_ok(
  $$ select * from public.get_salary_payment(tests.slip('admin_a')) $$, '42501', null, 'nor opens a slip'
);
select throws_ok(
  $$ select * from public.get_salary_month(tests.id('brand', 'a')) $$, '42501', null, 'nor opens the month'
);
select throws_ok(
  $$ select public.start_draft(
    gen_random_uuid(), tests.id('brand', 'a'), 'salary_components', gen_random_uuid(), '{}', tests.id('staff', 'admin_a')
  ) $$, '42501', null, 'nor opens a salary draft'
);
select is_empty($$ select id from public.staff_salaries $$, 'the salary tables are empty for them');
select is_empty($$ select id from public.salary_components $$, 'no parts');
select is_empty($$ select id from public.salary_payments $$, 'no slips');
select is_empty($$ select id from public.salary_payment_lines $$, 'no slip lines');
select is_empty($$ select id from public.salary_adjustments $$, 'no bonuses');
select is_empty($$ select id from public.cash_advance_movements $$, 'no staff advances');
select is_empty(
  $$ select id from public.list_record_history('staff', tests.id('staff', 'admin_a'), page_size => 100)
     where source_table <> 'staff' and source_table not like 'staff\_%' $$,
  'the history of a staff member says nothing about salaries'
);
select results_eq(
  $$ select permissions from public.my_brands() where id = tests.id('brand', 'a') $$,
  $$ values ('{}'::public.staff_permission[]) $$, 'they are told they hold no permission'
);

select tests.sign_in_as('no_role');
select is_empty($$ select id from public.cash_advance_movements $$, 'sewing staff read no staff advances');
select throws_ok(
  $$ select public.void_cash_advance(tests.movement(500000), 'Wrong') $$, '42501', null,
  'sewing staff cannot void a staff advance'
);

reset role;
insert into public.staff_permissions (company_id, staff_id, brand_id, permission) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'view_salary');
select tests.sign_in_as('no_role');
select throws_ok(
  $$ select tests.lines() $$, '42501', null, 'the permission alone is not enough without the finance or admin role'
);

reset role;
delete from public.staff_permissions where staff_id = tests.id('staff', 'finance_a_b');
select tests.sign_in_as('finance_a_b');
select is_empty(
  $$ select id from public.cash_movements where source_type in ('salary_payment', 'staff_cash_advance') $$,
  'finance without the permission reads no salary in the cash'
);
select is(
  (select balance from public.list_cash_accounts(tests.id('brand', 'a')) where id = tests.id('cash', 'bank')),
  -5300000::bigint, 'and still sees the right balance'
);
select throws_ok(
  $$ select tests.lines() $$, '42501', null, 'finance without the permission sees no salaries'
);

select tests.sign_in_as('admin_b');
select throws_ok(
  $$ select * from public.list_salaries(tests.id('brand', 'a'), tests.month()) $$, '42501', null, 'other brands stay out'
);
select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.lines() $$, '42501', null, 'other staff see no salaries');

reset role;
select is(
  (select count(distinct table_name) from public.audit_log
   where table_name in ('staff_salaries', 'salary_components', 'salary_payments', 'salary_payment_lines', 'salary_adjustments')),
  5::bigint, 'every salary table writes its history'
);
select is(
  (select count(*) from public.audit_log
   where table_name = 'salary_payments' and permission_granted_by is null and permission_id is null and staff_id = tests.id('staff', 'finance_a_b')),
  0::bigint, 'the history names the permission that was used'
);

select * from finish();
rollback;
