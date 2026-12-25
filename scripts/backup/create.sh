#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

target=${1:?Usage: create.sh <file.tar.gpg>}
: "${BACKUP_DATABASE_URL:?}" "${BACKUP_PASSPHRASE:?}"

address=$(reader_address)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/content/migrations"

DATABASE_URL=$address run_psql "$work" dump.psql
[ -e "$work/dumped" ] || { echo "The data could not be read completely." >&2; exit 1; }
[ -s "$work/content/versions.txt" ] || { echo "The database has no migrations." >&2; exit 1; }

while read -r version; do
  cp "$root/supabase/migrations/${version}_"*.sql "$work/content/migrations/" 2> /dev/null ||
    { echo "The database has migration $version, but the code does not. Finish installing it, then run again." >&2; exit 1; }
done < "$work/content/versions.txt"

tar -C "$work/content" -c . | crypt --symmetric --cipher-algo AES256 --output "$target"
echo "Backup written."
