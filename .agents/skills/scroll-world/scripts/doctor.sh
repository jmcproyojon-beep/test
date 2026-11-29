#!/usr/bin/env bash
# doctor.sh — check (and with --install, install) everything scroll-world needs. Spends nothing.
#
# Usage:  bash .agents/skills/scroll-world/scripts/doctor.sh [--install]
#
# Local toolchain (always needed): ffmpeg/ffprobe, python3 + Pillow, node + Playwright (QA, selftest).
# Paid generation (needed to make real art):
#   Monid CLI       npm i -g @monid-ai/cli    → video chain (default biller). Auth: `monid keys add --label main --key <key>`
#                                               then `monid keys activate --label main`. In a Claude cloud session the key can
#                                               instead be a network secret for api.monid.ai (Authorization: Bearer); then add a
#                                               placeholder key locally — the proxy replaces it in transit.
#   Higgsfield CLI  npm i -g @higgsfield/cli  → scene stills (gpt_image_2) + fallback chain. Auth: `higgsfield auth login`
#                                               (browser OAuth on a loopback port — run it on a machine with a browser; it
#                                               cannot complete inside a headless cloud container).
#   Codex CLI       optional                  → stills billed to a ChatGPT subscription instead of Higgsfield credits.
set -uo pipefail
install=0; [ "${1:-}" = "--install" ] && install=1
ok(){ printf '  \033[32m✓\033[0m %s\n' "$*"; }; no(){ printf '  \033[31m✗\033[0m %s\n' "$*"; }; warn(){ printf '  \033[33m!\033[0m %s\n' "$*"; }

echo "== local toolchain"
for c in ffmpeg ffprobe python3 node; do command -v $c >/dev/null && ok "$c" || no "$c missing"; done
python3 -c "import PIL" 2>/dev/null && ok "Pillow" || { [ $install = 1 ] && pip install -q Pillow && ok "Pillow installed" || no "Pillow missing (pip install Pillow)"; }
node -e "try{require('playwright')}catch{require('playwright-core')}" >/dev/null 2>&1 && ok "playwright (QA + selftest)" \
  || warn "playwright not resolvable from node — needed for Step 8 QA and selftest.sh"
command -v cwebp >/dev/null && ok "cwebp" || warn "cwebp absent — encode webp with Pillow instead (Image.save('x.webp'))"

echo "== generation CLIs"
for pair in "monid:@monid-ai/cli" "higgsfield:@higgsfield/cli"; do
  bin=${pair%%:*}; pkg=${pair#*:}
  if command -v $bin >/dev/null; then ok "$bin $($bin --version 2>/dev/null | head -1 | sed 's/\x1b\[[0-9;]*m//g')"
  elif [ $install = 1 ]; then npm install -g --no-audit --no-fund "$pkg" >/dev/null 2>&1 && ok "$bin installed ($pkg)" || no "$bin install failed"
  else no "$bin missing (npm i -g $pkg, or re-run with --install)"; fi
done
command -v codex >/dev/null && ok "codex (optional stills path)" || warn "codex absent (optional)"

echo "== accounts"
if command -v monid >/dev/null; then
  if monid keys list 2>&1 | grep -qi "no api keys"; then no "Monid: no API key (monid keys add --label main --key <key> && monid keys activate --label main)"
  else b=$(monid balance 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | head -3); echo "$b" | grep -qiE "error|unauthor|invalid" && no "Monid: key rejected — $b" || ok "Monid: $b"; fi
fi
if command -v higgsfield >/dev/null; then
  higgsfield workspace list >/dev/null 2>&1 && ok "Higgsfield: signed in" || no "Higgsfield: not signed in (higgsfield auth login — needs a browser on this machine)"
fi
echo "== offline check: bash $(dirname "$0")/selftest.sh   (zero credits)"
