begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(30);

insert into public.supply_types (id, brand_id, name) values (tests.id('type', 'thread'), tests.id('brand', 'a'), 'Thread');
insert into public.supplies (id, brand_id, supply_type_id, name, unit, minimum_quantity) values
  (tests.id('supply', 'white'), tests.id('brand', 'a'), tests.id('type', 'thread'), 'White thread', 'roll', 5);
insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ');
insert into public.workers (id, brand_id, code, name) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari');
insert into public.wage_rates (brand_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), 'medium', 1000, tests.today() - 90);

create function tests.keep(model text, minimums jsonb) returns void language sql
as $$
  select public.save_product_minimums(tests.id('model', model), (
    select jsonb_agg(jsonb_build_object('size_id', tests.id('size', key), 'minimum_quantity', value)) from jsonb_each(minimums)
  ))
$$;
create function tests.kept(model text) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', size_name, coalesce(minimum_quantity::text, '-'), quantity, case when is_low then 'low' end)
    from public.get_product_minimums(tests.id('model', model))
  )
$$;
create function tests.low() returns text[] language sql
as $$
  select array(select concat_ws(' ', code, level) from public.list_products(tests.id('brand', 'a'), only_levels => '{low}', sort => 'code') where is_low)
$$;
create function tests.waiting(wanted text) returns integer language sql
as $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) where kind::text = wanted $$;
create function tests.limit_days(days integer) returns void language sql security definer
as $$ update public.brand_settings set sewing_day_limit = days where brand_id = tests.id('brand', 'a') $$;
create function tests.late() returns bigint language sql
as $$ select count(*) from public.list_sewing_cards(tests.id('brand', 'a'), only_statuses => '{late}') $$;
create function tests.taken(days_ago integer) returns void language sql security definer
as $$ update public.sewing_cards set taken_on = tests.today() - days_ago $$;
create function tests.archive(model text) returns void language sql security definer
as $$ update public.product_models set archived_at = now() where id = tests.id('model', model) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('sender');
select tests.open_stock('one', 'first', jsonb_build_array(tests.goods('black', 6), tests.goods('white', 4), tests.goods('black', 3, 'large')));
select tests.open_stock('two', 'first', jsonb_build_array(tests.goods('black', 2)), 'second');
select is(tests.low(), '{}'::text[], 'nothing is low while no minimum is filled in');
select is(tests.waiting('low_goods'), null, 'so nothing waits');
select throws_ok($$ select tests.keep('first', '{"a": 12}') $$, '42501', null, 'the warehouse does not set the minimum');
select tests.sign_in_as('admin_a');
select tests.keep('first', '{"a": 12, "large": null}');
select is(tests.kept('first'), array['Size a 12 12 low', 'Large - 3'], 'a size at its minimum is low, all places together');
select is(tests.low(), array['W-001-WLF in_stock'], 'and its code is found by it');
select tests.sign_in_as('sender');
select is(tests.waiting('low_goods'), 1, 'which waits for the warehouse');
select tests.sign_in_as('admin_a');
select tests.keep('first', '{"a": 11, "large": 2}');
select is(tests.low(), '{}'::text[], 'above the minimum it is not');
select tests.keep('first', '{"a": null, "large": 3}');
select is(tests.kept('first'), array['Size a - 12', 'Large 3 3 low'], 'a minimum can be taken away');
select throws_ok($$ select tests.keep('first', '{"a": -1}') $$, '23514', null, 'a minimum is not below zero');
select throws_ok($$ select tests.keep('first', '{"b": 1}') $$, '23503', null, 'and is for a size of the brand');
select tests.keep('second', '{"a": 5}');
select is(tests.low(), array['W-001-WLF in_stock'], 'what never reached the stock is not low yet');

select tests.sign_in_as('owner');
select results_eq(
  $$ select low_goods, low_supplies from public.get_key_numbers(tests.id('brand', 'a')) $$, 'values (1, 1)',
  'the owner reads both among the key numbers'
);
select is(tests.waiting('low_goods'), null, 'and not twice');
select tests.sign_in_as('admin_a');
select is(tests.waiting('low_supplies'), 1, 'an admin is told which supplies to buy');
select is(tests.waiting('low_goods'), 1, 'and which goods run out');
select tests.archive('first');
select is(tests.waiting('low_goods'), null, 'an archived code warns nobody');
select tests.sign_in_as('cashier_a');
select is(tests.waiting('low_supplies'), null, 'a cashier has nothing to buy');
select throws_ok($$ select tests.keep('first', '{"a": 1}') $$, '42501', null, 'and sets no minimum');
select isnt_empty($$ select * from public.get_product_minimums(tests.id('model', 'first')) $$, 'but may read it');
select tests.sign_in_as('no_role');
select throws_ok($$ select * from public.get_product_minimums(tests.id('model', 'first')) $$, '42501', null, 'unlike who sees no stock');
select tests.sign_in_as('owner_b');
select is_empty('select * from public.product_minimums', 'minimums stay within the brand');

select tests.sign_in_as('admin_a');
select public.issue_sewing_cards(
  tests.id('model', 'second'), tests.today(), 'medium', jsonb_build_array(jsonb_build_object(
    'size_id', tests.id('size', 'a'), 'fabric_colorway_id', tests.id('colorway', 'white'), 'quantity', 4,
    'worker_id', tests.id('worker', 'sari')
  ))
);
select tests.taken(8);
select is(tests.waiting('late_sewing'), null, 'goods at a sewer are never late without a limit');
select is(tests.late(), 0::bigint, 'also in the list');
select tests.limit_days(8);
select is(tests.late(), 0::bigint, 'on the last day they still have time');
select tests.limit_days(7);
select is(tests.waiting('late_sewing'), 1, 'after it they wait');
select is(tests.late(), 1::bigint, 'and the list shows which');
select tests.sign_in_as('sender');
select is(tests.waiting('late_sewing'), null, 'only for who follows the sewing');
select tests.sign_in_as('admin_a');
select lives_ok(
  $$ select public.save_brand_settings(
    tests.id('brand', 'a'), 'Brand A', '#112233', '', '', '', 720, '{}', sewing_day_limit => 14
  ) $$, 'the limit is a setting of the brand'
);
select is((select sewing_day_limit from public.brand_settings where brand_id = tests.id('brand', 'a')), 14, 'which is kept');
select throws_ok($$ update public.brand_settings set sewing_day_limit = 0 $$, '23514', null, 'and is at least a day');

select * from finish();
rollback;
