do $$
begin
  execute 'create or replace view private.record_names as '
    || rtrim(pg_get_viewdef('private.record_names'::regclass), ';')
    || ' union all select id, name from public.finishing_tasks'
    || ' union all select id, document_number from public.finishing_batches';
end
$$;
