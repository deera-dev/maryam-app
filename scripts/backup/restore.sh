#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

backup=${1:?Usage: restore.sh <file.tar.gpg>}
: "${BACKUP_PASSPHRASE:?}" "${RESTORE_DATABASE_URL:?}"
export DATABASE_URL=$RESTORE_DATABASE_URL

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/content" "$work/project/supabase"

crypt --decrypt "$backup" | tar -C "$work/content" -x
run_psql "$work" refuse-used-database.psql

cp "$scripts/empty-database.jsonc" "$work/project/supabase/config.jsonc"
cp -r "$work/content/migrations" "$work/project/supabase/migrations"
if ! (cd "$root" && pnpm -s supabase db push --yes --remote="$DATABASE_URL" --workdir "$work/project") > "$work/push.txt" 2>&1 < /dev/null; then
  if [ -z "${CI:-}" ]; then cat "$work/push.txt" >&2; fi
  echo "The tables could not be built from the migrations." >&2
  exit 1
fi

run_psql "$work" load.psql > /dev/null
run_psql "$work" fingerprints.psql > "$work/restored-fingerprints.txt"

if ! different=$(diff "$work/content/fingerprints.txt" "$work/restored-fingerprints.txt"); then
  echo "Different after restoring:" >&2
  sed -n 's/^[<>] \([^|]*\)|.*/\1/p' <<< "$different" | sort -u >&2
  exit 1
fi
echo "Restored. All $(wc -l < "$work/restored-fingerprints.txt") tables have the same rows."
