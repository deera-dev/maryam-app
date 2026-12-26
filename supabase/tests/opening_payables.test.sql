begin;
\ir fixtures/two_brands.psql
select plan(28);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'opening_payable', 'UL'), (tests.id('brand', 'a'), 'payable_payment', 'BT');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account');
insert into public.suppliers (id, brand_id, name) values
  (tests.id('supplier', 'cotton'), tests.id('brand', 'a'), 'Cotton house'),
  (tests.id('supplier', 'b'), tests.id('brand', 'b'), 'Cotton house');

create function tests.today() returns date language sql as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function tests.note(number text, amount bigint, due_in integer default 3, supplier text default 'cotton', age integer default 40) returns jsonb language sql
as $$
  select jsonb_build_object(
    'supplier_id', tests.id('supplier', supplier), 'document_number', number, 'amount', amount,
    'incurred_on', tests.today() - age, 'due_date', tests.today() + due_in
  )
$$;
create function tests.owe(lines jsonb, new_suppliers jsonb default '[]') returns integer language sql
as $$ select public.record_opening_payables(tests.id('brand', 'a'), lines, new_suppliers) $$;
create function tests.debts(search text default '') returns text[] language sql
as $$
  select array(
    select concat_ws(' ', supplier_name, document_number, remaining, coalesce(purchase_id::text, 'old'))
    from public.list_payables(tests.id('brand', 'a'), search)
  )
$$;
create function tests.debt(number text) returns uuid language sql security definer
as $$ select id from public.payables where lower(document_number) = lower(number) order by voided_at desc nulls first limit 1 $$;
create function tests.pay(number text, amount bigint) returns uuid language sql
as $$
  select public.record_payable_payment(
    tests.id('brand', 'a'), tests.id('supplier', 'cotton'), tests.id('cash', 'bank'), tests.today(),
    jsonb_build_array(jsonb_build_object('payable_id', tests.debt(number), 'amount', amount))
  )
$$;
create function tests.cash() returns bigint language sql security definer
as $$ select coalesce(sum(amount), 0)::bigint from public.cash_movements $$;
create function tests.backdate() returns void language sql security definer
as $$ update public.payables set created_at = now() - interval '1 hour' $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.owe(jsonb_build_array(tests.note('N-1', 100))) $$, '42501', null, 'an admin does not see debts');
select tests.sign_in_as('finance_a_b');
select is(
  tests.owe(
    jsonb_build_array(
      tests.note(' N-1 ', 1000, -2), tests.note('N-2', 500, 3), tests.note('', 300, 30), tests.note('N-1', 200, 60, 'silk')
    ),
    jsonb_build_array(jsonb_build_object('id', tests.id('supplier', 'silk'), 'name', ' Silk house '))
  ),
  4, 'many old notes are saved at once, with a new supplier'
);
select is(
  tests.debts(),
  array[
    'Cotton house N-1 1000 old', 'Cotton house N-2 500 old',
    'Cotton house UL-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMM') || '-0001 300 old', 'Silk house N-1 200 old'
  ],
  'they stand among the debts, the first due first, and one without a number gets ours'
);
select is(tests.cash(), 0::bigint, 'no money has left');
select results_eq(
  $$ select remaining, late, due_soon from public.get_payable_totals(tests.id('brand', 'a')) $$,
  $$ values (2000::bigint, 1000::bigint, 1500::bigint) $$, 'the totals count them'
);
select is(
  (select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'due_payable'), 2, 'what is due waits on the home page'
);
select is(
  (select debt from public.list_suppliers(tests.id('brand', 'a'), 'cotton')), 1800::bigint, 'the supplier shows what is owed'
);
select throws_ok($$ select tests.owe(jsonb_build_array(tests.note('n-2', 1))) $$, '23505', null, 'the same note of a supplier is refused');
select throws_ok($$ select tests.owe(jsonb_build_array(tests.note('N-9', 0))) $$, '23514', null, 'nothing owed is no debt');
select throws_ok($$ select tests.owe(jsonb_build_array(tests.note('N-9', 1, -41))) $$, '23514', null, 'due before the note is refused');
select throws_ok($$ select tests.owe(jsonb_build_array(tests.note('N-9', 1, 5, age => -1))) $$, 'WP002', null, 'so is a note of tomorrow');
select throws_ok($$ select tests.owe(jsonb_build_array(tests.note('N-9', 1, supplier => 'b'))) $$, '23503', null, 'and the supplier of another brand');
select throws_ok($$ select tests.owe('[]') $$, 'PP001', null, 'and an empty list');

select tests.pay('N-1', 400);
select is(tests.cash(), -400::bigint, 'paying one takes the money then');
select results_eq(
  $$ select document_number, paid, remaining, can_void, jsonb_array_length(payments) from public.get_opening_payable(tests.debt('N-1')) $$,
  $$ values ('N-1', 400::bigint, 600::bigint, true, 1) $$, 'its page shows the payment'
);
select throws_ok($$ select public.void_opening_payable(tests.debt('N-1'), 'Wrong') $$, 'PP003', null, 'a paid one is not voided');
select throws_ok($$ select public.void_opening_payable(tests.debt('N-2'), ' ') $$, 'PC003', null, 'voiding needs a reason');
select public.void_opening_payable(tests.debt('N-2'), 'Typed wrong');
select is(tests.debts('N-2'), '{}', 'a voided one is owed no more');
select lives_ok($$ select tests.owe(jsonb_build_array(tests.note('N-2', 550))) $$, 'and its number is free again');
select throws_ok(
  $$ select public.void_opening_payable((select id from public.payables where voided_at is not null), 'Again') $$, 'WP005', null, 'it is voided once'
);
select tests.backdate();
select throws_ok($$ select public.void_opening_payable(tests.debt('N-2'), 'Late') $$, '42501', null, 'later it needs the permission');
select is(
  array(select concat_ws(' ', kind, code, title, state) from public.search_everything(tests.id('brand', 'a'), 'N-2') order by state),
  '{opening_payable N-2 Cotton house in_use,opening_payable N-2 Cotton house voided}', 'the search finds them'
);

select tests.sign_in_as('admin_a');
select is_empty($$ select * from public.get_opening_payable(tests.debt('N-1')) $$, 'an admin reads none');
select is_empty($$ select * from public.search_everything(tests.id('brand', 'a'), 'N-2') $$, 'and finds none');
select throws_ok($$ select public.void_opening_payable(tests.debt('N-2'), 'No') $$, '42501', null, 'and voids none');
select tests.sign_in_as('owner');
select lives_ok($$ select public.void_opening_payable(tests.debt('N-2'), 'Paid long ago') $$, 'the owner does');
select isnt_empty(
  $$ select from public.audit_log where table_name = 'payables' and reason = 'Paid long ago' $$, 'and the history tells why'
);

select is(
  (select max(value -> 'first_data' ->> 'document_number')
   from public.list_history(tests.id('brand', 'a'), only_actions => '{void}'), jsonb_array_elements(entries)
   where value ->> 'source_table' = 'payables' and value ->> 'action' = 'void'),
  'N-2', 'the whole history still knows it as an old debt'
);

select * from finish();
rollback;
