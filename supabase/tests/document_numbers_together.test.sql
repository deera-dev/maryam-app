begin;
create extension if not exists pgtap with schema extensions;
create extension if not exists dblink with schema extensions;
select plan(4);

create temporary table brand as select id from public.brands order by subdomain limit 1;
create temporary table this_database as
select format('host=%s port=5432 dbname=postgres user=postgres password=postgres', host(inet_server_addr())) as address;
create function pg_temp.take_number() returns text
language sql
as $$ select format('select private.next_document_number(%L, %L)', id, 'delivery_note') from brand $$;

select extensions.dblink_connect('first', address) from this_database;
select extensions.dblink_connect('second', address) from this_database;
select extensions.dblink_exec('first', 'begin');
select extensions.dblink_exec('second', 'begin');

create temporary table taken as
select 'first' as person, number from extensions.dblink('first', pg_temp.take_number()) as result (number text);

select is(extensions.dblink_send_query('second', pg_temp.take_number()), 1, 'a second person asks for a number at the same time');
select pg_sleep(0.3);
select is(extensions.dblink_is_busy('second'), 1, 'the second person waits until the first one is saved');

select extensions.dblink_exec('first', 'commit');
insert into taken select 'second', number from extensions.dblink_get_result('second') as result (number text);
select is((select count(distinct number) from taken), 2::bigint, 'two people never get the same number');
select is(
  (select right(number, 4)::integer from taken where person = 'second'),
  (select right(number, 4)::integer + 1 from taken where person = 'first'),
  'the second number directly follows the first'
);

select extensions.dblink_disconnect('second');
select extensions.dblink_exec('first', format('delete from public.document_numbers where brand_id = %L', (select id from brand)));
select extensions.dblink_disconnect('first');

select * from finish();
rollback;
