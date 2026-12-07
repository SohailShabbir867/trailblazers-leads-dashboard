#!/usr/bin/env bash
set -euo pipefail

# Lead Desk Smart Auto-Deploy Script
# - Skips Docker rebuild when origin/main has no new commits since the last
#   healthy deploy and the leaddesk-web container is running.
# - Pass --force (or -f) to force a rebuild.
# - Works directly on roombridge.site (/home/ubuntu/leaddesk/deploy.sh)
#   or from your local Git Bash / WSL workstation (./deploy.sh).

APP_DIR="/home/ubuntu/leaddesk"
REPO_SSH="git@github-leaddesk:SohailShabbir867/trailblazers-leads-dashboard.git"
BRANCH="main"
VPS_HOST="roombridge.site"
SHA_FILE=".deploy_sha"

FORCE=false
RUN_ON_SERVER=false
for arg in "$@"; do
  case "$arg" in
    --force|-f) FORCE=true ;;
    --server) RUN_ON_SERVER=true ;;
  esac
done

deploy_on_server() {
  cd "$APP_DIR"
  echo "==> Checking origin/$BRANCH on GitHub..."

  if [ ! -d ".git" ]; then
    echo "==> Initializing git tracking in $APP_DIR..."
    git init -b "$BRANCH"
    git remote add origin "$REPO_SSH"
  else
    git remote set-url origin "$REPO_SSH"
  fi

  local current_rev=""
  if [ -f "$SHA_FILE" ]; then
    current_rev="$(tr -d '[:space:]' < "$SHA_FILE")"
  elif git rev-parse --verify HEAD >/dev/null 2>&1; then
    current_rev="$(git rev-parse HEAD)"
  fi

  git fetch origin "$BRANCH" --quiet
  local target_rev
  target_rev="$(git rev-parse "origin/$BRANCH")"

  local web_running=""
  web_running="$(docker ps --filter "name=^/leaddesk-web$" --filter "status=running" -q || true)"

  if [ "$FORCE" = false ] && [ "$current_rev" = "$target_rev" ] && [ -n "$web_running" ]; then
    echo "==> No new commits on origin/$BRANCH (${target_rev:0:7}). Website is already up to date — skipping redeploy."
    exit 0
  fi

  if [ "$FORCE" = true ]; then
    echo "==> Force rebuild requested for commit ${target_rev:0:7}."
  elif [ -z "$web_running" ]; then
    echo "==> Container leaddesk-web is not running; deploying ${target_rev:0:7}..."
  else
    echo "==> New commits detected on origin/$BRANCH:"
    if [ -n "$current_rev" ] && git cat-file -e "${current_rev}^{commit}" >/dev/null 2>&1; then
      git log --oneline "${current_rev}..${target_rev}" || true
    else
      git log -n 8 --oneline "$target_rev" || true
    fi
  fi

  git reset --hard "$target_rev"
  git clean -fd -e .env.production -e .env.local -e .data -e "$SHA_FILE"

  if [ -f ".env.production" ]; then
    if ! grep -q '^AUTH_SECRET=' .env.production; then
      printf '\nAUTH_SECRET=%s\n' "$(openssl rand -hex 32)" >> .env.production
    fi
    if ! grep -q '^NEXT_PUBLIC_APP_URL=' .env.production; then
      printf 'NEXT_PUBLIC_APP_URL=https://leads.devsohail.tech\n' >> .env.production
    fi
  fi

  echo "==> Building and starting Docker containers (Postgres + Next.js)..."
  docker compose --env-file .env.production up -d --build

  echo "==> Waiting for health check..."
  for _ in $(seq 1 30); do
    if curl -fsS http://127.0.0.1:3100/api/health >/dev/null 2>&1; then
      printf '%s\n' "$target_rev" > "$SHA_FILE"
      echo "==> Deploy healthy (${target_rev:0:7}):"
      curl -sS http://127.0.0.1:3100/api/health
      echo ""
      exit 0
    fi
    sleep 2
  done

  echo "Warning: Health check timed out. Inspecting container logs:"
  docker compose logs --tail=40 web
  exit 1
}

if [ "$RUN_ON_SERVER" = true ] || [ -f "$APP_DIR/.env.production" ]; then
  deploy_on_server
  exit 0
fi

# Local workstation mode: push unpushed commits if any, then trigger VPS check
if [ -n "$(git status --porcelain)" ]; then
  echo "Warning: You have uncommitted local changes. Commit them first if you want them deployed."
fi

git fetch origin "$BRANCH" --quiet || true
LOCAL_HEAD="$(git rev-parse "$BRANCH" 2>/dev/null || echo "")"
REMOTE_HEAD="$(git rev-parse "origin/$BRANCH" 2>/dev/null || echo "")"

if [ -n "$LOCAL_HEAD" ] && [ -n "$REMOTE_HEAD" ] && [ "$LOCAL_HEAD" != "$REMOTE_HEAD" ]; then
  AHEAD_COUNT="$(git rev-list --count "origin/$BRANCH..$BRANCH" 2>/dev/null || echo "0")"
  if [ "$AHEAD_COUNT" -gt 0 ]; then
    echo "==> Pushing $AHEAD_COUNT local commit(s) to origin/$BRANCH..."
    git push origin "$BRANCH"
  fi
fi

FORCE_FLAG=""
if [ "$FORCE" = true ]; then
  FORCE_FLAG="--force"
fi

echo "==> Checking deployment state on $VPS_HOST..."
ssh "$VPS_HOST" "bash -s -- --server $FORCE_FLAG" < "${BASH_SOURCE[0]}"
