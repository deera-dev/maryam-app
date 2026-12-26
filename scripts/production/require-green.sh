#!/usr/bin/env bash
set -euo pipefail

checks=$(gh api "repos/$GITHUB_REPOSITORY/commits/$GITHUB_SHA/check-runs?per_page=100" \
  --jq '.check_runs[] | select(.conclusion == "success") | .name')
for name in check database production; do
  grep -Fxq "$name" <<< "$checks" ||
    { echo "The check \"$name\" is not green on this version of dev. Wait for it or fix it, then start again." >&2; exit 1; }
done
echo "Every check is green."
