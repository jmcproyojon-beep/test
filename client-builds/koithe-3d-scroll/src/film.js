// Home film: the four KOI clips joined into one continuous shot on a single pinned stage.
//   beans fall -> camera follows them down into the cup -> pulls back to the finished drink ->
//   it comes apart, closes again -> slides on to the signature cold brew.
// One eased number `s` (screens scrolled) drives picture, colour, type and labels, so it all plays backwards too.
import gsap from 'gsap';
import { clip, stage, VW, VH } from './frames.js';
import { LAYERS } from './story.js';

const END = 12.4;                       // screens of story before the menu slides over
const CHAPTERS = [['Beans', 0], ['Pour', 4.7], ['Inside', 8.75], ['Cream', 12.1]];
const chars = (t) => [...t].map((c) => (c === ' ' ? '<span class="ch">&nbsp;</span>' : `<span class="ch">${c}</span>`)).join('');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (t) => t * t * (3 - 2 * t);
// value of a [s, v] table at s; eased between keys unless `lin`
const at = (tab, s, lin) => {
  if (s <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (s <= tab[i][0]) {
    const [a, va] = tab[i - 1], [b, vb] = tab[i]; let t = (s - a) / (b - a); if (!lin) t = smooth(t); return va + (vb - va) * t;
  }
  return tab[tab.length - 1][1];
};

export function filmHTML() {
  return `<section class="film" style="--end:${END}">
    <div class="film-pin">
      <div class="film-bg"><i class="iris i1"></i><i class="iris i2"></i></div>
      <div class="film-back" aria-hidden="true">
        <div class="giant fw w-hero h1"><span class="gl">${chars('Wake')}</span></div>
        <div class="giant fw w-hero h2"><span class="gl">${chars('the beans')}</span></div>
        <div class="giant fw w-esp" data-w="3.45,4.0,5.75,6.1">${chars('Espresso')}</div>
        <div class="giant fw w-in"><span class="a">In</span><span class="b">side</span></div>
        <div class="giant fw w-cold" data-w="10.15,10.7">${chars('Cold brew')}</div>
      </div>
      <canvas class="film-base" aria-hidden="true"></canvas>
      <canvas class="film-cut" aria-hidden="true"></canvas>
      <div class="hs-labels">${LAYERS.map((l) => `<div class="lbl"><i></i><b>${l.t}</b><span>${l.s}</span></div>`).join('')}</div>
      <div class="film-fly" aria-hidden="true">${[[86, 150, 0.8, 150, 5], [74, 205, 0.55, 64, 0], [66, 240, 0.7, 84, 1], [91, 275, 0.6, 96, 2], [4, 320, 0.85, 160, 6]].map(([x, y, v, w, b]) => `<i data-y="${y}" data-v="${v}" style="left:${x}%;width:${w}px;height:${w}px;filter:blur(${b}px)"></i>`).join('')}</div>
      <div class="film-front">
        <h1 class="sr">Wake the beans. Handcrafted coffee at KOI Thé, Dhaka</h1>
        <div class="hero-side" data-out="0.15,0.7">
          <div class="eyebrow">KOI Thé · Dhaka</div>
          <p>Handcrafted coffee, brewed fresh in five Dhaka stores. Every cup starts with a single bean.</p>
          <div class="cta"><a class="pill" href="#/menu">Order now</a><a class="ghost" href="#/menu">See the menu →</a></div>
        </div>
        <div class="hint" data-out="0.05,0.35"><i></i>Scroll</div>
        <div class="step st-l" data-in="1.75,2.1" data-out="2.75,3.0"><span class="n">01</span><h2>Ground fresh,<br><em>for every cup.</em></h2><p>Roasted beans are ground the moment you order, never ahead of time.</p></div>
        <div class="step st-l" data-in="4.0,4.4" data-out="5.5,5.85"><span class="n">02</span><h2>Espresso meets<br><em>cold milk.</em></h2><p>A double shot poured over ice and fresh milk. Watch it marble.</p></div>
        <div class="step st-r" data-in="4.5,4.9" data-out="5.5,5.85"><div class="stat"><b data-count="18">18</b><span>grams of coffee<br>in every double shot</span></div></div>
        <div class="step st-l" data-in="6.75,7.05" data-out="7.7,8.0"><span class="n">03</span><h2>Seven layers.<br><em>One cup.</em></h2><p>Every layer has a job. Watch it come apart.</p></div>
        <div class="step st-l" data-in="10.75,11.1"><span class="n">04</span><h2>Cream goes<br><em>on last.</em></h2><p>Cold brew over ice, then a salted cream cap. Sip through both layers.</p></div>
        <a class="step st-r feat-buy" href="#/product/salted-cream-cold-brew" data-in="11.45,11.8"><span class="eyebrow">Signature</span><b class="fname"><span class="nm-a">Salted Cream</span><span class="nm-b">Cold Brew</span></b><span class="pill dark">Order · Tk 380</span></a>
      </div>
      <nav class="film-nav" aria-label="Story chapters">${CHAPTERS.map(([t, s]) => `<button type="button" data-s="${s}"><span>${t}</span><i></i></button>`).join('')}</nav>
    </div>
  </section>`;
}

/* ---------- the edit: when each clip plays (s -> position in clip) ---------- */
const F = {
  beans: [[0, 0], [0.25, 0.1], [0.9, 0.3], [1.45, 0.5], [1.95, 0.67], [3.5, 0.98]],
  brew: [[2.7, 0], [3.6, 0.05], [4.4, 0.32], [5.0, 0.6], [5.6, 0.86], [6.3, 1]],
  layers: [[6.0, 0], [6.8, 0.03], [7.3, 0.16], [8.0, 0.4], [8.35, 0.5], [9.05, 0.54], [9.75, 0.02], [10.4, 0]],
  swirl: [[9.6, 0], [10.25, 0.06], [10.9, 0.34], [11.4, 0.62], [12.0, 0.92], [END, 1]],
};

export function initFilm(root) {
  const sec = root.querySelector('.film'), pin = sec.querySelector('.film-pin'), $$ = (q) => [...sec.querySelectorAll(q)], $ = (q) => sec.querySelector(q);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = stage($('.film-base'), $('.film-cut'));
  const C = { beans: clip('beans'), brew: clip('brew'), layers: clip('layers'), swirl: clip('swirl') };
  const lbls = $$('.lbl'), navs = $$('.film-nav button'), fly = $$('.film-fly i'), heroCh = $$('.h2 .ch'), i1 = $('.i1'), i2 = $('.i2'), back = $('.film-back');
  let s = 0, goal = 0, dir = 1, W = 1, H = 1, tall = false, cover = 1, on = true, dead = false, px = 0, py = 0, mx = 0, my = 0, t0 = performance.now(), font = '';
  const intro = { z: calm ? 1 : 1.35 };

  /* ----- type choreography on one paused timeline, read by s ----- */
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  tl.to({}, { duration: END + 1 }, 0);
  const rng = (v) => v.split(',').map(Number);
  $$('[data-in]').forEach((el) => {
    const [a, b] = rng(el.dataset.in);
    tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: (b - a) * 0.6 }, a);
    tl.fromTo([...el.children], { y: 46 }, { y: 0, duration: b - a, stagger: 0.05, ease: 'power3.out' }, a);
  });
  $$('[data-out]').forEach((el) => { const [a, b] = rng(el.dataset.out); tl.fromTo(el, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -50, duration: b - a, ease: 'power1.in', immediateRender: false }, a); });
  $$('[data-w]').forEach((el) => {
    const [a, b, c, d] = rng(el.dataset.w), ch = el.querySelectorAll('.ch'), n = ch.length;
    tl.fromTo(ch, { yPercent: 115 }, { yPercent: 0, duration: (b - a) * 0.7, stagger: (b - a) * 0.6 / n, ease: 'power3.out' }, a);
    if (c) tl.to(ch, { yPercent: -115, duration: (d - c) * 0.7, stagger: (d - c) * 0.3 / n, ease: 'power2.in' }, c);
  });
  // headline parts as the bean cracks open
  tl.fromTo('.h1 .gl', { xPercent: 0, autoAlpha: 1 }, { xPercent: -70, autoAlpha: 0, duration: 0.75, ease: 'power2.in' }, 0.12);
  tl.fromTo('.h2 .gl', { xPercent: 0, autoAlpha: 1 }, { xPercent: 45, autoAlpha: 0, duration: 0.75, ease: 'power2.in' }, 0.12);
  // IN | SIDE is pulled apart by the cup
  tl.fromTo('.w-in', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 6.55);
  tl.fromTo('.w-in .a', { xPercent: 0 }, { xPercent: -60, duration: 1.3, ease: 'power2.inOut' }, 6.8);
  tl.fromTo('.w-in .b', { xPercent: 0 }, { xPercent: 60, duration: 1.3, ease: 'power2.inOut' }, 6.8);
  tl.to('.w-in', { autoAlpha: 0, duration: 0.35 }, 7.8);
  const cnt = $('[data-count]'), num = { v: 0 };
  tl.fromTo(num, { v: 0 }, { v: 18, duration: 0.5, ease: 'power2.out', onUpdate: () => { cnt.textContent = Math.round(num.v); } }, 4.55);

  /* ----- where each clip sits on screen ----- */
  // box whose video point (u,v) lands on screen point (X,Y) at zoom z
  const box = (z, u, v, X, Y) => { const w = cover * z, h = w * VH / VW; return { x: X - u * w, y: Y - v * h, w }; };
  function shots() {
    const out = [], T = tall;
    if (s < 3.75) {
      const live = clamp(1 - s / 0.35), idle = calm ? 0 : live * 0.045 * (1 - Math.cos((performance.now() - t0) / 1500));
      const tilt = at([[2.75, 0], [3.65, 1]], s), z = (T ? 0.62 : 1) * intro.z * at([[0, 0.96], [0.9, 1.06], [1.6, 1.1], [3.6, 1.14]], s);
      const b = box(z, 0.5, T ? 0.42 : 0.5, W / 2 + mx * 10, (T ? H * 0.33 : H / 2) + my * 8);
      // the falling column has to reach past the bottom edge on phones
      b.y -= tilt * H * 1.02; out.push({ clip: C.beans, f: clamp(at(F.beans, s, 1) + idle), a: at([[3.3, 1], [3.7, 0]], s), ...b });
    }
    if (s > 2.75 && s < 6.6) {
      const tilt = 1 - at([[2.75, 0], [3.65, 1]], s), back = at([[5.85, 1], [6.75, T ? 0.5 : 0.44]], s), Z = T ? 0.6 : 1.03;
      const rim = brewRim(); // zoom out around the rim, so the next cup can take over in the same place
      out.push({ clip: C.brew, f: at(F.brew, s, 1), a: at([[5.95, 1], [6.35, 0]], s), ...shift(box(Z * back, 0.51, 0.3, rim.x + mx * 8, rim.y + my * 6), 0, tilt * H * 0.98) });
    }
    if (s > 5.9 && s < 10.6) {
      const Zf = T ? 0.72 : 0.9, rim = brewRim(), k = at([[5.85, 0], [6.75, 1]], s), Zb = (T ? 0.6 : 1.03) * 2.45;
      const z = Zb + (Zf - Zb) * k, gone = at([[9.75, 0], [10.45, 1]], s);
      const end = { x: W / 2, y: T ? H * 0.41 : H * 0.545 }; // centre of the frame at rest
      const h = cover * z * VH / VW, tx = rim.x + (end.x - rim.x) * k, ty0 = rim.y, ty1 = end.y - 0.07 * h;
      out.unshift({ clip: C.layers, f: at(F.layers, s, 1), a: 1, ...shift(box(z, 0.5, 0.43, tx + mx * 8, ty0 + (ty1 - ty0) * k + my * 6), -gone * (W * 0.5 + cover * z * 0.2), 0) });
    }
    if (s > 9.7) {
      const come = 1 - at([[9.75, 0], [10.5, 1]], s), z = (T ? 0.72 : 1) * at([[10.5, 1], [END, 1.05]], s);
      const h = cover * z * VH / VW;
      const y = T ? H * 0.72 - h : H - h; // cup stands on the bottom edge
      out.push({ clip: C.swirl, f: at(F.swirl, s, 1), a: 1, x: W / 2 - cover * z / 2 + mx * 8 + come * (W * 0.5 + cover * z * 0.2), y: y + my * 6 + 6, w: cover * z });
    }
    return out;
  }
  const shift = (b, x, y) => { b.x += x; b.y += y; return b; };
  const brewRim = () => (tall ? { x: W / 2, y: H * 0.26 } : { x: W * 0.505, y: 0.305 * cover * 1.03 * VH / VW });

  // the headline turns yellow where it crosses the bean
  function ink(ctx, k) {
    const o = pin.getBoundingClientRect(); ctx.scale(k, k); ctx.font = font; ctx.fillStyle = '#FDDA36'; ctx.textBaseline = 'alphabetic';
    const gl = heroCh[0].parentElement, r0 = gl.getBoundingClientRect(); ctx.globalAlpha = +getComputedStyle(gl).opacity;
    ctx.beginPath(); ctx.rect(r0.left - o.left, r0.top - o.top, r0.width, r0.height); ctx.clip();
    for (const c of heroCh) {
      const r = c.getBoundingClientRect(), m = ctx.measureText('H'), t = c.textContent.toUpperCase();
      ctx.fillText(t, r.left - o.left, r.top - o.top + r.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
    }
  }

  function resize() {
    W = pin.clientWidth; H = pin.clientHeight; tall = W / H < 0.85; cover = Math.max(W, H * VW / VH);
    st.resize(); const cs = getComputedStyle(heroCh[0]); font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    read(); s = goal;
  }
  function read() {
    const r = sec.getBoundingClientRect(), span = sec.offsetHeight - 2 * pin.clientHeight;
    goal = clamp(-r.top / span * END, 0, END); on = r.bottom > 0 && r.top < innerHeight;
    // fetch the next clip while the current one plays
    C.beans.load(); if (goal > 0.02) C.brew.load(); if (goal > 2.2) C.layers.load(); if (goal > 5) C.swirl.load();
  }
  let chap = -1;
  function tick(time, dms) {
    if (dead || !on) return;
    const e = calm ? 1 : 1 - Math.exp(-dms / 95), d = goal - s; if (Math.abs(d) > 1e-4) dir = d > 0 ? 1 : -1;
    s = Math.abs(d) < 0.0004 ? goal : s + d * e;
    mx += (px - mx) * 0.06; my += (py - my) * 0.06;
    if (tl.time() !== s) tl.time(s);
    const list = shots(), hero = s < 1;
    if (Math.abs(d) > 0.002 && s > 0.1) st.pace(dms);
    Object.values(C).forEach((c) => list.some((l) => l.clip === c) || c.rest());
    list.forEach((l) => l.clip.warm(Math.floor(l.f * 119), l.clip === C.layers && s > 9 ? -dir : dir));
    st.draw(list, hero && ink, hero ? (heroCh[0].getBoundingClientRect().top | 0) + '_' + (heroCh[8].getBoundingClientRect().top | 0) + '_' + s.toFixed(4) : '');
    // page colour opens as a circle from the cup
    i1.style.transform = `translate(-50%,-50%) scale(${(3 * at([[3.0, 0], [3.95, 1], [5.85, 1], [6.7, 0.17], [7.3, 0.17], [7.9, 0]], s)).toFixed(4)})`;
    i2.style.transform = `translate(-50%,-50%) scale(${(3 * at([[9.75, 0], [10.7, 1]], s)).toFixed(4)})`;
    back.style.transform = `translate3d(${(-mx * 16).toFixed(1)}px,${(-my * 10).toFixed(1)}px,0)`;
    for (const f of fly) {
      const y = f.dataset.y / 100 - s * f.dataset.v, show = !tall && y > -0.3 && y < 1.05;
      f.style.display = show ? '' : 'none';
      if (show) f.style.transform = `translate3d(${(-mx * 40 * f.dataset.v).toFixed(1)}px,${(H * y).toFixed(1)}px,0) rotate(${(s * 130 * f.dataset.v).toFixed(1)}deg)`;
    }
    const L = list.find((l) => l.clip === C.layers);
    if (L) lbls.forEach((el, i) => {
      const left = i % 2, h = L.w * VH / VW, show = s > 8.12 + i * 0.055 && s < 9.12;
      el.style.left = L.x + L.w * (0.5 + (left ? -1 : 1) * 0.068) + 'px'; el.style.top = L.y + h * LAYERS[i].y + 'px';
      el.classList.toggle('left', !!left); el.classList.toggle('on', show);
    }); else lbls.forEach((el) => el.classList.remove('on'));
    const c = s < 3.2 ? 0 : s < 6.3 ? 1 : s < 9.9 ? 2 : 3;
    if (c !== chap) { chap = c; navs.forEach((b, i) => (i === c ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'))); }
  }
  const mv = (e) => { if (e.pointerType === 'mouse' && !calm) { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; } };
  navs.forEach((b) => b.addEventListener('click', () => {
    const y = sec.getBoundingClientRect().top + scrollY + b.dataset.s / END * (sec.offsetHeight - 2 * pin.clientHeight);
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 2.2 }); else scrollTo(0, y);
  }));
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', resize); addEventListener('pointermove', mv, { passive: true });
  resize(); document.fonts?.ready.then(() => !dead && resize());
  gsap.ticker.add(tick);
  if (!calm) {
    gsap.to(intro, { z: 1, duration: 1.8, ease: 'expo.out', delay: 0.1 });
    gsap.from($$('.w-hero .ch'), { yPercent: 115, duration: 1.2, ease: 'expo.out', stagger: 0.035, delay: 0.2 });
    gsap.from($$('.hero-side > *'), { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.7 });
  }
  return () => { dead = true; gsap.ticker.remove(tick); tl.kill(); removeEventListener('scroll', read); removeEventListener('resize', resize); removeEventListener('pointermove', mv); };
}
