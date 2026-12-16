import { PHOTOS, FAMILIES, MENU, TOPPINGS, SUGAR, ICE, STORES, CATS, POSTS } from './data.js';
import markData from './assets/koi-mark-black.png';
import LOGO from './assets/koi-logo-white.png';
import { homeHTML, initHome } from './home.js';
import { storyHTML, initStories, killStories } from './story.js';
const scrollTop = () => (window.__lenis ? window.__lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0));

// one blob URL for the logo, shared by every SVG cup
const MARK = (() => { const [h, b] = markData.split(','); const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([u], { type: h.slice(5, -7) })); })();
const mix = (hex, to, t) => { const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16); const c = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return `rgb(${c(16)},${c(8)},${c(0)})`; };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const tk = (n) => 'Tk ' + n.toLocaleString('en-IN');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bySlug = (s) => MENU.find((m) => m.slug === s);

/* ============ animated cup illustration (SVG) ============ */
let uid = 0;
export function cupSVG(d, o = {}) {
  const id = 'c' + uid++;
  const pearls = o.pearls ?? d.pearls, foam = o.foam ?? d.foam, ice = o.ice ?? 2, top = o.topping;
  const pc = top === 'jelly' ? '#2b2119' : top === 'konjac' ? '#7a4a26' : '#c98a2a';
  const pearlEls = pearls ? Array.from({ length: 22 }, (_, i) => {
    const row = i < 9 ? 0 : i < 16 ? 1 : 2, n = row === 0 ? 9 : row === 1 ? 7 : 6, k = row === 0 ? i : row === 1 ? i - 9 : i - 16;
    const x = 62 + (k + 0.5) * ((76 - row * 6) * 2 / n) + row * 6 + (row === 1 ? 4 : 0), y = 292 - row * 13;
    return top === 'jelly' || top === 'konjac'
      ? `<rect class="pearl" x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="${pc}" style="--d:${(i * 0.035).toFixed(2)}s"/>`
      : `<circle class="pearl" cx="${x}" cy="${y}" r="7.5" fill="url(#${id}p)" style="--d:${(i * 0.035).toFixed(2)}s"/>`;
  }).join('') : '';
  const iceEls = Array.from({ length: ice }, (_, i) => `<rect class="ice" x="${70 + i * 24}" y="${20 + (i % 2) * 8}" width="26" height="26" rx="6" transform="rotate(${[-14, 10, -6, 16][i]} ${83 + i * 24} ${33 + (i % 2) * 8})" style="--d:${i * 0.4}s"/>`).join('');
  return `<svg class="cup${o.instant ? ' in' : ''}" viewBox="0 0 200 330" aria-hidden="true">
  <defs>
    <clipPath id="${id}c"><path d="M31 74 L169 74 L151 300 Q150 309 141 309 L59 309 Q50 309 49 300 Z"/></clipPath>
    <radialGradient id="${id}p" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#ffe3a0"/><stop offset=".45" stop-color="#d69636"/><stop offset="1" stop-color="#8a5210"/></radialGradient>
    <linearGradient id="${id}g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${mix(d.tea, '#fff8ec', 0.38)}"/><stop offset=".45" stop-color="${d.tea}"/><stop offset=".8" stop-color="${mix(d.tea, '#1a0d06', 0.45)}"/><stop offset="1" stop-color="${mix(d.tea, '#1a0d06', 0.62)}"/></linearGradient>
    <linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".35" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
  </defs>
  <g transform="rotate(10 120 120)"><rect class="straw" x="113" y="-6" width="15" height="250" rx="7.5"/><rect x="116" y="-6" width="3" height="250" fill="#fff" opacity=".18"/></g>
  <g clip-path="url(#${id}c)">
    <g class="liq" style="--top:${foam ? 118 : 100}px">
      <g class="wave"><path fill="url(#${id}g)" d="M-200 0 q25 -9 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V260 H-200Z"/></g>
      ${foam ? `<g class="wave w2"><path fill="#f6ead2" d="M-200 -18 q25 -7 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V6 H-200Z"/></g>` : ''}
      <g class="ices">${iceEls}</g>
    </g>
    <g class="pearls">${pearlEls}</g>
    <rect x="0" y="0" width="200" height="330" fill="url(#${id}l)"/>
  </g>
  <path class="glass" d="M31 74 L169 74 L151 300 Q150 309 141 309 L59 309 Q50 309 49 300 Z"/>
  <path class="shine" d="M46 92 L60 290"/>
  <g class="drops">${'<circle cx="57" cy="130" r="2.2"/><circle cx="66" cy="168" r="1.6"/><circle cx="141" cy="140" r="2.4"/><circle cx="135" cy="252" r="1.8"/><circle cx="62" cy="262" r="2"/><circle cx="147" cy="110" r="1.4"/><circle cx="72" cy="112" r="1.3"/><circle cx="128" cy="286" r="1.5"/>'}</g>
  <g class="sticker"><rect x="68" y="170" width="64" height="78" rx="9"/><rect x="72" y="174" width="56" height="70" rx="6" fill="none" stroke="#111" stroke-width="1.4"/><image href="${MARK}" x="80" y="177" width="40" height="40"/><text x="100" y="232">KOI Thé</text></g>
  <ellipse class="film" cx="100" cy="74" rx="71" ry="8"/>
  <rect class="rim" x="22" y="70" width="156" height="8" rx="4"/>
</svg>`;
}

/* ============ cart ============ */
const cart = { items: JSON.parse(localStorage.getItem('koi-cart') || '[]') };
const saveCart = () => { localStorage.setItem('koi-cart', JSON.stringify(cart.items)); renderCart(); };
const lineTotal = (it) => (it.price + it.extras) * it.qty;
function addToCart(item, fromEl) {
  const same = cart.items.find((x) => x.key === item.key);
  if (same) same.qty += item.qty; else cart.items.push(item);
  saveCart();
  if (fromEl) flyToCart(fromEl);
  toast(`<b>${esc(item.name)}</b> added to your order`, 'View order', openCart);
}
function flyToCart(el) {
  const a = el.getBoundingClientRect(), b = $('#cartBtn').getBoundingClientRect();
  const dot = document.createElement('div'); dot.className = 'flydot'; document.body.appendChild(dot);
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
  const anim = dot.animate([
    { transform: `translate(${x0}px,${y0}px) scale(1)` },
    { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 160}px) scale(1.4)`, offset: 0.5 },
    { transform: `translate(${x1}px,${y1}px) scale(.4)` },
  ], { duration: 750, easing: 'cubic-bezier(.5,0,.3,1)' });
  anim.onfinish = () => { dot.remove(); const c = $('#cartBtn'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); };
}
function renderCart() {
  const n = cart.items.reduce((s, x) => s + x.qty, 0);
  $('#cartCount').textContent = n; $('#cartCount').hidden = n === 0;
  $('#cartBtn').setAttribute('aria-label', n ? `Open your order, ${n} item${n > 1 ? 's' : ''}` : 'Open your order');
  const list = $('#cartList');
  if (!cart.items.length) {
    list.innerHTML = `<div class="empty">${cupSVG(MENU[0], { instant: true, pearls: 0, ice: 0 })}<p>Your cup is empty.</p><a class="pill" href="#/menu" data-close>Browse the menu</a></div>`;
    list.querySelector('.liq').style.setProperty('--top', '330px');
  } else {
    list.innerHTML = cart.items.map((it, i) => `<div class="ci">
      <div class="ci-cup">${cupSVG(bySlug(it.slug), { instant: true, pearls: it.pearls, foam: it.foam, ice: it.ice })}</div>
      <div class="ci-b"><b>${esc(it.name)}</b><small>${esc(it.opts)}</small>
        <div class="ci-r"><div class="qty sm"><button data-q="${i}" data-d="-1" aria-label="Decrease">−</button><span>${it.qty}</span><button data-q="${i}" data-d="1" aria-label="Increase">+</button></div><span>${tk(lineTotal(it))}</span></div>
      </div><button class="x" data-rm="${i}" aria-label="Remove">×</button></div>`).join('');
  }
  const sub = cart.items.reduce((s, x) => s + lineTotal(x), 0);
  $('#cartSub').textContent = tk(sub);
  $('#checkout').disabled = !cart.items.length;
}
function openCart() { document.body.classList.add('cart-open'); }
function closeCart() { document.body.classList.remove('cart-open'); }

/* ============ toast ============ */
let toastT;
function toast(html, action, fn) {
  const t = $('#toast');
  t.innerHTML = `<span>${html}</span>${action ? `<button>${action}</button>` : ''}`;
  if (action) t.querySelector('button').onclick = () => { fn(); t.classList.remove('on'); };
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3800);
}

/* ============ shared fragments ============ */
// drink names: soft serif italic lead-in + heavy condensed last word
export const nameParts = (n) => { const m = n.match(/^(.*?)\s*(Cold Brew|\S+)$/); return m ? [m[1], m[2]] : ['', n]; };
const fname = (n, f = (x) => x) => { const [a, b] = nameParts(n); return `${a ? `<span class="nm-a">${f(a)}</span>` : ''}<span class="nm-b">${f(b)}</span>`; };
const split = (txt) => txt.split(' ').map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ');
const footer = () => `<footer class="sitefoot" data-r>
  <div class="ft-top">
    <div><a class="logo" href="#/"><img src="${LOGO}" alt="KOI Thé" style="height:34px"></a><p>Premium handcrafted coffee, brewed fresh in Dhaka. A sister concern of TAD Group.</p></div>
    <div><h4>Explore</h4><a href="#/menu">Menu</a><a href="#/stores">Stores</a><a href="#/blog">Journal</a><a href="#/">Our story</a></div>
    <div><h4>Visit</h4><a href="#/stores">Gulshan 2</a><a href="#/stores">Banani</a><a href="#/stores">Dhanmondi</a><a href="#/stores">Centrepoint · Uttara</a></div>
    <div><h4>Stay in the loop</h4><p>Monthly specials, first.</p><form class="news" novalidate><input type="email" placeholder="you@email.com" aria-label="Email"><button class="pill">Join</button></form></div>
  </div>
  <div class="ft-bot"><span>Concept demo, a proposed redesign for KOI Thé Bangladesh. Not the official website. Menu and prices are examples.</span><span>Halal certified</span></div>
</footer>`;

// Refill art: a dim "empty" copy of the photo, and a full-colour copy that rises
// from the bottom behind a sloshing wave edge while a stream pours in from above.
export function fillArt(d, extra = '') {
  const src = PHOTOS['product-' + d.img];
  if (!src) return cupSVG(d);
  const bubbles = Array.from({ length: 7 }, (_, k) => `<i style="--k:${k};--bx:${12 + ((k * 37) % 76)}%"></i>`).join('');
  return `<div class="fill${extra}" style="--c:${d.tea}" data-fill>
    <img class="fl-e" src="${src}" alt="" draggable="false">
    <div class="fl-l"><img src="${src}" alt="${esc(d.name)}" draggable="false"><span class="fl-b">${bubbles}</span></div>
    <i class="fl-p"></i><i class="fl-s"></i>
  </div>`;
}
// (re)fill one art block; from = starting level 0..1
export function refill(el, from = 0, dur = 2.2) {
  if (!el) return;
  el.style.setProperty('--dur', dur + 's');
  el.classList.add('nt'); el.classList.remove('full', 'filling');
  el.style.setProperty('--f', from);
  void el.offsetWidth;
  el.classList.remove('nt'); el.style.removeProperty('--f');
  el.classList.add('full', 'filling');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('filling'), dur * 1000 + 700);
}

function card(d, i) {
  return `<article class="pcard" data-r style="--i:${i % 4}" data-fam="${d.fam}" data-slug="${d.slug}">
    <a href="#/product/${d.slug}" class="pc-art" aria-label="${esc(d.name)}">
      ${fillArt(d)}
      ${d.tag ? `<span class="tag">${d.tag}</span>` : ''}
      <span class="pc-view">View drink <b>→</b></span>
    </a>
    <div class="pc-b">
      <div class="pc-fam">${d.fam}</div>
      <h3 class="fname"><a href="#/product/${d.slug}">${fname(d.name)}</a></h3>
      <div class="pc-zh">${d.zh}</div>
      <div class="pc-r"><span class="price"><small>from</small>${tk(d.price)}</span><button class="add" data-quick="${d.slug}" aria-label="Quick add ${esc(d.name)}"><span class="a1"><b>+</b>Add</span><span class="a2">✓ Added</span></button></div>
    </div>
  </article>`;
}
function postCover(p, big) {
  const d = bySlug(p.hero);
  return `<div class="cover${big ? ' big' : ''}" style="--c:${p.color}" data-photo="${PHOTOS['blog-' + p.slug] || ''}"><div class="cv-ring"></div><div class="cv-txt">${esc(p.cat)}</div>${cupSVG(d, { instant: true })}</div>`;
}
function postCard(p, i) {
  return `<a class="post" href="#/blog/${p.slug}" data-r style="--i:${i % 3}" data-cat="${p.cat}">
    ${postCover(p)}<div class="pm"><span>${p.cat}</span><span>${p.mins} min read</span></div>
    <h3>${esc(p.title)}</h3><p>${esc(p.dek)}</p><span class="more">Read article →</span></a>`;
}

/* ============ views ============ */
const VIEWS = {
  menu() {
    const names = MENU.map((m) => `<span>${m.name}</span><i class="dot"></i>`).join('');
    return `<section class="phero has-art">
      <img class="phero-art float" src="media/cup.jpg" alt="KOI iced latte">
      <div class="crumbs" data-r><a href="#/">Home</a> / Menu</div>
      <h1 class="split">${split('The KOI Menu')}</h1>
      <p data-r>Four families, one standard. Every drink can be made your way with sugar, ice and toppings.</p>
    </section>
    <div class="marquee" aria-hidden="true"><div>${names}${names}</div></div>
    <div class="filters" id="filters">
      <div class="chips" role="group" aria-label="Filter by family"><span class="ind"></span>
        ${['All', ...FAMILIES].map((f, i) => `<button class="chip${i ? '' : ' on'}" aria-pressed="${!i}" data-f="${f}">${f}<em>${f === 'All' ? MENU.length : MENU.filter((m) => m.fam === f).length}</em></button>`).join('')}
      </div>
      <label class="search"><svg viewBox="0 0 24 24" width="16"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2"/></svg><input id="q" placeholder="Search drinks" aria-label="Search drinks"></label>
    </div>
    <section class="grid" id="grid">${MENU.map(card).join('')}</section>
    <p class="noresults" id="nores" hidden>No drinks match that. Try “matcha” or “mango”.</p>
    <section class="toppings">
      <div class="sec-h" data-r><div class="eyebrow">Make it yours</div><h2>Toppings</h2></div>
      <div class="tops">${TOPPINGS.map((t, i) => `<div class="top" data-r style="--i:${i}"><div class="blob" style="--c:${t.color}">${Array.from({ length: 7 }, (_, k) => `<i style="--k:${k}"></i>`).join('')}</div><b>${t.name}</b><small>${t.zh} · +${tk(t.price)}</small></div>`).join('')}</div>
    </section>
    <section class="how">
      <div class="sec-h" data-r><div class="eyebrow">How to order</div><h2>Three choices to your perfect cup</h2></div>
      <div class="how-g">
        ${[['01', 'Pick a drink', 'Start from one of four families, or ask the barista for a recommendation.'], ['02', 'Set sugar & ice', 'From 0% to 100% sweetness and no, less or normal ice.'], ['03', 'Top it off', 'Golden Bubble, grass jelly, brown konjac or a cream cap.']].map(([n, h, p], i) => `<div class="hw" data-r style="--i:${i}"><span>${n}</span><h3>${h}</h3><p>${p}</p></div>`).join('')}
      </div>
    </section>${footer()}`;
  },

  product(slug) {
    const d = bySlug(slug) || MENU[0];
    const rel = MENU.filter((m) => m.fam === d.fam && m.slug !== d.slug).slice(0, 3);
    const seg = (name, opts, sel) => `<div class="opt"><div class="opt-h">${name}</div><div class="seg" role="group" aria-label="${name}" data-g="${name}">${opts.map((o) => `<button class="${o === sel ? 'on' : ''}" aria-pressed="${o === sel}" data-v="${o}">${o}</button>`).join('')}</div></div>`;
    return `<section class="prod">
      <div class="prod-art" style="--c:${d.tea}">
        <div class="ring r1"></div><div class="ring r2"></div>
        <div class="prod-cup" id="pcup">${cupSVG(d)}</div>
        <div class="prod-glass" id="pglass">${fillArt(d, ' big')}<i class="shine"></i></div>
        <button class="refill-btn" id="refillBtn" type="button"><svg viewBox="0 0 24 24" width="16" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Refill</button>
        <div class="parts" aria-hidden="true">${[12, 84, 20, 78, 8, 90, 26, 70, 50].map((x, i) => `<i class="${i % 3 ? 'bn' : 'pr'}" style="--i:${i};--x:${x}%;--y:${[18, 22, 70, 64, 44, 46, 88, 86, 8][i]}%"></i>`).join('')}</div>
        <div class="zh-big">${d.zh}</div>
      </div>
      <div class="prod-b">
        <div class="crumbs" data-r><a href="#/">Home</a> / <a href="#/menu">Menu</a> / ${d.fam}</div>
        <span class="famchip" data-r>${d.fam}${d.tag ? ' · ' + d.tag : ''}</span>
        <h1 class="split fname pname">${fname(d.name, split)}</h1>
        <p class="lead" data-r>${d.desc}</p>
        <div class="opts" data-r>
          ${seg('Size', ['Medium', 'Large +Tk 60'], 'Medium')}
          ${seg('Sugar', SUGAR, '50%')}
          ${seg('Ice', ICE, 'Normal')}
          <div class="opt"><div class="opt-h">Toppings</div><div class="tops-sel">${TOPPINGS.map((t) => `<button data-t="${t.id}" aria-pressed="${t.id === 'golden' && !!d.pearls}" class="${t.id === 'golden' && d.pearls ? 'on' : ''}"><i aria-hidden="true" style="background:${t.color}"></i>${t.name}<em>+${tk(t.price)}</em></button>`).join('')}</div></div>
        </div>
        <div class="buy" data-r>
          <div class="qty"><button data-pq="-1" aria-label="Decrease">−</button><span id="pq">1</span><button data-pq="1" aria-label="Increase">+</button></div>
          <button class="pill big" id="addBtn">Add to order · <span id="ptotal">${tk(d.price)}</span></button>
        </div>
        <ul class="assure" data-r><li>Brewed fresh to order</li><li>Halal certified</li><li>Pickup at 5 Dhaka stores</li></ul>
      </div>
    </section>
    ${storyHTML({ clip: d.fam === 'Cream Cold Brew' ? 'swirl' : 'brew', len: 260, cls: 'hs-prod',
      back: `<div class="giant g-row" data-slide="14">${d.fam === 'Cream Cold Brew' ? 'CREAM CAP' : 'ESPRESSO'}</div>`,
      front: `<div class="step st-l" data-in="0.04,0.16" data-out="0.86,0.96"><span class="n">Made to order</span><h2>Watch it<br><em>come together.</em></h2><p>Every ${esc(d.name)} is built in front of you, layer by layer.</p></div>` })}
    ${storyHTML({ clip: 'layers', len: 320, cls: 'hs-prod',
      back: `<div class="giant g-row g-soft" data-slide="10">INSIDE</div>`,
      front: `<div class="step st-l" data-in="0.04,0.16"><span class="n">What's inside</span><h2>Seven layers.<br><em>One cup.</em></h2><p>Scroll to pull your cup apart.</p></div>` })}
    <section class="related"><div class="sec-h" data-r><div class="eyebrow">Pairs well with</div><h2>More from ${d.fam}</h2></div>
      <div class="grid three">${rel.map(card).join('')}</div></section>${footer()}`;
  },

  stores() {
    return `<section class="phero">
      <div class="crumbs" data-r><a href="#/">Home</a> / Stores</div>
      <h1 class="split">${split('Five stores across Dhaka')}</h1>
      <p data-r>From Uttara to Dhanmondi, there is a KOI within reach. Walk in, call ahead or get directions.</p>
    </section>
    <section class="stores-w">
      <div class="map" data-r>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="map-bg" aria-hidden="true">
          <path class="river" d="M8 0 C 14 20, 4 40, 14 58 S 20 90, 30 100"/>
          <path class="river r2" d="M92 0 C 86 30, 98 55, 84 75 S 78 92, 80 100"/>
          <path class="road" d="M50 0 L52 30 L60 46 L56 70 L40 100"/><path class="road" d="M0 62 L35 70 L60 46 L100 40"/><path class="road" d="M20 20 L52 30 L80 22"/>
          <path class="lake" d="M56 36 q6 -3 8 4 q-2 6 -8 2 z"/>
        </svg>
        <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${'M' + STORES.slice().sort((a, b) => a.y - b.y).map((s) => s.x + ' ' + s.y).join(' L')}"/></svg>
        ${STORES.map((s, i) => `<button class="pin" data-store="${s.id}" style="left:${s.x}%;top:${s.y}%;--i:${i}" aria-label="${s.name}"><i></i><span>${s.name}</span></button>`).join('')}
        <div class="compass">N ↑</div><div class="maplbl">Dhaka</div>
      </div>
      <div class="slist">${STORES.map((s, i) => `<article class="store" data-r data-store="${s.id}" style="--i:${i}"><div class="st-ph" data-photo="images/store-${s.id}.jpg"></div>
        <div class="st-h"><h3>${s.name}</h3>${s.flag ? `<span class="tag">${s.flag}</span>` : ''}</div>
        <p>${s.addr}</p>
        <div class="st-a"><a class="pill sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('KOI Thé ' + s.addr)}">Directions</a><a class="pill sm ghost" href="tel:${s.tel.replace(/-/g, '')}">Call ${s.tel}</a></div>
      </article>`).join('')}</div>
    </section>${footer()}`;
  },

  blog() {
    const [feat, ...rest] = POSTS;
    return `<section class="phero has-art">
      <img class="phero-art drift" src="media/grounds.jpg" alt="">
      <div class="crumbs" data-r><a href="#/">Home</a> / Journal</div>
      <h1 class="split">${split('The KOI Journal')}</h1>
      <p data-r>Coffee guides, stories from behind the bar and what is happening at our Dhaka stores.</p>
    </section>
    <a class="feat" href="#/blog/${feat.slug}" data-r>${postCover(feat, true)}
      <div class="feat-b"><div class="pm"><span>Featured · ${feat.cat}</span><span>${feat.mins} min read</span></div><h2>${esc(feat.title)}</h2><p>${esc(feat.dek)}</p><span class="more">Read article →</span></div></a>
    <div class="filters blogf"><div class="chips"><span class="ind"></span>${['All', ...CATS].map((c, i) => `<button class="chip${i ? '' : ' on'}" aria-pressed="${!i}" data-c="${c}">${c}</button>`).join('')}</div></div>
    <section class="posts" id="posts">${rest.map(postCard).join('')}</section>
    <section class="newsband" data-r><div><div class="eyebrow">Newsletter</div><h2>New drinks and monthly specials, in your inbox first.</h2></div>
      <form class="news big" novalidate><input type="email" placeholder="you@email.com" aria-label="Email"><button class="pill">Subscribe</button></form></section>${footer()}`;
  },

  post(slug) {
    const i = Math.max(0, POSTS.findIndex((p) => p.slug === slug)), p = POSTS[i];
    const next = POSTS[(i + 1) % POSTS.length], more = POSTS.filter((x) => x !== p).slice(0, 3);
    const body = p.body.map((t, k) => (t[0] === '>' ? `<blockquote data-r>${esc(t.slice(1))}</blockquote>` : `<p data-r${k === 0 ? ' class="drop"' : ''}>${esc(t)}</p>`)).join('');
    const hero = bySlug(p.hero);
    return `<div class="readbar"><i id="readbar"></i></div>
    <article class="article">
      <header class="art-h">
        <div class="crumbs" data-r><a href="#/">Home</a> / <a href="#/blog">Journal</a> / ${p.cat}</div>
        <h1 class="split">${split(p.title)}</h1>
        <p class="dek" data-r>${esc(p.dek)}</p>
        <div class="byline" data-r><span class="av">K</span><span><b>KOI Thé Bangladesh</b><small>${p.date} · ${p.mins} min read</small></span>
          <button class="share" id="share">Copy link</button></div>
      </header>
      <div class="art-cover" data-r>${postCover(p, true)}</div>
      <div class="art-body">${body}
        <aside class="try" data-r><div class="try-cup">${cupSVG(hero)}</div><div><div class="eyebrow">Try it</div><h3 class="fname">${fname(hero.name)}</h3><p>${tk(hero.price)} · ${hero.fam}</p><a class="pill" href="#/product/${hero.slug}">Customize &amp; order</a></div></aside>
        <p class="note">Sample article written for this concept demo.</p>
      </div>
      <a class="nextpost" href="#/blog/${next.slug}" data-r><small>Next article</small><b>${esc(next.title)} →</b></a>
    </article>
    <section class="related"><div class="sec-h" data-r><div class="eyebrow">Keep reading</div><h2>More from the Journal</h2></div><div class="posts">${more.map(postCard).join('')}</div></section>${footer()}`;
  },
};

/* ============ per-view behaviour ============ */
function moveInd(chips) {
  const on = chips.querySelector('.chip.on'), ind = chips.querySelector('.ind');
  if (on && ind) { ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`; }
}
function wireChips(chips, attr, items, onDone) {
  requestAnimationFrame(() => moveInd(chips));
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    chips.querySelectorAll('.chip').forEach((c) => { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); }); moveInd(chips);
    onDone(b.dataset[attr]);
  });
}
function filterCards(cards, test, emptyEl) {
  let shown = 0;
  cards.forEach((c) => {
    const ok = test(c);
    if (ok) { shown++; c.hidden = false; c.classList.remove('out'); c.style.setProperty('--i', (shown - 1) % 8); c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); refill(c.querySelector('[data-fill]'), 0, 1.8); }
    else { c.classList.add('out'); c.hidden = true; }
  });
  if (emptyEl) emptyEl.hidden = shown > 0;
}

const AFTER = {
  menu(root) {
    let fam = 'All', q = '';
    const cards = $$('.pcard', root);
    const run = () => filterCards(cards, (c) => (fam === 'All' || c.dataset.fam === fam) && (!q || c.textContent.toLowerCase().includes(q)), $('#nores'));
    wireChips($('.chips', root), 'f', cards, (f) => { fam = f; run(); });
    $('#q').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); run(); });
  },
  product(root, slug) {
    initStories(root);
    const pf = root.querySelector('.prod-glass .fill');
    requestAnimationFrame(() => setTimeout(() => { root.querySelector('.prod-art')?.classList.add('poured'); refill(pf, 0, 2.6); }, 120));
    $('#refillBtn', root).addEventListener('click', () => refill(pf, 0.08, 2.2));
    const d = bySlug(slug) || MENU[0];
    const st = { size: 'Medium', sugar: '50%', ice: 'Normal', tops: new Set(d.pearls ? ['golden'] : []), qty: 1 };
    const extrasOf = () => (st.size.startsWith('Large') ? 60 : 0) + [...st.tops].reduce((s, id) => s + TOPPINGS.find((t) => t.id === id).price, 0);
    const look = () => ({ pearls: st.tops.has('golden') || st.tops.has('jelly') || st.tops.has('konjac') ? 1 : 0, foam: d.foam || st.tops.has('cream') ? 1 : 0, ice: { 'No ice': 0, 'Less ice': 2, Normal: 4 }[st.ice], topping: st.tops.has('golden') ? 'golden' : st.tops.has('konjac') ? 'konjac' : st.tops.has('jelly') ? 'jelly' : undefined });
    const redraw = (instant = true) => {
      const box = $('#pcup');
      box.innerHTML = cupSVG(d, { ...look(), instant });
      box.classList.toggle('large', st.size.startsWith('Large'));
      if (instant) box.querySelector('svg').classList.add('pop');
      $('#ptotal').textContent = tk((d.price + extrasOf()) * st.qty);
      $('#pq').textContent = st.qty;
    };
    redraw(false); requestAnimationFrame(() => setTimeout(() => $('#pcup svg').classList.add('in'), 250));
    root.querySelectorAll('.seg').forEach((sg) => sg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      sg.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      const g = sg.dataset.g.toLowerCase(); st[g] = b.dataset.v; redraw(); refill(pf, 0.45, 1.3);
    }));
    $('.tops-sel', root).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const id = b.dataset.t; st.tops.has(id) ? st.tops.delete(id) : st.tops.add(id); b.classList.toggle('on'); b.setAttribute('aria-pressed', st.tops.has(id)); redraw(); refill(pf, 0.55, 1.2);
    });
    root.querySelectorAll('[data-pq]').forEach((b) => b.addEventListener('click', () => { st.qty = Math.max(1, Math.min(20, st.qty + +b.dataset.pq)); redraw(); }));
    $('#addBtn').addEventListener('click', (e) => {
      const tops = [...st.tops].map((id) => TOPPINGS.find((t) => t.id === id).name);
      const opts = [st.size.replace(' +Tk 60', ''), 'Sugar ' + st.sugar, st.ice, ...tops].join(' · ');
      const l = look();
      addToCart({ key: d.slug + '|' + opts, slug: d.slug, name: d.name, opts, price: d.price, extras: extrasOf(), qty: st.qty, pearls: l.pearls, foam: l.foam, ice: Math.min(l.ice, 3) }, e.currentTarget);
    });
    // parallax cup on pointer
    const art = $('.prod-art', root);
    art.addEventListener('pointermove', (e) => { const r = art.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; $('#pcup').style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 12}deg)`; $('#pglass').style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 10}deg)`; art.style.setProperty('--px', x); art.style.setProperty('--py', y); });
    art.addEventListener('pointerleave', () => { $('#pcup').style.transform = ''; $('#pglass').style.transform = ''; art.style.setProperty('--px', 0); art.style.setProperty('--py', 0); });
  },
  stores(root) {
    const hi = (id, on) => $$(`[data-store="${id}"]`, root).forEach((el) => el.classList.toggle('hl', on));
    $$('[data-store]', root).forEach((el) => {
      el.addEventListener('pointerenter', () => hi(el.dataset.store, true));
      el.addEventListener('pointerleave', () => hi(el.dataset.store, false));
    });
    $$('.pin', root).forEach((p) => p.addEventListener('click', () => { const s = $(`.store[data-store="${p.dataset.store}"]`, root); window.__lenis ? window.__lenis.scrollTo(s, { offset: -innerHeight / 3 }) : s.scrollIntoView({ behavior: 'smooth', block: 'center' }); s.classList.add('flash'); setTimeout(() => s.classList.remove('flash'), 1200); }));
  },
  blog(root) {
    const cards = $$('#posts .post', root);
    wireChips($('.blogf .chips', root), 'c', cards, (c) => filterCards(cards, (el) => c === 'All' || el.dataset.cat === c));
  },
  post(root) {
    $('#share').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(location.href); toast('Link copied to clipboard'); } catch { toast('Copy the link from your address bar'); }
    });
  },
};

/* ============ reveal + tilt ============ */
let io;
function reveal(root) {
  io?.disconnect();
  io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); e.target.querySelector?.('svg.cup')?.classList.add('in');
    const f = e.target.querySelector?.('[data-fill]');
    if (f && !f.classList.contains('full')) setTimeout(() => refill(f, 0, 2.2), 180 + (+getComputedStyle(e.target).getPropertyValue('--i') || 0) * 140);
    io.unobserve(e.target);
  }), { threshold: 0.18, rootMargin: '0px 0px -30px 0px' });
  $$('[data-r], .split', root).forEach((el) => io.observe(el));
  // optional real photos: drop files into ./images/ next to index.html and they replace the illustrations
  $$('[data-photo]', root).forEach((el) => { const src = el.dataset.photo, img = new Image(); img.onload = () => { el.style.setProperty('--ph', `url("${src}")`); el.classList.add('has-photo'); }; img.src = src; });
  $$('.pcard', root).forEach((c) => {
    const art = c.querySelector('.pc-art');
    c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; art.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`; art.style.setProperty('--mx', (x + 0.5) * 100 + '%'); art.style.setProperty('--my', (y + 0.5) * 100 + '%'); });
    c.addEventListener('pointerleave', () => { art.style.transform = ''; });
    // hover tops the drink up again (at most every 3s per card)
    c.addEventListener('pointerenter', () => { const f = c.querySelector('[data-fill]'); if (!f || !f.classList.contains('full') || f.classList.contains('filling') || Date.now() - (f._h || 0) < 3000) return; f._h = Date.now(); refill(f, 0.5, 1.1); });
  });
}

/* ============ router ============ */
const page = $('#page');
let curRoute = null, busy = false;
function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const [a, b] = h.split('/');
  if (a === 'menu') return { v: 'menu' };
  if (a === 'product' && b) return { v: 'product', arg: b };
  if (a === 'stores') return { v: 'stores' };
  if (a === 'blog' && b) return { v: 'post', arg: b };
  if (a === 'blog') return { v: 'blog' };
  return { v: 'home' };
}
function setNav(v) {
  const key = v === 'product' ? 'menu' : v === 'post' ? 'blog' : v;
  $$('.nav a[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === key));
}
function render(r) {
  killStories();
  document.body.classList.toggle('r-home', r.v === 'home');
  document.body.classList.toggle('r-page', r.v !== 'home');
  setNav(r.v);
  closeCart(); document.body.classList.remove('nav-open');
  if (r.v === 'home') {
    page.innerHTML = `<div class="view v-home">${homeHTML({ card, footer })}</div>`;
    document.title = 'KOI Thé Bangladesh — Have a nice Thé';
    scrollTop();
    initHome(page);
    reveal(page);
    return;
  }
  page.innerHTML = `<div class="view v-${r.v}">${VIEWS[r.v](r.arg)}</div>`;
  const titles = { menu: 'Menu', stores: 'Stores', blog: 'Journal', product: bySlug(r.arg)?.name, post: POSTS.find((p) => p.slug === r.arg)?.title };
  document.title = `${titles[r.v] || ''} — KOI Thé Bangladesh`;
  scrollTop();
  AFTER[r.v]?.(page, r.arg);
  reveal(page);
}
function go() {
  const r = parse(), key = r.v + (r.arg || '');
  if (key === curRoute) return;
  const first = curRoute === null; curRoute = key;
  if (first) { render(r); return; }
  if (busy) { render(r); return; }
  busy = true;
  const c = $('#curtain'); c.className = 'cin';
  setTimeout(() => { render(r); c.className = 'cout'; setTimeout(() => { c.className = ''; busy = false; }, 650); }, 520);
}
window.addEventListener('hashchange', go);

/* ============ global wiring ============ */
document.addEventListener('click', (e) => {
  const q = e.target.closest('[data-quick]');
  if (q) {
    e.preventDefault(); const d = bySlug(q.dataset.quick);
    q.classList.add('done'); clearTimeout(q._t); q._t = setTimeout(() => q.classList.remove('done'), 1600);
    refill(q.closest('.pcard')?.querySelector('[data-fill]'), 0.3, 1.1);
    addToCart({ key: d.slug + '|default', slug: d.slug, name: d.name, opts: 'Medium · Sugar 50% · Normal ice' + (d.pearls ? ' · Golden Bubble' : ''), price: d.price, extras: d.pearls ? 40 : 0, qty: 1, pearls: d.pearls, foam: d.foam, ice: 3 }, q);
    return;
  }
  const qq = e.target.closest('[data-q]');
  if (qq) { const it = cart.items[+qq.dataset.q]; it.qty += +qq.dataset.d; if (it.qty < 1) cart.items.splice(+qq.dataset.q, 1); saveCart(); return; }
  const rm = e.target.closest('[data-rm]');
  if (rm) { cart.items.splice(+rm.dataset.rm, 1); saveCart(); return; }
  if (e.target.closest('[data-close]')) closeCart();
});
document.addEventListener('submit', (e) => {
  if (!e.target.matches('.news')) return;
  e.preventDefault();
  const inp = e.target.querySelector('input');
  let msg = e.target.querySelector('.ferr');
  if (!msg) { msg = document.createElement('p'); msg.className = 'ferr'; msg.id = 'ferr' + Math.random().toString(36).slice(2, 7); msg.setAttribute('role', 'alert'); e.target.appendChild(msg); inp.setAttribute('aria-describedby', msg.id); }
  if (!/^\S+@\S+\.\S+$/.test(inp.value)) { inp.classList.add('bad'); inp.setAttribute('aria-invalid', 'true'); msg.textContent = 'Enter an email like name@example.com'; inp.focus(); return; }
  inp.classList.remove('bad'); inp.removeAttribute('aria-invalid'); msg.textContent = ''; inp.value = ''; toast('<b>You are in.</b> Watch your inbox for the next special.');
});
$('#cartBtn').addEventListener('click', openCart);
$('#cartClose').addEventListener('click', closeCart);
$('#scrim').addEventListener('click', () => { closeCart(); closeCheckout(); });
$('#burger').addEventListener('click', () => document.body.classList.toggle('nav-open'));
$$('.mnav a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('nav-open')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeCart(); closeCheckout(); document.body.classList.remove('nav-open'); } });

/* checkout (demo) */
function closeCheckout() { document.body.classList.remove('co-open'); }
$('#checkout').addEventListener('click', () => {
  const sub = cart.items.reduce((s, x) => s + lineTotal(x), 0);
  $('#coBody').innerHTML = `<h3>How would you like it?</h3>
    <div class="seg wide" id="coMode"><button class="on" data-v="pickup">Pickup</button><button data-v="delivery">Delivery</button></div>
    <label class="fld">Store<select id="coStore">${STORES.map((s) => `<option>${s.name}</option>`).join('')}</select></label>
    <label class="fld">Name<input id="coName" placeholder="Your name"></label>
    <label class="fld">Phone<input id="coPhone" placeholder="01XXX-XXXXXX" inputmode="tel"></label>
    <label class="fld" id="coAddrF" hidden>Address<input id="coAddr" placeholder="House, road, area"></label>
    <div class="paym"><span>Pay with</span><button class="on">Cash</button><button>bKash</button><button>Card</button></div>
    <div class="co-sum"><span>Total</span><b>${tk(sub)}</b></div>
    <button class="pill big full" id="placeBtn">Place order</button>`;
  document.body.classList.add('co-open');
  const m = $('#coMode');
  m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; m.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); $('#coAddrF').hidden = b.dataset.v !== 'delivery'; };
  $('.paym').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('.paym button').forEach((x) => x.classList.toggle('on', x === b)); };
  $('#placeBtn').onclick = () => {
    const name = $('#coName'), ph = $('#coPhone');
    let ok = true;
    const flag = (inp, bad, text) => {
      let m = inp.parentElement.querySelector('.ferr');
      if (!m) { m = document.createElement('span'); m.className = 'ferr'; m.id = inp.id + 'Err'; inp.after(m); inp.setAttribute('aria-describedby', m.id); }
      inp.classList.toggle('bad', bad); bad ? inp.setAttribute('aria-invalid', 'true') : inp.removeAttribute('aria-invalid');
      m.textContent = bad ? text : ''; if (bad) ok = false;
    };
    flag(name, !name.value.trim(), 'Please enter your name');
    flag(ph, !/^01\d{3}-?\d{6}$/.test(ph.value.trim()), 'Use an 11-digit number like 01712-345678');
    if (!ok) { $('.modal .bad').focus(); return; }
    $('#coBody').innerHTML = `<div class="done">${cupSVG(MENU[0], { instant: true })}<h3>Order received!</h3><p>This is a concept demo, so no real order was placed. In the live site, our baristas would start brewing now.</p><button class="pill" id="coDone">Back to the menu</button></div>`;
    confetti();
    cart.items = []; saveCart(); closeCart();
    $('#coDone').onclick = () => { closeCheckout(); location.hash = '#/menu'; };
  };
});
function confetti() {
  for (let i = 0; i < 46; i++) {
    const p = document.createElement('i'); p.className = 'conf'; document.body.appendChild(p);
    const x = (Math.random() - 0.5) * 900, y = -200 - Math.random() * 400;
    p.style.background = ['#f2b33d', '#c98a2a', '#fbf3e6', '#e8738a', '#6f8f2e'][i % 5];
    p.animate([{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1)`, offset: 0.35 }, { transform: `translate(calc(-50% + ${x * 1.2}px), calc(-50% + ${y + 900}px)) scale(.6)` }], { duration: 1800 + Math.random() * 800, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => p.remove();
  }
}

/* sticky header + reading progress on content pages */
window.addEventListener('scroll', () => {
  document.body.classList.toggle('scrolled', window.scrollY > 30);
  const rb = $('#readbar');
  if (rb) { const a = $('.article'); const r = a.getBoundingClientRect(); rb.style.width = clamp01((-r.top + 120) / (r.height - innerHeight * 0.6)) * 100 + '%'; }
}, { passive: true });
const clamp01 = (x) => Math.max(0, Math.min(1, x));
window.addEventListener('resize', () => $$('.chips').forEach(moveInd));

export const isHome = () => document.body.classList.contains('r-home');
renderCart();
go();
