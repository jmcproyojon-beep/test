#!/usr/bin/env bash
# Install and start OpenCut (open-source browser video editor).
#   classic (default): the working editor -> http://localhost:3000
#   rewrite:           the new Rust/TanStack rewrite (placeholder UI) -> http://localhost:5173
# Usage: scripts/setup-opencut.sh [classic|rewrite] [install-dir]
set -euo pipefail
FLAVOR="${1:-classic}"
DIR="${2:-$HOME}"
command -v bun >/dev/null || { echo "Bun is required: https://bun.sh" >&2; exit 1; }

case "$FLAVOR" in
  classic)
    REPO=https://github.com/OpenCut-app/opencut-classic.git; DEST="$DIR/opencut-classic" ;;
  rewrite)
    REPO=https://github.com/OpenCut-app/OpenCut.git; DEST="$DIR/OpenCut" ;;
  *) echo "Unknown flavor: $FLAVOR (use classic or rewrite)" >&2; exit 1 ;;
esac

[ -d "$DEST/.git" ] || git clone --depth 1 "$REPO" "$DEST"
cd "$DEST"

if [ "$FLAVOR" = classic ]; then
  [ -f apps/web/.env.local ] || cp apps/web/.env.example apps/web/.env.local
  # Optional: Postgres + Redis are only needed for accounts/auth, not for editing.
  if docker info >/dev/null 2>&1; then
    docker compose up -d db redis serverless-redis-http || true
  fi
  bun install
  exec bun dev:web
else
  cd apps/web
  bun install
  exec bun run dev
fi
