begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
select plan(25);

insert into public.fabric_types (id, brand_id, name) values
  (tests.id('type', 'lining'), tests.id('brand', 'a'), 'Puring');

create function tests.line(quantity numeric, unit text, unit_price bigint, for_pieces integer default 1, name text default 'Asahi')
returns jsonb language sql
as $$
  select jsonb_build_object(
    'part', 'fabric', 'name', name, 'quantity', quantity, 'unit', unit, 'unit_price', unit_price, 'for_pieces', for_pieces
  )
$$;
create function tests.keep(variadic items jsonb[]) returns void language sql
as $$ select public.save_product_costs(tests.id('model', 'one'), to_jsonb(items)) $$;
create function tests.cloth() returns text language sql
as $$
  select concat_ws(' ', fabric_cost, supply_cost, total_cost, 'fabric' = any (gaps::text[])) from public.get_product_costs(tests.id('model', 'one'))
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
select is(tests.cloth(), '240000 0 280000 f', 'the cut has only its main fabric');
select tests.keep(tests.line(350, 'centimeter', 15000, 4));
select is(tests.cloth(), '527070 0 567070 f', 'lining written for four pieces counts for all twenty, beside the fabric that was cut');
select tests.keep(tests.line(3.5, 'meter', 15000, 4));
select is(tests.cloth(), '527070 0 567070 f', 'whatever its unit');
select tests.keep(tests.line(2, 'yard', 15000), tests.line(1, null, 4000, 1, 'Tricot'));
select is(tests.cloth(), '920000 0 960000 f', 'two linings are added up');
select is(
  (
    select string_agg(concat_ws(' ', item ->> 'name', item ->> 'quantity', item ->> 'unit'), ', ')
    from public.get_product_costs(tests.id('model', 'one')), jsonb_array_elements(items) as item
  ), 'Asahi 2.0000 yard, Tricot 1.0000', 'and come back as they were typed'
);
select tests.keep(tests.line(2, 'yard', 15000, 1, 'WOLFIS'));
select is(tests.cloth(), '240000 0 280000 f', 'the main fabric that was cut is not counted twice');
select tests.keep('{"part": "supply", "name": "Bordir", "unit_price": 100000, "for_pieces": 50}');
select is(tests.cloth(), '240000 40000 320000 f', 'embroidery is an accessory, shared by the pieces it was made for');
select ok(
  (select 'supply' = any (gaps) from public.get_product_costs(tests.id('model', 'one'))), 'and does not stand for the other accessories'
);
select throws_ok($$ select tests.keep('{"part": "sewing", "unit": "yard", "unit_price": 5000}') $$, '23514', null, 'only fabric has a length');
select throws_ok($$ select tests.keep('{"part": "lining", "unit_price": 5000}') $$, '23514', null, 'lining is no longer a part of its own');
select throws_ok($$ select tests.keep('{"part": "embroidery", "unit_price": 5000}') $$, '23514', null, 'nor is embroidery');

select tests.sheet(jsonb_build_object('lines', jsonb_build_array(tests.line(175, 'centimeter', 15000, 2))));
select is(tests.cloth(), '527070 40000 607070 f', 'the table of many codes takes the same line');
select tests.sheet(jsonb_build_object('lines', jsonb_build_array(tests.line(1, 'yard', 15000, 1))));
select is(tests.cloth(), '540000 40000 620000 f', 'and changes it when it comes again');

select is(
  (
    select string_agg(concat_ws(' ', known ->> 'name', known ->> 'price', known ->> 'unit', known ->> 'is_lining'), ', ' order by known ->> 'name')
    from jsonb_array_elements(public.list_cost_names(tests.id('brand', 'a'))) as known
    where known ->> 'part' = 'fabric'
  ), 'Asahi 15000 true, Lace 50000 panel false, Lining 10000 yard false, Wolfis 22000 yard false',
  'fabrics come with their last price'
);
select is(
  (select main_fabric ->> 'price' from public.get_product_costs(tests.id('model', 'one'))), '22000', 'and so does the main fabric of a code'
);

reset role;
select public.record_past_model(
  tests.id('model', 'old'), tests.id('brand', 'a'), tests.id('cutter', 'wawan'), 90, tests.id('fabric', 'wolfis'), tests.today() - 90
) from tests.sign_in_as('owner');
select public.save_product_costs(tests.id('model', 'old'), jsonb_build_array(tests.line(1, 'yard', 9000, 1, 'Puring')));
select ok(
  (select 'fabric' = any (gaps) from public.get_product_costs(tests.id('model', 'old'))), 'lining alone does not stand for the main fabric'
);
select is(
  public.copy_product_costs(tests.id('model', 'one'), array[tests.id('model', 'old')]), 1, 'copying skips the lining of a code that has its own'
);
select is(
  (select string_agg(name, ', ' order by name) from public.product_model_cost_items where product_model_id = tests.id('model', 'old')),
  'Bordir, Puring', 'and takes the rest'
);

reset role;
update public.fabrics set fabric_type_id = tests.id('type', 'lining') where id = tests.id('fabric', 'lining');
insert into public.fabric_usages (brand_id, product_model_id, fabric_lot_id, quantity)
values (tests.id('brand', 'a'), tests.id('model', 'one'), tests.id('lot', 'lining'), 10);
select tests.sign_in_as('owner');
select is(tests.cloth(), '340000 40000 420000 f', 'lining taken from stock takes the place of what was typed');
select is(
  (
    select string_agg(concat_ws(' ', used ->> 'name', used ->> 'color', used ->> 'quantity', used ->> 'is_lining'), ', ')
    from public.get_product_costs(tests.id('model', 'one')), jsonb_array_elements(records -> 'fabric') as used
  ), 'Wolfis Black 6.00 false, Wolfis White 6.00 false, Lining Black 10.00 true',
  'and is shown after the main fabric, which has a line per color'
);
select is(tests.found() -> 'recorded', '["fabric", "lining", "sewing"]', 'the table knows that too');
select is(
  (select count(*)::integer from public.product_model_cost_items where product_model_id = tests.id('model', 'one')), 2, 'what was typed is kept'
);

select * from finish();
rollback;
