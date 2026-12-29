#!/usr/bin/env bash
# Run effectcraft-cli.
#   run.sh serve   the MCP server for .mcp.json: no window, files limited to this repo's projects/
#   run.sh ...     anything else goes to effectcraft-cli unchanged
set -euo pipefail
BIN="${EFFECTCRAFT_HOME:-$HOME/.cache/effectcraft}/bin/effectcraft-cli"
if [[ ! -x "$BIN" ]]; then
  echo "effectcraft-cli is not installed. Run: tools/effectcraft/install.sh" >&2
  exit 1
fi
if [[ "${1:-}" == serve ]]; then
  ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/projects"
  mkdir -p "$ROOT"
  exec "$BIN" mcp --headless --autosave --automation-write-root "$ROOT"
fi
exec "$BIN" "$@"
