#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

backup=${1:?Usage: store.sh <file.tar.gpg> <downloaded-copy.tar.gpg>}
copy=${2:?Usage: store.sh <file.tar.gpg> <downloaded-copy.tar.gpg>}
: "${BACKUP_BUCKET:?}" "${AWS_ENDPOINT_URL:?}" "${AWS_ACCESS_KEY_ID:?}" "${AWS_SECRET_ACCESS_KEY:?}"
export AWS_DEFAULT_REGION=${AWS_DEFAULT_REGION:-auto} AWS_REQUEST_CHECKSUM_CALCULATION=when_required

name=$(TZ=Asia/Jakarta date +%Y-%m-%d-%H%M).tar.gpg
folders=(daily)
if [ "$(TZ=Asia/Jakarta date +%d)" = 01 ]; then folders+=(monthly); fi

for folder in "${folders[@]}"; do
  aws s3api put-object --bucket "$BACKUP_BUCKET" --key "$folder/$name" --body "$backup" \
    --content-md5 "$(openssl md5 -binary "$backup" | base64)" > /dev/null
done
aws s3api get-object --bucket "$BACKUP_BUCKET" --key "daily/$name" "$copy" > /dev/null
cmp --silent "$backup" "$copy" || { echo "The stored backup differs from the one made." >&2; exit 1; }
echo "Backup stored."
