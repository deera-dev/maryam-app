begin;
\ir fixtures/two_brands.psql
select plan(16);

insert into public.document_prefixes (brand_id, document_type, prefix) values (tests.id('brand', 'a'), 'purchase', 'BL');
insert into public.suppliers (id, brand_id, name) values
  (tests.id('supplier', 'a'), tests.id('brand', 'a'), 'House a'), (tests.id('supplier', 'b'), tests.id('brand', 'b'), 'House b');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'a'), tests.id('brand', 'a'), 'Bank a', 'bank_account');
insert into public.supply_types (id, brand_id, name) values
  (tests.id('type', 'a'), tests.id('brand', 'a'), 'Thread'), (tests.id('type', 'b'), tests.id('brand', 'b'), 'Thread');
insert into public.supplies (id, brand_id, supply_type_id, name, unit) values
  (tests.id('supply', 'white'), tests.id('brand', 'a'), tests.id('type', 'a'), 'White thread', 'roll'),
  (tests.id('supply', 'black'), tests.id('brand', 'a'), tests.id('type', 'a'), 'Black thread', 'roll'),
  (tests.id('supply', 'b'), tests.id('brand', 'b'), tests.id('type', 'b'), 'White thread', 'roll');

create function tests.line(supply text, quantity numeric, total_price bigint) returns jsonb language sql
as $$
  select jsonb_build_object('supply_id', tests.id('supply', supply), 'quantity', quantity, 'total_price', total_price)
$$;
create function tests.buy(purchase text, lines jsonb, new_supplies jsonb default '[]', brand text default 'a') returns text language sql
as $$
  select public.buy_supplies(
    tests.id('purchase', purchase), tests.id('brand', brand), tests.id('supplier', brand),
    (now() at time zone 'Asia/Jakarta')::date, lines, 'cash', new_supplies, tests.id('cash', 'a')
  )
$$;
create function tests.added(supply text, name text, type text default 'a') returns jsonb language sql
as $$
  select jsonb_build_array(jsonb_build_object(
    'id', tests.id('supply', supply), 'supply_type_id', tests.id('type', type), 'name', name, 'unit', 'dozen'
  ))
$$;
create function tests.bought(purchase text) returns text[] language sql security definer
as $$
  select array(
    select concat_ws(' ', supplies.name, supplies.unit, lots.quantity, lots.total_price)
    from public.supply_lots as lots join public.supplies on supplies.id = lots.supply_id
    where lots.purchase_id = tests.id('purchase', purchase)
    order by supplies.name
  )
$$;
create function tests.spent() returns bigint language sql security definer
as $$ select coalesce(sum(amount), 0)::bigint from public.cash_movements $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select matches(
  tests.buy(
    'first',
    jsonb_build_array(
      tests.line('white', 120, 1440000), tests.line('button', 2, 50000), tests.line('white', 10, 120000)
    ),
    tests.added('button', ' Button ')
  ),
  '^BL-[0-9]{4}-0001$', 'several supplies are bought under one number'
);
select is(
  tests.bought('first'), array['Button dozen 2.00 50000', 'White thread roll 130.00 1560000'],
  'a supply that is listed twice is added up, a new one is made on the way'
);
select is(tests.spent(), -1610000::bigint, 'the cash goes out once');
select results_eq(
  $$ select total_price, jsonb_array_length(lines) from public.get_purchase(tests.id('purchase', 'first')) $$,
  'values (1610000::bigint, 2)', 'the purchase shows both'
);

select throws_ok(
  $$ select tests.buy('first', jsonb_build_array(tests.line('white', 1, 1))) $$, '23505', null, 'saving twice records one purchase'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.line('b', 1, 1))) $$, '42501', null, 'a supply of another brand is refused'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.line('pin', 1, 1)), tests.added('pin', 'black THREAD')) $$,
  '23505', null, 'a name is used once'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.line('pin', 1, 1)), tests.added('pin', 'Pin', 'b')) $$,
  '23503', null, 'a type of another brand is refused'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.line('pin', 1, 1), tests.line('white', -1, 5)), tests.added('pin', 'Pin')) $$,
  '23514', null, 'a line needs a quantity'
);
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.line('white', 1, 0), tests.line('black', 1, 5))) $$, '23514', null, 'and a price'
);
select throws_ok($$ select tests.buy('x', '[]') $$, '23514', null, 'a purchase needs a line');
select is((select count(*) from public.supplies where name = 'Pin'), 0::bigint, 'a refused purchase leaves no supply behind');
select is(tests.spent(), -1610000::bigint, 'nor money');
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.line('b', 1, 1)), brand => 'b') $$, '42501', null, 'another brand is closed'
);

select tests.sign_in_as('finance_a_b');
select throws_ok(
  $$ select tests.buy('x', jsonb_build_array(tests.line('white', 1, 1))) $$, '42501', null, 'finance buys no supplies'
);
select tests.sign_in_as('admin_a');
select lives_ok(
  $$ select public.void_purchase(tests.id('purchase', 'first'), 'Wrong note') $$, 'the whole purchase is voided at once'
);

select * from finish();
rollback;
