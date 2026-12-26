select 'Tabel tanpa pengaman baris' as yang_dicek, count(*) as jumlah, 0 as seharusnya
from pg_class
where relnamespace in ('public'::regnamespace, 'private'::regnamespace) and relkind = 'r' and not relrowsecurity
union all
select 'Tabel yang terbuka tanpa masuk', count(distinct table_name), 0
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'PUBLIC')
union all
select 'Fungsi yang terbuka tanpa masuk', count(*), 0
from pg_proc
where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and has_function_privilege('anon', oid, 'execute')
union all
select 'Brand dengan alamat maryam', count(*), 1 from public.brands where subdomain = 'maryam'
union all
select 'Jadwal harian', count(*), 3 from cron.job where active
union all
select 'Alamat proyek di Vault', count(*), 1 from vault.secrets where name = 'project_url'
union all
select 'Kunci notifikasi di Vault', count(*), 3 from vault.secrets where name like 'push_%_key'
union all
select 'Akun developer', count(*), 1 from public.company_developers
union all
select 'Tempat foto yang tertutup', count(*), 1 from storage.buckets where id = 'product-photos' and not public;
