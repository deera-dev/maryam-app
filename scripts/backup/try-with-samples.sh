#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

export BACKUP_PASSPHRASE=${BACKUP_PASSPHRASE:-only-for-sample-data}
export BACKUP_DATABASE_URL=postgresql://backup_reader:only-for-sample-data@127.0.0.1:54322/postgres
folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT

docker exec -i supabase_db_maryam-app psql -U postgres -Xq -v ON_ERROR_STOP=1 <<'SQL'
alter role backup_reader login password 'only-for-sample-data';
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
  name || '@example.test', jsonb_build_object('username', name, 'brand_subdomain', 'contoh-satu')
from (select 'backup.' || left(gen_random_uuid()::text, 8) as name) as sample;
SQL

"$scripts/create.sh" "$folder/backup.tar.gpg"
"$scripts/check.sh" "$folder/backup.tar.gpg"

if docker exec supabase_db_maryam-app psql "${BACKUP_DATABASE_URL/54322/5432}" -Xqc 'delete from public.sizes' 2> /dev/null; then
  echo "The backup account can change data." >&2
  exit 1
fi
echo "The backup account can only read."
