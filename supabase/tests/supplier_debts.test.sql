begin;
\ir fixtures/two_brands.psql
select plan(43);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'payable_payment', 'BT');
insert into public.cash_accounts (id, brand_id, name, kind, archived_at) values
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account', null),
  (tests.id('cash', 'old'), tests.id('brand', 'a'), 'Old bank', 'bank_account', now());
insert into public.suppliers (id, brand_id, name) values
  (tests.id('supplier', 'cotton'), tests.id('brand', 'a'), 'Cotton house'),
  (tests.id('supplier', 'lace'), tests.id('brand', 'a'), 'Lace house'),
  (tests.id('supplier', 'b'), tests.id('brand', 'b'), 'Cotton house');

create function tests.today() returns date language sql as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function tests.owe(name text, supplier text, amount bigint, due_in integer, brand text default 'a') returns void
language sql security definer
as $$
  insert into public.purchases (id, brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price, created_by)
  values (
    tests.id('purchase', name), tests.id('brand', brand), 'fabric', 'BL-' || name, tests.id('supplier', supplier),
    tests.today() - 30, 'credit', tests.today() + due_in, amount, tests.id('staff', 'finance_a_b')
  );
  insert into public.payables (id, brand_id, supplier_id, amount, incurred_on, due_date, document_number, source_type, source_id)
  values (
    tests.id('debt', name), tests.id('brand', brand), tests.id('supplier', supplier), amount,
    tests.today() - 30, tests.today() + due_in, 'BL-' || name, 'purchase', tests.id('purchase', name)
  );
$$;
select tests.owe('old', 'cotton', 1000, -2);
select tests.owe('soon', 'cotton', 500, 7);
select tests.owe('later', 'cotton', 300, 8);
select tests.owe('lace', 'lace', 700, 20);
select tests.owe('b', 'b', 900, 1, 'b');

create function tests.debts(
  search text default '', suppliers uuid[] default '{}', statuses public.payable_status[] default '{}',
  sort public.payable_sort default 'due', after_id uuid default null, page_size integer default 30
) returns text[] language sql
as $$
  select array(
    select document_number || ' ' || remaining
    from public.list_payables(
      tests.id('brand', 'a'), search, suppliers, statuses, sort => sort, after_id => after_id, page_size => page_size
    )
  )
$$;
create function tests.item(name text, amount bigint) returns jsonb language sql
as $$ select jsonb_build_object('payable_id', tests.id('debt', name), 'amount', amount) $$;
create function tests.pay(items jsonb, supplier text default 'cotton', account text default 'bank', day date default tests.today())
returns uuid language sql
as $$
  select public.record_payable_payment(
    tests.id('brand', 'a'), tests.id('supplier', supplier), tests.id('cash', account), day, items, ' By transfer '
  )
$$;
create function tests.cash() returns bigint language sql security definer
as $$ select coalesce(sum(amount), 0)::bigint from public.cash_movements where brand_id = tests.id('brand', 'a') $$;
create function tests.backdate() returns void language sql security definer
as $$ update public.payable_payments set created_at = now() - interval '1 hour', created_by = tests.id('staff', 'owner') $$;
create table tests.kept (name text primary key, id uuid);
grant all on tests.kept to authenticated;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('finance_a_b');

select is(tests.debts(), '{"BL-old 1000","BL-soon 500","BL-later 300","BL-lace 700"}', 'debts are listed by their due date');
select is(tests.debts(sort => 'remaining'), '{"BL-old 1000","BL-lace 700","BL-soon 500","BL-later 300"}', 'or the largest first');
select is(tests.debts(statuses => '{late}'), '{"BL-old 1000"}', 'late debts can be asked for');
select is(tests.debts(statuses => '{not_due}'), '{"BL-soon 500","BL-later 300","BL-lace 700"}', 'and those that are not due');
select is(tests.debts(statuses => '{due_soon}'), '{"BL-old 1000","BL-soon 500"}', 'and what falls due within a week, late ones too');
select is(tests.debts('lace'), '{"BL-lace 700"}', 'a supplier can be searched');
select is(tests.debts('BL-soon'), '{"BL-soon 500"}', 'and a number');
select is(
  tests.debts(suppliers => array[tests.id('supplier', 'lace')]), '{"BL-lace 700"}', 'debts can be narrowed to a supplier'
);
select is(tests.debts(page_size => 2), '{"BL-old 1000","BL-soon 500"}', 'debts come in pages');
select is(
  tests.debts(page_size => 2, after_id => tests.id('debt', 'soon')), '{"BL-later 300","BL-lace 700"}', 'the next page follows'
);
select results_eq(
  $$ select * from public.get_payable_totals(tests.id('brand', 'a')) $$,
  'values (2500::bigint, 1000::bigint, 1500::bigint)', 'and add up'
);

select throws_ok($$ select tests.pay('[]') $$, 'PP001', null, 'a payment pays something');
select throws_ok(
  $$ select tests.pay(jsonb_build_array(tests.item('old', 1001))) $$, 'PP002', null, 'never more than what is left'
);
select throws_ok(
  $$ select tests.pay(jsonb_build_array(tests.item('old', 0))) $$, 'PP002', null, 'never nothing'
);
select throws_ok(
  $$ select tests.pay(jsonb_build_array(tests.item('old', 600), tests.item('old', 600))) $$,
  '23505', null, 'never the same debt twice'
);
select throws_ok(
  $$ select tests.pay(jsonb_build_array(tests.item('lace', 700))) $$, 'PP002', null, 'never the debt of another supplier'
);
select throws_ok(
  $$ select tests.pay(jsonb_build_array(tests.item('b', 900)), 'b') $$, 'PP002', null, 'never the debt of another brand'
);
select throws_ok(
  $$ select tests.pay(jsonb_build_array(tests.item('old', 1)), account => 'old') $$, '42501', null,
  'never from an account that is not in use'
);
select throws_ok(
  $$ select tests.pay(jsonb_build_array(tests.item('old', 1)), day => tests.today() + 1) $$, null, null, 'never in the future'
);
select is(tests.cash(), 0::bigint, 'and none of them moved money');

insert into tests.kept select 'first', tests.pay(jsonb_build_array(tests.item('old', 1000), tests.item('soon', 200)));
select is(tests.cash(), -1200::bigint, 'one payment settles several debts with one row of cash');
select is(tests.debts(), '{"BL-soon 300","BL-later 300","BL-lace 700"}', 'a paid debt leaves the list, a part stays');
select is(tests.debts(statuses => '{paid}'), '{"BL-old 0"}', 'paid debts can be asked for');
select is(tests.debts('BL-old'), '{"BL-old 0"}', 'and are found by their number');
select is(
  (select debt from public.list_suppliers(tests.id('brand', 'a'), 'Cotton')), 600::bigint, 'the supplier is owed what is left'
);
select results_eq(
  $$
    select amount, paid, remaining, jsonb_array_length(payments), payments -> 0 ->> 'amount'
    from public.get_purchase_debt(tests.id('purchase', 'soon'))
  $$,
  $$ values (500::bigint, 200::bigint, 300::bigint, 1, '200') $$, 'the purchase shows what was paid'
);
select results_eq(
  $$
    select supplier_name, cash_account_name, amount, note, can_void, items -> 1 ->> 'document_number', items -> 1 ->> 'remaining'
    from public.get_payable_payment((select id from tests.kept where name = 'first'))
  $$,
  $$ values ('Cotton house', 'Bank', 1200::bigint, 'By transfer', true, 'BL-soon', '300') $$, 'the payment shows its debts'
);
select results_eq(
  $$ select description, source_type::text, record_id from public.list_cash_movements(tests.id('brand', 'a')) $$,
  $$ select 'Cotton house · By transfer', 'payable_payment', id from tests.kept where name = 'first' $$,
  'the cash book leads to the payment'
);

select tests.sign_in_as('owner');
select throws_ok(
  $$ select public.void_purchase(tests.id('purchase', 'old'), 'Mistake') $$, 'PP003', null,
  'a purchase with a payment cannot be voided'
);
select lives_ok(
  $$ select public.void_purchase(tests.id('purchase', 'later'), 'Mistake') $$, 'an unpaid one still can'
);
select is(tests.debts(statuses => '{voided}'), '{"BL-later 0"}', 'and its debt is owed no more');

select tests.sign_in_as('finance_a_b');
select throws_ok(
  $$ select public.void_payable_payment((select id from tests.kept), ' ') $$, null, null, 'voiding a payment needs a reason'
);
select lives_ok(
  $$ select public.void_payable_payment((select id from tests.kept), 'Wrong account') $$, 'finance voids its own payment'
);
select is(tests.cash(), 0::bigint, 'the money is back');
select is(tests.debts(), '{"BL-old 1000","BL-soon 500","BL-lace 700"}', 'and the debts are open again');
select throws_ok(
  $$ select public.void_payable_payment((select id from tests.kept), 'Again') $$, 'WP005', null, 'once'
);
insert into tests.kept select 'second', tests.pay(jsonb_build_array(tests.item('lace', 100)), 'lace');
select tests.backdate();
select throws_ok(
  $$ select public.void_payable_payment((select id from tests.kept where name = 'second'), 'Late') $$, null, null,
  'an older payment of someone else needs the permission'
);

select tests.sign_in_as('admin_a');
select is(tests.debts(), '{}', 'an admin sees no debts');
select throws_ok($$ select tests.pay(jsonb_build_array(tests.item('soon', 1))) $$, '42501', null, 'and pays none');
select throws_ok(
  $$ select public.void_payable_payment((select id from tests.kept where name = 'second'), 'No') $$, '42501', null, 'and voids none'
);
select is_empty(
  $$ select id from public.get_payable_payment((select id from tests.kept where name = 'second')) $$, 'and opens no payment'
);
select is_empty($$ select id from public.get_purchase_debt(tests.id('purchase', 'soon')) $$, 'nor a debt');
select is((select remaining from public.get_payable_totals(tests.id('brand', 'a'))), 0::bigint, 'nor the total');

select * from finish();
rollback;
