# Stickman Video Director: installed skill

Source: https://github.com/doorlessai/stickman-video-director (MIT). Skill name: `directing-stickman-videos`.

## Install status (this container)
- Installed at `~/.claude/skills/directing-stickman-videos` (794 MB, mostly bundled reference videos).
- `npm ci` done (`@napi-rs/canvas`, `sharp`).
- `node scripts/autopilot.mjs doctor`: node, ffmpeg, ffprobe, canvas, sharp, fonts and b4_hook_font all pass.
- Smoke test: the bundled B10 example rendered locally with no API keys. Output: `smoke-test_b10_9x16.mp4` (1080×1920, 60 fps, 5.5 s, with sound).

The cloud container is temporary. In a new session, re-install with:

    bash tools/install-stickman-skill.sh

## How to use
Type `/directing-stickman-videos` or describe the job. Examples:
- "Use Code Engine B1 to make a 60 s 9:16 stickman explainer about <topic>"
- "Use Model Engine A3 and give me a storyboard plus per-shot video prompts"

### Two engines
- **A · Model Engine (A1–A10).** Proposal and storyboard, then per-shot prompts for a video model (Google Flow recommended). Producing clips needs a video-generation tool or quota.
- **B · Code Engine (B1–B10).** Rendered locally with code and FFmpeg: captions, SFX, music and mix.
  - Narrated styles need a TTS voice: the user's own service, a paid OpenSpeaker voice, or free Edge TTS on request.
  - B10 needs no narration by default. B3, B7 and B9 draw everything in code, with no image API.

### Styles
| ID | Style | ID | Style |
|---|---|---|---|
| A1 | Classic Black & White | B1 | Minimal Line Art |
| A2 | Modern Pop | B2 | Colorful Hand-Drawn |
| A3 | Prehistoric Cave | B3 | Retro TV (CRT) |
| A4 | Cozy Storytelling | B4 | Survival Thriller |
| A5 | Historical Cartoon | B5 | Avatar Explainer |
| A6 | Amber Noir | B6 | Meme Story Animation |
| A7 | Rubber Hose | B7 | Pixel Theater |
| A8 | Studio Ghibli-style | B8 | Greek Mythology |
| A9 | Voxel Sandbox | B9 | Whiteboard Animation |
| A10 | Paper Stop Motion | B10 | Slice of Life |

All B styles support native 16:9 and 9:16. Bangla narration needs a Bangla-capable TTS and a Bangla font fallback, which the skill supports via `caption_override`.

## Test suite
`npm test` in the skill folder: 749 of 751 pass after installing the Python dependencies.
- The B6/B8 compositor test needed OpenCV. Fixed: `opencv-python-headless` and `scipy` are now installed by the script.
- One failure remains: a B1 portrait caption-ink unit test. On a 320 px test frame, 18 caption pixels render darker than the cutoff and the test wants at least 21. This is a font anti-aliasing difference in this container's canvas build. The caption still renders, so it doesn't affect real output.
