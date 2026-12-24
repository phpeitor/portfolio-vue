#!/usr/bin/env bash
# Daily refresh of the GitHub numbers on dev.metadatape.com (cron: /etc/cron.d/portfolio-github).
#
# 1. Only runs if this folder is on `main` with nothing pending, apart from the GitHub
#    snapshot itself, so a half-finished branch is never published by accident.
# 2. Saves a new snapshot (npm run github).
# 3. If the numbers changed, builds into dist.new and swaps it with dist only once the
#    build has worked, so a failed build never leaves the site empty.
set -euo pipefail

cd "$(dirname "$0")/.."
SNAPSHOT=src/content/github.json
log() { echo "$(date '+%F %T') $*"; }

exec 9>/tmp/portfolio-github.lock
flock -n 9 || { log "otra actualización sigue en curso"; exit 0; }

branch=$(git rev-parse --abbrev-ref HEAD)
if [ "$branch" != "main" ]; then
  log "omitido: la carpeta está en la rama $branch, no en main"
  exit 0
fi
pending=$(git status --porcelain | grep -v " $SNAPSHOT\$" || true)
if [ -n "$pending" ]; then
  log "omitido: hay cambios sin commit"
  exit 0
fi

before=$(sha1sum "$SNAPSHOT" | cut -d' ' -f1)
node scripts/github-snapshot.mjs
after=$(sha1sum "$SNAPSHOT" | cut -d' ' -f1)
if [ "$before" = "$after" ]; then
  log "sin cambios en GitHub"
  exit 0
fi

rm -rf dist.new dist.old
npx vue-tsc -b
npx vite build --outDir dist.new --emptyOutDir >/dev/null
mv dist dist.old
mv dist.new dist
rm -rf dist.old
log "publicado con los números nuevos"
