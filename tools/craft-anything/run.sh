#!/usr/bin/env bash
# Run craft-anything-cli. `.mcp.json` starts the MCP server with `run.sh mcp`.
set -euo pipefail
BIN="${CRAFT_ANYTHING_HOME:-$HOME/.cache/craft-anything}/bin/craft-anything-cli"
if [[ ! -x "$BIN" ]]; then
  echo "craft-anything-cli is not installed. Run: tools/craft-anything/install.sh" >&2
  exit 1
fi
exec "$BIN" "$@"
