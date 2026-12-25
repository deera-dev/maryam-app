set -euo pipefail
umask 077

scripts=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
root=$(cd "$scripts/../.." && pwd)
postgres_image=postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325

remove_details() {
  grep -E "FATAL|ERROR|error" "$1" | tail -1 | sed -E "s/\"[^\"]*\"/…/g; s/'[^']*'/…/g" |
    tr ' ' '\n' | grep -vE '[0-9@/]|.{21,}' | paste -sd ' ' - | cut -c 1-160
}

name_problem() {
  case "$(cat "$1")" in
    *"No such file or directory"* | *"invalid URI"* | *"invalid port"* | *"invalid integer"* | *"local user with ID"* | *"invalid percent"* | *"invalid sslmode"* | *"missing \"=\""*) echo "the address is not written correctly" ;;
    *"could not translate host name"*) echo "the host in the address does not exist, or the password holds a special character" ;;
    *"Network is unreachable"* | *"Connection refused"* | *"timeout"* | *"timed out"*) echo "the host does not answer" ;;
    *[Cc]"ircuit breaker"*) echo "too many failed tries, wait a few minutes" ;;
    *"enant or user not found"* | *"tenant/user"* | *"no tenant"*) echo "the user name or the host in the address is wrong" ;;
    *"password authentication failed"* | *"no password supplied"* | *"SASL"*) echo "the password is wrong" ;;
    *"not permitted to log in"*) echo "the user may not sign in" ;;
    *"permission denied"*) echo "the user may not read everything" ;;
    *"server version mismatch"*) echo "the tools are older than the database" ;;
    *) echo "unknown, the database says: $(remove_details "$1")" ;;
  esac
}

reader_address() {
  local host project password
  if [ -z "${BACKUP_DATABASE_PASSWORD:-}" ]; then echo "$BACKUP_DATABASE_URL"; return; fi
  host=$(grep -oE '[a-z0-9-]+\.pooler\.supabase\.com' <<< "$BACKUP_DATABASE_URL" | head -1) &&
    project=$(grep -oE '[a-z_]+\.[a-z]{20}:' <<< "$BACKUP_DATABASE_URL" | head -1 | cut -d. -f2 | tr -d :) &&
    [ -n "$project" ] || { echo "BACKUP_DATABASE_URL is not the Session pooler address." >&2; return 1; }
  password=$(tr -d '[:space:]' <<< "$BACKUP_DATABASE_PASSWORD" | jq -rR @uri)
  echo "postgresql://backup_reader.$project:$password@$host:5432/postgres?sslmode=require"
}

run_psql() {
  local work=$1 script=$2
  local problems=$work/problems.txt
  if docker run --rm --network host --user "$(id -u):$(id -g)" -e DATABASE_URL \
    -v "$scripts:/scripts:ro" -v "$work:/work" "$postgres_image" \
    sh -c 'psql "$DATABASE_URL" -XqAt -v ON_ERROR_STOP=1 -f "$0"' "/scripts/$script" 2> "$problems"; then
    return
  fi
  if [ -z "${CI:-}" ]; then cat "$problems" >&2; fi
  echo "$script failed. Reason: $(name_problem "$problems")." >&2
  return 1
}

crypt() {
  gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 3 "$@" 3<<< "$BACKUP_PASSPHRASE"
}
