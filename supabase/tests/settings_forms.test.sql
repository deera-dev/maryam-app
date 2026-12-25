begin;
\ir fixtures/two_brands.psql
select plan(26);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'delivery_note', 'SJ'),
  (tests.id('brand', 'a'), 'receipt', 'ST'),
  (tests.id('brand', 'b'), 'delivery_note', 'SJ');

create function tests.save_brand(brand text, draft text default null) returns void
language sql
as $$
  select public.save_brand_settings(
    tests.id('brand', brand), ' New name ', '#2F5D62', '  ', '0812-3456-7890', 'Thank you', 60,
    '{"delivery_note":"st","receipt":"sj"}',
    case when draft is not null then tests.id('draft', draft) end, tests.id('key', 'one')
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.save_brand('a') $$, '42501', null, 'a cashier cannot save brand settings');
select throws_ok(
  $$ select public.save_location(gen_random_uuid(), tests.id('brand', 'a'), 'New', 'store', null) $$,
  '42501', null, 'a cashier cannot add a location'
);
select throws_ok(
  $$ select public.save_location(tests.id('location', 'a'), tests.id('brand', 'a'), 'New', 'store', null) $$,
  '42501', null, 'a cashier cannot change a location'
);
select throws_ok(
  $$ select public.set_location_archived(tests.id('location', 'a'), true) $$, '42501', null, 'a cashier cannot archive a location'
);
select throws_ok(
  $$ select public.save_size(tests.id('size', 'a'), tests.id('brand', 'a'), 'New') $$, '42501', null, 'a cashier cannot change a size'
);
select throws_ok(
  $$ select public.order_sizes(tests.id('brand', 'a'), array[tests.id('size', 'a')]) $$, '42501', null, 'a cashier cannot order sizes'
);

select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.save_brand('b') $$, '42501', null, 'an admin cannot save the settings of another brand');
select throws_ok(
  $$ select public.save_location(tests.id('location', 'b'), tests.id('brand', 'a'), 'Taken', 'store', null) $$,
  '42501', null, 'an admin cannot change a location of another brand by naming their own'
);
select throws_ok(
  $$ select public.set_size_archived(tests.id('size', 'b'), true) $$, '42501', null, 'an admin cannot archive a size of another brand'
);

select lives_ok($$ select tests.save_brand('a') $$, 'an admin saves the settings of their brand');
select results_eq(
  $$ select brands.name, primary_color, address, whatsapp_number, document_footer, session_timeout_minutes
     from public.brand_settings join public.brands on brands.id = brand_id $$,
  $$ values ('New name', '#2f5d62', null::text, '6281234567890', 'Thank you', 60) $$,
  'settings are tidied up before they are kept'
);
select results_eq(
  'select document_type::text, prefix from public.document_prefixes order by document_type',
  $$ values ('delivery_note', 'ST'), ('receipt', 'SJ') $$,
  'two prefixes can trade places'
);

select public.start_draft(tests.id('draft', 'settings'), tests.id('brand', 'a'), 'brand_settings', tests.id('key', 'one'), '{"name":"x"}', record_id => tests.id('brand', 'a'));
select lives_ok($$ select tests.save_brand('a', 'settings') $$, 'saving with a draft works');
select is_empty(
  $$ select * from public.list_drafts(tests.id('brand', 'a')) $$, 'the draft is gone once its form is saved'
);

select public.start_draft(tests.id('draft', 'store'), tests.id('brand', 'a'), 'location', tests.id('key', 'one'), '{"name":"x"}');
select tests.sign_in_as('owner');
select from public.open_draft(tests.id('brand', 'a'), 'location', tests.id('key', 'owner'), draft_id => tests.id('draft', 'store'), mode => 'take_over');
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.save_location(tests.id('location', 'new'), tests.id('brand', 'a'), 'New', 'store', null, tests.id('draft', 'store'), tests.id('key', 'one')) $$,
  'DR001', null, 'someone who was taken over cannot save'
);
select is_empty($$ select id from public.locations where name = 'New' $$, 'and nothing of it is kept');

select lives_ok(
  $$ select public.save_location(tests.id('location', 'new'), tests.id('brand', 'a'), 'New', 'store', ' Blok A ') $$,
  'an admin adds a location'
);
select lives_ok(
  $$ select public.save_location(tests.id('location', 'new'), tests.id('brand', 'a'), 'Newer', 'fabric_warehouse', null) $$,
  'saving it again changes the same location'
);
select results_eq(
  $$ select name, kind::text, address from public.locations where id = tests.id('location', 'new') $$,
  $$ values ('Newer', 'fabric_warehouse', null::text) $$, 'the location holds the latest values'
);
select throws_ok(
  $$ select public.save_location(gen_random_uuid(), tests.id('brand', 'a'), 'newer', 'store', null) $$,
  '23505', null, 'two locations in use cannot share a name'
);
select public.set_location_archived(tests.id('location', 'new'), true);
select isnt((select archived_at from public.locations where id = tests.id('location', 'new')), null, 'a location can be archived');
select public.set_location_archived(tests.id('location', 'new'), false);
select is((select archived_at from public.locations where id = tests.id('location', 'new')), null, 'and restored');

select public.save_size(tests.id('size', 'xl'), tests.id('brand', 'a'), 'XL');
select is((select sort_order from public.sizes where name = 'XL'), 2, 'a new size goes last');
select public.order_sizes(tests.id('brand', 'a'), array[tests.id('size', 'xl'), tests.id('size', 'a')]);
select results_eq(
  'select name from public.sizes order by sort_order', $$ values ('XL'), ('Size a') $$, 'sizes can be put in another order'
);

select tests.sign_in_as('cashier_a');
select public.save_profile(' Rina ', '0812 3456 7890', '1998-04-02');
select results_eq(
  'select full_name, phone, birth_date from public.staff',
  $$ values ('Rina', '0812 3456 7890', '1998-04-02'::date) $$, 'staff save their own profile'
);
select tests.sign_in_as('pending');
select throws_ok($$ select public.save_profile('Pending', null, null) $$, '42501', null, 'waiting staff cannot save a profile');

select * from finish();
rollback;
