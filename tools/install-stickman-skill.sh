#!/usr/bin/env bash
# Re-install the "directing-stickman-videos" Claude Code skill (doorlessai/stickman-video-director, MIT).
# The skill is ~800 MB (bundled reference videos/audio), so it is NOT committed to this repo.
# Run this once per fresh container:  bash tools/install-stickman-skill.sh
set -euo pipefail
REPO=https://github.com/doorlessai/stickman-video-director.git
SRC="${TMPDIR:-/tmp}/stickman-video-director-src"
DST="$HOME/.claude/skills/directing-stickman-videos"

if [ -f "$DST/SKILL.md" ] && [ -d "$DST/node_modules" ]; then
  echo "Already installed at $DST"; exit 0
fi
rm -rf "$SRC"
# Sparse checkout: only the skill folder (skips the README showcase media).
git clone --depth 1 --filter=blob:none --sparse "$REPO" "$SRC"
git -C "$SRC" sparse-checkout set skills/directing-stickman-videos
mkdir -p "$HOME/.claude/skills"
rm -rf "$DST"
cp -a "$SRC/skills/directing-stickman-videos" "$DST"
(cd "$DST" && npm ci --no-audit --no-fund)
python3 -m pip install -q opencv-python-headless scipy numpy pillow || echo "WARN: pip install failed (only B6/B8 compositor + some checks need it)"
(cd "$DST" && node scripts/autopilot.mjs doctor)
rm -rf "$SRC"
echo "Installed: $DST  (invoke with /directing-stickman-videos)"
