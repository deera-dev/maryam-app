begin;
\ir fixtures/two_brands.psql
select plan(24);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'purchase', 'BL'),
  (tests.id('brand', 'a'), 'cash_advance', 'KB');
insert into public.cash_accounts (id, brand_id, name, kind)
values (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account');
insert into public.suppliers (id, brand_id, name)
values (tests.id('supplier', 'a'), tests.id('brand', 'a'), 'Cotton house');
insert into public.workers (id, brand_id, code, name, does_sewing)
values (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari', true);
insert into public.purchases (id, brand_id, kind, document_number, supplier_id, purchased_on, payment, cash_account_id, total_price)
select
  tests.id('purchase', kind), tests.id('brand', 'a'), kind::public.purchase_kind, kind, tests.id('supplier', 'a'),
  '2026-12-01', 'cash', tests.id('cash', 'bank'), 100
from unnest(array['fabric', 'supply']) as kind;

create function tests.move(source_type public.money_source, source_id uuid, amount bigint) returns void language sql
as $$
  select private.move_cash(
    tests.id('brand', 'a'), tests.id('cash', 'bank'), move.amount, '2026-12-01', 'DOC', move.source_type, move.source_id
  )
$$;
create function tests.categories_of(source_id uuid) returns text[] language sql
as $$
  select array_agg(categories.name order by movements.created_at, movements.id)
  from public.cash_movements as movements
  join public.cash_categories as categories on categories.id = movements.cash_category_id
  where movements.source_id = categories_of.source_id
$$;

select is(
  (select count(*) from public.cash_categories where brand_id = tests.id('brand', 'b')),
  (select count(*) from private.first_cash_categories),
  'a new brand starts with every first category'
);
select is(
  (select array_agg(source_type::text order by source_type) from unnest(enum_range(null::public.money_source)) as source_type
   where source_type not in ('purchase', 'cash_entry')
     and source_type not in (select sources.source_type from private.cash_source_categories as sources)),
  null, 'every kind of cash row has a category of its own, given by private.add_cash_source'
);

select tests.move('purchase', tests.id('purchase', 'fabric'), -100);
select tests.move('purchase', tests.id('purchase', 'supply'), -100);
select tests.move('wage_payment', tests.id('wage', 'one'), -100);
select tests.move('cash_advance', tests.id('advance', 'one'), -100);
select tests.move('cash_advance', tests.id('advance', 'back'), 40);
select tests.move('payable_payment', tests.id('debt', 'one'), -100);
select is(tests.categories_of(tests.id('purchase', 'fabric')), '{Belanja bahan}', 'a fabric purchase is filed by itself');
select is(tests.categories_of(tests.id('purchase', 'supply')), '{Belanja alat}', 'and a supply purchase apart from it');
select is(tests.categories_of(tests.id('wage', 'one')), '{Upah borongan}', 'so is a wage');
select is(tests.categories_of(tests.id('advance', 'one')), '{Kasbon}', 'and an advance');
select is(tests.categories_of(tests.id('advance', 'back')), '{Kasbon}', 'money that comes back stays with the advances');
select is(tests.categories_of(tests.id('debt', 'one')), '{"Bayar utang supplier"}', 'and a paid debt');

select tests.move('purchase', tests.id('purchase', 'unknown'), -100);
select tests.move('cash_entry', tests.id('entry', 'in'), 100);
select private.reverse_cash('purchase', tests.id('purchase', 'unknown'));
select is(tests.categories_of(tests.id('entry', 'in')), '{"Uang masuk lain"}', 'money in from an unknown source still has a category');
select is(
  (select array_agg(distinct categories.name) from public.cash_movements as movements
   join public.cash_categories as categories on categories.id = movements.cash_category_id
   where movements.source_id = tests.id('purchase', 'unknown')),
  '{"Uang keluar lain"}', 'a reversal keeps the category of what it reverses'
);

insert into public.cash_categories (id, brand_id, name, kind)
values (tests.id('category', 'mine'), tests.id('brand', 'a'), 'jual sisa kain', 'money_in');
select private.add_cash_source('cash_entry', 'Jual sisa kain', 'money_in');
select is(tests.categories_of(tests.id('entry', 'in')), '{"jual sisa kain"}', 'a later source takes over its earlier rows');
select is(
  (select source_key from public.cash_categories where id = tests.id('category', 'mine')),
  'cash_entry', 'and a category that someone already made with that name'
);
select is(
  (select name from public.cash_categories where brand_id = tests.id('brand', 'b') and source_key = 'cash_entry'),
  'Jual sisa kain', 'every other brand gets the category too'
);
select tests.move('cash_entry', tests.id('entry', 'next'), 100);
select is(tests.categories_of(tests.id('entry', 'next')), '{"jual sisa kain"}', 'and the next rows follow');

select throws_ok(
  $$ update public.cash_categories set archived_at = now() where source_key = 'wage_payment' $$,
  '23514', null, 'a category that rows are filed under by themselves stays in use'
);
select throws_ok(
  $$ insert into public.cash_categories (brand_id, name, kind, is_business_expense) values (tests.id('brand', 'a'), 'Odd', 'money_in', true) $$,
  '23514', null, 'money that comes in is no expense'
);

select tests.sign_in_as('finance_a_b');
select lives_ok(
  $$ insert into public.cash_categories (id, brand_id, name, kind, is_business_expense)
     values (tests.id('category', 'new'), tests.id('brand', 'a'), 'Parkir', 'money_out', true) $$,
  'finance adds a category'
);
select throws_ok(
  $$ update public.cash_categories set source_key = 'transfer' $$, '42501', null, 'but does not choose what is filed under it'
);
select throws_ok(
  $$ insert into public.cash_categories (brand_id, name, kind) values (tests.id('brand', 'c'), 'Parkir', 'money_out') $$,
  '42501', null, 'nor adds one to another brand'
);
select throws_ok(
  $$ insert into public.cash_entries (brand_id, kind, document_number, cash_account_id, amount, occurred_on)
     values (tests.id('brand', 'a'), 'opening_balance', 'X', tests.id('cash', 'bank'), 1, '2026-12-01') $$,
  '42501', null, 'money is only recorded through its function'
);

select tests.sign_in_as('admin_a');
select is_empty('select id from public.cash_categories', 'an admin sees no categories');
select is_empty('select id from public.cash_entries', 'nor what was recorded by hand');

select tests.sign_in_as('admin_c');
select is_empty('select id from public.payable_payments', 'another company sees no paid debts');

reset role;
select is(
  (select action::text from public.audit_log where record_id = tests.id('category', 'new')),
  'create', 'a new category is in the history'
);

select * from finish();
rollback;
