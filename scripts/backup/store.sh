#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

backup=${1:?Usage: store.sh <file.tar.gpg> <downloaded-copy.tar.gpg>}
copy=${2:?Usage: store.sh <file.tar.gpg> <downloaded-copy.tar.gpg>}
use_storage

name=$(TZ=Asia/Jakarta date +%Y-%m-%d-%H%M).tar.gpg
folders=(daily)
if [ "$(TZ=Asia/Jakarta date +%d)" = 01 ]; then folders+=(monthly); fi

for folder in "${folders[@]}"; do
  put_file "$backup" "$folder/$name"
done
get_file "daily/$name" "$copy"
cmp --silent "$backup" "$copy" || { echo "The stored backup differs from the one made." >&2; exit 1; }
echo "Backup stored."
