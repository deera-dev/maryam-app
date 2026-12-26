#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

export BACKUP_PASSPHRASE=${BACKUP_PASSPHRASE:-only-for-sample-data}
export BACKUP_DATABASE_URL=postgresql://backup_reader:only-for-sample-data@127.0.0.1:54322/postgres
export BACKUP_PROJECT_URL=http://127.0.0.1:54321
work=$(mktemp -d)
other=$work/other
stop() {
  (cd "$root" && pnpm -s supabase stop --no-backup --workdir "$other") > /dev/null 2>&1 || true
  rm -rf "$work"
}
trap stop EXIT

mkdir -p "$other/supabase"
jq '.api.port = 55321 | .db.seed.enabled = false' "$scripts/empty-database.jsonc" > "$other/supabase/config.jsonc"
(cd "$root" && pnpm -s supabase start --workdir "$other" \
  --exclude studio,mailpit,realtime,imgproxy,logflare,vector,supavisor,postgres-meta,edge-runtime,postgrest) > /dev/null < /dev/null
read_status() { (cd "$root" && pnpm -s supabase status --output json --workdir "$1") 2> /dev/null; }
read_status "$other" > "$work/other.json"
value() { jq -er ".$1" "$work/other.json"; }
RESTORE_PROJECT_URL=$(value API_URL)
RESTORE_SECRET_KEY=$(value SECRET_KEY)
AWS_ENDPOINT_URL=$(value STORAGE_S3_URL)
AWS_ACCESS_KEY_ID=$(value S3_PROTOCOL_ACCESS_KEY_ID)
AWS_SECRET_ACCESS_KEY=$(value S3_PROTOCOL_ACCESS_KEY_SECRET)
AWS_DEFAULT_REGION=$(value S3_PROTOCOL_REGION)
BACKUP_BUCKET=backup
export RESTORE_PROJECT_URL RESTORE_SECRET_KEY AWS_ENDPOINT_URL AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_DEFAULT_REGION BACKUP_BUCKET

own_key=$(read_status "$root" | jq -er .SECRET_KEY)
send() { curl --silent --show-error --fail --output /dev/null "$@"; }
for bucket in backup product-photos; do
  send "$RESTORE_PROJECT_URL/storage/v1/bucket" --header "apikey: $RESTORE_SECRET_KEY" \
    --header "content-type: application/json" --data "{\"id\":\"$bucket\",\"name\":\"$bucket\"}"
done

docker exec -i supabase_db_maryam-app psql -U postgres -Xq -c "alter role backup_reader login password 'only-for-sample-data'"
folder=$(cat /proc/sys/kernel/random/uuid)/$(cat /proc/sys/kernel/random/uuid)/$(cat /proc/sys/kernel/random/uuid)
for width in large small; do
  { printf '\xff\xd8\xff\xe0'; head -c 5000 /dev/urandom; } > "$work/$width.jpg"
  send "$BACKUP_PROJECT_URL/storage/v1/object/product-photos/$folder/$width.jpg" \
    --header "apikey: $own_key" --header "content-type: image/jpeg" --data-binary "@$work/$width.jpg"
done

"$scripts/store-photos.sh"
"$scripts/store-photos.sh"
if BACKUP_PASSPHRASE=another "$scripts/store-photos.sh" 2> /dev/null; then
  echo "A wrong passphrase went unnoticed." >&2
  exit 1
fi
"$scripts/restore-photos.sh"
"$scripts/restore-photos.sh"
for width in large small; do
  curl --silent --fail --header "apikey: $RESTORE_SECRET_KEY" --output "$work/restored.jpg" \
    "$RESTORE_PROJECT_URL/storage/v1/object/product-photos/$folder/$width.jpg"
  cmp "$work/$width.jpg" "$work/restored.jpg"
done
echo "The restored photos are the same."
