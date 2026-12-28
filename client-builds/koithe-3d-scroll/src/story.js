// Scroll-scrubbed video sections: each clip is a folder of WebP frames drawn on a canvas.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clip, stage } from './frames.js';

gsap.registerPlugin(ScrollTrigger);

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

// one clip on its own pinned stage, always covering the screen
function sequence(base, cut, name) {
  const c = clip(name), st = stage(base, cut), map = { css: { s: 1, ox: 0, oy: 0 } };
  let want = 0, now = 0, dead = false;
  const paint = (t, ms) => {
    if (dead) return;
    now += (want - now) * (1 - Math.exp(-ms / 95)); if (Math.abs(want - now) < 0.0002) now = want;
    c.warm(Math.floor(now * 119), want >= now ? 1 : -1);
    st.draw([{ clip: c, f: now, a: 1, x: map.css.ox, y: map.css.oy, w: VW * map.css.s }]);
  };
  function resize() { st.resize(); const ex = name === 'layers', s = Math.max(st.w / VW, st.h / VH) * (ex ? 0.9 : 1.01); map.css = { s, ox: (st.w - VW * s) / 2, oy: (st.h - VH * s) / 2 + (ex ? st.h * 0.035 : 0) }; }
  gsap.ticker.add(paint);
  return { load: c.load, resize, set(p) { want = p; }, map, kill() { dead = true; gsap.ticker.remove(paint); } };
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
      <canvas class="hs-cv"></canvas><canvas class="hs-cut"></canvas>
      ${o.clip === 'layers' ? `<div class="hs-labels">${LAYERS.map((l, i) => `<div class="lbl" style="--i:${i}"><i></i><b>${l.t}</b><span>${l.s}</span></div>`).join('')}</div>` : ''}
      <div class="hs-front">${o.front || ''}</div>
    </div>
  </section>`;
}

/* ---------- behaviour ---------- */
let live = [];
export const onLeave = (kill) => live.push({ kill });
export function killStories() {
  live.forEach((x) => x.kill()); live = [];
  ScrollTrigger.getAll().forEach((t) => t.kill());
}

export function initStories(root) {
  const secs = [...root.querySelectorAll('.hs')];
  secs.forEach((sec) => {
    const name = sec.dataset.clip, cv = sec.querySelector('.hs-cv');
    const seq = sequence(cv, sec.querySelector('.hs-cut'), name); seq.resize(); live.push(seq);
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
