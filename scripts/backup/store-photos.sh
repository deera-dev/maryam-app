#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

: "${BACKUP_DATABASE_URL:?}" "${BACKUP_PASSPHRASE:?}"
export BACKUP_PASSPHRASE
use_storage

address=$(reader_address)
project=$(project_url)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

list_missing() {
  list_stored_photos > "$work/stored.txt"
  LC_ALL=C join -t $'\t' -v 1 "$work/photos.txt" "$work/stored.txt" > "$work/missing.txt"
}

request_links() {
  jq -nR --arg bucket "$1" '{bucket: $bucket, names: [inputs]}' |
    curl --silent --show-error --fail --retry 3 --max-time 60 "$project/functions/v1/photo-links" \
      --header "content-type: application/json" --header "@$work/ticket-header.txt" --data @- |
    jq -r --arg bucket "$1" '.links[] | select(.path) | [$bucket + "/" + .name, .path] | @tsv' | LC_ALL=C sort
}

DATABASE_URL=$address run_psql "$work" photos.psql
echo "x-photo-ticket: $(cat "$work/ticket.txt")" > "$work/ticket-header.txt"
list_missing
cut -d / -f 1 "$work/missing.txt" | uniq > "$work/buckets.txt"

while read -r bucket; do
  cut -f 1 "$work/missing.txt" | sed -n "s|^$bucket/||p" | split -l 100 - "$work/batch-"
  for batch in "$work"/batch-*; do
    if ! request_links "$bucket" < "$batch" > "$work/links.txt" 2> "$work/problems.txt"; then
      echo "The project gave no links to its photos." >&2
      exit 1
    fi
    LC_ALL=C join -t $'\t' "$work/missing.txt" "$work/links.txt" |
      xargs -d '\n' -P 8 -I '{}' "$scripts/store-photo.sh" "$project" '{}' 2>> "$work/problems.txt" ||
      { echo "A photo could not be stored." >&2; if [ -z "${CI:-}" ]; then cat "$work/problems.txt" >&2; fi; exit 1; }
    rm "$batch"
  done
done < "$work/buckets.txt"

list_missing
[ ! -s "$work/missing.txt" ] || { echo "Not every photo is stored." >&2; exit 1; }

name=$(shuf -n 1 "$work/photos.txt" | cut -f 1)
if [ -n "$name" ]; then
  get_file "photos/$name.gpg" "$work/sample.gpg"
  size=$(crypt --decrypt "$work/sample.gpg" | wc -c)
  grep -qxF "$name"$'\t'"$size" "$work/photos.txt" ||
    { echo "A stored photo cannot be opened with this passphrase." >&2; exit 1; }
fi
echo "Every photo is stored."
