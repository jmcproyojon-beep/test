// Frame sequences: a clip is 120 WebP frames plus 120 small alpha mattes of the product.
// Two canvases are painted from them: the full frame (multiplied over the page, so shadows and
// clear glass pick up the colour behind) and the cut-out product on top, so type can sit BEHIND the cup.
export const BG = '#F0EBE2';
export const VW = 1280, VH = 720, COUNT = 120;

const url = (k) => (window.__MEDIA && window.__MEDIA[k]) || 'media/' + k;
// frames that move little enough to be blended into the next one (fast ones would ghost)
const CALM = { beans: (i) => i < 14 || i > 88, brew: () => true, layers: (i) => i < 10 || i > 62, swirl: (i) => i > 96 };
const cache = new Map();

export function clip(name) {
  if (cache.has(name)) return cache.get(name);
  const imgs = new Array(COUNT), mats = new Array(COUNT), bmp = new Map(), busy = new Set();
  let started = false, at = 0;
  const c = { name, version: 0, load, frame, mask, warm };

  function load() {
    if (started) return; started = true;
    // coarse to fine: the whole clip can be scrubbed early, detail fills in after
    const order = [], seen = new Set();
    for (const step of [24, 12, 6, 3, 1]) for (let i = 0; i < COUNT; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
    let k = 0;
    const one = (src, put) => new Promise((ok) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { put(im); ok(); }; im.onerror = () => { put(null); ok(); }; im.src = src; });
    const next = async () => {
      if (k >= order.length) return;
      const i = order[k++], f = String(i + 1).padStart(3, '0') + '.webp';
      await Promise.all([one(url(`${name}/${f}`), (im) => { imgs[i] = im; }), one(url(`${name}-m/${f}`), (im) => { mats[i] = im; })]);
      c.version++; next();
    };
    for (let n = 0; n < 6; n++) next();
  }
  // nearest loaded frame that has both picture and matte
  function near(i) {
    const ok = (j) => imgs[j] && mats[j] !== undefined; // a clip without mattes still plays, just without the cut-out
    if (ok(i)) return i;
    for (let d = 1; d < COUNT; d++) { if (ok(i - d)) return i - d; if (ok(i + d)) return i + d; }
    return -1;
  }
  function frame(i) { const j = near(i); return j < 0 ? null : bmp.get(j) || imgs[j]; }
  function mask(i) { const j = near(i); return j < 0 ? null : mats[j]; }
  // decode a few frames ahead of the playhead off the main thread, and drop the far ones
  function warm(i, dir) {
    at = i;
    if (!window.createImageBitmap) return;
    for (let n = -2; n <= 9; n++) {
      const j = i + n * dir;
      if (j < 0 || j >= COUNT || !imgs[j] || bmp.has(j) || busy.has(j)) continue;
      busy.add(j);
      createImageBitmap(imgs[j]).then((b) => { bmp.set(j, b); busy.delete(j); trim(); }, () => busy.delete(j));
    }
  }
  function trim() {
    if (bmp.size <= 22) return;
    [...bmp.keys()].sort((a, b) => Math.abs(b - at) - Math.abs(a - at)).slice(0, bmp.size - 22).forEach((j) => { bmp.get(j).close(); bmp.delete(j); });
  }
  cache.set(name, c);
  return c;
}

// soft edge strips, used when a frame is drawn smaller than the screen
function strip(vertical) {
  const s = document.createElement('canvas'); s.width = vertical ? 1 : 64; s.height = vertical ? 64 : 1;
  const x = s.getContext('2d'), g = x.createLinearGradient(0, 0, vertical ? 0 : 64, vertical ? 64 : 0);
  g.addColorStop(0, 'rgba(240,235,226,1)'); g.addColorStop(0.25, 'rgba(240,235,226,.86)'); g.addColorStop(1, 'rgba(240,235,226,0)');
  x.fillStyle = g; x.fillRect(0, 0, s.width, s.height); return s;
}
let sv, sh;
function feather(ctx, x, y, w, h, W, H) {
  sv = sv || strip(true); sh = sh || strip(false);
  const fx = w * 0.2, fy = h * 0.1;
  if (y > 1) ctx.drawImage(sv, x, y - 1, w, fy);
  if (y + h < H - 1) { ctx.save(); ctx.translate(0, y + h + 1); ctx.scale(1, -1); ctx.drawImage(sv, x, 0, w, fy * 1.6); ctx.restore(); }
  if (x > 1) ctx.drawImage(sh, x - 1, y, fx, h);
  if (x + w < W - 1) { ctx.save(); ctx.translate(x + w + 1, 0); ctx.scale(-1, 1); ctx.drawImage(sh, 0, y, fx, h); ctx.restore(); }
}

export function stage(base, cut) {
  const bx = base.getContext('2d'), cx = cut.getContext('2d');
  const tmp = document.createElement('canvas'), tx = tmp.getContext('2d');
  const st = { w: 0, h: 0, k: 1, resize, draw };
  let last = '';
  function resize() {
    const w = base.clientWidth, h = base.clientHeight;
    // frames are 1280px wide: more backing pixels than this only cost speed
    st.k = Math.min(window.devicePixelRatio || 1, Math.max(1, 1920 / Math.max(w, 1)), 2);
    st.w = w; st.h = h; last = '';
    for (const c of [base, cut, tmp]) { c.width = Math.round(w * st.k); c.height = Math.round(h * st.k); }
    bx.fillStyle = '#fff'; bx.fillRect(0, 0, base.width, base.height);
  }
  // layers: [{ clip, f: 0..1, x, y, w (CSS px box, 16:9), a: opacity }]; ink(ctx, k) can paint onto the product only
  function draw(layers, ink, inkKey = '') {
    const key = inkKey + layers.map((l) => [l.clip.name, (l.f * (COUNT - 1)).toFixed(2), l.x.toFixed(1), l.y.toFixed(1), l.w.toFixed(1), l.a.toFixed(2), l.clip.version < COUNT ? l.clip.version : 'ok'].join()).join('|');
    if (key === last) return; last = key;
    const W = base.width, H = base.height, k = st.k;
    bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = 1; bx.fillStyle = BG; bx.fillRect(0, 0, W, H); cx.clearRect(0, 0, W, H);
    for (const l of layers) {
      if (l.a <= 0.004) continue;
      const x = l.x * k, y = l.y * k, w = l.w * k, h = w * VH / VW;
      if (x > W || y > H || x + w < 0 || y + h < 0) continue;
      const p = l.f * (COUNT - 1), calm = (CALM[l.clip.name] || (() => true))(p), i = calm ? Math.floor(p) : Math.round(p), t = calm ? p - i : 0, A = l.clip.frame(i); if (!A) continue;
      // picture: this frame blended into the next one, so slow scrolling never steps
      tx.globalCompositeOperation = 'source-over'; tx.globalAlpha = 1;
      tx.fillStyle = BG; tx.fillRect(0, 0, W, H);
      tx.drawImage(A, x, y, w, h);
      const B = t > 0.03 && i + 1 < COUNT && l.clip.frame(i + 1);
      if (B) { tx.globalAlpha = t; tx.drawImage(B, x, y, w, h); tx.globalAlpha = 1; }
      feather(tx, x, y, w, h, W, H);
      // 'darken' lets two clips share the same paper without a seam
      bx.globalCompositeOperation = 'darken'; bx.globalAlpha = l.a; bx.drawImage(tmp, 0, 0); bx.globalAlpha = 1;
      // cut-out: keep only the product
      const m = l.clip.mask(t > 0.5 ? i + 1 : i);
      if (!m) continue;
      tx.globalCompositeOperation = 'destination-in'; tx.drawImage(m, x, y, w, h);
      tx.globalCompositeOperation = 'destination-out'; feather(tx, x, y, w, h, W, H);
      cx.globalAlpha = l.a; cx.drawImage(tmp, 0, 0); cx.globalAlpha = 1;
    }
    // divide out the paper colour: it becomes white, so any page colour shows through true
    bx.globalCompositeOperation = 'color-dodge'; bx.fillStyle = '#0F141D'; bx.fillRect(0, 0, W, H);
    if (ink) { cx.save(); cx.globalCompositeOperation = 'source-atop'; ink(cx, k); cx.restore(); }
  }
  return st;
}
