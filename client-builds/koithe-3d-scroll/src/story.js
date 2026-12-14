// Scroll-scrubbed video sections: each clip is a folder of WebP frames drawn on a canvas.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const BG = '#F0EBE2';
export const CLIPS = { beans: 120, brew: 120, layers: 120, swirl: 120 };
const VW = 1280, VH = 720;

// exploded-view parts, in video coordinates of the last frame (0..1)
export const LAYERS = [
  { y: 0.11, t: 'Black straw', s: 'Wide bore, for the pearls' },
  { y: 0.225, t: 'Sealed KOI lid', s: 'Spill-proof, shake-ready' },
  { y: 0.31, t: 'Salted cream cap', s: 'Whipped fresh every hour' },
  { y: 0.41, t: 'Ice', s: 'None, less or normal' },
  { y: 0.55, t: 'Espresso + cold milk', s: 'Double shot, layered' },
  { y: 0.68, t: 'Golden Bubbles', s: 'Cooked in small batches' },
  { y: 0.86, t: 'The KOI cup', s: 'Recyclable PET' },
];

function sequence(canvas, name, count) {
  const ctx = canvas.getContext('2d');
  const imgs = new Array(count);
  let want = 0, drawn = null, started = false, dead = false;
  const map = { s: 1, ox: 0, oy: 0 };
  const src = (i) => { const k = `${name}/${String(i + 1).padStart(3, '0')}.webp`; return (window.__MEDIA && window.__MEDIA[k]) || 'media/' + k; };
  const nearest = (i) => {
    if (imgs[i]) return imgs[i];
    for (let d = 1; d < count; d++) { if (imgs[i - d]) return imgs[i - d]; if (imgs[i + d]) return imgs[i + d]; }
    return null;
  };
  function paint(force) {
    const i = Math.round(want * (count - 1)), im = nearest(i);
    if (!im) { ctx.fillStyle = BG; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
    if (im === drawn && !force) return;
    drawn = im;
    ctx.drawImage(im, map.ox, map.oy, VW * map.s, VH * map.s);
  }
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    // cover: subjects are centred, so cropping the sides on phones keeps them in view
    map.s = Math.max(canvas.width / VW, canvas.height / VH);
    map.ox = (canvas.width - VW * map.s) / 2; map.oy = (canvas.height - VH * map.s) / 2;
    map.css = { s: map.s / dpr, ox: map.ox / dpr, oy: map.oy / dpr };
    ctx.fillStyle = BG; ctx.fillRect(0, 0, canvas.width, canvas.height);
    paint(true);
  }
  function load() {
    if (started) return; started = true;
    // coarse-to-fine order: the whole clip becomes scrubbable quickly, detail fills in after
    const order = [], seen = new Set();
    for (const step of [24, 12, 6, 3, 1]) for (let i = 0; i < count; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
    if (!seen.has(count - 1)) order.splice(1, 0, count - 1);
    let k = 0;
    const next = () => {
      if (dead || k >= order.length) return;
      const i = order[k++], im = new Image();
      im.decoding = 'async';
      im.onload = () => { imgs[i] = im; paint(false); next(); };
      im.onerror = next;
      im.src = src(i);
    };
    for (let n = 0; n < 6; n++) next();
  }
  return { load, resize, set(p) { want = p; paint(false); }, map, kill() { dead = true; } };
}

// Map a point in video space (0..1) to CSS pixels inside the canvas box.
export function toScreen(seq, x, y) {
  const m = seq.map.css; return { x: m.ox + x * VW * m.s, y: m.oy + y * VH * m.s };
}

/* ---------- markup ---------- */
export function storyHTML(o) {
  return `<section class="hs hs-${o.clip}${o.cls ? ' ' + o.cls : ''}" data-clip="${o.clip}" style="--len:${o.len || 300}vh">
    <div class="hs-pin">
      <div class="hs-back" aria-hidden="true">${o.back || ''}</div>
      <canvas class="hs-cv"></canvas>
      ${o.clip === 'layers' ? `<div class="hs-labels">${LAYERS.map((l, i) => `<div class="lbl" style="--i:${i}"><i></i><b>${l.t}</b><span>${l.s}</span></div>`).join('')}</div>` : ''}
      <div class="hs-front">${o.front || ''}</div>
    </div>
  </section>`;
}

/* ---------- behaviour ---------- */
let live = [];
export function killStories() {
  live.forEach((x) => x.kill()); live = [];
  ScrollTrigger.getAll().forEach((t) => t.kill());
}

export function initStories(root) {
  const secs = [...root.querySelectorAll('.hs')];
  secs.forEach((sec) => {
    const clip = sec.dataset.clip, cv = sec.querySelector('.hs-cv');
    const seq = sequence(cv, clip, CLIPS[clip]); seq.resize(); live.push(seq);
    const lbls = [...sec.querySelectorAll('.lbl')];
    const placeLabels = () => {
      const narrow = innerWidth < 700;
      lbls.forEach((el, i) => {
        const side = i % 2 ? -1 : 1;
        const p = toScreen(seq, 0.5 + side * (narrow ? 0.062 : 0.075), LAYERS[i].y);
        el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
        el.classList.toggle('left', side < 0);
      });
    };
    placeLabels();
    // start loading a little before the section arrives
    ScrollTrigger.create({ trigger: sec, start: 'top 250%', once: true, onEnter: seq.load });
    ScrollTrigger.create({
      trigger: sec, start: 'top top', end: 'bottom bottom',
      onUpdate: (st) => {
        seq.set(st.progress);
        if (lbls.length) lbls.forEach((el, i) => el.classList.toggle('on', st.progress > 0.72 + i * 0.03));
      },
    });
    const ro = () => { seq.resize(); placeLabels(); };
    window.addEventListener('resize', ro);
    live.push({ kill: () => window.removeEventListener('resize', ro) });

    // text choreography: elements with data-in / data-out are faded by scroll progress
    const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
    tl.to({}, { duration: 1 }, 0);
    sec.querySelectorAll('[data-in]').forEach((el) => {
      const [a, b] = el.dataset.in.split(',').map(Number);
      tl.fromTo(el, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: b - a, ease: 'power2.out' }, a);
    });
    sec.querySelectorAll('[data-out]').forEach((el) => {
      const [a, b] = el.dataset.out.split(',').map(Number);
      tl.to(el, { autoAlpha: 0, y: -60, duration: b - a, ease: 'power1.in' }, a);
    });
    sec.querySelectorAll('[data-slide]').forEach((el) => {
      const d = +el.dataset.slide;
      tl.fromTo(el, { xPercent: d }, { xPercent: -d, duration: 1, ease: 'none' }, 0);
    });
  });
}
