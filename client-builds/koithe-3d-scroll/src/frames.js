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
  const c = { name, load, frame, mask, warm, rest: () => rest(), near: (i) => near(i) };

  function load() {
    if (started) return; started = true;
    // coarse to fine: the whole clip can be scrubbed early, detail fills in after
    const order = [], seen = new Set();
    for (const step of [24, 12, 6, 3, 1]) for (let i = 0; i < COUNT; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
    let k = 0;
    const viaImg = (src) => new Promise((ok) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
    // compressed blobs are decoded off the main thread; plain images are the fallback (e.g. index.html opened from disk)
    const one = async (src, put) => {
      if (window.createImageBitmap && (src.startsWith('data:') || location.protocol !== 'file:')) {
        try { const r = await fetch(src); if (r.ok) return put(await r.blob()); if (r.status === 404) return put(null); } catch (e) { /* fall through */ }
      }
      put(await viaImg(src));
    };
    const next = async () => {
      if (k >= order.length) return;
      const i = order[k++], f = String(i + 1).padStart(3, '0') + '.webp';
      await Promise.all([one(url(`${name}/${f}`), (im) => { imgs[i] = im; }), one(url(`${name}-m/${f}`), (im) => { mats[i] = im; })]);
      next();
    };
    for (let n = 0; n < 6; n++) next();
  }
  const isImg = (x) => x instanceof HTMLImageElement;
  const ready = (j) => bmp.has(j) || (isImg(imgs[j]) && (isImg(mats[j]) || mats[j] === null));
  // nearest frame that can be drawn right now
  function near(i) {
    if (ready(i)) return i;
    for (let d = 1; d < COUNT; d++) { if (ready(i - d)) return i - d; if (ready(i + d)) return i + d; }
    return -1;
  }
  function frame(i) { const j = near(i); return j < 0 ? null : bmp.has(j) ? bmp.get(j)[0] : imgs[j]; }
  function mask(i) { const j = near(i); return j < 0 ? null : bmp.has(j) ? bmp.get(j)[1] : mats[j]; }
  // decode a few frames ahead of the playhead off the main thread, and drop the far ones
  function warm(i, dir) {
    at = i;
    if (!window.createImageBitmap) return;
    let want = [];
    for (let n = -2; n <= 9; n++) want.push(i + n * dir);
    // nothing decoded nearby yet (fast jump, still loading): start from the closest frame that has arrived
    for (let d = 0; d < COUNT && want.every((j) => !imgs[j]); d++) want.push(i - d, i + d);
    for (const j of want) {
      if (j < 0 || j >= COUNT || !imgs[j] || mats[j] === undefined || bmp.has(j) || busy.has(j) || busy.size > 5) continue;
      busy.add(j);
      Promise.all([createImageBitmap(imgs[j]), mats[j] ? createImageBitmap(mats[j]) : null])
        .then((b) => { bmp.set(j, b); busy.delete(j); trim(); }, () => busy.delete(j));
    }
  }
  // off screen: give the memory back, keep a few so it can restart at once
  const rest = () => trim(4);
  function trim(keep = 24) {
    if (bmp.size <= keep) return;
    [...bmp.keys()].sort((a, b) => Math.abs(b - at) - Math.abs(a - at)).slice(0, bmp.size - keep).forEach((j) => { bmp.get(j).forEach((x) => x && x.close()); bmp.delete(j); });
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
  const st = { w: 0, h: 0, k: 1, q: 1, resize, draw, pace };
  let last = '';
  function resize() {
    const w = base.clientWidth, h = base.clientHeight;
    // frames are 1280px wide: more backing pixels than this only cost speed
    st.k = Math.min(window.devicePixelRatio || 1, Math.max(1, 1920 / Math.max(w, 1)), 2) * st.q;
    st.w = w; st.h = h; last = '';
    for (const c of [base, cut, tmp]) { c.width = Math.round(w * st.k); c.height = Math.round(h * st.k); }
    bx.fillStyle = '#fff'; bx.fillRect(0, 0, base.width, base.height);
  }
  // slow device: trade a little sharpness for a steady frame rate
  let slow = 0;
  function pace(ms) {
    if (ms > 200) return; // tab was hidden
    slow = Math.max(0, slow + (ms > 24 ? 1 : -0.5));
    if (slow > 30 && st.q > 0.6) { st.q *= 0.8; slow = 0; resize(); }
  }
  // layers: [{ clip, f: 0..1, x, y, w (CSS px box, 16:9), a: opacity }]; ink(ctx, k) can paint onto the product only
  function draw(layers, ink, inkKey = '') {
    const key = inkKey + layers.map((l) => [l.clip.name, (l.f * (COUNT - 1)).toFixed(2), l.x.toFixed(1), l.y.toFixed(1), l.w.toFixed(1), l.a.toFixed(2), l.clip.near(Math.round(l.f * (COUNT - 1)))].join()).join('|');
    if (key === last) return; last = key;
    const W = base.width, H = base.height, k = st.k;
    bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = 1; bx.fillStyle = BG; bx.fillRect(0, 0, W, H); cx.clearRect(0, 0, W, H);
    const live = [];
    for (const l of layers) {
      if (l.a <= 0.004) continue;
      const x = l.x * k, y = l.y * k, w = l.w * k, h = w * VH / VW;
      if (x > W || y > H || x + w < 0 || y + h < 0) continue;
      const p = l.f * (COUNT - 1), calm = (CALM[l.clip.name] || (() => true))(p), i = calm ? Math.floor(p) : Math.round(p), t = calm ? p - i : 0, A = l.clip.frame(i);
      if (A) live.push({ A, B: t > 0.03 && i + 1 < COUNT && l.clip.frame(i + 1), t, m: l.clip.mask(t > 0.5 ? i + 1 : i), x, y, w, h, a: l.a });
    }
    const solo = live.length === 1 && live[0].a > 0.996;
    // picture: a frame blended into the next one, so slow scrolling never steps
    const pic = (c, l) => {
      c.globalAlpha = 1; c.drawImage(l.A, l.x, l.y, l.w, l.h);
      if (l.B) { c.globalAlpha = l.t; c.drawImage(l.B, l.x, l.y, l.w, l.h); c.globalAlpha = 1; }
    };
    const inner = (l) => l.x > 1 || l.y > 1 || l.x + l.w < W - 1 || l.y + l.h < H - 1; // an edge of the frame is on screen
    for (const l of live) {
      if (solo) {
        // one clip on screen (nearly always): paint straight to the two canvases
        pic(bx, l); if (inner(l)) feather(bx, l.x, l.y, l.w, l.h, W, H);
        if (!l.m) continue;
        cx.drawImage(l.m, l.x, l.y, l.w, l.h); cx.globalCompositeOperation = 'source-in'; cx.drawImage(l.A, l.x, l.y, l.w, l.h);
        if (l.B) { cx.globalCompositeOperation = 'source-atop'; cx.globalAlpha = l.t; cx.drawImage(l.B, l.x, l.y, l.w, l.h); cx.globalAlpha = 1; }
        if (inner(l)) { cx.globalCompositeOperation = 'destination-out'; feather(cx, l.x, l.y, l.w, l.h, W, H); }
        cx.globalCompositeOperation = 'source-over'; continue;
      }
      tx.globalCompositeOperation = 'source-over'; tx.fillStyle = BG; tx.fillRect(0, 0, W, H);
      pic(tx, l); feather(tx, l.x, l.y, l.w, l.h, W, H);
      // 'darken' lets two clips share the same paper without a seam
      bx.globalCompositeOperation = 'darken'; bx.globalAlpha = l.a; bx.drawImage(tmp, 0, 0); bx.globalAlpha = 1;
      if (!l.m) continue;
      tx.globalCompositeOperation = 'destination-in'; tx.drawImage(l.m, l.x, l.y, l.w, l.h);
      tx.globalCompositeOperation = 'destination-out'; feather(tx, l.x, l.y, l.w, l.h, W, H);
      cx.globalAlpha = l.a; cx.drawImage(tmp, 0, 0); cx.globalAlpha = 1;
    }
    // divide out the paper colour: it becomes white, so any page colour shows through true
    bx.globalCompositeOperation = 'color-dodge'; bx.fillStyle = '#0F141D'; bx.fillRect(0, 0, W, H);
    if (ink) { cx.save(); cx.globalCompositeOperation = 'source-atop'; ink(cx, k); cx.restore(); }
  }
  return st;
}
