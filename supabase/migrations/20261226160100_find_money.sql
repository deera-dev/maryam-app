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
        entries.brand_id, 'cash_entry'::public.search_kind, entries.id, entries.document_number,
        coalesce(categories.name, concat_ws(' · ', from_accounts.name, to_accounts.name)), entries.note,
        from_accounts.name, entries.occurred_on,
        (case when entries.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.cash_entries as entries
      join public.cash_accounts as from_accounts on from_accounts.id = entries.cash_account_id
      left join public.cash_accounts as to_accounts on to_accounts.id = entries.to_account_id
      left join public.cash_categories as categories on categories.id = entries.cash_category_id
      union all
      select
        payments.brand_id, 'payable_payment'::public.search_kind, payments.id, payments.document_number, suppliers.name,
        payments.note,
        (
          select string_agg(debts.document_number, ' ')
          from public.payable_payment_items as items
          join public.payables as debts on debts.id = items.payable_id
          where items.payable_payment_id = payments.id
        ),
        payments.paid_on,
        (case when payments.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.payable_payments as payments
      join public.suppliers on suppliers.id = payments.supplier_id
      union all
      select
        categories.brand_id, 'cash_category'::public.search_kind, categories.id, null, categories.name, null, null, null,
        (case when categories.archived_at is null then 'in_use' else 'archived' end)::public.search_state
      from public.cash_categories as categories
    $records$;

  execute regexp_replace(
    kinds,
    '\)\s*\$function\$\s*$',
    $kinds$  union all
    select unnest('{cash_entry,payable_payment,cash_category}'::public.search_kind[])
    where searchable_kinds.brand_id in (select private.money_brand_ids())
  )
$function$
$kinds$
  );

  execute regexp_replace(
    waiting_work,
    '\s*\$function\$\s*$',
    $waiting$
  union all
  select 'due_payable'::public.waiting_kind, count(*)::integer
  from private.payable_balances as debts
  where debts.brand_id = my_waiting_work.brand_id
    and private.has_payable_status(debts, '{due_soon}')
  having count(*) > 0
$function$
$waiting$
  );
end
$$;
