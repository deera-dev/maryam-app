begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

select is_empty(
  $$ select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity $$,
  'every table has row level security'
);

select is_empty(
  $$ select table_name, privilege_type from information_schema.role_table_grants
     where table_schema = 'public' and grantee in ('anon', 'PUBLIC') $$,
  'visitors who are not signed in have no table privileges'
);

select is_empty(
  $$ select table_name, privilege_type from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'authenticated'
       and privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER') $$,
  'signed in staff only have data privileges'
);

select is_empty(
  $$ select t.table_name from information_schema.tables t
     where t.table_schema = 'public' and t.table_type = 'BASE TABLE'
       and t.table_name not in ('companies', 'company_owners', 'brands', 'staff', 'audit_log')
       and not exists (
         select 1 from information_schema.columns c
         where c.table_schema = 'public' and c.table_name = t.table_name
           and c.column_name = 'brand_id' and c.is_nullable = 'NO'
       ) $$,
  'every business table requires a brand'
);

select is_empty(
  $$ select c.table_name from information_schema.columns c
     join information_schema.tables t using (table_schema, table_name)
     where c.table_schema = 'public' and c.column_name = 'brand_id' and t.table_type = 'BASE TABLE'
       and not exists (
         select 1 from pg_index i
         join pg_attribute a on a.attrelid = i.indrelid and a.attnum = i.indkey[0]
         where i.indrelid = format('public.%I', c.table_name)::regclass and a.attname = 'brand_id'
       ) $$,
  'every business table has an index that starts with the brand'
);

select is_empty(
  $$ select oid::regprocedure from pg_proc
     where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
       and prosecdef and not coalesce(proconfig @> array['search_path=""'], false) $$,
  'every security definer function has a fixed search path'
);

select is_empty(
  $$ select oid::regprocedure from pg_proc
     where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
       and has_function_privilege('anon', oid, 'execute')
       and proname <> 'is_username_available' $$,
  'visitors who are not signed in can only check a username'
);

select is_empty(
  $$ select t.relname from pg_class t
     where t.relnamespace = 'public'::regnamespace and t.relkind = 'r'
       and t.relname not in ('audit_log', 'document_numbers')
       and not exists (
         select 1 from pg_trigger g
         where g.tgrelid = t.oid and g.tgfoid in ('private.write_audit_log'::regproc, 'private.write_draft_log'::regproc)
           and g.tgtype & 28 = 28 and g.tgenabled = 'O'
       ) $$,
  'every business table records its history'
);

select * from finish();
rollback;
