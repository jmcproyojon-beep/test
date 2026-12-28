// Home: the film (film.js), then menu, cup builder and stores.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MENU, STORES } from './data.js';
import { filmHTML, initFilm } from './film.js';
import { onLeave } from './story.js';

export function homeHTML({ card, footer }) {
  const picks = ['brown-sugar-boba-latte', 'salted-cream-cold-brew', 'dirty-matcha-cream', 'passion-fruit-espresso-tonic', 'iced-caramel-macchiato', 'peach-cold-brew', 'caramel-boba-frappe', 'vanilla-bean-latte'].map((s) => MENU.find((m) => m.slug === s));
  return `
${filmHTML()}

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
  onLeave(initFilm(root));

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
