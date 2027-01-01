#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=== [1/3] Checking for accidentally staged secrets or sensitive files ==="
if command -v git >/dev/null 2>&1 && git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  BAD_FILES=$(git diff --cached --name-only | grep -E '(^|/)\.env($|\.)|cookies\.txt$|\.pem$' || true)
  if [ -n "$BAD_FILES" ]; then
    echo "BLOCKED: Sensitive file staged for commit:"
    echo "$BAD_FILES"
    exit 1
  fi
  BAD_SECRETS=$(git diff --cached -U0 | grep -E '^\+.*(AKIA[0-9A-Z]{16}|sk_live_[0-9a-zA-Z]{16,}|rzp_live_[0-9a-zA-Z]{10,}|gsk_[0-9a-zA-Z]{20,}|re_[0-9a-zA-Z]{20,}|mongodb\+srv://)' || true)
  if [ -n "$BAD_SECRETS" ]; then
    echo "BLOCKED: Possible raw secret detected in staged diff (redacted). Remove before pushing."
    exit 1
  fi
  echo "OK: No staged secrets or .env/cookies files."
else
  echo "SKIP: Not inside a Git worktree."
fi

echo "=== [2/3] Syntax checking apps/api & apps/worker JS files ==="
find apps/api apps/worker -maxdepth 3 -name "*.js" -not -path "*/node_modules/*" -print0 | xargs -0 -n1 node --check
echo "OK: All API & Worker JS files passed syntax check."

echo "=== [3/3] Running Splicen regression & billing/quota tests ==="
(cd apps/api && npm run test:splicen)

echo ""
echo "READY TO PUSH: All security, syntax, and regression checks passed."
