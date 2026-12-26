do $$
declare
  records text := rtrim(pg_get_viewdef('private.searchable_records'::regclass), ';');
  kinds text := pg_get_functiondef('private.searchable_kinds(uuid)'::regprocedure);
  waiting_work text := pg_get_functiondef('public.my_waiting_work(uuid)'::regprocedure);
begin
  if records not like '%finishing_batch%' then
    execute 'create or replace view private.searchable_records as ' || records || $records$
      union all
      select
        batches.brand_id, 'finishing_batch'::public.search_kind, batches.id, batches.document_number, locations.name,
        goods.codes, null, (batches.created_at at time zone 'Asia/Jakarta')::date,
        (case when batches.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.finishing_batches as batches
      join public.locations on locations.id = batches.location_id
      cross join lateral (
        select string_agg(distinct models.code, ' ') as codes
        from public.finishing_batch_items as lines
        join public.product_items as items on items.id = lines.product_item_id
        join public.product_models as models on models.id = items.product_model_id
        where lines.finishing_batch_id = batches.id
      ) as goods
      union all
      select
        tasks.brand_id, 'finishing_task'::public.search_kind, tasks.id, null, tasks.name, null, null, null,
        (case when tasks.archived_at is null then 'in_use' else 'archived' end)::public.search_state
      from public.finishing_tasks as tasks
    $records$;
  end if;

  if kinds not like '%finishing_batch%' then
    execute regexp_replace(kinds, '\)\s*\$function\$\s*$', $kinds$  union all
    select unnest('{finishing_batch}'::public.search_kind[])
    where searchable_kinds.brand_id in (
      select private.brand_ids_with_role('{distribution,cashier,finishing,finance}')
    )
    union all
    select unnest('{finishing_task}'::public.search_kind[])
    where searchable_kinds.brand_id in (select private.brand_ids_with_role('{}'))
  )
$function$
$kinds$);
  end if;

  if waiting_work not like '%finishing_waiting%' then
    execute regexp_replace(waiting_work, '\s*\$function\$\s*$', $waiting$
  union all
  select waiting.kind, waiting.amount from private.finishing_waiting(my_waiting_work.brand_id) as waiting
  where waiting.kind in ('finishing_goods', 'finishing_work')
$function$
$waiting$);
  end if;
end
$$;
