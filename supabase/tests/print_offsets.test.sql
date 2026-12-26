begin;
\ir fixtures/two_brands.psql
select plan(9);

insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'sewing');

create function tests.shift(paper public.printed_paper, top_mm numeric, left_mm numeric, brand text default 'a')
returns void language sql
as $$ select public.save_print_offset(tests.id('brand', brand), paper, top_mm, left_mm) $$;
create function tests.shown() returns setof text language sql
as $$ select concat_ws(' ', paper, top_mm, left_mm) from public.print_offsets order by paper $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select lives_ok($$ select tests.shift('sewing_card', -2, 0.5) $$, 'sewing staff shift the cards');
select tests.shift('production_receipt', 1.5, 0);
select tests.shift('sewing_card', -2.5, 0.5);
select results_eq(
  $$ select tests.shown() $$,
  $$ values ('sewing_card -2.5 0.5'), ('production_receipt 1.5 0.0') $$, 'each paper keeps its latest shift'
);
select throws_ok(
  $$ select tests.shift('sewing_card', 20.1, 0) $$, '23514', null, 'a shift stays within two centimetres'
);
select throws_ok(
  $$ select tests.shift('sewing_card', 1, 0, 'b') $$, '42501', null, 'another brand is out of reach'
);
select tests.sign_in_as('admin_b');
select is_empty($$ select tests.shown() $$, 'another brand does not see them');
select throws_ok(
  $$ select tests.shift('sewing_card', 1, 0) $$, '42501', null, 'an admin of another brand cannot change them'
);
select tests.sign_in_as('admin_a');
select lives_ok($$ select tests.shift('sewing_card', 0, 0) $$, 'an admin changes them too');

reset role;
select is(
  (select count(*) from public.audit_log where table_name = 'print_offsets')::integer, 4, 'every change is recorded'
);
update public.staff_brand_roles set role = 'finance' where staff_id = tests.id('staff', 'no_role');
select tests.sign_in_as('no_role');
select throws_ok(
  $$ select tests.shift('sewing_card', 3, 0) $$, '42501', null, 'finance staff cannot change them'
);

select * from finish();
rollback;
