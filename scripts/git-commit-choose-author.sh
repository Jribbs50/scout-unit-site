#!/usr/bin/env bash
# Pick a commit author for one commit without changing git config.
#
# One-time setup (run from repo root):
#   git config alias.cia '!bash "$(git rev-parse --show-toplevel)/scripts/git-commit-choose-author.sh"'
#
# Then use instead of "git commit":
#   git cia
#   git cia -m "message"
#
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

echo ""
read -r -p "Commit author name: " name
read -r -p "Commit author email: " email

if [ -z "$name" ] || [ -z "$email" ]; then
  echo "Name and email are required."
  exit 1
fi

export GIT_AUTHOR_EMAIL="$email"
export GIT_AUTHOR_NAME="$name"
export GIT_COMMITTER_EMAIL="$email"
export GIT_COMMITTER_NAME="$name"

exec git commit "$@"
