#!/usr/bin/env bash
set -euo pipefail

reviewers=$(gh api "repos/$GITHUB_REPOSITORY/environments/production" \
  --jq '[.protection_rules[] | select(.type == "required_reviewers") | .reviewers[].reviewer.login] | join(" ")' 2> /dev/null) || reviewers=
[ -n "$reviewers" ] ||
  { echo "The environment \"production\" does not wait for anyone's approval yet. Set it up first, see docs/deploy.md." >&2; exit 1; }
echo "Waits for the approval of: $reviewers."
