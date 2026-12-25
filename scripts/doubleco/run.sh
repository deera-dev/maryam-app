#!/usr/bin/env bash
source "$(dirname "$0")/../backup/tools.sh"

mode=${1:?Usage: run.sh <try|move> <brand subdomain>}
brand=${2:?Usage: run.sh <try|move> <brand subdomain>}
: "${DOUBLECO_DATABASE_URL:?}" "${MARYAM_DATABASE_URL:?}"

case "$mode" in
  try) is_real=false ;;
  move) is_real=true ;;
  *) echo "Choose try or move." >&2; exit 1 ;;
esac
[[ "$brand" =~ ^[a-z0-9-]{1,63}$ ]] || { echo "That is not a brand subdomain." >&2; exit 1; }
scripts=$(cd "$scripts/.." && pwd)

with_password() {
  local address=$1 password
  password=$(tr -d '[:space:]' <<< "${2:-}" | jq -rR @uri)
  echo "${address/\[YOUR-PASSWORD\]/$password}"
}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
echo "\\set brand '$brand'
\\set is_real $is_real
\\i /scripts/doubleco/move.psql" > "$work/start.psql"

DATABASE_URL=$(with_password "$DOUBLECO_DATABASE_URL" "${DOUBLECO_DATABASE_PASSWORD:-}")
export DATABASE_URL
run_psql "$work" doubleco/read.psql
[ -e "$work/read-completely" ] || { echo "Doubleco could not be read completely." >&2; exit 1; }
DATABASE_URL=$(with_password "$MARYAM_DATABASE_URL" "${MARYAM_DATABASE_PASSWORD:-}")
run_psql "$work" ../work/start.psql
[ -e "$work/finished" ] || exit 1
