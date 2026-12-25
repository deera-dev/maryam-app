#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

backup=${1:?Usage: store.sh <file.tar.gpg> <downloaded-copy.tar.gpg>}
copy=${2:?Usage: store.sh <file.tar.gpg> <downloaded-copy.tar.gpg>}
: "${BACKUP_BUCKET:?}" "${AWS_ENDPOINT_URL:?}" "${AWS_ACCESS_KEY_ID:?}" "${AWS_SECRET_ACCESS_KEY:?}"
export AWS_DEFAULT_REGION=${AWS_DEFAULT_REGION:-auto}

name=$(TZ=Asia/Jakarta date +%Y-%m-%d-%H%M).tar.gpg
folders=(daily)
if [ "$(TZ=Asia/Jakarta date +%d)" = 01 ]; then folders+=(monthly); fi

for folder in "${folders[@]}"; do
  aws s3 cp --only-show-errors "$backup" "s3://$BACKUP_BUCKET/$folder/$name"
done
aws s3 cp --only-show-errors "s3://$BACKUP_BUCKET/daily/$name" "$copy"
cmp --silent "$backup" "$copy" || { echo "The stored backup differs from the one made." >&2; exit 1; }
echo "Backup stored."
