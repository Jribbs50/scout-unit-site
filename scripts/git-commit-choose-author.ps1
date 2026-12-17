# Pick a commit author for one commit without changing git config.
#
# One-time setup (run from repo root):
#   git config alias.cia "!powershell -NoProfile -ExecutionPolicy Bypass -File `"$PWD/scripts/git-commit-choose-author.ps1`""
#
# Then: git cia -m "message"   (same args as git commit)

$ErrorActionPreference = 'Stop'
$root = git rev-parse --show-toplevel 2>$null
if (-not $root) { Write-Error 'Not inside a git repository.'; exit 1 }
Set-Location $root

$name = Read-Host 'Commit author name'
$email = Read-Host 'Commit author email'
if (-not $name -or -not $email) { Write-Error 'Name and email are required.'; exit 1 }

$env:GIT_AUTHOR_EMAIL = $email
$env:GIT_AUTHOR_NAME = $name
$env:GIT_COMMITTER_EMAIL = $email
$env:GIT_COMMITTER_NAME = $name

git commit @args
