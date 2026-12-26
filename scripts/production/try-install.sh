#!/usr/bin/env bash
source "$(dirname "$0")/../backup/tools.sh"
source "$root/scripts/production/project.sh"
cd "$root"

export BACKUP_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
export PRODUCTION_DATABASE_URL=$BACKUP_DATABASE_URL
folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT
export GITHUB_STEP_SUMMARY=$folder/summary GITHUB_OUTPUT=$folder/output

fail() { echo "$1" >&2; exit 1; }
installed() { docker exec supabase_db_maryam-app psql -U postgres -XqAtc 'select count(*) from supabase_migrations.schema_migrations'; }
plan() {
  rm -f "$GITHUB_OUTPUT" "$GITHUB_STEP_SUMMARY"
  BACKUP_PROJECT_URL=https://$1.supabase.co scripts/production/plan.sh
  PENDING=$(sed -n 's/^pending=//p' "$GITHUB_OUTPUT")
  PLANNED_AT=$(sed -n 's/^planned_at=//p' "$GITHUB_OUTPUT")
  export PENDING PLANNED_AT
}
refuses() {
  local before
  before=$(installed)
  if scripts/production/install.sh > "$folder/answer" 2>&1; then fail "This should be refused: $1"; fi
  [ "$(installed)" = "$before" ] || fail "A refused installation still changed the database: $1"
  echo "Refused: $1."
}

mapfile -t versions < <(find supabase/migrations -name '*.sql' -printf '%f\n' | cut -d_ -f1 | sort)
pnpm -s supabase db reset --no-seed --version "${versions[-3]}" > /dev/null 2>&1 < /dev/null

plan another-project
refuses "a first installation while production already has migrations"

plan "$production_project"
[ "$PENDING" = "${versions[-2]} ${versions[-1]}" ] || fail "The plan lists other migrations: $PENDING"
[ "$(grep -c '^- ' "$GITHUB_STEP_SUMMARY")" = 2 ] || fail "The page for the approval does not list both migrations."

approved=$PENDING
PENDING=${versions[-1]}
refuses "a list that differs from what is waiting"
PENDING=$approved
planned_at=$PLANNED_AT
PLANNED_AT=$((planned_at - 4 * 3600))
refuses "an approval long after the backup"
PLANNED_AT=$planned_at

scripts/production/install.sh > /dev/null 2>&1
[ "$(installed)" = "${#versions[@]}" ] || fail "Not every migration was installed."
plan "$production_project"
[ -z "$PENDING" ] || fail "The plan still lists migrations: $PENDING"
scripts/production/install.sh > /dev/null 2>&1
echo "The installation of production works."
