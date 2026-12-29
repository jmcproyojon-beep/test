#!/usr/bin/env bash
# Build SoundCraft (pure-Rust DAW, MIT OR Apache-2.0) + its CLI in a Linux container.
# Usage: bash install.sh [DEST_DIR]   -> prints the bin directory on the last line.
set -euo pipefail
DEST="${1:-${TMPDIR:-/tmp}/soundcraft}"
REV=2ef1fb3   # tested commit (v0.21.0)
command -v cargo >/dev/null || { echo "need Rust >= 1.95 (rustup)"; exit 1; }
if ! dpkg -s libasound2-dev >/dev/null 2>&1; then
  apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq libasound2-dev pkg-config
fi
# Only needed for the GUI under Xvfb (screenshots):
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq libxkbcommon-x11-0 libxcursor1 libxi6 libxrandr2 libgl1 libegl1 >/dev/null 2>&1 || true
if [ ! -d "$DEST/.git" ]; then
  git clone -q https://github.com/storytold/soundcraft.git "$DEST"
fi
git -C "$DEST" fetch -q --depth 50 origin main || true
git -C "$DEST" checkout -q "$REV" 2>/dev/null || echo "note: $REV not found, building current main"
( cd "$DEST" && cargo build --release -p soundcraft -p soundcraft-cli )   # ~12 min on 4 cores
echo "$DEST/target/release"
