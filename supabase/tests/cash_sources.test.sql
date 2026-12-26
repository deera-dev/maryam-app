begin;
\ir fixtures/two_brands.psql
select plan(9);

insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('cash', 'a'), tests.id('brand', 'a'), 'Bank', 'bank_account'),
  (tests.id('cash', 'b'), tests.id('brand', 'b'), 'Bank', 'bank_account');
insert into public.staff_salaries (id, brand_id, staff_id)
select tests.id('salary', brand), tests.id('brand', brand), tests.id('staff', 'admin_' || brand)
from (values ('a'), ('b')) as given (brand);
insert into public.cash_advance_movements (id, brand_id, staff_salary_id, kind, amount, occurred_on, document_number, cash_account_id)
select
  tests.id('advance', brand), tests.id('brand', brand), tests.id('salary', brand), 'advance', 500, '2026-11-20', 'KB-1',
  tests.id('cash', brand)
from (values ('a'), ('b')) as given (brand);
select private.move_cash(
  tests.id('brand', brand), tests.id('cash', brand), -500, '2026-11-20', 'KB-1', 'staff_cash_advance', tests.id('advance', brand)
)
from (values ('a'), ('b')) as given (brand);

create function tests.rows_of(brand text) returns text[] language sql
as $$
  select array(select concat_ws(' ', amount, description) from public.list_cash_movements(tests.id('brand', brand)))
$$;
create function tests.spent(brand text) returns bigint language sql
as $$
  select coalesce(sum(money_out), 0)::bigint
  from public.get_cash_by_category(tests.id('brand', brand), '2026-11-01', '2026-11-30')
$$;
create function tests.balance(brand text) returns bigint language sql
as $$ select closing from public.get_cash_balances(tests.id('brand', brand), '2026-11-01', '2026-11-30') $$;
create function tests.opens(form text) returns boolean language sql security definer
as $$ select private.can_open_draft(tests.id('brand', 'b'), form, null) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('finance_a_b');
select is(tests.rows_of('a'), '{"-500 admin_a"}', 'who may see salaries sees who got the money');
select is(tests.spent('a'), -500::bigint, 'and the category');
select is(tests.rows_of('b'), '{}', 'finance without that permission sees no such row');
select is(tests.spent('b'), 0::bigint, 'nor its category');
select is(tests.balance('b'), -500::bigint, 'but the balance stays right');
select is(tests.opens('cash_entry'), true, 'finance opens drafts of money');
select is(tests.opens('salary_adjustment'), false, 'but not of salaries without the permission');

select tests.sign_in_as('admin_b');
select is(tests.opens('cash_entry'), false, 'an admin opens no drafts of money');

select tests.sign_in_as('owner');
select is(tests.rows_of('b'), '{"-500 admin_b"}', 'an owner sees all of it');

select * from finish();
rollback;
