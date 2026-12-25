begin;
\ir fixtures/two_brands.psql
select plan(38);

insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
values (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'fabric_warehouse');
insert into public.suppliers (id, brand_id, name)
select tests.id('supplier', name), tests.id('brand', name), 'House ' || name from unnest(array['a', 'b']) as name;
insert into public.fabric_types (id, brand_id, name)
select tests.id('type', name), tests.id('brand', name), 'Plain' from unnest(array['a', 'b']) as name;
insert into public.fabric_types (id, brand_id, name) values (tests.id('type', 'lace'), tests.id('brand', 'a'), 'Lace');
insert into public.colors (id, brand_id, name, archived_at) values
  (tests.id('color', 'black'), tests.id('brand', 'a'), 'Black', null),
  (tests.id('color', 'white'), tests.id('brand', 'a'), 'White', null),
  (tests.id('color', 'old'), tests.id('brand', 'a'), 'Old', now()),
  (tests.id('color', 'b'), tests.id('brand', 'b'), 'Black', null);

create function tests.save_fabric(
  fabric text, name text, short_code text, vendor_code text default null, unit public.fabric_unit default 'yard',
  colorways jsonb default null, brand text default 'a', type text default 'a'
) returns void language sql
as $$
  select public.save_fabric(
    tests.id('fabric', fabric), tests.id('brand', brand), tests.id('supplier', 'a'), tests.id('type', type),
    vendor_code, name, short_code, unit,
    coalesce(colorways, jsonb_build_array(jsonb_build_object('id', tests.id('colorway', fabric), 'color_id', tests.id('color', 'black'))))
  )
$$;
create function tests.color(colorway text, color text, code text default null, archived boolean default false) returns jsonb language sql
as $$ select jsonb_build_object('id', tests.id('colorway', colorway), 'color_id', tests.id('color', color), 'code', code, 'archived', archived) $$;
create function tests.names(list public.name_list, search text default '', only_statuses public.master_status[] default '{}', sort public.name_sort default 'name')
returns text[] language sql
as $$ select array(select name from public.list_names(list, tests.id('brand', 'a'), search, only_statuses, sort)) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select is(tests.names('colors'), '{Black,White}', 'colors in use are listed');
select is(tests.names('colors', only_statuses => '{archived}'), '{Old}', 'archived colors can be asked for');
select is(tests.names('fabric_types', 'LA'), '{Lace,Plain}', 'names can be searched');
select results_eq(
  $$ select name from public.list_names('colors', tests.id('brand', 'a'), after_id => tests.id('color', 'black')) $$,
  $$ values ('White') $$, 'the next page goes on after the last row'
);
select is_empty($$ select * from public.list_names('colors', tests.id('brand', 'b')) $$, 'names of another brand stay hidden');
select lives_ok(
  $$ select public.save_name('colors', tests.id('color', 'sage'), tests.id('brand', 'a'), ' Sage ') $$, 'the warehouse adds a color'
);
select is((select name from public.colors where id = tests.id('color', 'sage')), 'Sage', 'and it is tidied up first');
select lives_ok($$ select public.set_name_archived('colors', tests.id('color', 'sage'), true) $$, 'the warehouse archives a color');
select throws_ok(
  $$ select public.save_name('colors', gen_random_uuid(), tests.id('brand', 'a'), 'WHITE') $$, '23505', null, 'a color exists once'
);
select throws_ok(
  $$ select public.save_name('fabric_types', gen_random_uuid(), tests.id('brand', 'a'), 'New') $$,
  '42501', null, 'only managers add fabric types'
);
select throws_ok(
  $$ select public.set_name_archived('fabric_types', tests.id('type', 'a'), true) $$, '42501', null, 'or archive them'
);
select throws_ok(
  $$ select public.save_name('colors', tests.id('color', 'b'), tests.id('brand', 'a'), 'Mine') $$,
  '42501', null, 'nobody changes a color of another brand by naming their own'
);

select is(public.suggest_short_code(tests.id('brand', 'a'), 'Wolfis'), 'WLF', 'a code takes the first letter and the next consonants');
select lives_ok(
  $$ select tests.save_fabric('wolfis', ' Wolfis ', 'wlf', 'MJF 256', colorways => jsonb_build_array(tests.color('w1', 'black', '1'), tests.color('w2', 'white', '2'))) $$,
  'the warehouse adds a fabric with its colors'
);
select results_eq(
  $$ select name, short_code, vendor_code from public.fabrics $$, $$ values ('Wolfis', 'WLF', 'MJF 256') $$, 'it is tidied up first'
);
select is(public.suggest_short_code(tests.id('brand', 'a'), 'Wolfis premium'), 'WLS', 'a code that is taken is not suggested again');
select is(public.suggest_short_code(tests.id('brand', 'a'), 'Ox'), null, 'a name that is too short gives no code');
select throws_ok(
  $$ select tests.save_fabric('other', 'Other', 'WLF') $$, '23505',
  'duplicate key value violates unique constraint "fabrics_short_code_key"', 'a code belongs to one fabric'
);
select throws_ok(
  $$ select tests.save_fabric('other', 'Other', 'OTH', 'mjf 256') $$, '23505',
  'duplicate key value violates unique constraint "fabrics_vendor_code_key"', 'a supplier has a vendor code once'
);
select throws_ok(
  $$ select tests.save_fabric('other', 'Other', 'OTH', colorways => '[]') $$, 'FB002', null, 'a fabric needs a color'
);
select throws_ok(
  $$ select tests.save_fabric('other', 'Other', 'OTH', colorways => jsonb_build_array(tests.color('o1', 'black'), tests.color('o2', 'black'))) $$,
  '23505', null, 'the same color twice needs a colorway number'
);
select throws_ok(
  $$ select tests.save_fabric('other', 'Other', 'OTH', colorways => jsonb_build_array(tests.color('o1', 'b'))) $$,
  '23503', null, 'a color of another brand is refused'
);
select throws_ok($$ select tests.save_fabric('other', 'Other', 'OT1') $$, '23514', null, 'a code has three letters');
select lives_ok(
  $$ select tests.save_fabric('wolfis', 'Wolfis', 'WLX', 'MJF 256', 'panel', jsonb_build_array(tests.color('w1', 'white', '9'), tests.color('w2', 'white', '2', true))) $$,
  'a fabric can be changed, its code and unit included'
);
select results_eq(
  $$ select code, archived_at is not null from public.fabric_colorways where fabric_id = tests.id('fabric', 'wolfis') order by code $$,
  $$ values ('2', true), ('9', false) $$, 'colors can be renumbered and archived'
);
select results_eq(
  $$ select distinct source_table from public.list_record_history('fabrics', tests.id('fabric', 'wolfis')) order by 1 $$,
  $$ values ('fabric_colorways'), ('fabrics') $$, 'the history of a fabric includes its colors'
);
select lives_ok($$ select tests.save_fabric('lace', 'Lace', 'LCE', type => 'lace') $$, 'a fabric needs no vendor code');
select lives_ok($$ select tests.save_fabric('other', 'Other', 'OTH') $$, 'and more fabrics can follow');
select lives_ok($$ select public.set_fabric_archived(tests.id('fabric', 'other'), true) $$, 'the warehouse archives a fabric');
select throws_ok(
  $$ select tests.save_fabric('foreign', 'Foreign', 'FRG', brand => 'b') $$, '42501', null, 'nobody adds fabrics to another brand'
);
select throws_ok(
  $$ update public.fabrics set brand_id = tests.id('brand', 'b') $$, '42501', null, 'a fabric never moves to another brand'
);

select tests.sign_in_as('admin_a');
select lives_ok(
  $$ select public.save_name('fabric_types', gen_random_uuid(), tests.id('brand', 'a'), 'Velvet') $$, 'an admin adds a fabric type'
);
select lives_ok(
  $$ select public.save_name('supply_types', gen_random_uuid(), tests.id('brand', 'a'), 'Thread') $$, 'and a supply type'
);
select is(tests.names('supply_types'), '{Thread}', 'each list holds its own names');

select tests.sign_in_as('finance_a_b');
select isnt_empty('select id from public.fabrics', 'finance reads fabrics');
select throws_ok(
  $$ select public.set_fabric_archived(tests.id('fabric', 'lace'), true) $$, '42501', null, 'but cannot change them'
);

select tests.sign_in_as('cashier_a');
select is_empty('select id from public.fabrics', 'a cashier sees no fabrics');
select is_empty('select id from public.fabric_colorways', 'nor their colors');

select * from finish();
rollback;
