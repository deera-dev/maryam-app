#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
project=kahfzaigzhzohoruhvvy
cd "$root"
: "${SUPABASE_ACCESS_TOKEN:?Fill in the access token of the production project}"

[ -z "$(git status --porcelain)" ] || { echo "There are changes that are not in the repo yet." >&2; exit 1; }
git fetch --quiet origin dev
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/dev)" ] || { echo "This is not the newest version of dev." >&2; exit 1; }

supabase() { pnpm -s supabase "$@" < /dev/null; }

case "${1:-}" in
  show)
    supabase db push --remote="$project" --dry-run
    ;;
  install)
    supabase db push --remote="$project" --yes
    supabase functions deploy --remote="$project" --use-api --yes
    ;;
  *)
    echo "Usage: install.sh show|install" >&2
    exit 2
    ;;
esac
