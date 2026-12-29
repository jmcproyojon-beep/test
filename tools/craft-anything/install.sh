#!/usr/bin/env bash
# Build craft-anything-cli from source, pinned to a commit, into $CRAFT_ANYTHING_HOME.
# Needs git and Rust 1.97 or newer. Does nothing when this commit is already installed.
set -euo pipefail

HOME_DIR="${CRAFT_ANYTHING_HOME:-$HOME/.cache/craft-anything}"
COMMIT="147ae6fec8af767c5e90dc190794c2610431d52e"   # v0.7.0
BIN="$HOME_DIR/bin/craft-anything-cli"
STAMP="$HOME_DIR/installed-commit"

if [[ -x "$BIN" && "$(cat "$STAMP" 2>/dev/null)" == "$COMMIT" ]]; then
  echo "Already installed: $("$BIN" --version)"
  exit 0
fi

mkdir -p "$HOME_DIR"
SRC="$(mktemp -d)"
trap 'rm -rf "$SRC"' EXIT

git -C "$SRC" init -q
git -C "$SRC" fetch -q --depth 1 https://github.com/storytold/craft-anything.git "$COMMIT"
git -C "$SRC" checkout -q FETCH_HEAD
echo "Building craft-anything-cli (several minutes)..."
cargo install --locked --force --path "$SRC/apps/craft-anything-cli" --root "$HOME_DIR"
echo "$COMMIT" > "$STAMP"
echo "Installed: $("$BIN" --version)"
