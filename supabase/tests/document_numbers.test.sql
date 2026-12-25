begin;
\ir fixtures/two_brands.psql
select plan(13);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'delivery_note', 'SJ'),
  (tests.id('brand', 'a'), 'receipt', 'ST'),
  (tests.id('brand', 'b'), 'delivery_note', 'SJB');

create temporary table period as select to_char(now() at time zone 'Asia/Jakarta', 'YYMM') as code;

select is(private.next_document_number(tests.id('brand', 'a'), 'delivery_note'), 'SJ-' || code || '-0001', 'the first number of a month') from period;
select is(private.next_document_number(tests.id('brand', 'a'), 'delivery_note'), 'SJ-' || code || '-0002', 'numbers follow each other') from period;
select is(private.next_document_number(tests.id('brand', 'a'), 'receipt'), 'ST-' || code || '-0001', 'each document type counts on its own') from period;
select is(private.next_document_number(tests.id('brand', 'b'), 'delivery_note'), 'SJB-' || code || '-0001', 'each brand counts on its own') from period;

update public.document_numbers set last_number = 9999 where brand_id = tests.id('brand', 'b');
select is(private.next_document_number(tests.id('brand', 'b'), 'delivery_note'), 'SJB-' || code || '-10000', 'numbers continue past four digits') from period;

update public.document_prefixes set prefix = 'DN' where prefix = 'SJ';
update public.document_prefixes set prefix = 'SJ' where prefix = 'ST';
select is(private.next_document_number(tests.id('brand', 'a'), 'receipt'), 'SJ-' || code || '-0003', 'a prefix that moves to another type never repeats a number') from period;
update public.document_prefixes set prefix = 'ST' where prefix = 'SJ' and brand_id = tests.id('brand', 'a');

select throws_ok(
  $$ select private.next_document_number(tests.id('brand', 'c'), 'delivery_note') $$,
  'P0002', null, 'a brand without a prefix gets no number'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select private.next_document_number(tests.id('brand', 'a'), 'delivery_note') $$,
  '42501', null, 'staff cannot take a number by hand'
);
select throws_ok('select * from public.document_numbers', '42501', null, 'staff cannot open the counter');
select results_eq(
  $$ update public.document_prefixes set prefix = 'KRM' where document_type = 'delivery_note' returning prefix $$,
  $$ values ('KRM') $$,
  'an admin only changes prefixes of their own brand'
);
select throws_ok(
  $$ update public.document_prefixes set prefix = 'ST' where document_type = 'delivery_note' $$,
  '23505', null, 'two document types cannot share a prefix'
);
select throws_ok(
  $$ update public.document_prefixes set prefix = 's-j' $$, '23514', null, 'a prefix is two to five capital letters'
);

select tests.sign_in_as('cashier_a');
select is_empty(
  $$ update public.document_prefixes set prefix = 'XX' returning prefix $$, 'a cashier cannot change a prefix'
);

select * from finish();
rollback;
