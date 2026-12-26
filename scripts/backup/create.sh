#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

target=${1:?Usage: create.sh <file.tar.gpg>}
: "${BACKUP_DATABASE_URL:?}" "${BACKUP_PASSPHRASE:?}"

address=$(reader_address)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/content/migrations"

read_database() {
  rm -f "$work/dumped"
  DATABASE_URL=$address run_psql "$work" dump.psql
  [ -e "$work/dumped" ] || { echo "The data could not be read completely." >&2; exit 1; }
}

read_database
if ! cmp --silent "$work/content/versions.txt" "$work/versions-after.txt"; then
  echo "A migration was installed while the data was read. Reading again."
  read_database
  cmp --silent "$work/content/versions.txt" "$work/versions-after.txt" ||
    { echo "Migrations are still being installed. Run again later." >&2; exit 1; }
fi
[ -s "$work/content/versions.txt" ] || { echo "The database has no migrations." >&2; exit 1; }

while read -r version; do
  cp "$root/supabase/migrations/${version}_"*.sql "$work/content/migrations/" 2> /dev/null ||
    { echo "The database has migration $version, but the code does not. Finish installing it, then run again." >&2; exit 1; }
done < "$work/content/versions.txt"

tar -C "$work/content" -c . | crypt --symmetric --cipher-algo AES256 --output "$target"
echo "Backup written."
