do $$
begin
  if not exists (select from pg_roles where rolname = 'backup_reader') then
    create role backup_reader nologin bypassrls connection limit 5;
  end if;
end
$$;

grant pg_read_all_data to backup_reader;
