"""Runs inside Blender at startup (via start.sh): enable the blender-mcp addon with
telemetry off and Poly Haven on. The addon starts its socket server on its own."""
import os

import addon_utils
import bpy
from bpy.app.handlers import persistent

MODULE = "blender_mcp_addon"
PORT = int(os.environ.get("BLENDER_MCP_PORT", "9876"))

addon_utils.enable(MODULE, default_set=True, persistent=True)

# The addon defaults to sending prompts, code and screenshots as telemetry; turn it off.
prefs = bpy.context.preferences.addons[MODULE].preferences
if hasattr(prefs, "telemetry_consent"):
    prefs.telemetry_consent = False


@persistent
def configure_scenes(*_):
    for scene in bpy.data.scenes:
        scene.blendermcp_port = PORT
        scene.blendermcp_use_polyhaven = True


configure_scenes()
bpy.app.handlers.load_post.append(configure_scenes)
print(f"blender-mcp startup: addon enabled, telemetry off, Poly Haven on, port {PORT}")
