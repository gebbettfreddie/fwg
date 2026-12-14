#!/bin/bash
# Every evening, from launchd (fyi.fwg.road-to-london): fetch the runs, redraw the road to London on
# fwg.fyi, and publish it if a run was added. Safe to run by hand: bin/road-daily.sh
#
# It publishes only on top of a clean main that matches GitHub, so it never sweeps up a hand edit or
# races another push: otherwise it skips and says why. If any step fails it resets the site to the
# commit it started from, which undoes only its own changes. It reads Garmin through training-plan's
# saved session and never signs in.
set -euo pipefail

SITE="$HOME/Documents/Dev/fwg-main"
PLAN="$HOME/Documents/Dev/training-plan"
export PATH="$HOME/.local/bin:$HOME/.local/share/mise/shims:/opt/homebrew/bin:/usr/bin:/bin"
export GIT_TERMINAL_PROMPT=0

echo "== $(date '+%Y-%m-%d %H:%M') road to London"
cd "$SITE"

skip() { echo "skipped: $1"; exit 0; }
[ "$(git branch --show-current)" = main ] || skip "the site is not on main"
[ -z "$(git status --porcelain --untracked-files=no)" ] || skip "the site has changes not yet committed"
git fetch --quiet origin main
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || skip "main and GitHub differ"

START="$(git rev-parse HEAD)"
trap 'echo "failed: the site is back at ${START:0:7}"; git reset --quiet --hard "$START"' ERR

(cd "$PLAN" && uv run --quiet training-plan road --to "$SITE/data/road-to-london.json")
node bin/gen.mjs > /dev/null
node bin/check.mjs > /dev/null

if git diff --quiet -- data/road-to-london.json index.html; then
  echo "no new runs"
  exit 0
fi

git add data/road-to-london.json index.html
git commit --quiet -m "Update the road to London"
git push --quiet origin main
echo "published $(git rev-parse --short HEAD)"
