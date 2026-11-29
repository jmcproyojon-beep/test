#!/usr/bin/env bash
# selftest.sh — offline, zero-credit end-to-end check of the scroll-world toolchain.
#
# Builds a 3-scene world from synthetic placeholder art (no Higgsfield/Monid calls):
#   stills (PIL) → knockout.py → "dive" clips (ffmpeg push-in) → connectors whose
#   endpoints are the dives' ACTUAL boundary frames (Step 5 law) → Step 6 encode →
#   index page from the real template + scrub-engine.js → served by a plain
#   `python -m http.server` (no byte ranges: exercises the blob-seek path) →
#   headless Chromium scrolls it, checks console errors, blob seekability,
#   currentTime tracking, and seam continuity, and writes screenshots.
#
# Usage:  bash .agents/skills/scroll-world/scripts/selftest.sh [out_dir]
# Needs:  ffmpeg, python3 + Pillow, node + playwright (resolvable from node).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; ref="$here/../references"
OUT="${1:-$(mktemp -d)/scroll-world-selftest}"; mkdir -p "$OUT/assets/vid" "$OUT/work"
W="$OUT/work"; A="$OUT/assets"
echo "== building synthetic world in $OUT"

# 1) three cohesive placeholder "diorama" stills, 3:2, on a flat cream bg
python3 -I - "$W" <<'PY'
import sys
from PIL import Image, ImageDraw
w = sys.argv[1]
scenes = [("farm", "#8FB98A"), ("kitchen", "#E2A65C"), ("shop", "#9B7EBD")]
for i, (name, col) in enumerate(scenes):
    im = Image.new("RGB", (1536, 1024), "#F5EDE0"); d = ImageDraw.Draw(im)
    d.ellipse((420, 760, 1116, 860), fill="#E4D9C8")                          # contact shadow
    d.polygon([(768, 260), (1130, 470), (768, 680), (406, 470)], fill=col)   # iso top face
    d.polygon([(406, 470), (768, 680), (768, 820), (406, 610)], fill="#5b4a3a")
    d.polygon([(1130, 470), (768, 680), (768, 820), (1130, 610)], fill="#7a6450")
    d.rectangle((700, 330 + 20 * i, 836, 470 + 20 * i), fill="#F5EDE0")     # interior-ish block
    for k in range(i + 2):                                                    # per-scene props
        d.ellipse((560 + 90 * k, 420, 610 + 90 * k, 470), fill="#241d2b")
    im.save(f"{w}/still_{i}.png")
print("stills ok")
PY
python3 -I "$ref/knockout.py" "$W/still_0.png" >/dev/null && echo "  ✓ knockout.py → still_0.rgba.png"
python3 -I -c "
import sys; from PIL import Image
for i in range(3): Image.open(f'{sys.argv[1]}/still_{i}.png').save(f'{sys.argv[2]}/scene{i}.webp', quality=84)
" "$W" "$A" && echo "  ✓ webp posters"

# 2) dives: a 4s push-in from each still (stands in for the Seedance dive)
for i in 0 1 2; do
  ffmpeg -loglevel error -y -loop 1 -i "$W/still_$i.png" -t 4 -r 24 \
    -vf "scale=3072:-2,zoompan=z='1+0.6*on/96':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=1920x1080:fps=24" \
    -c:v libx264 -pix_fmt yuv420p "$W/dive_$i.mp4"
done
echo "  ✓ dives"

# 3) connectors from the dives' ACTUAL boundary frames (Step 5): last of i → first of i+1
for i in 0 1; do j=$((i+1))
  ffmpeg -loglevel error -y -sseof -0.15 -i "$W/dive_$i.mp4" -frames:v 1 -q:v 2 "$W/dive_${i}_last.png"
  ffmpeg -loglevel error -y -ss 0 -i "$W/dive_$j.mp4" -frames:v 1 -q:v 2 "$W/dive_${j}_first.png"
  ffmpeg -loglevel error -y -loop 1 -t 2.5 -i "$W/dive_${i}_last.png" -loop 1 -t 2.5 -i "$W/dive_${j}_first.png" \
    -filter_complex "[0][1]xfade=transition=smoothup:duration=2:offset=0.5,fps=24,format=yuv420p" \
    -c:v libx264 "$W/conn_$j.mp4"
done
echo "  ✓ connectors (frame-locked endpoints)"

# 4) Step 6 encode, exactly as SKILL.md specifies
enc(){ ffmpeg -loglevel error -y -i "$1" -an -vf "unsharp=5:5:0.8:5:5:0.0" -c:v libx264 -preset slow -crf 20 \
  -pix_fmt yuv420p -g 8 -keyint_min 8 -sc_threshold 0 -movflags +faststart "$2"; }
for i in 0 1 2; do enc "$W/dive_$i.mp4" "$A/vid/scene$i.mp4"; done
for j in 1 2; do enc "$W/conn_$j.mp4" "$A/vid/conn$j.mp4"; done
echo "  ✓ encoded (crf 20, -g 8, faststart, no audio)"

# 5) page from the real template + engine
cp "$ref/scrub-engine.js" "$OUT/scrub-engine.js"
python3 -I - "$ref/index-template.html" "$OUT/index.html" <<'PY'
import re, sys
t = open(sys.argv[1], encoding="utf-8").read()
cfg = """mountScrollWorld(document.getElementById('world'), {
      brand: { name: 'Selftest Co.', href: '#top' }, hint: 'scroll to fly in',
      diveScroll: 1.3, connScroll: 0.9,
      sections: [
        { id:'farm', label:'Farm', still:'assets/scene0.webp', clip:'assets/vid/scene0.mp4', accent:'#8FB98A',
          eyebrow:'Step one', title:'It starts here.', body:'Placeholder scene.', tags:['A','B'] },
        { id:'kitchen', label:'Kitchen', still:'assets/scene1.webp', clip:'assets/vid/scene1.mp4', accent:'#E2A65C',
          eyebrow:'Step two', title:'Then this.', body:'Placeholder scene.', tags:[] },
        { id:'finale', label:'Shop', still:'assets/scene2.webp', clip:'assets/vid/scene2.mp4', accent:'#9B7EBD',
          eyebrow:'Finally', title:'The payoff.', body:'Placeholder scene.', tags:[],
          cta:{ primary:{label:'Get started', href:'#'} } },
      ],
      connectors: ['assets/vid/conn1.mp4', 'assets/vid/conn2.mp4'],
    });"""
t = re.sub(r"mountScrollWorld\(document\.getElementById\('world'\), \{[\s\S]*?\n    \}\);", lambda m: cfg, t, count=1)
assert "Selftest Co." in t, "template mount block not found"
open(sys.argv[2], "w", encoding="utf-8").write(t)
PY
echo "  ✓ index.html"

# 6) serve without byte ranges and drive it headless
PORT=$((20000 + RANDOM % 20000))
(cd "$OUT" && exec python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1) & SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 1
node - "http://127.0.0.1:$PORT/index.html" "$OUT" <<'JS'
const [url, out] = process.argv.slice(2);
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
(async () => {
  const b = await pw.chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  const total = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const vids = await p.evaluate(() => document.querySelectorAll('video').length);
  // 5 clips (3 dives + 2 connectors); bands are proportional to diveScroll/connScroll
  const bands = [1.3, 0.9, 1.3, 0.9, 1.3], sum = bands.reduce((a, c) => a + c, 0);
  let acc = 0; const seams = [];
  for (let k = 0; k < bands.length - 1; k++) { acc += bands[k]; seams.push(acc / sum); }
  const shot = async (frac, name) => {
    await p.evaluate(y => scrollTo(0, y), Math.round(frac * total));
    await p.waitForTimeout(900);
    await p.screenshot({ path: `${out}/${name}.png` });
    return p.evaluate(() => [...document.querySelectorAll('video')].map(v => ({
      src: (v.currentSrc || v.src || '').slice(0, 5), t: +v.currentTime.toFixed(2),
      seekEnd: v.seekable.length ? +v.seekable.end(0).toFixed(2) : 0,
      op: getComputedStyle(v).opacity })));
  };
  const states = {};
  states.mid0 = await shot(0.12, 'scroll-0.12');
  for (const [k, s] of seams.entries()) {
    states[`seam${k}-before`] = await shot(s - 0.012, `seam${k}-before`);
    states[`seam${k}-after`] = await shot(s + 0.012, `seam${k}-after`);
  }
  states.end = await shot(0.995, 'scroll-end');
  console.log(JSON.stringify({ total, vids, errs, states }, null, 0));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
JS
