begin;
\ir fixtures/two_brands.psql
select plan(15);

insert into public.locations (id, brand_id, name, kind, address, created_at, archived_at) values
  (tests.id('location', 'fabric'), tests.id('brand', 'a'), 'Fabric room', 'fabric_warehouse', 'Jalan 50%', now() + interval '1 hour', null),
  (tests.id('location', 'closed'), tests.id('brand', 'a'), 'Closed store', 'store', null, now() + interval '2 hours', now());
insert into public.sizes (id, brand_id, name, sort_order, archived_at) values
  (tests.id('size', 'b2'), tests.id('brand', 'a'), 'Big', 2, null),
  (tests.id('size', 'old'), tests.id('brand', 'a'), 'Old', 3, now());

create function tests.names(only_kinds public.location_kind[] default '{}', only_statuses public.master_status[] default '{}', search text default '', sort public.location_sort default 'name')
returns text[] language sql
as $$ select array(select name from public.list_locations(tests.id('brand', 'a'), search, only_kinds, only_statuses, sort)) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select is(tests.names(), '{Fabric room,Store a}', 'archived locations stay out unless asked for');
select is(tests.names(only_statuses => '{archived}'), '{Closed store}', 'archived locations can be asked for');
select is(tests.names(only_statuses => '{in_use,archived}'), '{Closed store,Fabric room,Store a}', 'or shown with the others');
select is(tests.names(only_kinds => '{store}'), '{Store a}', 'locations can be narrowed to a kind');
select is(tests.names(search => 'FABRIC'), '{Fabric room}', 'searching ignores capitals');
select is(tests.names(search => '50%'), '{Fabric room}', 'searching also looks at the address, sign by sign');
select is(tests.names(search => '%'), '{Fabric room}', 'a percent sign is not a wildcard');
select is(tests.names(sort => 'newest'), '{Fabric room,Store a}', 'the newest can come first');
select is(tests.names(sort => 'oldest'), '{Store a,Fabric room}', 'or the oldest');
select results_eq(
  $$ select name from public.list_locations(tests.id('brand', 'a'), after_id => tests.id('location', 'fabric'), page_size => 1) $$,
  $$ values ('Store a') $$, 'the next page goes on after the last row'
);
select is_empty($$ select * from public.list_locations(tests.id('brand', 'b')) $$, 'locations of another brand stay hidden');

select results_eq(
  $$ select name from public.list_sizes(tests.id('brand', 'a')) $$, $$ values ('Size a'), ('Big') $$, 'sizes come in their own order'
);
select results_eq(
  $$ select name from public.list_sizes(tests.id('brand', 'a'), sort => 'name', only_statuses => '{in_use,archived}') $$,
  $$ values ('Big'), ('Old'), ('Size a') $$, 'or by name, archived ones too'
);
select is_empty($$ select * from public.list_sizes(tests.id('brand', 'b')) $$, 'sizes of another brand stay hidden');

update public.brand_settings set address = 'Blok A' where brand_id = tests.id('brand', 'a');
select results_eq(
  $$ select source_table, after_data ->> 'address' from public.list_record_history('brands', tests.id('brand', 'a')) limit 1 $$,
  $$ values ('brand_settings', 'Blok A') $$, 'changed settings show up in the history of the brand'
);

select * from finish();
rollback;
