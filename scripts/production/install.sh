#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
source "$root/scripts/production/project.sh"
target=${PRODUCTION_DATABASE_URL:-$production_project}
hours_until_stale=3
cd "$root"
: "${PLANNED_AT:?}"
approved=${PENDING:-}

supabase() { pnpm -s supabase "$@" < /dev/null; }
list_pending() {
  supabase db push --remote="$target" --dry-run --skip-vault --output-format json |
    jq -er '[.migrations[] | .[0:14]] | join(" ")'
}

if [ $(($(date +%s) - PLANNED_AT)) -gt $((hours_until_stale * 3600)) ]; then
  echo "The backup is more than $hours_until_stale hours old. Start again." >&2
  exit 1
fi

waiting=$(list_pending)
if [ "$waiting" != "$approved" ]; then
  echo "Production is waiting for other migrations than the approved ones. Nothing was changed." >&2
  echo "Approved: ${approved:-none}" >&2
  echo "Waiting: ${waiting:-none}" >&2
  exit 1
fi

[ -z "$waiting" ] || supabase db push --remote="$target" --skip-vault --yes
left=$(list_pending)
[ -z "$left" ] || { echo "Not installed: $left" >&2; exit 1; }

if [ -z "${PRODUCTION_DATABASE_URL:-}" ]; then
  supabase functions deploy --remote="$target" --use-api --yes
fi
echo "Installed."
