begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
select plan(24);

create function tests.keep(items jsonb, unused boolean default false) returns void language sql
as $$ select public.save_product_costs(tests.id('model', 'one'), items, without_supplies => unused) $$;
create function tests.standards(lines jsonb, starts_on date default null, brand text default 'a') returns void language sql
as $$ select public.save_standard_costs(tests.id('brand', brand), lines, starts_on) $$;
create function tests.supplies(model text default 'one') returns text language sql
as $$
  select string_agg(concat_ws(' ', item ->> 'name', item ->> 'total', case when (item ->> 'is_standard')::boolean then 'standard' else 'own' end), ', ')
  from public.get_product_costs(tests.id('model', model)), jsonb_array_elements(items) as item
  where item ->> 'part' = 'supply'
$$;
create function tests.misses_supplies() returns boolean language sql
as $$ select 'supply' = any (gaps) from public.get_product_costs(tests.id('model', 'one')) $$;
create function tests.now() returns text language sql
as $$
  select string_agg(concat_ws(' ', line ->> 'name', trim_scale((line ->> 'quantity')::numeric), line ->> 'unit_price'), ', ')
  from jsonb_array_elements(public.get_standard_costs(tests.id('brand', 'a')) -> 'lines') as line
$$;
create function tests.stored() returns integer language sql security definer
as $$ select count(*)::integer from public.standard_costs $$;
create function tests.age(days integer) returns void language sql security definer
as $$ update public.product_models set cut_on = tests.today() - days where id = tests.id('model', 'one') $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select is(tests.now(), null, 'a brand starts without standard prices');
select tests.standards('[{"name": "Plastic", "quantity": 1, "unit_price": 1800}, {"name": " Button ", "quantity": null, "unit_price": 500}]');
select is(tests.now(), 'Plastic 1 1800, Button 0 500', 'a price can wait for its number');
select is(tests.supplies(), 'Plastic 36000 standard, Button 0 standard', 'every code uses the standard prices');
select ok(tests.misses_supplies(), 'but a code still misses its number of buttons');
select tests.keep('[{"part": "supply", "name": "Plastic", "quantity": 1, "unit_price": 1800}, {"part": "supply", "name": "Button", "quantity": 6, "unit_price": 500}]');
select is(tests.supplies(), 'Button 60000 own, Plastic 36000 standard', 'only what differs belongs to the code');
select ok(not tests.misses_supplies(), 'and then nothing is missing');
select tests.keep('[{"part": "supply", "name": "Button", "quantity": 0, "unit_price": 500}, {"part": "supply", "name": "Plastic", "quantity": 2, "unit_price": 1800}]');
select is(tests.supplies(), 'Button 0 own, Plastic 72000 own', 'a code can go without buttons');
select ok(not tests.misses_supplies(), 'which is an answer too');
select tests.keep('[{"part": "supply", "name": "plastic", "quantity": 1, "unit_price": 1800}]');
select is(tests.supplies(), 'Plastic 36000 standard, Button 0 standard', 'and go back to the standard');
select tests.keep('[]', true);
select is(tests.supplies(), null, 'a code without supplies uses none of them');
select tests.keep('[]');

select tests.age(10);
select tests.standards('[{"name": "Plastic", "quantity": 1, "unit_price": 2000}, {"name": "Label", "quantity": 1, "unit_price": 200}]', tests.today() - 5);
select is(tests.supplies(), 'Plastic 36000 standard, Button 0 standard', 'an older cut keeps its prices');
select tests.age(5);
select is(tests.supplies(), 'Plastic 40000 standard, Label 4000 standard', 'a cut from that day on uses the new ones');
select is(tests.now(), 'Plastic 1 2000, Label 1 200', 'and so does the list');
select is(tests.stored(), 5, 'what is no longer used is kept as a price of nothing');
select tests.standards('[{"name": "Plastic", "quantity": 1, "unit_price": 2100}, {"name": "Label", "quantity": 1, "unit_price": 200}]', tests.today() - 5);
select is(tests.stored(), 5, 'saving the same day again corrects it');
select tests.standards('[{"name": "Plastic", "quantity": 1, "unit_price": 1900}]');
select is(tests.stored(), 1, 'prices for every code replace all the days');
select is(public.get_standard_costs(tests.id('brand', 'a')) ->> 'model_count', '1', 'the page says how many codes follow');
select throws_ok($$ select tests.standards('[]', tests.today() + 1) $$, 'PS001', null, 'prices do not start in the future');
select throws_ok($$ select tests.standards('[{"name": "Pin", "quantity": 1, "unit_price": -1}]') $$, '23514', null, 'a price is never below zero');

select tests.keep('[{"part": "supply", "name": "Pearl", "quantity": 4, "unit_price": 700}, {"part": "other", "name": "Photos", "quantity": 1, "unit_price": 90000, "for_pieces": 30}]');
select ok(
  public.list_cost_names(tests.id('brand', 'a')) @> '[{"part": "supply", "name": "Pearl", "price": 700}, {"part": "other", "name": "Photos", "price": 90000}]',
  'typed names are offered again with their price'
);
select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.now() $$, '42501', null, 'the prices are as closed as the costs');
select throws_ok($$ select tests.standards('[]') $$, '42501', null, 'so is changing them');
select throws_ok($$ select unit_price from public.standard_costs $$, '42501', null, 'the column is closed');
select tests.sign_in_as('admin_b');
select is_empty($$ select id from public.standard_costs $$, 'another brand sees nothing');

select * from finish();
rollback;
