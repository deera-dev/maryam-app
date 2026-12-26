begin;
\ir fixtures/two_brands.psql
select plan(39);

create function tests.address(name text) returns text language sql
as $$ select 'https://fcm.googleapis.com/fcm/send/' || name $$;
create function tests.keep(name text, endpoint text default null, brand text default 'a') returns void language sql
as $$
  select public.save_push_device(
    tests.id('brand', brand), coalesce(endpoint, tests.address(name)), rpad('B' || name, 87, 'x'), repeat('s', 22)
  )
$$;
create function tests.devices() returns text[] language sql security definer
as $$
  select array(
    select staff.username || ' ' || right(devices.endpoint, 1)
    from private.push_devices as devices join public.staff on staff.id = devices.staff_id order by 1
  )
$$;
create function tests.key() returns text language sql security definer
as $$ select decrypted_secret from vault.decrypted_secrets where name = 'push_request_key' $$;
create function tests.queue() returns jsonb language sql security definer
as $$ select public.begin_push(tests.key()) -> 'deliveries' $$;
create function tests.queued() returns text[] language sql security definer
as $$
  select array(
    select staff.username || ' ' || coalesce(notices.kind::text, 'hello')
    from private.push_deliveries as waiting
    join private.push_devices as devices on devices.id = waiting.push_device_id
    join public.staff on staff.id = devices.staff_id
    left join private.notifications as notices on notices.id = waiting.notification_id
    order by 1
  )
$$;
create function tests.forget_tries() returns void language sql security definer
as $$ update private.push_deliveries set tried_at = tried_at - interval '5 minutes' $$;
grant usage on schema tests to service_role;
grant execute on all functions in schema tests to authenticated, service_role;
delete from vault.secrets where name in ('push_public_key', 'push_private_key', 'project_url');
delete from private.push_devices;

select tests.sign_in_as('owner');
select is(public.get_push_key(), null, 'there is no key at first');
select lives_ok($$ select tests.keep('1') $$, 'a phone is kept');
select is(tests.devices(), '{"owner 1"}', 'for the one who is signed in');
select is(tests.queued(), '{"owner hello"}', 'and gets a first message to see that it works');
select tests.keep('1');
select public.try_push_device(tests.address('1'));
select is(tests.queued(), '{"owner hello"}', 'asking twice does not send it twice');
select is(public.keep_push_device(tests.address('1')), true, 'the phone is known');
select is(public.keep_push_device(tests.address('9')), false, 'another one is not');
select throws_ok($$ select tests.keep('x', 'https://example.test/push') $$, '23514', null, 'only the services of browsers are called');
select throws_ok($$ select tests.keep('x', 'https://fcm.googleapis.com.example.test/x') $$, '23514', null, 'also not one that looks like it');
select throws_ok($$ select tests.keep('x', 'http://fcm.googleapis.com/x') $$, '23514', null, 'nor without encryption');
select throws_ok($$ select tests.keep('x', null, 'c') $$, '42501', null, 'nor for a brand of someone else');
select tests.keep('m', 'https://web.push.apple.com/m');
select tests.keep('f', 'https://updates.push.services.mozilla.com/wpush/v2/f');
select tests.keep('w', 'https://wns2-sg2p.notify.windows.com/w/w');
select is(cardinality(tests.devices()), 4, 'iPhones, Firefox and Windows work too');

select tests.sign_in_as('cashier_a');
select public.remove_push_device(tests.address('1'));
select public.try_push_device(tests.address('1'));
select is(cardinality(tests.devices()), 4, 'nobody removes the phone of someone else');
select is(public.keep_push_device(tests.address('1')), false, 'someone else signs in on that phone');
select is('owner 1' = any (tests.devices()), false, 'so it no longer gets the messages of the first one');
select tests.keep('m', 'https://web.push.apple.com/m');
select is('cashier_a m' = any (tests.devices()), true, 'or they turn it on for themselves');
select public.remove_push_device('https://web.push.apple.com/m');
select is('cashier_a m' = any (tests.devices()), false, 'and off again');
select throws_ok('select * from private.push_devices', '42501', null, 'the table itself is closed');
select throws_ok($$ select public.begin_push('x') $$, '42501', null, 'staff cannot read the queue');
select tests.sign_in_as('closed_a');
select throws_ok($$ select public.keep_push_device('x') $$, '42501', null, 'a closed account keeps no phone');
select tests.sign_in_anonymously();
select throws_ok($$ select public.get_push_key() $$, '42501', null, 'a visitor gets nothing');

reset role;
select set_config('request.jwt.claims', '', true);
delete from private.push_devices;
delete from private.notifications;
select tests.sign_in_as('owner');
select tests.keep('1');
select tests.keep('2');
select tests.sign_in_as('admin_a');
select tests.keep('3');
reset role;
delete from private.push_deliveries;
insert into private.notifications (brand_id, staff_id, kind, source_id) values
  (tests.id('brand', 'a'), tests.id('staff', 'owner'), 'pay_adjustment_recorded', tests.id('pay', 'x'));
select is(tests.queued(), '{}', 'a bonus rings the bell only');
insert into private.notifications (brand_id, staff_id, kind, summary_day, summary_counts) values
  (tests.id('brand', 'a'), tests.id('staff', 'owner'), 'daily_summary', '2026-12-26', '{"sales": 4}'),
  (tests.id('brand', 'b'), tests.id('staff', 'owner'), 'daily_summary', '2026-12-26', '{"sales": 9}');
select is(
  tests.queued(), '{owner daily_summary,owner daily_summary}', 'a summary goes to every phone of its reader, for its own brand'
);

set local role service_role;
select throws_ok($$ select public.begin_push('wrong') $$, '42501', null, 'a wrong key is refused');
select throws_ok($$ select public.begin_push(null) $$, '42501', null, 'and so is no key');
select throws_ok($$ select public.finish_push('wrong', '{}', '{}') $$, '42501', null, 'also when finishing');
select throws_ok($$ select public.save_push_keys('wrong', 'a', 'b') $$, '42501', null, 'and when saving keys');
select is(public.begin_push(tests.key()) -> 'keys', 'null', 'the first round has no keys');
reset role;
select is(tests.queue(), '[]', 'what is being sent is not taken twice');
select is(
  public.save_push_keys(tests.key(), 'public one', 'private one'), '{"public": "public one", "private": "private one"}',
  'the first keys are kept'
);
select is(
  public.save_push_keys(tests.key(), 'public two', 'private two') ->> 'public', 'public one', 'and stay'
);
select is(tests.devices(), '{}', 'phones of older keys are gone');
select tests.sign_in_as('owner');
select is(public.get_push_key(), 'public one', 'the app gets only the public key');
select tests.keep('1');
select tests.keep('2');
reset role;
delete from private.push_deliveries;
insert into private.push_deliveries (push_device_id, notification_id)
select devices.id, notices.id from private.push_devices as devices
cross join private.notifications as notices
where notices.kind = 'daily_summary' and notices.brand_id = tests.id('brand', 'a');

create temporary table round as select * from jsonb_to_recordset(tests.queue())
  as deliveries (id uuid, endpoint text, public_key text, auth_secret text, kind text, summary_day date, summary_counts jsonb);
select results_eq(
  'select endpoint, kind, summary_day, summary_counts from round order by endpoint',
  $$ values
    (tests.address('1'), 'daily_summary', '2026-12-26'::date, '{"sales": 4}'::jsonb),
    (tests.address('2'), 'daily_summary', '2026-12-26'::date, '{"sales": 4}'::jsonb) $$,
  'every message comes with its address and its content'
);
select public.finish_push(
  tests.key(), array(select id from round where endpoint = tests.address('1')), array(select id from round where endpoint = tests.address('2'))
);
select is(tests.devices(), '{"owner 1"}', 'a phone that is gone is forgotten');
select is(tests.queued(), '{}', 'and what was sent leaves the queue');

select tests.sign_in_as('owner');
select public.try_push_device(tests.address('1'));
reset role;
select tests.queue(), tests.forget_tries() from generate_series(1, 5);
select is(tests.queue(), '[]', 'after five tries it stops');
delete from vault.secrets where name in ('push_public_key', 'push_private_key');
select lives_ok($$ select private.send_notifications() $$, 'the round of every five minutes runs');
select is(tests.queued(), '{}', 'and tidies what could not be sent');

select * from finish();
rollback;
