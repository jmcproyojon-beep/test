# Blender MCP (headless, Linux)

Backs the Blender skills in `.claude/skills/` (from kevinbadi/blender-skills):
turntable, slow-zoom, dolly-rotate, crane-shot, perfect-loop, dynamic-full-loop,
polyhaven-*, product-polish, threejs-export, image-to-3d, multi-image-to-3d.

## Start / stop

```bash
tools/blender-mcp/start.sh          # starts Blender 5.0.1 under Xvfb, addon on localhost:9876
tools/blender-mcp/start.sh --stop
```

First run downloads Blender 5.0.1 and the blender-mcp addon (commit `dff6a01`, release 2.0.0),
both verified by SHA-256, into `~/.cache/blender-mcp` (override with `BLENDER_MCP_HOME`).
Log: `~/.cache/blender-mcp/blender.log`.

`startup.py` enables the addon, turns its telemetry **off** (it defaults to on and would send
prompts, code and screenshots), turns Poly Haven on, and lets the addon auto-start its server.

## MCP server

`.mcp.json` registers `blender-linux`, the matching MCP server (`mcp-for-blender` from the same
commit, run with `uvx`, `DISABLE_TELEMETRY=true`). It gives Claude `execute_blender_code`,
`get_scene_info`, the Poly Haven tools, etc. Blender must be running (start.sh) for its tools to work.

## Notes

- Skill scripts are plain Node clients of port 9876, e.g.
  `node .claude/skills/polyhaven-studio-setup/scripts/polyhaven-studio-setup.js --hdri studio_small_09`.
- `image-to-3d` / `multi-image-to-3d` need a Meshy API key (`MESHY_API_KEY`).
- `blender-toolkit` documents a different addon (Dev-GOM's WebSocket toolkit) that is not included.
- Videos default to `~/Desktop/Blender Videos/` (ProRes 4444); ffmpeg is used for encoding.
- `get_viewport_screenshot` captures the virtual (Xvfb) display.
