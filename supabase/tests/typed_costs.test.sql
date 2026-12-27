begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
select plan(33);

insert into public.supply_types (id, brand_id, name) values
  (tests.id('supply_type', 'button'), tests.id('brand', 'a'), 'Button'),
  (tests.id('supply_type', 'packing'), tests.id('brand', 'a'), 'Packing');
insert into public.supplies (id, brand_id, supply_type_id, name, unit) values
  (tests.id('supply', 'pearl'), tests.id('brand', 'a'), tests.id('supply_type', 'button'), 'Pearl', 'piece'),
  (tests.id('supply', 'plastic'), tests.id('brand', 'a'), tests.id('supply_type', 'packing'), 'plastic', 'piece');
insert into public.purchases (id, brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price, created_by)
values (
  tests.id('purchase', 'supplies'), tests.id('brand', 'a'), 'supply', 'supplies', tests.id('supplier', 'a'),
  tests.today() - 5, 'credit', tests.today() + 30, 300000, tests.id('staff', 'owner')
);
insert into public.supply_lots (brand_id, purchase_id, supply_id, quantity, total_price) values
  (tests.id('brand', 'a'), tests.id('purchase', 'supplies'), tests.id('supply', 'pearl'), 200, 100000),
  (tests.id('brand', 'a'), tests.id('purchase', 'supplies'), tests.id('supply', 'plastic'), 100, 200000);

create function tests.parts(model text default 'one') returns text language sql
as $$
  select concat_ws(' ', fabric_cost, supply_cost, cutting_cost, sewing_cost, finishing_cost, other_cost, '=', total_cost, 'each', unit_cost)
  from public.get_product_costs(tests.id('model', model))
$$;
create function tests.gaps(model text default 'one') returns text language sql
as $$ select gaps::text from public.get_product_costs(tests.id('model', model)) $$;
create function tests.item(part text, unit_price bigint, name text default null, quantity numeric default 1, for_pieces integer default 1)
returns jsonb language sql
as $$
  select jsonb_build_object('part', part, 'name', name, 'quantity', quantity, 'unit_price', unit_price, 'for_pieces', for_pieces)
$$;
create function tests.keep(model text, variadic items jsonb[]) returns void language sql
as $$ select public.save_product_costs(tests.id('model', model), to_jsonb(items)) $$;
create function tests.counted(part text, model text default 'one') returns text language sql
as $$
  select string_agg(concat_ws(' ', item ->> 'name', item ->> 'counted_pieces', item ->> 'total'), ', ')
  from public.get_product_costs(tests.id('model', model)), jsonb_array_elements(items) as item
  where item ->> 'part' = counted.part
$$;
create function tests.uses_supply(supply text, quantity numeric) returns void language sql
as $$
  select public.record_model_supplies(
    tests.id('brand', 'a'), tests.id('save', supply), tests.today(),
    jsonb_build_array(jsonb_build_object(
      'product_model_id', tests.id('model', 'one'), 'supply_id', tests.id('supply', supply), 'quantity', quantity
    ))
  )
$$;
create function tests.stored() returns text language sql security definer
as $$
  select concat_ws(' ', (select count(*) from public.product_model_cost_items), (
    select count(*) from public.audit_log where table_name in ('product_model_cost_items', 'product_model_costs')
  ))
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select is(tests.parts(), '240000 0 0 40000 0 0 = 280000 each 14000', 'the cut has its fabric and its sewing cards');
select tests.keep(
  'one', tests.item('fabric', 99000, 'Wolfis', 45, 20), tests.item('cutting', 3000), tests.item('sewing', 9000),
  tests.item('finishing', 1500), tests.item('supply', 500, 'Button', 6), tests.item('other', 200000, 'Photos', 1, 100)
);
select is(tests.counted('fabric'), 'Wolfis 0 0', 'recorded fabric is used instead of typed fabric');
select is(tests.counted('sewing'), '0 0', 'so are sewing cards that hold every piece');
select is(tests.counted('cutting'), '20 60000', 'a cut without spreads uses the typed wage');
select is(tests.counted('supply'), 'Button 20 60000', 'six buttons of 500 go on every piece');
select is(tests.counted('other'), 'Photos 20 40000', 'one sum is shared by a hundred pieces');
select is(tests.parts(), '240000 60000 60000 40000 30000 40000 = 470000 each 23500', 'everything is added once');
select is(tests.gaps(), '{fixed_cost}', 'so only the fixed costs are missing');

select tests.keep(
  'one', tests.item('supply', 600, ' button ', 6), tests.item('supply', 1800, 'Plastic'), tests.item('sewing', 9000),
  tests.item('finishing', 1500), tests.item('cutting', 3000)
);
select is(tests.counted('supply'), 'button 20 72000, Plastic 20 36000', 'saving again replaces what was typed');

select tests.uses_supply('pearl', 120);
select is(tests.counted('supply'), 'button 0 0, Plastic 20 36000', 'a recorded supply takes the place of the typed one of its type');
select tests.uses_supply('plastic', 20);
select is(tests.counted('supply'), 'button 0 0, Plastic 0 0', 'or of its name');
select results_eq(
  $$ select supply_cost, records -> 'supply' -> 0 ->> 'name', records -> 'supply' -> 0 ->> 'total', records -> 'sewing'
     from public.get_product_costs(tests.id('model', 'one')) $$,
  $$ values (100000::bigint, 'Pearl', '60000', '[{"rate": 2000, "quantity": 20}]'::jsonb) $$, 'the records say what was used'
);
select is(
  (select records -> 'fabric' -> 0 ->> 'total' from public.get_product_costs(tests.id('model', 'one'))), '120000',
  'and which fabric'
);
select is(
  (select string_agg(used ->> 'color', ' ') from public.get_product_costs(tests.id('model', 'one')), jsonb_array_elements(records -> 'fabric') as used),
  'Black White', 'with a line per color'
);

select tests.sign_in_as('finisher');
select tests.work(tests.did('ironing', 'rina', 10));
select tests.sign_in_as('owner');
select is(tests.counted('finishing'), '10 15000', 'typed finishing stays for the pieces nobody finished yet');
select is((select finishing_cost from public.get_product_costs(tests.id('model', 'one'))), 20000::bigint, 'beside the recorded work');
select tests.sign_in_as('sewing');
reset role;
update public.sewing_cards set voided_at = now(), void_reason = 'Not sewn' where id = tests.card(2);
select tests.sign_in_as('owner');
select is(tests.counted('sewing'), '8 72000', 'typed sewing stays for the pieces without a card');

select is(tests.stored(), '5 12', 'five lines are kept');
select is(
  (
    select concat_ws(' ', counted ->> 'cutting_cost', counted ->> 'unit_cost', jsonb_array_length(counted -> 'items'))
    from public.preview_product_costs(tests.id('model', 'one'), jsonb_build_array(tests.item('cutting', 5000))) as counted
  ), '100000 23450 1', 'a preview counts what is being typed'
);
select is(tests.stored(), '5 12', 'and keeps nothing of it');
select is(
  public.preview_product_costs(tests.id('model', 'one'), '[]', 65000) ->> 'unit_cost', '65000', 'a known cost can be previewed too'
);

select public.record_past_model(
  tests.id('model', 'old'), tests.id('brand', 'a'), tests.id('cutter', 'wawan'), 90, tests.id('fabric', 'wolfis'), tests.today() - 90
);
select is(tests.parts('old'), '0 0 0 0 0 0 = 0 each', 'an old code without a cut has no cost');
select tests.keep('old', tests.item('fabric', 30000, 'Wolfis', 45, 30), tests.item('sewing', 9000));
select is(tests.parts('old'), '45000 0 0 9000 0 0 = 54000 each 54000', 'until it is typed for one piece');
select is(tests.gaps('old'), '{supply,cutting,finishing,fixed_cost}', 'and says what is still missing');

select tests.keep('one', tests.item('cutting', 700), tests.item('fabric', 900, 'Puring'), tests.item('supply', 200, 'Zip', 2), tests.item('other', 5000, 'Photo'));
select is(
  public.copy_product_costs(tests.id('model', 'one'), array[tests.id('model', 'old'), tests.id('model', 'one')]), 1,
  'typed costs are copied to other codes, never to the code itself'
);
select is(tests.parts('old'), '45900 400 700 9000 0 0 = 56000 each 56000', 'what a code already had stays, and its own extra costs are not copied');
select is(
  public.copy_product_costs(tests.id('model', 'one'), array[tests.id('model', 'old')]), 0, 'copying again fills nothing'
);

select throws_ok($$ select tests.keep('one', tests.item('supply', 500)) $$, '23514', null, 'a supply needs a name');
select throws_ok($$ select tests.keep('one', tests.item('sewing', 500, null, 1, 0)) $$, '23514', null, 'a sum is shared by at least one piece');
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.preview_product_costs(tests.id('model', 'one'), '[]') $$, '42501', null, 'a preview is as closed as the costs'
);
select throws_ok($$ select tests.keep('one', tests.item('sewing', 500)) $$, '42501', null, 'and so is typing them');
select throws_ok(
  $$ select public.copy_product_costs(tests.id('model', 'one'), array[tests.id('model', 'old')]) $$, '42501', null, 'and copying them'
);
select tests.sign_in_as('admin_b');
select is_empty($$ select id from public.product_model_cost_items $$, 'another brand sees nothing');

select * from finish();
rollback;
