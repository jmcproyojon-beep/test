// Home: a scroll story built from the five KOI clips.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MENU, STORES } from './data.js';
import { storyHTML, initStories } from './story.js';

const chars = (t) => [...t].map((c) => (c === ' ' ? ' ' : `<span class="ch">${c}</span>`)).join('');

export function homeHTML({ card, footer }) {
  const picks = ['brown-sugar-boba-latte', 'salted-cream-cold-brew', 'dirty-matcha-cream', 'passion-fruit-espresso-tonic', 'iced-caramel-macchiato', 'peach-cold-brew', 'caramel-boba-frappe', 'vanilla-bean-latte'].map((s) => MENU.find((m) => m.slug === s));
  return `
  ${storyHTML({
    clip: 'beans', len: 320, cls: 'hs-hero',
    back: `<h1 class="giant g-hero"><span class="gl l1">${chars('Wake')}</span><span class="gl l2">${chars('the beans')}</span></h1>`,
    front: `<div class="giant g-hero g-front" aria-hidden="true"><span class="gl l1">${chars('Wake')}</span><span class="gl l2">${chars('the beans')}</span></div>
      <div class="hero-side" data-out="0.04,0.16">
        <div class="eyebrow">KOI Thé · Dhaka</div>
        <p>Handcrafted coffee, brewed fresh in five Dhaka stores. Every cup starts with a single bean.</p>
        <div class="cta"><a class="pill" href="#/menu">Order now</a><a class="ghost" href="#/menu">See the menu →</a></div>
      </div>
      <div class="hint" data-out="0.02,0.08"><i></i>Scroll</div>
      <div class="step st-l" data-in="0.42,0.52" data-out="0.82,0.92"><span class="n">01</span><h2>Ground fresh,<br><em>for every cup.</em></h2><p>Roasted beans are ground the moment you order, never ahead of time.</p></div>`,
  })}
  ${storyHTML({
    clip: 'brew', len: 300,
    back: `<div class="giant g-row" data-slide="18">ESPRESSO</div>`,
    front: `<div class="step st-l" data-in="0.08,0.2" data-out="0.8,0.92"><span class="n">02</span><h2>Espresso meets<br><em>cold milk.</em></h2><p>A double shot poured over ice and fresh milk. Watch it marble.</p></div>
      <div class="step st-r" data-in="0.45,0.58" data-out="0.82,0.94"><div class="stat"><b>18</b><span>grams of coffee<br>in every double shot</span></div></div>`,
  })}
  ${storyHTML({
    clip: 'layers', len: 360,
    back: `<div class="giant g-row g-soft" data-slide="10">INSIDE</div>`,
    front: `<div class="step st-l" data-in="0.05,0.16"><span class="n">03</span><h2>Seven layers.<br><em>One cup.</em></h2><p>Pull it apart and every layer has a job. Keep scrolling to see them all.</p></div>`,
  })}
  ${storyHTML({
    clip: 'swirl', len: 300,
    back: `<div class="giant g-stack"><span data-slide="12">CREAM</span><span data-slide="-12">FIRST</span></div>`,
    front: `<div class="step st-l" data-in="0.1,0.22" data-out="0.86,0.96"><span class="n">04</span><h2>Then the<br><em>cold brew.</em></h2><p>Our signature salted cream cap. Tilt the cup and sip through both layers.</p></div>
      <a class="step st-r feat-buy" href="#/product/salted-cream-cold-brew" data-in="0.55,0.66"><span class="eyebrow">Signature</span><b class="fname"><span class="nm-a">Salted Cream</span><span class="nm-b">Cold Brew</span></b><span class="pill">Order · Tk 380</span></a>`,
  })}

  <section class="hmenu" id="hmenu" style="--len:${picks.length * 45 + 80}vh">
    <div class="hm-pin">
      <div class="hm-head"><div class="eyebrow">05 · The menu</div><h2 class="fname big"><span class="nm-a">Fourteen ways to</span><span class="nm-b">Have a nice Thé</span></h2><a class="ghost" href="#/menu">Full menu →</a></div>
      <div class="hm-track">${picks.map((d, i) => card(d, i)).join('')}<a class="hm-more" href="#/menu"><span>See all<br>14 drinks</span><i>→</i></a></div>
      <div class="hm-bar"><i></i></div>
    </div>
  </section>

  <section class="findcup">
    <div class="fc-head"><div class="eyebrow">06 · Make it yours</div><h2 class="giant-sm">Find<br>your cup</h2></div>
    <div class="fc-stage">
      <video class="fc-vid" src="media/float.mp4" poster="media/float.jpg" muted autoplay loop playsinline></video>
      <div class="fc-card c1" data-speed="-60"><span>Sugar</span><b>0 · 30 · 50 · 70 · 100%</b></div>
      <div class="fc-card c2" data-speed="40"><span>Ice</span><b>None · Less · Normal</b></div>
      <div class="fc-card c3" data-speed="-30"><span>Topping</span><b>Golden Bubble</b><em>+Tk 40</em></div>
      <div class="fc-card c4" data-speed="70"><span>Topping</span><b>Cream cap</b><em>+Tk 60</em></div>
    </div>
    <div class="fc-cta"><a class="pill big" href="#/product/brown-sugar-boba-latte">Build your cup</a></div>
  </section>

  <section class="hstores">
    <div class="sec-h" data-r><div class="eyebrow">07 · Visit us</div><h2>Five stores across Dhaka</h2></div>
    <div class="hs-list">${STORES.map((s, i) => `<a class="hs-st" data-r style="--i:${i}" href="#/stores"><b>${s.name}</b><span>${s.addr.split(',').slice(-2).join(',').trim()}</span><i>→</i></a>`).join('')}</div>
  </section>
  <section class="band"><h2 class="split">Have a nice Thé.</h2><a class="pill dark big" href="#/menu">Order now</a></section>
  ${footer()}`;
}

export function initHome(root) {
  initStories(root);
  // intro: giant headline rises letter by letter
  gsap.from(root.querySelectorAll('.g-hero .ch'), { yPercent: 110, rotate: 6, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035, delay: 0.15 });
  gsap.from(root.querySelectorAll('.hero-side > *'), { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.6 });
  // hero headline splits apart as the bean cracks
  const hero = root.querySelector('.hs-hero');
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '30% top', scrub: 0.6 } })
    .to(hero.querySelector('.l1'), { xPercent: -40, opacity: 0, ease: 'none' }, 0)
    .to(hero.querySelector('.g-front .l2'), { xPercent: 30, opacity: 0, ease: 'none' }, 0);

  // menu: vertical scroll drives a horizontal track
  const hm = root.querySelector('.hmenu'), track = hm.querySelector('.hm-track'), bar = hm.querySelector('.hm-bar i');
  const dist = () => Math.max(0, track.scrollWidth - innerWidth + 80);
  gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: hm, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true, onUpdate: (s) => { bar.style.transform = `scaleX(${s.progress})`; } } });
  gsap.from(track.children, { y: 80, opacity: 0, rotate: 3, duration: 1, ease: 'power3.out', stagger: 0.06, scrollTrigger: { trigger: hm, start: 'top 70%' } });

  // find your cup: cards drift at different speeds
  root.querySelectorAll('.fc-card').forEach((c) => gsap.fromTo(c, { y: -c.dataset.speed }, { y: +c.dataset.speed, ease: 'none', scrollTrigger: { trigger: '.findcup', start: 'top bottom', end: 'bottom top', scrub: true } }));
  gsap.from(root.querySelectorAll('.fc-card'), { scale: 0.6, opacity: 0, duration: 0.9, ease: 'back.out(1.6)', stagger: 0.1, scrollTrigger: { trigger: '.fc-stage', start: 'top 70%' } });
  gsap.from(root.querySelector('.fc-head h2'), { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.findcup', start: 'top 75%' } });
  const vid = root.querySelector('.fc-vid'); vid.play?.().catch(() => {});

  requestAnimationFrame(() => ScrollTrigger.refresh());
}
