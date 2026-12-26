do $$
declare
  waiting_work text := pg_get_functiondef('public.my_waiting_work(uuid)'::regprocedure);
  kinds text := pg_get_functiondef('private.searchable_kinds(uuid)'::regprocedure);
begin
  if position('reseller' in kinds) = 0 then
    execute regexp_replace(
      kinds,
      '\)\s*\$function\$\s*$',
      $kinds$  union all
    select unnest('{sales_order,reseller}'::public.search_kind[])
    where searchable_kinds.brand_id in (select private.brand_ids_with_role('{distribution,finance}'))
  )
$function$
$kinds$
    );
  end if;

  if position('unsent_order' in waiting_work) = 0 then
    execute regexp_replace(
      waiting_work,
      '\s*\$function\$\s*$',
      $waiting$
  union all
  select 'unsent_order'::public.waiting_kind, count(*)::integer
  from public.sales_orders as orders
  where orders.brand_id = my_waiting_work.brand_id
    and orders.sent_at is null
    and orders.voided_at is null
    and my_waiting_work.brand_id in (select private.brand_ids_with_role('{distribution}'))
  having count(*) > 0
$function$
$waiting$
    );
  end if;
end
$$;
