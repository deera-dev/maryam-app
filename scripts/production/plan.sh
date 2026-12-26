#!/usr/bin/env bash
source "$(dirname "$0")/../backup/tools.sh"
source "$root/scripts/production/project.sh"
: "${BACKUP_DATABASE_URL:?}"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/content"

find "$root/supabase/migrations" -name '*.sql' -printf '%f\n' | cut -d_ -f1 | LC_ALL=C sort > "$work/in-code"
backed_up=false
if [ "$(project_url)" = "https://$production_project.supabase.co" ]; then
  backed_up=true
  DATABASE_URL=$(reader_address) run_psql "$work" dump-versions.psql
fi
touch "$work/content/versions.txt"

unknown=$(LC_ALL=C comm -13 "$work/in-code" "$work/content/versions.txt")
[ -z "$unknown" ] || { echo "Production has migrations that the code does not: $unknown" >&2; exit 1; }
LC_ALL=C comm -23 "$work/in-code" "$work/content/versions.txt" > "$work/pending"

{
  echo "## Yang akan dipasang ke production"
  if [ "$backed_up" = true ]; then
    echo "Cadangan production dibuat dulu di langkah berikutnya."
  else
    echo "**Pemasangan pertama.** Cadangan malam belum membaca production, jadi ini hanya jalan kalau production masih kosong."
  fi
  echo
  echo "Migrasi: $(wc -l < "$work/pending"). Edge Function: semuanya dipasang ulang."
  echo
  while read -r version; do
    echo "- $(basename "$root/supabase/migrations/${version}_"*.sql)"
  done < "$work/pending"
} >> "${GITHUB_STEP_SUMMARY:-/dev/stdout}"

{
  echo "backed_up=$backed_up"
  echo "pending=$(paste -sd ' ' "$work/pending")"
  echo "planned_at=$(date +%s)"
} >> "${GITHUB_OUTPUT:-/dev/stdout}"
