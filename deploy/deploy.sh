#!/usr/bin/env bash
# Deploys main commit to this instance.
# Runs as root (SSM Run Command, or `sudo bash deploy.sh` by hand); builds as the epl user.
# Usage: deploy.sh [commit-sha]    (defaults to the latest origin/main)
set -euo pipefail

APP_USER="epl"
BASE="/home/epl"
REPO="$BASE/app"                 # git clone, used only to fetch and export commits
RELEASES="$BASE/releases"
CURRENT="$BASE/current"          # symlink the systemd services run from
SHARED_ENV="$BASE/shared/.env"
SERVICES=(epl-api epl-live epl-update)
WORKERS=(epl-live epl-update)
HEALTH_URL="http://localhost:3001/health"
KEEP_RELEASES=3
MIN_FREE_MB=1024

log() {
  echo "[deploy $(date -u +%H:%M:%S)] $*"
}

# Run a command as the app user with no prompts
as_app() {
  sudo -iu "$APP_USER" bash -c "export COREPACK_ENABLE_DOWNLOAD_PROMPT=0; $1"
}

# One deploy at a time, a second one waits 10 minutes
exec 9> /var/lock/epl-deploy.lock
if ! flock -w 600 9; then
  log "another deploy is still running after 10 minutes; giving up"
  exit 1
fi

# fetch main
as_app "git -C $REPO fetch --quiet origin main"

SHA="${1:-}"
if [[ -z "$SHA" ]]; then
  SHA="$(as_app "git -C $REPO rev-parse origin/main")"
fi

# The SHA goes into shell commands below, so accept only a plain hex commit id
if [[ ! "$SHA" =~ ^[0-9a-f]{7,40}$ ]]; then
  log "invalid commit id: $SHA"
  exit 1
fi
as_app "git -C $REPO cat-file -e $SHA^{commit}"

SHORT="${SHA:0:7}"
RELEASE="$RELEASES/$SHORT"
log "deploying $SHORT"

PREVIOUS=""
if [[ -L "$CURRENT" ]]; then
  PREVIOUS="$(readlink -f "$CURRENT")"
fi

if [[ "$PREVIOUS" == "$RELEASE" ]]; then
  log "$SHORT is already live, nothing to do"
  exit 0
fi

FREE_MB="$(df --output=avail -m "$BASE" | tail -1 | tr -d ' ')"
if (( FREE_MB < MIN_FREE_MB )); then
  log "only ${FREE_MB} MB free, need ${MIN_FREE_MB} MB; stopping, nothing was changed"
  exit 1
fi

# Remove earlier failed attempts
rm -rf "$RELEASE"

as_app "mkdir -p $RELEASES $RELEASE && git -C $REPO archive $SHA | tar -x -C $RELEASE"
as_app "ln -s $SHARED_ENV $RELEASE/server/.env"

log "installing and building"
as_app "cd $RELEASE && pnpm install --frozen-lockfile --filter 'server...' && pnpm --filter 'server...' build"

# Point `current` at a release in one atomic step: build the new link beside it, then rename over it
switch_to() {
  as_app "ln -sfn $1 $CURRENT.next && mv -Tf $CURRENT.next $CURRENT"
}

# The API must answer /health, and the workers must stay up for 10 seconds
is_healthy() {
  local attempt
  for attempt in $(seq 1 15); do
    sleep 2
    if curl -fsS --max-time 2 "$HEALTH_URL" > /dev/null 2>&1; then
      break
    fi
    if (( attempt == 15 )); then
      log "API did not answer $HEALTH_URL within 30s"
      return 1
    fi
  done

  local second
  for second in $(seq 1 10); do
    if ! systemctl is-active --quiet "${WORKERS[@]}"; then
      log "a worker stopped running after the restart"
      return 1
    fi
    sleep 1
  done
  return 0
}

switch_to "$RELEASE"
log "restarting ${SERVICES[*]}"
systemctl restart "${SERVICES[@]}"

if is_healthy; then
  log "deployed $SHORT"
else
  log "health check failed for $SHORT"
  journalctl -u epl-api -u epl-live -u epl-update -n 40 --no-pager || true

  if [[ -n "$PREVIOUS" ]]; then
    log "rolling back to $(basename "$PREVIOUS")"
    switch_to "$PREVIOUS"
    systemctl restart "${SERVICES[@]}"
    if is_healthy; then
      log "rollback succeeded; $(basename "$PREVIOUS") is live again"
    else
      log "ROLLBACK ALSO FAILED: check journalctl on the instance"
    fi
  fi
  exit 1
fi

# Remove old releases
LIVE="$(readlink -f "$CURRENT")"
COUNT=0
for dir in $(ls -1dt "$RELEASES"/*/); do
  dir="${dir%/}"
  COUNT=$((COUNT + 1))
  if (( COUNT <= KEEP_RELEASES )); then
    continue
  fi
  if [[ "$dir" == "$LIVE" ]]; then
    continue
  fi
  log "removing old release $(basename "$dir")"
  rm -rf "$dir"
done
