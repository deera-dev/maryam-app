#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

: "${BACKUP_PASSPHRASE:?}" "${RESTORE_PROJECT_URL:?}" "${RESTORE_SECRET_KEY:?}"
use_storage

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
echo "apikey: $RESTORE_SECRET_KEY" > "$work/key-header.txt"
storage=$RESTORE_PROJECT_URL/storage/v1/object

list_stored_photos > "$work/stored.txt"
restored=0
while read -r name <&4; do
  if curl --silent --fail --head --output /dev/null --header "@$work/key-header.txt" "$storage/$name"; then continue; fi
  get_file "photos/$name.gpg" "$work/photo.gpg"
  crypt --decrypt --output "$work/photo" "$work/photo.gpg"
  curl --silent --show-error --fail --retry 3 --output /dev/null "$storage/$name" \
    --header "@$work/key-header.txt" --header "content-type: $(file --brief --mime-type "$work/photo")" \
    --data-binary "@$work/photo"
  restored=$((restored + 1))
done 4< "$work/stored.txt"
echo "Restored $restored photos, $(wc -l < "$work/stored.txt") are in the backup."
