begin;
\ir fixtures/two_brands.psql
select plan(62);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'cash_entry', 'KU'),
  (tests.id('brand', 'b'), 'cash_entry', 'KU');
insert into public.cash_accounts (id, brand_id, name, kind, archived_at) values
  (tests.id('cash', 'drawer'), tests.id('brand', 'a'), 'Drawer', 'cash_drawer', null),
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account', null),
  (tests.id('cash', 'old'), tests.id('brand', 'a'), 'Old bank', 'bank_account', now()),
  (tests.id('cash', 'b'), tests.id('brand', 'b'), 'Bank b', 'bank_account', null);
insert into public.cash_categories (id, brand_id, name, kind, is_business_expense) values
  (tests.id('category', 'power'), tests.id('brand', 'a'), 'Power', 'money_out', true),
  (tests.id('category', 'gift'), tests.id('brand', 'a'), 'Gift', 'money_in', false),
  (tests.id('category', 'b'), tests.id('brand', 'b'), 'Power', 'money_out', true);
insert into public.suppliers (id, brand_id, name) values (tests.id('supplier', 'a'), tests.id('brand', 'a'), 'Cotton house');
insert into public.purchases (id, brand_id, kind, document_number, supplier_id, purchased_on, payment, cash_account_id, total_price)
values (
  tests.id('purchase', 'one'), tests.id('brand', 'a'), 'fabric', 'BL-1', tests.id('supplier', 'a'), '2026-11-20', 'cash',
  tests.id('cash', 'bank'), 300
);
select private.move_cash(
  tests.id('brand', 'a'), tests.id('cash', 'bank'), -300, '2026-11-20', 'BL-1', 'purchase', tests.id('purchase', 'one')
);

create function tests.category(source_key text) returns uuid language sql security definer
as $$ select id from public.cash_categories as c where c.brand_id = tests.id('brand', 'a') and c.source_key = category.source_key $$;
create function tests.record(kind public.cash_category_kind, category uuid, amount bigint, day date, note text default null) returns uuid
language sql
as $$ select public.record_cash_entry(tests.id('brand', 'a'), kind, tests.id('cash', 'bank'), category, amount, day, note) $$;
create function tests.balance_of(account text) returns bigint language sql
as $$
  select closing from public.get_cash_balances(tests.id('brand', 'a'), '2026-01-01', '2099-12-31')
  where cash_account_id = tests.id('cash', account)
$$;
create function tests.rows_sum(account text) returns bigint language sql security definer
as $$ select coalesce(sum(amount), 0)::bigint from public.cash_movements where cash_account_id = tests.id('cash', account) $$;
create function tests.opens_draft() returns boolean language sql security definer
as $$ select private.can_open_draft(tests.id('brand', 'a'), 'cash_entry', null) $$;
create function tests.numbers(
  search text default '', accounts uuid[] default '{}', kinds public.cash_category_kind[] default '{}',
  categories uuid[] default '{}', sort public.amount_sort default 'newest', after_id uuid default null, page_size integer default 30
) returns bigint[] language sql
as $$
  select array(
    select amount from public.list_cash_movements(
      tests.id('brand', 'a'), search, accounts, kinds, categories, sort => sort, after_id => after_id, page_size => page_size
    )
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('finance_a_b');

select is(
  public.record_opening_balances(
    tests.id('brand', 'a'), '2026-11-01',
    jsonb_build_array(
      jsonb_build_object('cash_account_id', tests.id('cash', 'bank'), 'amount', 10000),
      jsonb_build_object('cash_account_id', tests.id('cash', 'drawer'), 'amount', 0)
    )
  ), 1, 'one sheet opens the accounts that were filled in'
);
select is(tests.balance_of('bank'), 9700::bigint, 'the opening balance joins what was already recorded');
select throws_ok(
  $$ select public.record_opening_balances(tests.id('brand', 'a'), '2026-11-01',
       jsonb_build_array(jsonb_build_object('cash_account_id', tests.id('cash', 'bank'), 'amount', 5))) $$,
  'CE003', null, 'an account opens once'
);
select throws_ok(
  $$ select public.record_opening_balances(tests.id('brand', 'a'), '2026-11-01', '[]') $$,
  'CE004', null, 'an empty sheet is not saved'
);
select throws_ok(
  $$ select public.record_opening_balances(tests.id('brand', 'a'), '2026-11-01',
       jsonb_build_array(jsonb_build_object('cash_account_id', tests.id('cash', 'b'), 'amount', 5))) $$,
  null, null, 'an account of another brand stays closed'
);

select isnt(tests.record('money_out', tests.id('category', 'power'), 500, '2026-12-01', ' December bill '), null, 'finance records an expense');
select isnt(tests.record('money_in', tests.id('category', 'gift'), 200, '2026-12-02'), null, 'and other money that came in');
select is(tests.balance_of('bank'), 9400::bigint, 'both count in the balance');
select results_eq(
  $$ select kind::text, document_number ~ '^KU-', note, amount from public.cash_entries where note is not null $$,
  $$ values ('money_out', true, 'December bill', 500::bigint) $$, 'the entry has a number and a tidy note'
);
select throws_ok(
  $$ select tests.record('money_in', tests.id('category', 'power'), 1, '2026-12-01') $$,
  'CE001', null, 'an expense category takes no money in'
);
select throws_ok(
  $$ select tests.record('money_out', tests.category('cash_advance'), 1, '2026-12-01') $$,
  'CE001', null, 'an automatic category is not for typing'
);
select throws_ok(
  $$ select tests.record('internal', tests.category('transfer'), 1, '2026-12-01') $$,
  'CE001', null, 'nor is an internal one'
);
select throws_ok(
  $$ select tests.record('money_out', tests.id('category', 'b'), 1, '2026-12-01') $$,
  'CE001', null, 'nor one of another brand'
);
select throws_ok(
  $$ select tests.record('money_out', tests.id('category', 'power'), 1, current_date + 2) $$,
  'WP002', null, 'money does not move in the future'
);
select throws_ok(
  $$ select tests.record('money_out', tests.id('category', 'power'), 0, '2026-12-01') $$,
  '23514', null, 'an entry has an amount'
);
select throws_ok(
  $$ select public.record_cash_entry(tests.id('brand', 'a'), 'money_out', tests.id('cash', 'old'), tests.id('category', 'power'), 1, '2026-12-01') $$,
  '42501', null, 'an archived account is closed'
);

create temporary table kept as
select public.record_cash_transfer(
  tests.id('brand', 'a'), tests.id('cash', 'bank'), tests.id('cash', 'drawer'), 1000, 65, '2026-12-03', 'Change'
) as transfer_id;
select is(tests.balance_of('bank'), 8335::bigint, 'a transfer and its fee leave the first account');
select is(tests.balance_of('drawer'), 1000::bigint, 'and only the transfer reaches the other');
select results_eq(
  $$ select sum(money_in)::bigint, sum(money_out)::bigint, sum(moved)::bigint
     from public.get_cash_balances(tests.id('brand', 'a'), '2026-12-03', '2026-12-03') $$,
  $$ values (0::bigint, -65::bigint, 0::bigint) $$, 'over all accounts a transfer changes nothing but the fee'
);
select throws_ok(
  $$ select public.record_cash_transfer(tests.id('brand', 'a'), tests.id('cash', 'bank'), tests.id('cash', 'bank'), 1, 0, '2026-12-03') $$,
  'CE002', null, 'money moves between two accounts'
);
select results_eq(
  $$ select cash_account_name, other_account_name, category_name, amount, kind::text
     from public.list_cash_movements(tests.id('brand', 'a'), occurred_from => '2026-12-03') order by amount $$,
  $$ values
     ('Bank', 'Drawer', 'Pindah dana', -1000::bigint, 'internal'),
     ('Bank', null, 'Biaya bank', -65::bigint, 'money_out'),
     ('Drawer', 'Bank', 'Pindah dana', 1000::bigint, 'internal') $$,
  'both sides name the other account, and the fee is an expense'
);

select is(tests.numbers('cotton'), '{-300}', 'the list finds a purchase by its supplier');
select is(tests.numbers('december'), '{-500}', 'and an entry by its note');
select is(tests.numbers('bl-1'), '{-300}', 'and by number');
select is(tests.numbers(accounts => array[tests.id('cash', 'drawer')]), '{1000}', 'it can be narrowed to an account');
select is(tests.numbers(kinds => '{money_in}'), '{200}', 'to money in');
select is(tests.numbers(categories => array[tests.id('category', 'power')]), '{-500}', 'and to a category');
select is((tests.numbers(sort => 'amount'))[1], 10000::bigint, 'the largest can come first');
select is((tests.numbers(sort => 'oldest'))[1:2], '{10000,-300}', 'or the oldest');
select is(
  tests.numbers(sort => 'oldest', page_size => 1, after_id => (
    select id from public.list_cash_movements(tests.id('brand', 'a'), sort => 'oldest', page_size => 1)
  )), '{-300}', 'the next page goes on after the last row'
);
select results_eq(
  $$ select balance from public.list_cash_movements(tests.id('brand', 'a'), only_account_ids => array[tests.id('cash', 'bank')], sort => 'oldest', occurred_until => '2026-12-02') $$,
  $$ values (10000::bigint), (9700), (9200), (9400) $$, 'every row shows the balance after it'
);
select results_eq(
  $$ select amount, balance from public.list_cash_movements(tests.id('brand', 'a'), only_account_ids => array[tests.id('cash', 'bank')], occurred_from => '2026-12-03') $$,
  $$ values (-65::bigint, 8335::bigint), (-1000, 8400) $$, 'rows of one moment keep their order'
);
select results_eq(
  $$ select source_type::text, record_id from public.list_cash_movements(tests.id('brand', 'a'), 'cotton') $$,
  $$ values ('purchase', tests.id('purchase', 'one')) $$, 'and leads to its source'
);

select results_eq(
  $$ select opening, money_in, money_out, moved, opened, closing from public.get_cash_balances(tests.id('brand', 'a'), '2026-12-01', '2026-12-31')
     where name = 'Bank' $$,
  $$ values (9700::bigint, 200::bigint, -565::bigint, -1000::bigint, 0::bigint, 8335::bigint) $$, 'a month starts where the last one ended'
);
select results_eq(
  $$ select closing from public.get_cash_balances(tests.id('brand', 'a'), '2026-12-01', '2026-12-01') where name = 'Bank' $$,
  $$ values (9200::bigint) $$, 'a day ends with its own rows'
);
select results_eq(
  $$ select name, money_in, money_out from public.get_cash_by_category(tests.id('brand', 'a'), '2026-12-01', '2026-12-31') $$,
  $$ values ('Power', 0::bigint, -500::bigint), ('Gift', 200, 0), ('Biaya bank', 0, -65) $$, 'a month adds up by category'
);
select results_eq(
  $$ select day, money_in, money_out, closing from public.get_cash_days(tests.id('brand', 'a'), '2026-12-01', '2026-12-31') $$,
  $$ values ('2026-12-03'::date, 0::bigint, -65::bigint, 9335::bigint), ('2026-12-02', 200, 0, 9400), ('2026-12-01', 0, -500, 9200) $$,
  'and by day, with the total at the end of it'
);
select results_eq(
  $$ select day, closing from public.get_cash_days(tests.id('brand', 'a'), '2026-12-01', '2026-12-31', tests.id('cash', 'drawer')) $$,
  $$ values ('2026-12-03'::date, 1000::bigint) $$, 'also for one account'
);

select results_eq(
  $$ select from_account_name, to_account_name, amount, fee from public.list_cash_transfers(tests.id('brand', 'a'), 'change') $$,
  $$ values ('Bank', 'Drawer', 1000::bigint, 65::bigint) $$, 'transfers have a list of their own'
);
select is_empty(
  $$ select id from public.list_cash_transfers(tests.id('brand', 'a'), only_from_ids => array[tests.id('cash', 'drawer')]) $$,
  'that can be narrowed to where the money left'
);
select results_eq(
  $$ select to_account_name, category_name, can_void, own_void_until is not null from public.get_cash_entry((select transfer_id from kept)) $$,
  $$ values ('Drawer', null::text, true, true) $$, 'an entry opens, and its writer may void it for a while'
);

select throws_ok(
  $$ select public.void_cash_entry((select transfer_id from kept), ' ') $$, 'PC003', null, 'voiding needs a reason'
);
select lives_ok($$ select public.void_cash_entry((select transfer_id from kept), 'Typo') $$, 'finance voids a transfer');
select results_eq(
  $$ select tests.balance_of('bank'), tests.balance_of('drawer') $$, $$ values (9400::bigint, 0::bigint) $$,
  'the money and the fee go back'
);
select throws_ok(
  $$ select public.void_cash_entry((select transfer_id from kept), 'Again') $$, 'WP005', null, 'once is enough'
);
select is(
  (select sum(money_out)::bigint from public.get_cash_by_category(tests.id('brand', 'a'), '2026-01-01', '2099-12-31') where name = 'Biaya bank'),
  0::bigint, 'a voided expense is no money in'
);
select is(
  (select count(*) from public.list_cash_movements(tests.id('brand', 'a'), 'change') where is_reversed or is_reversal), 6::bigint,
  'the list marks what was taken back'
);
select results_eq(
  $$ select account, tests.balance_of(account) = tests.rows_sum(account) from unnest(array['bank', 'drawer']) as account $$,
  $$ values ('bank', true), ('drawer', true) $$, 'every balance is the sum of its rows'
);

select lives_ok(
  $$ select public.save_cash_category(tests.id('category', 'rent'), tests.id('brand', 'a'), ' Rent ', 'money_out', true) $$,
  'finance adds a category'
);
select throws_ok(
  $$ select public.save_cash_category(gen_random_uuid(), tests.id('brand', 'a'), 'RENT', 'money_out', false) $$,
  '23505', null, 'two categories in use cannot share a name'
);
select lives_ok($$ select public.set_cash_category_archived(tests.id('category', 'rent'), true) $$, 'and archives it');
select throws_ok(
  $$ select public.set_cash_category_archived(tests.category('transfer'), true) $$, '42501', null, 'one that fills itself in stays'
);
select lives_ok(
  $$ select public.save_cash_category(tests.category('wage_payment'), tests.id('brand', 'a'), 'Wages', 'money_out', true) $$,
  'an automatic category can be renamed'
);
select results_eq(
  $$ select name, is_business_expense, is_automatic from public.list_cash_categories(tests.id('brand', 'a'), 'wage') $$,
  $$ values ('Wages', false, true) $$, 'but wages never count twice'
);
select is(
  (select array_agg(distinct kind::text) from public.list_cash_categories(tests.id('brand', 'a'), only_kinds => '{money_in}')),
  '{money_in}', 'categories can be narrowed to a kind'
);

select is(
  tests.opens_draft(), true, 'finance opens a draft of money'
);

select tests.sign_in_as('admin_a');
select is(
  tests.opens_draft(), false, 'an admin sees no amount in a draft either'
);
select throws_ok($$ select * from public.list_cash_movements(tests.id('brand', 'a')) $$, '42501', null, 'an admin sees no cash');
select throws_ok(
  $$ select * from public.get_cash_balances(tests.id('brand', 'a'), '2026-12-01', '2026-12-31') $$, '42501', null, 'nor any balance'
);
select throws_ok(
  $$ select tests.record('money_out', tests.id('category', 'power'), 1, '2026-12-01') $$, '42501', null, 'nor records any'
);
select is_empty($$ select * from public.get_cash_entry((select transfer_id from kept)) $$, 'nor opens an entry');

reset role;
select is_empty(
  $$
    select source.type from unnest(enum_range(null::public.money_source)) as source (type)
    where regexp_count(pg_get_viewdef('private.cash_source_names'::regclass), format('%L::(public\.)?money_source', source.type::text)) <> 1
  $$,
  'every source of money has one name in the cash book'
);

select * from finish();
rollback;
