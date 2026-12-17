#!/usr/bin/env bash
# Start a headless Blender 5.0.1 with the blender-mcp addon listening on localhost:9876.
# First run downloads Blender and the addon (both checksum-pinned) into $BLENDER_MCP_HOME.
# Used by the Blender skills in .claude/skills (turntable, polyhaven-*, product-polish, ...).
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOME_DIR="${BLENDER_MCP_HOME:-$HOME/.cache/blender-mcp}"
PORT="${BLENDER_PORT:-9876}"
DISPLAY_NUM="${BLENDER_MCP_DISPLAY:-:99}"

BLENDER_VERSION="5.0.1"
BLENDER_SHA256="8019580ee1b7262e505f4196a00237ccf743c88d205b38d34201510676e60b09"
ADDON_COMMIT="dff6a0175d7792269eeb0a4ee5e71063005c186b"   # blender-mcp / mcp-for-blender 2.0.0
ADDON_SHA256="c836e1e7f9a7177e0101abeb9b34d80103e194dcdec8d086deb0bd9251451767"

BLENDER_DIR="$HOME_DIR/blender-$BLENDER_VERSION-linux-x64"
BLENDER="$BLENDER_DIR/blender"
SCRIPTS="$HOME_DIR/scripts"
ADDON="$SCRIPTS/addons/blender_mcp_addon.py"
LOG="$HOME_DIR/blender.log"

port_open() { (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; }

if [[ "${1:-}" == "--stop" ]]; then
  pkill -f "$BLENDER .*--python $HERE/startup.py" && echo "Blender MCP stopped." || echo "Not running."
  exit 0
fi

INSTALL_ONLY=0
[[ "${1:-}" == "--install-only" ]] && INSTALL_ONLY=1

if [[ $INSTALL_ONLY == 0 ]] && port_open; then
  echo "Blender MCP already listening on port $PORT."
  exit 0
fi

mkdir -p "$HOME_DIR" "$SCRIPTS/addons"

if [[ ! -x "$BLENDER" ]]; then
  echo "Downloading Blender $BLENDER_VERSION..."
  tarball="$HOME_DIR/blender.tar.xz"
  curl -fSL --retry 3 -o "$tarball" \
    "https://download.blender.org/release/Blender${BLENDER_VERSION%.*}/blender-$BLENDER_VERSION-linux-x64.tar.xz"
  echo "$BLENDER_SHA256  $tarball" | sha256sum -c -
  tar -xJf "$tarball" -C "$HOME_DIR"
  rm -f "$tarball"
fi

if [[ ! -f "$ADDON" ]] || ! echo "$ADDON_SHA256  $ADDON" | sha256sum -c --quiet - 2>/dev/null; then
  echo "Downloading blender-mcp addon ($ADDON_COMMIT)..."
  curl -fsSL --retry 3 -o "$ADDON.tmp" \
    "https://raw.githubusercontent.com/ahujasid/blender-mcp/$ADDON_COMMIT/addon.py"
  echo "$ADDON_SHA256  $ADDON.tmp" | sha256sum -c -
  mv "$ADDON.tmp" "$ADDON"
fi

if [[ $INSTALL_ONLY == 1 ]]; then
  # Also cache the matching MCP server so the first MCP start is fast.
  uvx --quiet --from "git+https://github.com/ahujasid/blender-mcp@$ADDON_COMMIT" \
    python -c "import blender_mcp.server" && echo "MCP server cached."
  echo "Installed: $("$BLENDER" --version | head -1), addon $ADDON_COMMIT"
  exit 0
fi

if [[ -z "${DISPLAY:-}" ]]; then
  if ! pgrep -f "Xvfb $DISPLAY_NUM" >/dev/null; then
    Xvfb "$DISPLAY_NUM" -screen 0 1920x1080x24 -nolisten tcp >"$HOME_DIR/xvfb.log" 2>&1 &
    sleep 1
  fi
  export DISPLAY="$DISPLAY_NUM"
fi

echo "Starting Blender $BLENDER_VERSION (log: $LOG)..."
BLENDER_USER_SCRIPTS="$SCRIPTS" BLENDER_MCP_PORT="$PORT" \
  nohup "$BLENDER" --python "$HERE/startup.py" >"$LOG" 2>&1 &

for _ in $(seq 1 90); do
  if port_open; then
    echo "Blender MCP listening on port $PORT."
    exit 0
  fi
  sleep 1
done
echo "Blender did not open port $PORT within 90 s; last log lines:" >&2
tail -n 30 "$LOG" >&2
exit 1
