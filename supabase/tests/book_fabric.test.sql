begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
select plan(20);

insert into public.fabric_types (id, brand_id, name) values
  (tests.id('type', 'lining'), tests.id('brand', 'a'), 'Puring');

create function tests.line(part text, quantity numeric, unit text, unit_price bigint, for_pieces integer default 1, name text default 'Asahi')
returns jsonb language sql
as $$
  select jsonb_build_object(
    'part', part, 'name', name, 'quantity', quantity, 'unit', unit, 'unit_price', unit_price, 'for_pieces', for_pieces
  )
$$;
create function tests.keep(variadic items jsonb[]) returns void language sql
as $$ select public.save_product_costs(tests.id('model', 'one'), to_jsonb(items)) $$;
create function tests.cloth() returns text language sql
as $$
  select concat_ws(' ', fabric_cost, lining_cost, total_cost) from public.get_product_costs(tests.id('model', 'one'))
$$;
create function tests.sheet(costs jsonb) returns void language sql
as $$
  select public.save_cost_sheet(tests.id('brand', 'a'), jsonb_build_array(
    jsonb_build_object('product_model_id', tests.id('model', 'one')) || costs
  ))
$$;
create function tests.found() returns jsonb language sql
as $$
  select found.value from jsonb_array_elements(public.get_cost_sheet(tests.id('brand', 'a'))) as found
  where found.value ->> 'id' = tests.id('model', 'one')::text
$$;
grant execute on all functions in schema tests to authenticated;

select is(private.to_yards(350, 'centimeter'), 3.8276, 'centimeters are counted in yards');
select is(private.to_yards(3.5, 'meter'), 3.8276, 'and so are meters');
select is(private.to_yards(2.5, 'yard'), 2.5, 'yards stay as they are');

select tests.sign_in_as('owner');
select is(tests.cloth(), '240000 0 280000', 'the cut has only its main fabric');
select tests.keep(tests.line('lining', 350, 'centimeter', 15000, 4));
select is(tests.cloth(), '240000 287070 567070', 'lining written for four pieces counts for all twenty');
select tests.keep(tests.line('lining', 3.5, 'meter', 15000, 4));
select is(tests.cloth(), '240000 287070 567070', 'whatever its unit');
select tests.keep(tests.line('lining', 2, 'yard', 15000), tests.line('lining', 1, null, 4000, 1, 'Tricot'));
select is(tests.cloth(), '240000 680000 960000', 'two linings are added up');
select is(
  (
    select string_agg(concat_ws(' ', item ->> 'name', item ->> 'quantity', item ->> 'unit'), ', ')
    from public.get_product_costs(tests.id('model', 'one')), jsonb_array_elements(items) as item
  ), 'Asahi 2.0000 yard, Tricot 1.0000', 'and come back as they were typed'
);
select tests.keep('{"part": "lining", "unit_price": 5000}');
select is(tests.cloth(), '240000 100000 380000', 'a plain cost of lining still counts');
select throws_ok($$ select tests.keep('{"part": "sewing", "unit": "yard", "unit_price": 5000}') $$, '23514', null, 'only cloth has a length');

select is(tests.found() -> 'typed' ->> 'lining', '5000', 'the table of many codes shows a plain cost');
select tests.sheet(jsonb_build_object('lines', jsonb_build_array(tests.line('lining', 175, 'centimeter', 15000, 2))));
select is(tests.cloth(), '240000 287070 567070', 'which a line from the book replaces');
select is(tests.found() -> 'detailed', '["lining"]', 'so the table no longer offers it as one amount');
select throws_ok($$ select tests.sheet('{"typed": {"lining": 1000}}') $$, 'MC001', null, 'nor takes one');

select is(
  (
    select string_agg(concat_ws(' ', known ->> 'part', known ->> 'name', known ->> 'price', known ->> 'unit'), ', ' order by known ->> 'name')
    from jsonb_array_elements(public.list_cost_names(tests.id('brand', 'a'))) as known
    where known ->> 'part' in ('fabric', 'lining')
  ), 'lining Asahi 15000, fabric Lace 50000 panel, fabric Lining 10000 yard, fabric Wolfis 22000 yard',
  'fabrics come with their last price'
);
select is(
  (select main_fabric ->> 'price' from public.get_product_costs(tests.id('model', 'one'))), '22000', 'and so does the main fabric of a code'
);

reset role;
update public.fabrics set fabric_type_id = tests.id('type', 'lining') where id = tests.id('fabric', 'lining');
insert into public.fabric_usages (brand_id, product_model_id, fabric_lot_id, quantity)
values (tests.id('brand', 'a'), tests.id('model', 'one'), tests.id('lot', 'lining'), 10);
select tests.sign_in_as('owner');
select is(tests.cloth(), '240000 100000 380000', 'lining taken from stock counts once, as lining');
select is(
  (
    select concat_ws(' ', records -> 'lining' -> 0 ->> 'name', records -> 'lining' -> 0 ->> 'quantity', jsonb_array_length(records -> 'fabric'))
    from public.get_product_costs(tests.id('model', 'one'))
  ), 'Lining 10.00 1', 'and is shown apart from the main fabric'
);
select is(tests.found() -> 'recorded', '["fabric", "lining", "sewing"]', 'the table knows that too');
select is((select count(*)::integer from public.product_model_cost_items), 1, 'what was typed is kept');

select * from finish();
rollback;
