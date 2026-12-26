#!/usr/bin/env bash
source "$(dirname "$0")/tools.sh"

project=$1
IFS=$'\t' read -r name size path <<< "$2"
use_storage

file=$(mktemp)
trap 'rm -f "$file" "$file.gpg"' EXIT
curl --silent --show-error --fail --retry 3 --max-time 120 --output "$file" "$project$path"
[ "$(stat -c %s "$file")" = "$size" ]
crypt --symmetric --cipher-algo AES256 --output "$file.gpg" "$file"
put_file "$file.gpg" "photos/$name.gpg"
