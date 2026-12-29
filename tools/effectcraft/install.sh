#!/usr/bin/env bash
# Build EffectCraft from source, pinned to a commit, into $EFFECTCRAFT_HOME.
#   install.sh        the command-line tool and MCP server
#   install.sh --app  the desktop app too (needs a display to run)
# Needs git and Rust 1.95 or newer. Does nothing when this commit is already installed.
set -euo pipefail

HOME_DIR="${EFFECTCRAFT_HOME:-$HOME/.cache/effectcraft}"
COMMIT="41cdc40341d11d0b22173eef6b44e762c8c8f134"   # 0.27.1
STAMP="$HOME_DIR/installed-commit"

BINS=(effectcraft-cli)
[[ "${1:-}" == "--app" ]] && BINS+=(effectcraft)

if [[ "$(cat "$STAMP" 2>/dev/null)" == "$COMMIT" ]]; then
  missing=0
  for b in "${BINS[@]}"; do [[ -x "$HOME_DIR/bin/$b" ]] || missing=1; done
  if [[ $missing == 0 ]]; then
    echo "Already installed: $("$HOME_DIR/bin/effectcraft-cli" --version)"
    exit 0
  fi
fi

if [[ "$(uname -s)" == Linux ]] && ! pkg-config --exists alsa xkbcommon wayland-client; then
  echo "Missing build libraries. On Debian or Ubuntu, run as root:" >&2
  echo "  apt-get install -y pkg-config libasound2-dev libxkbcommon-dev libxkbcommon-x11-0 libwayland-dev libvulkan1 mesa-vulkan-drivers" >&2
  exit 1
fi

mkdir -p "$HOME_DIR/bin"
SRC="$(mktemp -d)"
trap 'rm -rf "$SRC"' EXIT

git -C "$SRC" init -q
git -C "$SRC" fetch -q --depth 1 https://github.com/storytold/effectcraft.git "$COMMIT"
git -C "$SRC" checkout -q FETCH_HEAD

TARGET="${CARGO_TARGET_DIR:-$SRC/target}"
echo "Building ${BINS[*]} (up to about 30 minutes on 4 cores)..."
(cd "$SRC" && CARGO_TARGET_DIR="$TARGET" cargo build --locked --release "${BINS[@]/#/--package=}")
for b in "${BINS[@]}"; do install -m 755 "$TARGET/release/$b" "$HOME_DIR/bin/$b"; done
echo "$COMMIT" > "$STAMP"
echo "Installed: $("$HOME_DIR/bin/effectcraft-cli" --version)"
