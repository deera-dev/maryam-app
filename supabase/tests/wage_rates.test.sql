begin;
\ir fixtures/two_brands.psql
select plan(24);

insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'sewing');

create function tests.day(days integer) returns date language sql
as $$ select (now() at time zone 'Asia/Jakarta')::date + days $$;
create function tests.rates(
  days integer, easy bigint, medium bigint, hard bigint, workshop uuid default null, brand text default 'a'
) returns void language sql
as $$ select public.save_wage_rates(tests.id('brand', brand), tests.day(days), easy, medium, hard, workshop) $$;
create function tests.shown(workshop uuid default null) returns setof text language sql
as $$
  select concat_ws(' ', effective_from - tests.day(0), easy, medium, hard, status)
  from public.list_wage_rates(tests.id('brand', 'a'), workshop)
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select lives_ok($$ select tests.rates(0, 1000, 2000, 3000) $$, 'an admin sets the wages');
select tests.rates(0, 1000, 2100, 3000);
select results_eq(
  $$ select tests.shown() $$, $$ values ('0 1000 2100 3000 current') $$, 'the same day can be corrected'
);
select tests.rates(7, 1500, 2500, 3500);
select results_eq(
  $$ select tests.shown() $$,
  $$ values ('7 1500 2500 3500 upcoming'), ('0 1000 2100 3000 current') $$, 'a later wage waits for its day'
);
select throws_ok($$ select tests.rates(-1, 1, 1, 1) $$, 'WG001', null, 'the past does not change');
select throws_ok($$ select tests.rates(1, 0, 1, 1) $$, '23514', null, 'a wage is more than nothing');
select throws_ok($$ select tests.rates(0, 1, 1, 1, brand => 'b') $$, '42501', null, 'another brand stays closed');

reset role;
select is(
  private.wage_rate_on(tests.id('brand', 'a'), null, 'medium', tests.day(3)), 2100::bigint, 'the wage of a day is the latest one before it'
);
select is(
  private.wage_rate_on(tests.id('brand', 'a'), null, 'medium', tests.day(7)), 2500::bigint, 'a new wage starts on its own day'
);
select is(
  private.wage_rate_on(tests.id('brand', 'a'), null, 'medium', tests.day(-30)), 2100::bigint, 'days before the first wage take the first one'
);
select is(private.wage_rate_on(tests.id('brand', 'b'), null, 'medium', tests.day(0)), null, 'without a wage there is none');

select tests.sign_in_as('admin_a');
select public.cancel_wage_rates(tests.id('brand', 'a'), tests.day(7));
select results_eq($$ select tests.shown() $$, $$ values ('0 1000 2100 3000 current') $$, 'a wage that waits can be cancelled');
select throws_ok(
  $$ select public.cancel_wage_rates(tests.id('brand', 'a'), tests.day(0)) $$, 'WG002', null, 'one in use cannot'
);

select lives_ok(
  $$ select public.save_sewing_workshop(tests.id('workshop', 'x'), tests.id('brand', 'a'), ' cmt 1 ', ' Jahit Contoh ', '', '') $$,
  'an admin adds a workshop'
);
select results_eq(
  $$ select code, name, phone from public.sewing_workshops $$, $$ values ('CMT 1', 'Jahit Contoh', null) $$, 'which is tidied up'
);
select tests.rates(0, 5000, 6000, 7000, tests.id('workshop', 'x'));
select results_eq(
  $$ select tests.shown(tests.id('workshop', 'x')) $$, $$ values ('0 5000 6000 7000 current') $$, 'a workshop has prices of its own'
);
select results_eq($$ select tests.shown() $$, $$ values ('0 1000 2100 3000 current') $$, 'apart from the wages of the tailors');
select results_eq(
  $$ select distinct source_table from public.list_record_history('sewing_workshops', tests.id('workshop', 'x')) order by 1 $$,
  $$ values ('sewing_workshops'), ('wage_rates') $$, 'and they are part of its history'
);
select public.set_sewing_workshop_archived(tests.id('workshop', 'x'), true);
select is_empty($$ select from public.list_sewing_workshops(tests.id('brand', 'a')) $$, 'an archived workshop leaves the list');
select isnt_empty(
  $$ select from public.list_sewing_workshops(tests.id('brand', 'a'), 'cmt', '{archived}') $$, 'unless it is asked for'
);

select tests.sign_in_as('no_role');
select isnt_empty($$ select tests.shown() $$, 'sewing staff see the wages');
select throws_ok($$ select tests.rates(0, 1, 1, 1) $$, '42501', null, 'but do not set them');
select throws_ok(
  $$ select public.save_sewing_workshop(tests.id('workshop', 'y'), tests.id('brand', 'a'), 'Y', 'Y', '', '') $$,
  '42501', null, 'nor add a workshop'
);
select tests.sign_in_as('cashier_a');
select is_empty($$ select tests.shown() $$, 'a cashier does not see the wages');
select is_empty($$ select from public.sewing_workshops $$, 'nor the workshops');

select * from finish();
rollback;
