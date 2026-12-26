do $$
declare
  waiting_work text := pg_get_functiondef('public.my_waiting_work(uuid)'::regprocedure);
  kinds text := pg_get_functiondef('private.searchable_kinds(uuid)'::regprocedure);
begin
  execute 'create or replace view private.searchable_records as '
    || rtrim(pg_get_viewdef('private.searchable_records'::regclass), ';')
    || $records$
      union all
      select
        salaries.brand_id, 'staff_salary'::public.search_kind, salaries.staff_id, null,
        private.staff_name(salaries.staff_id), null, staff.username, null,
        (case when staff.status = 'closed' then 'closed' else 'in_use' end)::public.search_state
      from public.staff_salaries as salaries
      join public.staff on staff.id = salaries.staff_id
      union all
      select
        slips.brand_id, 'salary_payment'::public.search_kind, slips.id, slips.document_number,
        private.staff_name(salaries.staff_id), null, null, slips.paid_on,
        (case when slips.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.salary_payments as slips
      join public.staff_salaries as salaries on salaries.id = slips.staff_salary_id
    $records$;

  execute regexp_replace(
    kinds,
    '\)\s*\$function\$\s*$',
    $kinds$  union all
    select unnest('{staff_salary,salary_payment}'::public.search_kind[])
    where searchable_kinds.brand_id in (select private.salary_brand_ids())
  )
$function$
$kinds$
  );

  execute regexp_replace(
    waiting_work,
    '\s*\$function\$\s*$',
    $waiting$
  union all
  select 'unpaid_salary'::public.waiting_kind, late.amount
  from (
    select private.count_late_salaries(
      my_waiting_work.brand_id,
      private.last_salary_month(my_waiting_work.brand_id, (now() at time zone 'Asia/Jakarta')::date - 1)
    ) as amount
    where my_waiting_work.brand_id in (select private.salary_brand_ids())
  ) as late
  where late.amount > 0
$function$
$waiting$
  );
end
$$;
