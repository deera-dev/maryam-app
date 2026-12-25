#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

backup=${1:?Usage: check.sh <file.tar.gpg>}
database=$(mktemp -d)
stop() {
  (cd "$root" && pnpm -s supabase stop --no-backup --workdir "$database") > /dev/null 2>&1 || true
  rm -rf "$database"
}
trap stop EXIT

mkdir "$database/supabase"
cp "$scripts/empty-database.jsonc" "$database/supabase/config.jsonc"
(cd "$root" && pnpm -s supabase db start --workdir "$database") > /dev/null < /dev/null

RESTORE_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55322/postgres "$scripts/restore.sh" "$backup"
