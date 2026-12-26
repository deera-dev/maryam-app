begin;
\ir fixtures/two_brands.psql
select plan(20);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'cash_advance', 'KB'),
  (tests.id('brand', 'a'), 'payment_slip', 'NT');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account');

create function tests.give(person text, variadic roles public.staff_role[]) returns void language sql
as $$ select public.set_staff_access(tests.id('staff', person), tests.id('brand', 'a'), roles) $$;
create function tests.roles(person text) returns text language sql security definer
as $$
  select string_agg(role::text, ',' order by role::text) from public.staff_brand_roles
  where staff_id = tests.id('staff', person) and brand_id = tests.id('brand', 'a')
$$;
create function tests.month() returns date language sql
as $$ select date_trunc('month', now() at time zone 'Asia/Jakarta')::date $$;
create function tests.today() returns date language sql
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;
create function tests.set_base(person text, amount bigint) returns void language sql
as $$
  select public.save_salary_components(
    tests.id('brand', 'a'), tests.id('staff', person), tests.month(),
    jsonb_build_array(jsonb_build_object('kind', 'base', 'label', null, 'amount', amount))
  )
$$;
create function tests.adjust(person text, amount bigint) returns void language sql
as $$
  select public.record_salary_adjustment(
    tests.id('brand', 'a'), tests.id('staff', person), 'addition', amount, 'Example', tests.today()
  )
$$;
create function tests.advance(person text, amount bigint) returns void language sql
as $$
  select public.record_staff_cash_advance(
    tests.id('brand', 'a'), tests.id('staff', person), 'advance', amount, tests.today(), tests.id('cash', 'bank')
  )
$$;
create function tests.pay(total bigint, variadic people text[]) returns integer language sql
as $$
  select public.pay_salaries(
    tests.id('brand', 'a'), tests.month(),
    (select jsonb_agg(jsonb_build_object('staff_id', tests.id('staff', person))) from unnest(people) as person),
    tests.id('cash', 'bank'), tests.today(), total
  )
$$;
create function tests.last_id(of_table regclass) returns uuid language plpgsql security definer
as $$
declare
  found_id uuid;
begin
  execute format('select id from %s order by created_at desc limit 1', of_table) into found_id;
  return found_id;
end
$$;
create function tests.late() returns integer language sql security definer
as $$ select private.count_late_salaries(tests.id('brand', 'a'), tests.month()) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select tests.give('cashier_a', 'cashier', 'finance') $$, 'SF004', null, 'an admin cannot give the finance role'
);
select throws_ok(
  $$ select tests.give('cashier_a', 'cashier', 'admin') $$, 'SF004', null, 'nor the admin role'
);
select throws_ok(
  $$ insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'finance') $$,
  '42501', null, 'not by writing the row either'
);
select tests.give('finance_a_b', 'finance', 'cashier');
select is(tests.roles('finance_a_b'), 'cashier,finance', 'an admin adds other work to finance staff');

select tests.sign_in_as('owner');
select tests.give('cashier_a', 'cashier', 'finance');
select is(tests.roles('cashier_a'), 'cashier,finance', 'an owner gives the finance role');
select tests.set_base('finance_a_b', 1000);
select tests.adjust('finance_a_b', 100);
select tests.advance('finance_a_b', 50);
select tests.set_base('admin_a', 2000);
select tests.set_base('owner', 3000);

select tests.sign_in_as('finance_a_b');
select is(tests.late(), 2, 'their own salary is not work that waits for them');
select throws_ok($$ select tests.set_base('finance_a_b', 9000) $$, 'SL006', null, 'finance cannot change their own salary');
select throws_ok($$ select tests.adjust('finance_a_b', 1) $$, 'SL006', null, 'nor give themselves a bonus');
select throws_ok(
  $$ select public.void_salary_adjustment(tests.last_id('public.salary_adjustments'), 'Example') $$,
  'SL006', null, 'nor take one back'
);
select throws_ok($$ select tests.advance('finance_a_b', 1) $$, 'SL006', null, 'nor lend themselves money');
select throws_ok(
  $$ select public.void_staff_cash_advance(tests.last_id('public.cash_advance_movements'), 'Example') $$,
  'SL006', null, 'nor void what they borrowed'
);
select throws_ok($$ select tests.pay(1100, 'finance_a_b') $$, 'SL006', null, 'nor pay themselves');
select throws_ok(
  $$ select tests.pay(3100, 'admin_a', 'finance_a_b') $$, 'SL006', null, 'not even together with someone else'
);
select is(tests.pay(2000, 'admin_a'), 1, 'they pay the others');
select tests.set_base('admin_a', 2500);
select pass('and change what the others earn');
select isnt_empty(
  $$ select * from public.get_staff_salary(tests.id('brand', 'a'), tests.id('staff', 'finance_a_b')) $$,
  'their own salary stays open to read'
);

select tests.sign_in_as('owner');
select is(tests.late(), 2, 'an owner still sees every salary that waits, their own included');
select is(tests.pay(4100, 'finance_a_b', 'owner'), 2, 'an owner pays finance staff and themselves');

select tests.sign_in_as('finance_a_b');
select throws_ok(
  $$ select public.void_salary_payment(
       (select salary_payment_id from public.list_salaries(tests.id('brand', 'a'), tests.month(), '', '{paid}')
        where staff_id = tests.id('staff', 'finance_a_b')), 'Example') $$,
  'SL006', null, 'finance cannot void their own slip'
);
select is(
  (select id from public.my_account()), tests.id('staff', 'finance_a_b'), 'an account knows who it belongs to'
);

select * from finish();
rollback;
