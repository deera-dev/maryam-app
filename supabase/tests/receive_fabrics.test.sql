begin;
\ir fixtures/two_brands.psql
select plan(28);

insert into public.document_prefixes (brand_id, document_type, prefix) values (tests.id('brand', 'a'), 'purchase', 'BL');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'fabric_warehouse');
insert into public.suppliers (id, brand_id, name) values
  (tests.id('supplier', 'a'), tests.id('brand', 'a'), 'House a'), (tests.id('supplier', 'b'), tests.id('brand', 'b'), 'House b');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'a'), tests.id('brand', 'a'), 'Bank a', 'bank_account');
insert into public.fabric_types (id, brand_id, name) values
  (tests.id('type', 'a'), tests.id('brand', 'a'), 'Plain'), (tests.id('type', 'b'), tests.id('brand', 'b'), 'Plain');
insert into public.colors (id, brand_id, name) values
  (tests.id('color', 'black'), tests.id('brand', 'a'), 'Black'), (tests.id('color', 'b'), tests.id('brand', 'b'), 'Black');
insert into public.fabrics (id, brand_id, supplier_id, fabric_type_id, name, short_code, unit) values
  (tests.id('fabric', 'wolfis'), tests.id('brand', 'a'), tests.id('supplier', 'a'), tests.id('type', 'a'), 'Wolfis', 'WLF', 'yard'),
  (tests.id('fabric', 'lace'), tests.id('brand', 'a'), tests.id('supplier', 'a'), tests.id('type', 'a'), 'Lace', 'LCE', 'panel'),
  (tests.id('fabric', 'b'), tests.id('brand', 'b'), tests.id('supplier', 'b'), tests.id('type', 'b'), 'Wolfis', 'WLF', 'yard');
insert into public.fabric_colorways (id, brand_id, fabric_id, color_id, code) values
  (tests.id('colorway', 'w1'), tests.id('brand', 'a'), tests.id('fabric', 'wolfis'), tests.id('color', 'black'), '1'),
  (tests.id('colorway', 'l1'), tests.id('brand', 'a'), tests.id('fabric', 'lace'), tests.id('color', 'black'), null),
  (tests.id('colorway', 'b'), tests.id('brand', 'b'), tests.id('fabric', 'b'), tests.id('color', 'b'), null);

create function tests.line(
  fabric text, colorway text, quantity numeric, unit_price bigint default 20000, unit text default 'yard',
  color_code text default null, color_name text default null
) returns jsonb language sql
as $$
  select jsonb_build_object(
    'fabric_id', tests.id('fabric', fabric), 'colorway_id', tests.id('colorway', colorway), 'quantity', quantity,
    'unit_price', unit_price, 'unit', unit, 'color_code', color_code, 'color_name', color_name
  )
$$;
create function tests.added(fabric text, name text, short_code text, type text default 'a') returns jsonb language sql
as $$
  select jsonb_build_array(jsonb_build_object(
    'id', tests.id('fabric', fabric), 'fabric_type_id', tests.id('type', type), 'vendor_code', ' ', 'name', name,
    'short_code', short_code, 'unit', 'yard'
  ))
$$;
create function tests.receive(purchase text, lines jsonb, new_fabrics jsonb default '[]', brand text default 'a') returns text language sql
as $$
  select public.receive_fabrics(
    tests.id('purchase', purchase), tests.id('brand', brand), tests.id('supplier', brand),
    (now() at time zone 'Asia/Jakarta')::date, lines, 'cash', new_fabrics, tests.id('cash', 'a')
  )
$$;
create function tests.lots(purchase text) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', right(lots.code, 6), fabrics.name, colorways.code, colors.name, lots.quantity)
    from public.fabric_lots as lots
    join public.fabrics on fabrics.id = lots.fabric_id
    join public.fabric_colorways as colorways on colorways.id = lots.fabric_colorway_id
    join public.colors on colors.id = colorways.color_id
    where lots.purchase_id = tests.id('purchase', purchase)
    order by lots.code
  )
$$;
create function tests.spent() returns bigint language sql security definer
as $$ select coalesce(sum(amount), 0)::bigint from public.cash_movements $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select results_eq(
  $$ select * from public.preview_fabric_receipt(jsonb_build_array(
    tests.line('wolfis', 'w1', 91.44, unit => 'meter'), tests.line('lace', 'l1', 3, 50000, 'panel')
  )) $$,
  $$ values (100.00::numeric, 3.00::numeric, 2150000::bigint) $$, 'yards and panels are counted apart, meters become yards'
);
select matches(
  tests.receive('first', jsonb_build_array(
    tests.line('wolfis', 'w1', 10), tests.line('lace', 'l1', 4, 50000, 'panel'), tests.line('wolfis', 'w1', 5.5)
  )),
  '^BL-[0-9]{4}-0001$', 'several fabrics come in under one number'
);
select is(tests.lots('first'), array['0001-1 Wolfis 1 Black 15.50', '0001-2 Lace Black 4.00'], 'two rolls of one color become one lot');
select is(tests.spent(), -510000::bigint, 'and the cash goes out once');
select results_eq(
  $$ select total_price from public.get_purchase(tests.id('purchase', 'first')) $$, 'values (510000::bigint)', 'which is the total of the purchase'
);
select matches(
  tests.receive(
    'second',
    jsonb_build_array(
      tests.line('new', null, 7, color_code => ' 2 ', color_name => ' black'),
      tests.line('new', null, 8, color_name => 'Moss'),
      tests.line('wolfis', null, 9, color_name => 'moss'),
      tests.line('wolfis', null, 1, color_name => 'black')
    ),
    tests.added('new', ' Voal ', 'vol')
  ),
  '0002$', 'a new fabric and its colors are added on the way'
);
select is(
  tests.lots('second'),
  array['0002-1 Voal 2 Black 7.00', '0002-2 Voal Moss 8.00', '0002-3 Wolfis Moss 9.00', '0002-4 Wolfis 1 Black 1.00'],
  'each color is added once and a known one is found by its name'
);
select results_eq(
  $$ select name, short_code, vendor_code, supplier_id, created_by from public.fabrics where id = tests.id('fabric', 'new') $$,
  $$ values ('Voal', 'VOL', null::text, tests.id('supplier', 'a'), tests.id('staff', 'no_role')) $$,
  'the new fabric belongs to the supplier of the purchase'
);
select is((select count(*) from public.colors where lower(name) = 'moss'), 1::bigint, 'no color is added twice');

select throws_ok(
  $$ select tests.receive('first', jsonb_build_array(tests.line('wolfis', 'w1', 1))) $$, '23505', null, 'saving twice records one purchase'
);
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('wolfis', 'w1', 1), tests.line('wolfis', 'w1', 1, 30000))) $$,
  'FB004', null, 'one color has one price'
);
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('wolfis', 'w1', 1, unit => 'panel'))) $$, 'FB003', null, 'a yard fabric is not counted in panels'
);
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('lace', 'l1', 1))) $$, 'FB003', null, 'nor a panel fabric in yards'
);
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('b', 'b', 1))) $$, '42501', null, 'a fabric of another brand is refused'
);
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('wolfis', 'l1', 1))) $$, '23503', null, 'so is a color of another fabric'
);
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('newer', null, 1, color_name => 'Red')), tests.added('newer', 'Voal two', 'VOL')) $$,
  '23505', null, 'a short code is used once'
);
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('newer', null, 1, color_name => 'Red')), tests.added('newer', 'Voal two', 'VLT', 'b')) $$,
  '23503', null, 'a fabric type of another brand is refused'
);
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('wolfis', null, 1))) $$, '23502', null, 'a new color needs a name'
);
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('wolfis', 'w1', 1), tests.line('wolfis', null, -1, color_name => 'Red'))) $$,
  '23514', null, 'a line needs a quantity'
);
select throws_ok($$ select tests.receive('x', '[]') $$, '23514', null, 'and a purchase needs a line');
select is((select count(*) from public.colors where name = 'Red'), 0::bigint, 'a refused purchase leaves no color behind');
select is(tests.spent(), -1010000::bigint, 'nor money');
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('b', 'b', 1)), brand => 'b') $$, '42501', null, 'another brand is closed'
);

select is(
  public.suggest_short_codes(tests.id('brand', 'a'), array['Wolfis motif', 'Wolfis plain', 'Yy', 'Crepe'], array['CRP']),
  array['WLS', 'WLP', null, 'CRE'], 'suggestions differ from the known codes and from each other'
);
select is(public.suggest_short_code(tests.id('brand', 'a'), 'Wolfis motif'), 'WLS', 'one name still gets the same suggestion');

select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select tests.receive('x', jsonb_build_array(tests.line('wolfis', 'w1', 1))) $$, '42501', null, 'a cashier receives no fabric'
);
select tests.sign_in_as('no_role');
select lives_ok(
  $$ select public.void_purchase(tests.id('purchase', 'second'), 'Wrong note') $$, 'the whole purchase is voided at once'
);
select is(tests.spent(), -510000::bigint, 'and the cash comes back');

select * from finish();
rollback;
