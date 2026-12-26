begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

grant backup_reader to postgres with set true;
create temporary table tickets as select ''::text as ticket;
grant select, update on tickets to backup_reader, service_role;

set local role backup_reader;
update tickets set ticket = private.issue_photo_ticket();
select throws_ok('select private.sign_photo_ticket(1)', '42501', null, 'the backup account cannot sign a ticket of its own');
select throws_ok(
  $$ select decrypted_secret from vault.decrypted_secrets $$, '42501', null, 'the backup account cannot read secrets'
);

set local role service_role;
select ok(public.check_photo_ticket(ticket), 'a fresh ticket is accepted') from tickets;
select ok(
  not public.check_photo_ticket((split_part(ticket, '.', 1)::bigint + 60) || '.' || split_part(ticket, '.', 2)),
  'a ticket cannot be made to last longer'
) from tickets;
select ok(not public.check_photo_ticket('something else'), 'anything else is refused');

reset role;
select ok(
  not public.check_photo_ticket(ends.at || '.' || private.sign_photo_ticket(ends.at)),
  'an old ticket is refused'
) from (select extract(epoch from now() - interval '1 second')::bigint) as ends (at);

set local role authenticated;
select throws_ok('select private.issue_photo_ticket()', '42501', null, 'staff cannot make a ticket');
select throws_ok($$ select public.check_photo_ticket('x') $$, '42501', null, 'staff cannot check a ticket');

select * from finish();
rollback;
