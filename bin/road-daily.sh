#!/bin/bash
# The evening job behind fwg.fyi's road to London (launchd fyi.fwg.road-to-london, 22:00).
# README → "The road to London updates itself". Safe to run by hand: bin/road-daily.sh
#
# It works in a copy of the site of its own, never in ~/Documents/Dev/fwg-main, so nothing it does
# can touch an edit there, and a hard reset of its copy at the start of each run clears whatever a
# killed run left behind.
set -euo pipefail

PLAN="$HOME/Documents/Dev/training-plan"
COPY="$HOME/Library/Application Support/fwg-road-to-london/fwg"
REMOTE="https://github.com/gebbettfreddie/fwg.git"
export PATH="$HOME/.local/bin:$HOME/.local/share/mise/shims:/opt/homebrew/bin:/usr/bin:/bin"
export GIT_TERMINAL_PROMPT=0

echo "== $(date '+%Y-%m-%d %H:%M') road to London"

report_failure() {
  local status=$?
  [ "$status" -eq 0 ] && return
  echo "failed (exit $status); the site is unchanged"
  osascript -e 'display notification "Tonight'"'"'s update did not run. See ~/Library/Logs/fwg-road-to-london.log" with title "Road to London"' > /dev/null 2>&1 || true
}
trap report_failure EXIT

[ -d "$COPY/.git" ] || git clone --quiet "$REMOTE" "$COPY"
cd "$COPY"
git config core.hooksPath bin/hooks
git fetch --quiet origin main
git checkout --quiet -B main origin/main
git reset --quiet --hard origin/main
git clean --quiet -fd

(cd "$PLAN" && uv run --quiet training-plan road --to "$COPY/data/road-to-london.json")
node bin/gen.mjs > /dev/null
node bin/check.mjs > /dev/null

if [ -z "$(git status --porcelain)" ]; then
  echo "nothing new"
  exit 0
fi

unexpected="$(git status --porcelain | grep -v -e ' data/road-to-london.json$' -e ' index.html$' || true)"
if [ -n "$unexpected" ]; then
  echo "refusing to publish: more changed than the road"
  echo "$unexpected"
  exit 1
fi

git add data/road-to-london.json index.html
git commit --quiet -m "Update the road to London"
git push --quiet origin main
echo "published $(git rev-parse --short HEAD)"
