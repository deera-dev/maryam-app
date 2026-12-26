do $$
declare
  names text := rtrim(pg_get_viewdef('private.record_names'::regclass), ';');
  records text := rtrim(pg_get_viewdef('private.searchable_records'::regclass), ';');
  kinds text := pg_get_functiondef('private.searchable_kinds(uuid)'::regprocedure);
begin
  execute 'create or replace view private.record_names as ' || names || $names$
    union all
    select customers.id, customers.name from public.customers
  $names$;

  execute 'create or replace view private.searchable_records as ' || records || $records$
    union all
    select
      people.brand_id, 'customer'::public.search_kind, people.id, null, people.name, null, null, null,
      (case when people.archived_at is null then 'in_use' else 'archived' end)::public.search_state
    from private.customer_people as people
    where cardinality(people.regions) = 0
  $records$;

  execute regexp_replace(kinds, '\)\s*\$function\$\s*$', $kinds$  union all
    select unnest('{customer}'::public.search_kind[])
    where searchable_kinds.brand_id in (select private.brand_ids_with_role('{distribution,finance}'))
  )
$function$
$kinds$);
end
$$;
