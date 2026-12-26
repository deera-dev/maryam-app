begin;
\ir fixtures/two_brands.psql
select plan(26);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account');
insert into public.workers (id, brand_id, code, name, does_sewing) values
  (tests.id('worker', 'dodi'), tests.id('brand', 'a'), 'D1', 'Dodi Contoh', true);
update public.staff set full_name = 'Rina Contoh' where id = tests.id('staff', 'cashier_a');
update public.staff set full_name = 'Lina Contoh' where id = tests.id('staff', 'finance_a_b');

create function tests.today() returns date language sql
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function tests.month() returns date language sql
as $$ select (date_trunc('month', tests.today()) - interval '1 month')::date $$;
create function tests.told(search text default '', kinds public.notification_kind[] default '{}') returns text[]
language sql as $$
  select array(
    select concat_ws(' ', notices.kind, notices.person_name, notices.direction, notices.amount, notices.note, notices.recorded_by_name)
    from public.list_notifications(tests.id('brand', 'a'), told.search, matching_kinds => told.kinds, sort => 'oldest') as notices
    order by 1
  )
$$;
create function tests.unread() returns integer language sql
as $$ select public.count_unread_notifications(tests.id('brand', 'a')) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select public.record_pay_adjustment(
  tests.id('brand', 'a'), tests.id('worker', 'dodi'), 'addition', 10000, 'Lembur owner', tests.today()
);
select is(tests.told(), '{}', 'an owner is not told what they did themselves');

select tests.sign_in_as('finance_a_b');
select public.record_pay_adjustment(
  tests.id('brand', 'a'), tests.id('worker', 'dodi'), 'addition', 50000, ' Lembur ', tests.today()
);
select public.record_salary_adjustment(
  tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), 'deduction', 20000, 'Terlambat', tests.today()
);
select is(tests.told(), '{}', 'the one who records is not told');

select tests.sign_in_as('owner');
select is(
  tests.told(),
  array[
    'pay_adjustment_recorded Dodi Contoh addition 50000 Lembur Lina Contoh',
    'salary_adjustment_recorded Rina Contoh deduction 20000 Terlambat Lina Contoh'
  ],
  'the owner is told of every bonus and fine, in wages and in salaries'
);
select is(tests.unread(), 2, 'both are unread');
select is(cardinality(tests.told('dodi')), 1, 'a notice is found by the name in it');
select is(cardinality(tests.told('terlambat')), 1, 'or by its reason');
select is(cardinality(tests.told('nothing')), 0, 'and not by something else');
select is(
  cardinality(tests.told('nothing', '{salary_adjustment_recorded}')), 1,
  'the app adds the kinds whose text matches'
);
select is(
  (select count(*)::integer from public.list_notifications(tests.id('brand', 'b'))), 0,
  'another brand has its own notices'
);

select public.read_notifications(
  tests.id('brand', 'a'),
  (select id from public.list_notifications(tests.id('brand', 'a'), 'dodi'))
);
select is(tests.unread(), 1, 'one notice is read');
select is(
  (select person_name from public.list_notifications(tests.id('brand', 'a'), only_statuses => '{unread}')),
  'Rina Contoh', 'the list shows only the unread ones when asked'
);
select is(
  (select person_name from public.list_notifications(tests.id('brand', 'a'), only_kinds => '{pay_adjustment_recorded}')),
  'Dodi Contoh', 'or only one kind'
);
select public.read_notifications(tests.id('brand', 'a'));
select is(tests.unread(), 0, 'all are read at once');

select tests.sign_in_as('admin_a');
select is(tests.told(), '{}', 'an admin sees no notices of the owner');
select public.read_notifications(tests.id('brand', 'a'));
select is(
  (select count(*)::integer from public.get_notification(tests.id('brand', 'a'), tests.id('notice', 'none'))), 0,
  'an unknown notice opens nothing'
);

select tests.sign_in_as('finance_a_b');
select public.void_pay_adjustment(
  (select id from public.pay_adjustments where amount = 50000), 'Salah orang'
);
select public.void_salary_adjustment(
  (select id from public.salary_adjustments where amount = 20000), 'Sudah izin'
);
select public.save_salary_components(
  tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), tests.month(),
  '[{"kind": "base", "label": null, "amount": 3000000}]'
);
select public.pay_salaries(
  tests.id('brand', 'a'), tests.month(),
  jsonb_build_array(jsonb_build_object('staff_id', tests.id('staff', 'cashier_a'), 'repayment', 0)),
  tests.id('cash', 'bank'), tests.today(), 3000000
);
select public.void_salary_payment((select id from public.salary_payments), 'Salah bulan');

select tests.sign_in_as('owner');
select is(
  array(select unnest(tests.told()) except select unnest(array[
    'pay_adjustment_recorded Dodi Contoh addition 50000 Lembur Lina Contoh',
    'salary_adjustment_recorded Rina Contoh deduction 20000 Terlambat Lina Contoh'
  ]) order by 1),
  array[
    'pay_adjustment_voided Dodi Contoh addition 50000 Salah orang Lina Contoh',
    'salary_adjustment_voided Rina Contoh deduction 20000 Sudah izin Lina Contoh',
    'salary_payment_voided Rina Contoh 3000000 Salah bulan Lina Contoh'
  ],
  'the owner is told of every cancellation with its reason'
);

reset role;
insert into public.wage_payments (
  id, brand_id, worker_id, pays_on, document_number, sewing_wage, additions, deductions, repayment, new_advances,
  balance_after, paid_on, paid_at, cash_account_id
) values (
  tests.id('slip', 'dodi'), tests.id('brand', 'a'), tests.id('worker', 'dodi'), '2026-12-19', 'NT-1',
  90000, 0, 0, 0, 0, 0, '2026-12-19', now(), tests.id('cash', 'bank')
);
select tests.sign_in_as('finance_a_b');
select set_config('app.reason', '', true);
select public.undo_wage_paid(tests.id('slip', 'dodi'), 'Belum ditransfer');
select tests.sign_in_as('admin_a');
select public.void_wage_payment(tests.id('slip', 'dodi'), 'Salah hitung');
select tests.sign_in_as('owner');
select is(
  tests.told('dodi', '{}') @> array[
    'wage_payment_undone Dodi Contoh 90000 Belum ditransfer Lina Contoh',
    'wage_payment_voided Dodi Contoh 90000 Salah hitung admin_a'
  ],
  true, 'a wage payment that is taken back is told, and so is its voided slip'
);

reset role;
insert into public.pay_adjustments (brand_id, worker_id, direction, amount, reason, occurred_on, created_at) values
  (tests.id('brand', 'a'), tests.id('worker', 'dodi'), 'addition', 7000, 'Lama', '2026-11-01', '2026-11-01 08:00+07');
select is(
  (select count(*)::integer from private.notifications where note = 'Lama'), 0,
  'old rows that are moved in ring no bell'
);

insert into public.problem_reports (id, brand_id, description, created_by, reporter_id) values
  (tests.id('report', 'one'), tests.id('brand', 'a'), 'Tombol tidak jalan', tests.id('staff', 'cashier_a'), tests.id('staff', 'cashier_a'));
select tests.sign_in_as('admin_a');
update public.problem_reports set status = 'in_progress' where id = tests.id('report', 'one');
select tests.sign_in_as('cashier_a');
select is(tests.told(), '{}', 'a report that is being handled tells nothing yet');
select tests.sign_in_as('admin_a');
update public.problem_reports set status = 'done' where id = tests.id('report', 'one');
select tests.sign_in_as('cashier_a');
select is(tests.told(), '{"problem_report_done Tombol tidak jalan admin_a"}', 'the reporter hears that it is done');

reset role;
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'owner'), tests.id('brand', 'a'), 'finance');
delete from public.company_owners where staff_id = tests.id('staff', 'owner');
select tests.sign_in_as('owner');
select is(
  exists (select from public.list_notifications(tests.id('brand', 'a')) where kind::text like 'salary%'), false,
  'someone who may no longer see salaries loses those notices'
);
select is(cardinality(tests.told('dodi')) > 0, true, 'and keeps the notices of wages');

select tests.sign_in_as('closed_owner');
select is(tests.told(), '{}', 'a closed account sees nothing');
reset role;
select is(
  (select count(*)::integer from private.notifications where staff_id = tests.id('staff', 'closed_owner')), 0,
  'and is told nothing'
);
select tests.sign_in_as('owner');
select throws_ok('select * from private.notifications', '42501', null, 'the table itself is closed');
select throws_ok(
  $$ select private.tell_due_summaries() $$, '42501', null, 'staff cannot start a summary'
);

select * from finish();
rollback;
