begin;
\ir fixtures/two_brands.psql
select plan(14);

create function tests.summary() returns jsonb
language sql security definer
as $$
  select public.begin_daily_summary(decrypted_secret) from vault.decrypted_secrets where name = 'daily_summary_key'
$$;
delete from private.error_logs;
delete from public.problem_reports;

select is(tests.summary() -> 'errors', '[]', 'a quiet day has no errors');
select is(tests.summary() ->> 'new_reports', '0', 'a quiet day has no reports');

insert into private.error_logs (source, message, screen, occurrences) values
  ('app', 'Often', '/', 5), ('app', 'Once', '/', 1);
insert into public.problem_reports (brand_id, description, created_by)
values (tests.id('brand', 'a'), 'Text', tests.id('staff', 'cashier_a'));

select is(jsonb_path_query_array(tests.summary(), '$.errors[*].message'), '["Often", "Once"]', 'the most frequent error comes first');
select is(tests.summary() #>> '{errors,0,times}', '5', 'an error comes with its count');
select is(tests.summary() #>> '{errors,0,is_new}', 'true', 'an error is new the first time');
select is(tests.summary() ->> 'new_reports', '1', 'new reports are counted');

select public.finish_daily_summary((tests.summary() ->> 'until')::timestamptz);
select is(tests.summary() -> 'errors', '[]', 'an error that was sent is not sent again');
select is(tests.summary() ->> 'new_reports', '0', 'a report that was counted is not counted again');

update private.error_logs set occurrences = occurrences + 2 where message = 'Once';
select is(tests.summary() #>> '{errors,0,times}', '2', 'an error that comes back is sent with only the new count');
select is(tests.summary() #>> '{errors,0,is_new}', 'false', 'an error that comes back is not new');
update private.error_logs set last_seen_at = now() + interval '1 second' where message = 'Once';
select public.finish_daily_summary(now());
select is(jsonb_array_length(tests.summary() -> 'errors'), 1, 'an error that happens while sending waits for the next summary');

update private.error_logs set last_seen_at = now() - interval '91 days' where message = 'Often';
select private.request_daily_summary();
select is((select count(*) from private.error_logs), 1::bigint, 'errors that stayed away for ninety days are removed');

set local role service_role;
select throws_ok($$ select public.begin_daily_summary('wrong') $$, '42501', null, 'a wrong key is refused');
reset role;
select tests.sign_in_as('owner');
select throws_ok($$ select public.begin_daily_summary('wrong') $$, '42501', null, 'staff cannot ask for the summary');

select * from finish();
rollback;
