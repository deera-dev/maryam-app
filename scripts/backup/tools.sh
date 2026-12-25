set -euo pipefail
umask 077

scripts=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
root=$(cd "$scripts/../.." && pwd)
postgres_image=postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325

run_psql() {
  local work=$1 script=$2
  local problems=$work/problems.txt
  if docker run --rm --network host --user "$(id -u):$(id -g)" -e DATABASE_URL \
    -v "$scripts:/scripts:ro" -v "$work:/work" "$postgres_image" \
    sh -c 'psql "$DATABASE_URL" -XqAt -v ON_ERROR_STOP=1 -f "$0"' "/scripts/$script" 2> "$problems"; then
    return
  fi
  if [ -z "${CI:-}" ]; then cat "$problems" >&2; fi
  echo "$script failed. Run it outside CI to see why." >&2
  return 1
}

crypt() {
  gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 3 "$@" 3<<< "$BACKUP_PASSPHRASE"
}
