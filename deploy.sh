#!/usr/bin/env bash
set -euo pipefail

# Lead Desk Auto-Deploy Script
# Works both when executed directly on roombridge.site (/home/ubuntu/leaddesk)
# or locally via Git Bash / WSL (pushes local main -> pulls & rebuilds on VPS).

APP_DIR="/home/ubuntu/leaddesk"
REPO_SSH="git@github-leaddesk:SohailShabbir867/trailblazers-leads-dashboard.git"
BRANCH="main"
VPS_HOST="roombridge.site"

deploy_on_server() {
  cd "$APP_DIR"
  echo "==> Syncing $BRANCH from GitHub..."

  if [ ! -d ".git" ]; then
    echo "==> Initializing git tracking on $APP_DIR..."
    git init -b "$BRANCH"
    git remote add origin "$REPO_SSH"
  else
    git remote set-url origin "$REPO_SSH"
  fi

  git fetch origin "$BRANCH"
  git reset --hard "origin/$BRANCH"
  git clean -fd -e .env.production -e .env.local -e .data

  echo "==> Building and starting Docker containers (Postgres + Next.js)..."
  docker compose --env-file .env.production up -d --build

  echo "==> Waiting for health check..."
  for i in $(seq 1 20); do
    if curl -fsS http://127.0.0.1:3100/api/health >/dev/null 2>&1; then
      echo "==> Deploy healthy:"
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

if [ -d "$APP_DIR" ] && [ "$(hostname)" = "instance-20261014-2101" ]; then
  deploy_on_server
else
  echo "==> Running remote deploy on $VPS_HOST..."
  if [ -n "$(git status --porcelain)" ]; then
    echo "Notice: You have local uncommitted changes. Commit & push to '$BRANCH' first if you want them deployed."
  fi
  ssh "$VPS_HOST" "bash -s" <<'REMOTE_EOF'
set -euo pipefail
APP_DIR="/home/ubuntu/leaddesk"
REPO_SSH="git@github-leaddesk:SohailShabbir867/trailblazers-leads-dashboard.git"
BRANCH="main"

cd "$APP_DIR"
if [ ! -d ".git" ]; then
  git init -b "$BRANCH"
  git remote add origin "$REPO_SSH"
else
  git remote set-url origin "$REPO_SSH"
fi

git fetch origin "$BRANCH"
git reset --hard "origin/$BRANCH"
git clean -fd -e .env.production -e .env.local -e .data

docker compose --env-file .env.production up -d --build

for i in $(seq 1 20); do
  if curl -fsS http://127.0.0.1:3100/api/health >/dev/null 2>&1; then
    echo "==> Deploy healthy:"
    curl -sS http://127.0.0.1:3100/api/health
    echo ""
    exit 0
  fi
  sleep 2
done

docker compose logs --tail=40 web
exit 1
REMOTE_EOF
fi
