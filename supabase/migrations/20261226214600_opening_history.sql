do $$
declare
  target regprocedure := 'private.describe_save(uuid,uuid,timestamptz,uuid,integer,integer)'::regprocedure;
  definition text := pg_get_functiondef(target);
  detail_only text := 'where told.place = ''detail'' and told.action = ''update''';
begin
  if strpos(definition, detail_only) = 0 then
    raise exception '% no longer holds: %', target, detail_only;
  end if;
  execute replace(
    definition,
    detail_only,
    'where (
          told.place = ''detail'' and told.action = ''update''
          or told.table_name in (''purchases'', ''payables'') and told.action <> ''create''
        )'
  );
end
$$;
