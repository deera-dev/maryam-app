begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
\ir fixtures/reports.psql
select plan(22);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'cash_advance', 'KB'), (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'wages'), tests.id('brand', 'a'), 'Wages', 'bank_account');
create function tests.payday() returns date language sql
as $$ select tests.today() + ((13 - extract(isodow from tests.today())::integer) % 7) $$;
create function tests.advance(kind text, amount bigint, age integer, account text default null) returns void language sql
as $$
  select public.record_cash_advance(
    tests.id('brand', 'a'), tests.id('worker', 'rina'), kind::public.cash_advance_kind, amount, tests.today() - age,
    tests.id('cash', account)
  )
$$;
create function tests.slips_sum() returns numeric language sql security definer
as $$ select sum(transfer_amount) from public.wage_payments where brand_id = tests.id('brand', 'a') and voided_at is null $$;
create function tests.slip_number(name text) returns text language sql security definer
as $$ select document_number from public.wage_payments where worker_id = tests.id('worker', name) $$;
create function tests.advances_sum() returns numeric language sql security definer
as $$
  select sum(case when kind in ('opening', 'advance') then amount else -amount end)
  from public.cash_advance_movements where brand_id = tests.id('brand', 'a') and voided_at is null
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut(
  'two', jsonb_build_array(tests.uses('black', 4)), jsonb_build_array(tests.pieces('black', 5)), cut_on => tests.today() - 40
);
select tests.sign_in_as('sewing');
select public.issue_sewing_cards(tests.id('model', 'two'), tests.today(), 'medium', jsonb_build_array(
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 3, 'worker_id', tests.id('worker', 'sari'))
));
select tests.sign_in_as('finisher');
select tests.found('rejected', 'white', 1, 'crooked', 1);
select tests.found('repair', 'white', 1, 'crooked', 1);
select tests.hand_over('one', 3, 2);
select tests.hand_over('two', 1, 0);
select tests.sign_in_as('keeper');
select tests.receive('one', 3, 2);
select tests.sign_in_as('finisher');
select tests.work(tests.did('ironing', 'rina', 9), tests.did('ironing', 'sari', 3));

select throws_ok($$ select tests.report('production', 'stage', '{pieces}') $$, '42501', null, 'finishing reads no reports');
select tests.sign_in_as('admin_a');
select is(
  array(
    select concat_ws(' ', id, amounts ->> 'pieces', amounts ->> 'models')
    from public.get_report(tests.id('brand', 'a'), 'production', 'stage', sort => 'step')
  ),
  '{"uncarded 2 1","at_sewer 3 1","to_inspect 8 1","in_repair 1 1","at_finishing 4 1","on_its_way 1 1"}',
  'every piece is somewhere, from the cutting table to the warehouse'
);
select is(
  tests.report('production', 'position', '{pieces,uncarded,at_sewer,to_inspect,in_repair,at_finishing,on_its_way}'),
  '{W-001-WLF 14 0 0 8 1 4 1,W-002-WLF 5 2 3 0 0 0 0}', 'also per model'
);
select is(
  tests.report_total('production', 'position', 'pieces')
    + tests.report_total('production', 'model', 'finished') + tests.report_total('production', 'model', 'rejected'),
  tests.report_total('production', 'model', 'cut'), 'nothing that was cut goes missing'
);
select is(
  tests.report('production', 'model', '{cut,sewn,passed,rejected,finished}'),
  '{W-001-WLF 20 20 12 1 5,W-002-WLF 5 0 0 0 0}', 'what each model went through'
);
select is(
  tests.report('production', 'day', '{cut,sewn,passed,rejected,finished}', sort => 'newest'),
  array[tests.today() || ' 20 20 12 1 5', tests.today() - 40 || ' 5 0 0 0 0'], 'or each day'
);
select is(
  tests.report('production', 'day', '{cut}', from_day => tests.today() - 1), array[tests.today() || ' 20'], 'within the days asked for'
);
select is(
  tests.report('production', 'month', '{cut}', 'w-002'), array[date_trunc('month', tests.today() - 40)::date || ' 5'], 'months too'
);
select throws_ok($$ select tests.report('production', 'place', '{cut}') $$, '22023', null, 'not per place');

select tests.sign_in_as('owner');
select tests.advance('opening', 20000, 10);
select tests.advance('advance', 9000, 1, 'wages');
select public.plan_repayment(tests.id('brand', 'a'), tests.id('worker', 'rina'), tests.payday(), 4000);
select is(public.close_payroll(tests.id('brand', 'a'), tests.payday()), 3, 'the week is closed');

select tests.sign_in_as('sewing');
select throws_ok($$ select tests.report('wages', 'payday', '{wage}') $$, '42501', null, 'the sewing staff has its own pages');
select tests.sign_in_as('finance_a_b');
select is(
  tests.report('wages', 'worker', '{sewing,finishing,additions,deductions,wage,repayment,transferred,unpaid}'),
  '{"29 · Sari unpaid 24000 1500 0 0 25500 0 25500 25500","30 · Rina unpaid 0 4500 0 0 4500 4000 500 500","31 · Tuti unpaid 16000 0 0 0 16000 0 16000 16000"}',
  'each worker with both wages'
);
select is(
  tests.report('wages', 'payday', '{documents,wage,transferred}'), array[tests.payday() || ' unpaid 3 46000 42000'], 'or the payday'
);
select is(
  tests.report('wages', 'document', '{wage}', of_id => tests.id('worker', 'rina')),
  array[tests.slip_number('rina') || ' unpaid 4500'], 'one worker opens to the slips'
);
select is(tests.report_total('wages', 'document', 'transferred'), tests.slips_sum(), 'the slips add up to the payroll');
select is(tests.report('wages', 'month', '{wage}', until_day => tests.today() - 40), '{}', 'only the days asked for');
select is(
  tests.report('wages', 'advance', '{opening,taken,repaid,closing}'), '{"30 · Rina 20000 9000 4000 25000"}', 'an advance runs on'
);
select is(
  tests.report('wages', 'advance', '{opening,taken,repaid,closing}', from_day => tests.today(), until_day => tests.payday()),
  '{"30 · Rina 29000 0 4000 25000"}', 'from what was owed before'
);
select is(tests.report_total('wages', 'advance', 'closing'), tests.advances_sum(), 'the balances equal the ledger');
select throws_ok($$ select tests.report('wages', 'model', '{wage}') $$, '22023', null, 'wages are not counted per model');
select tests.sign_in_as('admin_b');
select throws_ok($$ select tests.report('wages', 'payday', '{wage}') $$, '42501', null, 'another brand reads nothing');
select throws_ok($$ select tests.report('production', 'stage', '{pieces}') $$, '42501', null, 'of the production either');

select * from finish();
rollback;
