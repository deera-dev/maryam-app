begin;
\ir fixtures/two_brands.psql
select plan(12);

insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account'),
  (tests.id('cash', 'drawer'), tests.id('brand', 'a'), 'Drawer', 'cash_drawer');
insert into public.cash_categories (id, brand_id, name, kind, archived_at) values
  (tests.id('category', 'power'), tests.id('brand', 'a'), 'Zebra power', 'money_out', null),
  (tests.id('category', 'old'), tests.id('brand', 'a'), 'Zebra old', 'money_out', now());
insert into public.cash_entries (brand_id, kind, document_number, cash_account_id, to_account_id, cash_category_id, amount, occurred_on, note) values
  (tests.id('brand', 'a'), 'money_out', 'KU-1', tests.id('cash', 'bank'), null, tests.id('category', 'power'), 100, '2026-11-01', 'Token'),
  (tests.id('brand', 'a'), 'transfer', 'KU-2', tests.id('cash', 'bank'), tests.id('cash', 'drawer'), null, 100, '2026-11-01', null);
insert into public.suppliers (id, brand_id, name) values (tests.id('supplier', 'a'), tests.id('brand', 'a'), 'Cotton house');

create function tests.owe(name text, due_in integer) returns void language sql security definer
as $$
  insert into public.payables (id, brand_id, supplier_id, amount, incurred_on, due_date, document_number, source_type, source_id)
  values (
    tests.id('debt', name), tests.id('brand', 'a'), tests.id('supplier', 'a'), 100, '2020-01-01',
    (now() at time zone 'Asia/Jakarta')::date + due_in, 'BL-' || name, 'purchase', tests.id('purchase', name)
  )
$$;
create function tests.pay(name text) returns void language sql security definer
as $$
  insert into public.payable_payments (id, brand_id, supplier_id, cash_account_id, document_number, amount, paid_on)
  values (tests.id('payment', name), tests.id('brand', 'a'), tests.id('supplier', 'a'), tests.id('cash', 'bank'), 'BT-1', 100, '2026-11-02');
  insert into public.payable_payment_items (brand_id, payable_payment_id, payable_id, amount)
  values (tests.id('brand', 'a'), tests.id('payment', name), tests.id('debt', name), 100);
$$;
create function tests.found(search text) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', records.kind, records.code, records.title, records.detail, records.state)
    from public.search_everything(tests.id('brand', 'a'), found.search) as records
    where records.kind in ('cash_entry', 'payable_payment', 'cash_category')
  )
$$;
create function tests.due() returns integer language sql
as $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'due_payable' $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('finance_a_b');
select is(tests.due(), null, 'nothing waits without debts');
select tests.owe('late', -3);
select tests.owe('soon', 7);
select tests.owe('later', 8);
select is(tests.due(), 2, 'debts due within a week wait, late ones too');
select tests.pay('late');
select is(tests.due(), 1, 'until they are paid');

select is(tests.found('ku-1'), '{"cash_entry KU-1 Zebra power Token in_use"}', 'an entry is found by its number');
select is(tests.found('token'), '{"cash_entry KU-1 Zebra power Token in_use"}', 'and by its note');
select is(tests.found('ku-2'), '{"cash_entry KU-2 Bank · Drawer in_use"}', 'a transfer shows its accounts');
select is(tests.found('bt-1'), '{"payable_payment BT-1 Cotton house in_use"}', 'a payment is found by its number');
select is(tests.found('bl-late'), '{"payable_payment BT-1 Cotton house in_use"}', 'and by the debt it paid');
select ok('cash_category Zebra old archived' = any (tests.found('zebra old')), 'a category is found, archived too');

select tests.sign_in_as('admin_a');
select is(tests.due(), null, 'an admin has no debts waiting');
select is(tests.found('ku-1'), '{}', 'and finds no money');
select is(tests.found('zebra'), '{}', 'nor its categories');

select * from finish();
rollback;
