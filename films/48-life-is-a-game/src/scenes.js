// The thirteen levels. Each scene is drawn from song time only. Beats come from beats.json: bt(n) is the time of beat n,
// and the signature dance (shrug · dismissive wave · side-step point · fist up) always starts on a sung line.
import * as E from './engine.js';
const { W, H, C, R, F, clamp, lerp, seg, eOut, eIn, eIO, eBack, rnd, rect, pic, part, spr, once, loop, txt, bn, plate, banner, toast, meter, hud, lyric, burst, confetti, firework, sparkle, bulb, coin, bubble, thumb, heart, flash, disc, wipe, bg, ripple, bush, big, steam, birds, leaves, grid, calc, book, mute, globe, plane, beat, bt, pulse, singing, glyph, bits, shadow } = E;
const sig = (t, off = 0) => { const b = (beat(t) - 1 - off) / 4; return F((b - F(b)) * 24); };
const dance = (t, off = 0) => { const b = (beat(t) - 1 - off) / 2; return F((b - F(b)) * 12); };
const N4 = ['uncle', 'friend', 'tea', 'social'];
const hero = (t, x, y, a, f, o) => spr('hero', singing(t) && ['idle', 'signature', 'shrug', 'wave', 'dance'].includes(a) ? a + '_t' : a, f, x, y, o);
const hop = (u, h) => -h * 4 * clamp(u) * (1 - clamp(u));                 // jump arc
const hit = (t, t0, d = .35) => t >= t0 && t < t0 + d;
const bob = (t) => (pulse(t) > .55 ? 1 : 0);
// big Bengali title in arcade lettering; each letter block lands on a pixel grid, `k` 0..1 assembles it out of yellow pixels
const TT = new Map();
export function title(lines, x, y, size, t, t0, { col = C.yellow, out = C.dark, side = C.coral, d = .8, gap = 1.02, seedy = 1 } = {}) {
  if (t < t0) return; lines.forEach((s, li) => { const yy = y + li * size * gap, g = glyph(s, size, col, { font: 'Baloo', out, ow: 2 }), sh = glyph(s, size, side, { font: 'Baloo', out, ow: 2 }), u = (t - t0 - li * .28) / d, gx = R(x - g.width / 2), gy = R(yy - (g.ink[0] + g.ink[1]) / 2); if (u <= 0) return;
    if (u >= 1) { E.c.drawImage(sh, gx + 2, gy + 3); E.c.drawImage(g, gx, gy); const q = (t - t0) * 160 % 900; E.c.save(); E.c.beginPath(); E.c.rect(gx + q - 14, gy, 9, g.height); E.c.clip(); E.c.drawImage(glyph(s, size, C.cream, { font: 'Baloo', out, ow: 2 }), gx, gy); E.c.restore(); return; }
    const B = 5; for (let j = 0; j < g.height; j += B) for (let i = 0; i < g.width; i += B) { const r = rnd(i + li * 77, j + seedy), v = clamp((u - r * .55) / .45); if (v <= 0) continue; const e = eOut(v), a = r * 6.283; E.c.drawImage(g, i, j, B, B, R(gx + i + Math.cos(a) * 150 * (1 - e)), R(gy + j + Math.sin(a) * 110 * (1 - e)), B, B); } });
}
const pop = (s, x, y, t, t0, t1, o = {}) => { if (t < t0 || t > t1) return; const u = t - t0, dy = u < .12 ? -6 + u * 50 : 0; txt(s, x, y + R(dy) - (o.rise ? (t - t0) * o.rise : 0), o.size || 16, o.col || C.yellow, { out: C.dark, ow: 2, w: 700, ...o }); };

// ===== the select screen, shared by the opening and the ending =====
function select(t, { mode }) {
  bg('01', t, R(Math.sin(t * .4) * 10)); ripple(t, 0, 160, W, 21);
  // dithered night panel on the right, a moving checker inside
  for (let y = 0; y < H; y++) { const x0 = 214 + R(-y * .3); for (let q = 0; q < 26; q += 2) if ((q / 2 + y) % 2) rect(x0 - 26 + q, y, 1 + F(q / 13), 1, C.navy); rect(x0, y, W, 1, C.navy); } const o = F(t * 14) % 48; E.c.save(); E.c.beginPath(); E.c.moveTo(214, 0); E.c.lineTo(133, H); E.c.lineTo(W, H); E.c.lineTo(W, 0); E.c.clip(); for (let y = -2; y < 13; y++) for (let x = 4; x < 22; x++) if ((x + y) & 1) rect(x * 24 + o - 24, y * 24 + o - 24, 24, 24, '#221f45'); E.c.restore();
  disc(104, 246, 74, C.dark); for (let j = -8; j < 9; j++) rect(104 - Math.sqrt(1 - j * j / 81) * 76, 243 + j, Math.sqrt(1 - j * j / 81) * 152, 1, j > 3 ? C.purple2 : j > -7 ? C.purple : C.teal);
}
const logo = (t, t0, x = 350, y = 52) => { const k = eBack(seg(t, t0, t0 + .35)), i = E.img('logo'); if (k > 0) pic(i, lerp(W + 10, x - i.width / 2, k), y - i.height / 2 + (pulse(t) > .75 ? -1 : 0)); };
const rowBox = (x, y, w, h, on) => { rect(x - 2, y - 2, w + 4, h + 4, on ? C.yellow : C.purple2); rect(x, y, w, h, C.dark); };

function s1(t) {
  const W1 = 3.42;
  if (t < W1 + .42) { if (t < W1) {
    select(t, {}); const L1 = .72, pose = t < 1.05 ? 'big_front' : t < 1.9 ? 'big_shrug' : 'big_wave', y = 246 - (t > .3 ? 0 : 0) - bob(t);
    big(pose, 104, y); logo(t, .32);
    const a = eOut(seg(t, .55, .85)); if (a > 0) { const x = lerp(500, 262, a); rowBox(x, 102, 196, 32, true); txt('PLAYER 01', x + 98, 110, 8, C.teal); txt('RAPAR RUBEL', x + 98, 123, 16, C.yellow, { w: 700 }); N4.forEach((n, i) => { const xx = x + 4 + i * 49; rowBox(xx, 142, 42, 40, false); const h = E.img('head_' + n); pic(h, xx + 21 - h.width / 2, 162 - h.height / 2 + (F(t * 4 + i) % 4 === 0 ? 1 : 0)); }); }
    if (t > 1.2) { const on = t > 2.45 ? F(t * 14) % 2 : F(t * 2.6) % 2 === 0; if (on) txt('PRESS START', 360, 206, 24, C.yellow, { w: 700, out: C.dark, ow: 2 }); } if (t > 2.45) { banner('ADVENTURE BEGINS', 356, 234, t, 2.5, W1 + 1, { size: 16, col: C.teal, side: C.purple }); }
    if (t < .5) { const k = eIO(seg(t, .08, .42)) * 137; const a = 135 - k, b = 135 + k; rect(0, 0, W, a, C.navy); rect(0, b, W, H - b, C.navy); rect(0, a - 2, W, 3, C.yellow); rect(0, b - 1, W, 3, C.yellow); if (t < .1) { rect(0, 133, W, 4, C.cream); } }
    lyric(t);
  return; } }
  const u = t - W1, cam = R(lerp(-18, 16, seg(t, 3.4, 13.3)));
  const D1 = bt(9), D2 = bt(13); bg('01', t, cam); ripple(t, 0, 160, W, 21); birds(t, 62, 5);
  const fg = R(lerp(0, 240, seg(t, 3.4, 13.3)));
  if (t > 9.2 && t < 13.4) { const x = lerp(520, -150, (t - 9.2) / 3.8); rect(0, 0, 0, 0, C.dark); E.c.drawImage(E.img('rickshaw'), R(x), R(98 + (F(t * 8) % 2))); }
  title(['হইলে হইব,', 'না হইলে নাই'], 268, 62, 46, t, 3.95, { d: 1.1 });
  let x = lerp(-30, 200, seg(t, 3.5, 5.6)), a = 'walk', f = loop(t, 11); if (t > 5.6) { a = 'shrug'; f = once(t, 5.65, 6, 8); } if (t > D1 - .4) { a = 'signature'; f = sig(t); } if (t > D2 + 1.6) { a = 'walk'; f = loop(t, 11); x = lerp(200, 330, seg(t, D2 + 1.6, 13.3)); } if (t > 6.4 && t < D1 - .4) { a = 'wave'; f = loop(t, 9); }
  hero(t, x, 240, a, f); if (t > 10.9) { const q = E.img('flag'), xx = lerp(500, 392, eOut(seg(t, 10.9, 11.5))); pic(q, xx, 146); if (hit(t, 12.9, 1)) sparkle(t, xx + 20, 150, 5, C.yellow); }
  bush(0, -30 - fg * .5, 214); bush(1, 420 - fg * .4, 222); bush(0, 610 - fg, 216);
  for (let i = 0; i < 4; i++) if (t > D1) { const tb = D1 + i * .8132; burst(t, tb, x, 238, { n: 8, sp: 40, g: 60, life: .35, cols: [C.cream, '#b9b0c4'], seed: i }); }
  if (t > 11.2) pop('CHECKPOINT!', 400, 132, t, 12.55, 13.4);
  hud(t, { k: seg(t, 3.9, 4.4), hp: 1, right: t > 4.4 ? 'LEVEL 1' : null }); if (t > 6.9 || t < 3.4) lyric(t); else lyric(t);
}

function s2(t) {
  const T = 13.3, bx = [174, 214, 252, 300, 340, 214], FL = 212, cam = R(lerp(-14, 14, seg(t, T, 20.3)));
  bg('02', t, cam); birds(t + 5, 30, 3);
  // metro train sliding on the viaduct
  let x = lerp(30, 104, seg(t, T, T + 1)), a = 'walk', f = loop(t, 11), y = FL, o = {};
  const J1 = 15.95, J2 = 16.75; const jump = (t0, x0, x1, h, d = .62) => { const u = (t - t0) / d; if (u >= 0 && u < 1) { x = lerp(x0, x1, u); y = FL + hop(u, h); a = 'jump'; f = clamp(F(u * 6), 0, 5); } else if (u >= 1) { x = x1; a = 'land'; f = once(t, t0 + d, 4, 12); if (u > 1.4) a = 'idle', f = loop(t, 7); } };
  if (t > T + 1) { a = 'pockets'; f = once(t, 14.2, 8, 7); } if (t > 15.35) { a = 'surprise'; f = once(t, 15.35, 4, 10); }
  if (t > J1) jump(J1, 104, 330, 62, .74); if (t > J2) { a = 'laugh'; f = loop(t, 10); }
  if (t > 17.65) { a = 'idle'; f = loop(t, 7); } if (t > 18.5) { a = 'shrug'; f = once(t, 18.5, 6, 9); } if (t > 19.3) { a = 'dance'; f = dance(t); }
  // friend with the blank rule book
  if (t > 17.2) { const fx = lerp(520, 428, eOut(seg(t, 17.2, 17.7))); spr('friend', t < 17.7 ? 'walk' : t < 18.9 ? 'point' : 'shock', loop(t, 8), fx, FL, { flip: true }); book(fx - 34, FL - 10, eBack(seg(t, 17.7, 18))); if (t > 17.75 && t < 19) bubble(fx - 26, FL - 118, 92, 24, { s: 'সিরিয়াস হ!', tail: 1, col: C.teal2 }); }
  hero(t, x, y, a, f, o);
  // money 0
  if (t > 14.3 && t < 15.4) { pop('MONEY: 0', x, 92, t, 14.35, 15.35, { col: C.coral, size: 24 }); const u = (t - 14.6); if (u > 0) { coin(t, x + 20 + u * 26, 168 + u * u * 150 - u * 50); rect(x - 24 - u * 18, 150 - Math.sin(u * 9) * 8 - u * 20, 2 + F(t * 12) % 2 * 2, 2, C.cream); } }
  // bulbs: one, then many, on the synth's half-beats
  const tk = (i) => 15.4 + i * .1, col = [J1 + .16, J1 + .28, J1 + .4, J1 + .52, J1 + .64]; bx.slice(0, 5).forEach((q, i) => { const u = seg(t, tk(i), tk(i) + .2); if (t < tk(i)) return; const got = col[i], yb = 118 + (i === 2 ? -14 : i % 2 ? -8 : 2) + Math.sin(t * 4 + i) * 3; if (t < got) bulb(t, lerp(104, q - 40 + i * 6, eOut(u)), lerp(112, yb, eOut(u))); else burst(t, got, q - 40 + i * 6, yb, { n: 14, sp: 70, cols: [C.yellow, C.cream], life: .5, seed: i }); });
  if (t > 15.4 && t < J1) bulb(t, x, 112 - bob(t));
  const got = col.filter((q) => t > q).length; if (t > 15.4 && t < 17.7) pop(t > J1 + .7 ? 'IDEAS: MAX' : 'IDEAS +' + got, t > J1 + .7 ? 330 : 240, 66, t, 15.45, 17.65, { size: 24, col: C.yellow });
  if (t > J2 && t < 17.6) for (let i = 0; i < 2; i++) pop('HA', x + 34 + i * 20, 118 - i * 12, t, J2 + .15 + i * .2, 17.6, { size: 16, col: C.cream });
  if (t > 18.5) for (let i = 0; i < 9; i++) { const u = t - 18.5, an = i / 9 * 6.283 + t * 1.8, r = eOut(u / .8) * (54 + 8 * Math.sin(t * 5)); bulb(t + i, x + Math.cos(an) * r * 1.15, 158 + Math.sin(an) * r * .82, 1, 0); }
  bush(1, -52 - cam, 226); bush(0, 408 - cam * 2, 230);
  hud(t, { hp: 1, right: t < 15.4 ? 'MONEY 0' : 'IDEAS MAX' }); toast(t, 18.55, 20.4, 'POWER-UP', 'UNLIMITED IDEAS', (a, b) => bulb(t, a, b + 3, 1, 0));
  lyric(t);
}

function s3(t) {
  const T = 20.3, cam = 0; bg('03', t, 0); // lamp flicker
  if (pulse(t) > .4) { E.c.globalAlpha = .12; disc(256, 36, 60, C.yellow); disc(256, 36, 34, C.yellow); E.c.globalAlpha = 1; }
  steam(t, 86, 92); steam(t, 285, 118, 5);
  // left: the master pours
  big('bust_tea', 58, 272 + bob(t), { d: 3 }); for (let i = 0; i < 8; i++) rect(75 + (i % 2), 237 + ((t * 60 + i * 5) % 22), 2, 3, '#c9733a');
  // right: the tea-stall parliament
  const L = (k, x, i) => { const k1 = eBack(seg(t, T + .35 + i * .16, T + .7 + i * .16)); big(k, x, 272 + (1 - k1) * 140 - (F(beat(t) * 2 + i) % 2), { flip: i === 2, d: 3 }); }; L('bust_social', 372, 0); L('bust_friend', 398 + 24, 1); L('bust_uncle', 452, 2);
  // table edge in front, world on top
  const gr = 27 + (pulse(t) > .6 ? 1 : 0), gx = 317, gy = 178; rect(gx - 5, gy + 26, 10, 8, C.dark); rect(gx - 12, gy + 33, 24, 4, C.gold); globe(t, gx, gy, gr);
  for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * 2.094, X = gx + Math.cos(a) * 46, Y = gy + Math.sin(a) * 14 - 4; if (Math.sin(a) > 0) plane(X, Y, Math.sin(a) > 0); }
  for (let i = 0; i < 4; i++) { const a = t * -1.1 + i * 1.571, X = gx + Math.cos(a) * 34, Y = gy - 24 - Math.abs(Math.sin(a)) * 10; rect(X, Y - 10, 1, 12, C.cream); rect(X + 1, Y - 10 + (F(t * 6 + i) % 2), 8, 5, [C.coral, C.teal, C.yellow, C.purple][i]); }
  const S = [['ভোট!', 372, 118, T + .9], ['যুদ্ধ?', 432, 98, T + 1.3], ['বিশ্বজয়!', 330, 100, T + 1.7]]; S.forEach(([s, x, y, a]) => { if (t > a && t < a + 1) bubble(x, y - (t - a) * 6, s.length * 8 + 14, 20, { s, col: x === 330 ? C.purple : C.teal2, tail: 1 }); });
  toast(t, T + .55, T + 2.75, 'ACHIEVEMENT', 'TEA STALL WORLD CHAMPION', (a, b) => pic('trophy_s', a - 12, b - 12), 6, 356);
  hud(t, { right: null }); lyric(t);
}

function rot(k, x, y, q) { const i = E.img(k); E.c.save(); E.c.translate(R(x), R(y)); E.c.rotate((((q % 4) + 4) % 4) * Math.PI / 2); E.c.drawImage(i, -F(i.width / 2), -F(i.height / 2)); E.c.restore(); }
function receipt(t, x, y0, h, w = 92) { rect(x - 2, y0 - 2, w + 4, h + 4, C.dark); rect(x, y0, w, h, C.cream); for (let i = 0; i < w; i += 4) rect(x + i, y0 + h - 2 + (i / 4 % 2) * 2, 4, 3, C.cream); E.c.save(); E.c.beginPath(); E.c.rect(x, R(y0), w, R(h)); E.c.clip(); const off = (t * 30) % 12; for (let j = 0; j < h / 12 + 1; j++) { const y = y0 + j * 12 + 6; const k = j % 5; rect(x + 6, y, 18 + k * 6, 2, '#8a7f95'); txt('৳' + (300 + ((j * 137) % 700)), x + w - 6, y + 1, 8, k === 2 ? C.coral2 : C.navy, { al: 1, font: 'Silk' }); } E.c.restore(); }
function s4(t) {
  const T = 23.35, FL = 244, cam = R(lerp(-16, 20, seg(t, T, 27.4))); bg('04', t, cam);
  let x = 130, y = FL, a = 'run', f = loop(t, 14); const J = 24.3, S = 25.0;
  x = lerp(-20, 130, eOut(seg(t, T, T + .6)));
  const ju = (t - J) / .6; if (ju > 0 && ju < 1) { y += hop(ju, 70); a = 'jump'; f = clamp(F(ju * 6), 0, 5); } if (t > S && t < S + .5) { a = 'slide'; f = 0; x += (t - S) * 40; }
  if (t > S + .5) x = lerp(150, 190, seg(t, S + .5, 25.85)); if (t > 25.8) { a = 'surprise'; f = once(t, 25.8, 4, 9); } if (t > 26.2) { a = 'shrug'; f = once(t, 26.2, 6, 10); } if (t > 26.75) { a = 'dance'; f = dance(t); }
  // the tomato rolls in, the onion slides over his head
  const tx = 480 - (t - 23.75) * 360 / .84 * .84; { const u = t - 23.75; if (u > 0 && u < 1.6) { const X = 520 - u * 420; shadow(X, FL, 40); rot('tomato_s', X, FL - 26 - Math.abs(Math.sin(u * 6)) * 6, F(-u * 10)); } }
  { const u = t - 24.65; if (u > 0 && u < 1.5) { const X = 540 - u * 560; rot('onion_s', X, FL - 74 + Math.sin(u * 5) * 4, F(-u * 9)); for (let i = 0; i < 3; i++) rect(X + 34 + i * 8, FL - 84 + i * 8, 10, 1, C.cream); } }
  hero(t, x, y, a, f);
  if (t > J && t < J + .7) burst(t, J + .6, x, FL, { n: 12, sp: 50, g: 80, life: .4, cols: [C.cream] }); for (let i = 0; i < 5; i++) if (a === 'run' || a === 'slide') rect(x - 26 - i * 9 - F(t * 30) % 6, FL - 2 - (i % 2) * 3, 4, 2, C.cream);
  pop('JUMP!', 130, 120, t, J, J + .5, { size: 16 }); pop('SLIDE!', 170, 150, t, S, S + .5, { size: 16, col: C.teal });
  // the ridiculous receipt
  if (t > 25.45) { const h = eOut(seg(t, 25.45, 26.1)) * 300; receipt(t, 318, -40, h); if (t > 25.85 && F(t * 5) % 2) banner('BUDGET WARNING', 240, 88, t, 25.8, 26.75, { col: C.coral, ink: C.cream, side: C.dark }); }
  if (t > 26.55) { const bx = x + 40; rect(bx - 7, FL - 14, 14, 13, C.dark); rect(bx - 6, FL - 13, 12, 11, '#c9873a'); rect(bx - 3, FL - 17, 6, 4, C.dark); rect(bx - 2, FL - 18, 2, 4, '#6fb548'); sparkle(t, bx + 8, FL - 20); banner('MISSION COMPLETE', 200, 92, t, 26.55, 27.5, { col: C.yellow, side: C.teal }); }
  bush(0, -60 - cam * 2, 236); bush(1, 420 - cam * 2, 238);
  banner('GROCERY MISSION', 262, 58, t, T + .25, T + 1.5, { col: C.teal }); hud(t, { hp: t < 25.8 ? .8 : .45, col: t < 25.8 ? C.teal : C.coral, right: 'MISSION 4' }); lyric(t);
}

const ADV = ['চাকরি?', 'বিয়ে?', 'সিরিয়াস হ!', 'এটা কর!', 'ওটা না!', 'কবে?', 'বেতন কত?', 'শোন...', 'আমি বলি'];
function s5(t) {
  const T = 27.4, FL = 238, cam = R(Math.sin((t - T) * .7) * 16), MU = 32.25; bg('05', t, cam); birds(t, 54, 4); leaves(t, 9);
  const after = t > MU, near = 1 - seg(t, MU, MU + .6);
  const U = lerp(-40, 82, eOut(seg(t, 27.45, 27.95))), Fx = lerp(520, 404, eOut(seg(t, 28.25, 28.7))), Sx = lerp(540, 446, eOut(seg(t, 28.45, 28.95)));
  spr('social', after ? 'shock' : 'phone', loop(t, 8), Sx + (after ? 8 : 0), FL - 16, { flip: true }); spr('uncle', after ? 'shock' : t < 27.95 ? 'walk' : 'point', loop(t, 8), U - (after ? 10 : 0), FL - 6); spr('friend', after ? 'shock' : 'point', loop(t, 8), Fx, FL, { flip: true });
  let x = 240, y = FL, a = 'idle', f = loop(t, 7), flip = false;
  if (t > 28.4) { const p = (t - 28.4) / 2.2 * 6.283; x = 240 + Math.sin(p) * 62; a = 'run'; f = loop(t, 14); flip = Math.cos(p) < 0; } if (t > 30.6) { x = 240; a = 'duck'; f = once(t, 30.6, 4, 10); flip = false; } if (t > 31.25) { a = 'surprise'; f = 2 + F(t * 6) % 2; } if (t > 31.85) { const u = (t - 31.85) / .7; y += hop(u, 58); a = u < 1 ? 'jump' : 'signature'; f = u < 1 ? clamp(F(u * 6), 0, 5) : sig(t); }
  // bouncing advice
  for (let i = 0; i < 9; i++) { const t0 = 27.7 + i * .42, u = t - t0; if (u < 0) continue; const L = i % 2 === 0, x0 = L ? U + 30 : Fx - 30, wob = u * (70 + rnd(i, 1) * 40), span = 330, px = 75 + E.F(0) + (() => { let q = (L ? wob : span - wob) % (span * 2); if (q < 0) q += span * 2; return q > span ? span * 2 - q : q; })(), py = 128 - Math.abs(Math.sin(u * 3.1 + i)) * 46 + (i % 3) * 22; const s = ADV[i], w = s.length * 8 + 16; if (t < MU) bubble(lerp(x0, px, clamp(u * 3)), lerp(150, py, clamp(u * 3)), w * Math.min(1, u * 6 + .3), 22, { s: u > .12 ? s : null, tail: L ? -1 : 1 }); else { const v = t - MU - i * .05; if (v < 0) bubble(px, py, w, 22, { s }); else if (v < .5) { const k = 1 - v / .5; bubble(px + Math.sin(v * 40) * 8, py + v * v * 260, Math.max(8, w * k), Math.max(8, 22 * k), {}); } } }
  hero(t, x, y, a, f, { flip });
  if (t > 31.1 && t < MU) { const yy = lerp(-20, 122, eOut(seg(t, 31.1, 31.7))) + Math.sin(t * 6) * 2; disc(240, yy, 17, C.dark); disc(240, yy, 15, C.cream); disc(240, yy, 13, C.teal2); mute(240, yy, 2); sparkle(t, 256, yy - 12); }
  if (t > MU) { const r = eOut((t - MU) / .7) * 300; if (r < 298) { for (let q = 0; q < 120; q++) { const an = q / 120 * 6.283; rect(240 + Math.cos(an) * r, 126 + Math.sin(an) * r * .7, 4, 4, q % 2 ? C.teal : C.cream); } } flash(t, MU, C.cream, .16); }
  banner('ADVICE OVERLOAD', 240, 62, t, 28.65, 30.55, { col: C.coral, ink: C.cream, side: C.dark }); banner('CONFIDENCE BOOST', 262, 112, t, 33.0, 34.4, { col: C.teal });
  bush(1, -56 - cam * 2, 234); bush(0, 412 - cam * 2, 236);
  hud(t, { hp: t < MU ? clamp(1 - (t - 27.6) / 5) * .8 + .1 : seg(t, MU, MU + .8), col: t < MU ? C.coral : C.teal }); toast(t, MU + .15, 33.85, 'POWER-UP ACTIVATED', 'MUTE POWER-UP', (a, b) => mute(a, b, 2)); lyric(t);
}

// ===== dance arena =====
function wall(t, x, y, w, h, mode, t0) { rect(x - 4, y - 4, w + 8, h + 8, C.dark); rect(x - 3, y - 3, w + 6, h + 6, C.purple); rect(x - 1, y - 1, w + 2, h + 2, C.dark); E.c.save(); E.c.beginPath(); E.c.rect(x, y, w, h); E.c.clip(); const b = E.bass(t), l = E.loud(t); rect(x, y, w, h, C.navy);
  if (mode === 'eq') { const n = 24, cw = w / n; for (let i = 0; i < n; i++) { const m = Math.abs(i - (n - 1) / 2) / n * 2, v = clamp((.35 + .65 * Math.abs(Math.sin(t * (3 + rnd(i) * 5) + i))) * (b * (1 - m * .5) + l * .5) * .9 + pulse(t) * .2); for (let j = 0; j < v * h / 7; j++) rect(x + i * cw + 1, y + h - 7 * (j + 1), cw - 2, 5, j > h / 7 * .7 ? C.coral : j > h / 7 * .45 ? C.yellow : j > 6 ? C.teal : C.purple); } }
  if (mode === 'burst') { const n = 16; for (let yy = 0; yy < h; yy += 3) for (let xx = 0; xx < w; xx += 3) { const an = Math.atan2(yy - h * .55, xx - w / 2) / 6.283 * n + t * .8, d = Math.hypot(yy - h * .55, xx - w / 2); const k = ((F(an) % 2) + 2) % 2; rect(x + xx, y + yy, 3, 3, k ? ((F(d / 16 - t * 5) % 3) + 3) % 3 === 0 ? C.purple3 : C.purple : C.purple2); } }
  if (mode === 'tile') { const s = 18, q = F(beat(t) * 2); for (let j = 0; j * s < h; j++) for (let i = 0; i * s < w; i++) { const v = (i + j + q) % 4; rect(x + i * s + 1, y + j * s + 1, s - 2, s - 2, [C.purple2, C.teal2, C.navy, C.purple][v]); } }
  if (mode === 'wave') { for (let i = 0; i < w; i += 4) { for (let k = 0; k < 3; k++) { const yy = h * .5 + Math.sin(i * .03 + t * (4 + k) + k * 2) * (14 + b * 34) + (k - 1) * 22; rect(x + i, y + yy, 4, 6, [C.teal, C.yellow, C.coral][k]); } } }
  E.c.restore(); }
function beams(t, y0 = 34) { E.c.globalAlpha = .2 + .16 * pulse(t); for (let i = 0; i < 6; i++) { const a = Math.sin(t * 1.4 + i * 1.1) * .5, x0 = 60 + i * 72; E.c.fillStyle = [C.teal, C.yellow, C.coral, C.purple3, C.teal, C.yellow][(i + F(beat(t))) % 6]; for (let y = y0; y < 226; y += 2) { const w = 4 + (y - y0) * .16; E.c.fillRect(R(x0 + a * (y - y0) - w / 2), y, R(w), 1); } } E.c.globalAlpha = 1; }
function floorTiles(t) { for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) { if ((i + j + F(beat(t) * 2)) % 3) continue; const y = 210 + j * 6, s = 28 + j * 3, x = 240 + (i - 6) * s + s * .1; if (Math.abs(x + s / 2 - 240) > 196 - Math.abs(j - 1.5) * 12) continue; rect(x + 2, y, s - 4, 5, [C.teal, C.purple3, C.coral, C.yellow][(i + F(beat(t))) % 4]); } }
function combo(t, t0, x = 432, y = 54) { const n = Math.max(0, F((beat(t) - beat(t0)) * 2)); if (n < 2) return n; const k = pulse(t, 2) > .5 ? 24 : 16; txt('COMBO!', x, y - 14, 8, C.cream, { out: C.dark, w: 700 }); txt('x' + n, x, y + 2, k, C.yellow, { out: C.dark, ow: 2, w: 700 }); return n; }
function crew(t, xs, y, fn, off = .0) { xs.forEach(([n, x, dy = 0], i) => spr(n, fn[0], fn[1](t, i), x, y + dy)); }
function s6(t) {
  const T = 33.85, FL = 230, L = [bt(42) - .04, bt(45), bt(49), bt(53)]; bg('06', t, 0);
  const p = t < 36.1 ? 0 : t < 39.75 ? 1 : t < 42.85 ? 2 : 3; wall(t, 44, 42, 392, 158, ['eq', 'burst', 'tile', 'wave'][p]); beams(t); floorTiles(t);
  const S = (n, off = 0) => (q) => sig(q, off);
  if (p === 2) { // camera cuts to five portrait panels, one per beat, then the line-up runs past
    const ks = [['uncle', 'head_uncle', C.coral], ['friend', 'head_friend', C.teal2], ['hero', 'bigface_laugh', C.yellow], ['tea', 'head_tea', C.coral2], ['social', 'head_social', C.purple]]; const u = t - 39.75;
    if (u < 1.55) { grid(t, C.navy, C.purple2, 24, 40); for (let i = 0; i < 5; i++) { const k = eBack(seg(u, [.2, .1, 0, .15, .25][i], [.2, .1, 0, .15, .25][i] + .25)), w = i === 2 ? 168 : 74, x = [2, 78, 154, 324, 400][i], y = (1 - k) * (i % 2 ? 290 : -290); rect(x, y + 34, w + 2, 200, C.cream); rect(x + 2, y + 36, w - 2, 196, ks[i][2]); E.c.save(); E.c.beginPath(); E.c.rect(x + 2, R(y + 36), w - 2, 196); E.c.clip(); for (let q = -4; q < 22; q++) { const o = (q * 24 + t * 30) % 480; for (let j = 0; j < 196; j += 2) if (q % 2) rect(x + o - j * .5 - 60, y + 36 + j, 8, 2, 'rgba(255,240,213,.14)'); } if (i === 2) { big(u > .8 ? 'big_vic' : 'big_shrug', x + w / 2, y + 226 - bob(t)); } else spr(ks[i][0], 'signature', sig(t, i * .25), x + w / 2, y + 214 - bob(t)); E.c.restore(); } }
    else { crew(t, [['uncle', 0], ['friend', 0], ['tea', 0], ['social', 0]].map(([n], i) => [n, [70, 145, 335, 410][i], 0]), FL, ['walk', (q) => loop(q, 11)]); hero(t, 240, FL, 'signature', sig(t)); }
  } else {
    const form = p === 0 ? [[92, 0], [164, -8], [316, -8], [388, 0]] : p === 1 ? [[104, -8], [172, 2], [308, 2], [376, -8]] : [[84, 0], [160, 0], [320, 0], [396, 0]]; const inn = (i) => p === 0 ? eOut(seg(t, T + .3 + i * .2, T + .65 + i * .2)) : 1;
    form.forEach(([x, dy], i) => spr(N4[i], p === 1 ? 'dance' : 'signature', p === 1 ? dance(t, i * .25) : sig(t), lerp(i < 2 ? -40 : 520, x, inn(i)), FL + dy)); hero(t, 240, FL + 4 + (hit(t, T, .4) ? -40 * (1 - (t - T) / .4) : 0), 'signature', sig(t));
  }
  if (p === 1 || p === 3) title(['হইলে হইব,', 'না হইলে নাই'], 240, p === 1 ? 72 : 74, 42, t, p === 1 ? 36.15 : 42.95, { d: .6 }); if (p === 3) confetti(t, 42.9, { n: 80 });
  for (let i = 0; i < 6; i++) { const u = (t * .35 + i / 6) % 1, x = 60 + i * 74 + Math.sin(t * 2 + i) * 8; if (p !== 2 || t > 41.3) bits(['00110', '00101', '00100', '01100', '11100', '01000'], x, 200 - u * 150, [C.yellow, C.teal, C.coral][i % 3], 2); }
  banner('BONUS LEVEL', 240, 74, t, T + .2, T + 2, { size: 24, side: C.coral }); hud(t, { hp: 1, right: null }); if (V6(t)) { combo(t, T + .4); } txt('CONFIDENCE: 100%', 45, 47, 8, C.teal, { al: 0, out: C.dark, a: E.V.hud ? 1 : 0 }); lyric(t);
}
const V6 = () => E.V.hud;

function paper(t, i, k) { const u = (t * (.35 + rnd(i, 1) * .3) + rnd(i, 2)) % 1, x = rnd(i, 3) * 500 - 10 + Math.sin(u * 9 + i) * 16, y = u * 300 - 20, w = F(t * 6 + i) % 3 ? 12 : 7; rect(x - 1, y - 1, w + 2, 11, C.dark); rect(x, y, w, 9, C.cream); rect(x + 2, y + 2, w - 4, 1, '#8a7f95'); rect(x + 2, y + 5, w - 5, 1, '#8a7f95'); }
function numbers(t, k = 1, n = 26) { for (let i = 0; i < n * k; i++) { const u = (t * (.4 + rnd(i, 1) * .5) + rnd(i, 2)) % 1, s = '0123456789+-×÷%='[F(rnd(i, 3) * 16 + F(t * 3 + i)) % 16]; txt(s, 500 - u * 540, 40 + rnd(i, 4) * 170 + Math.sin(u * 8 + i) * 12, i % 3 ? 16 : 24, [C.yellow, C.teal, C.coral, C.cream][i % 4], { out: C.dark, font: 'Silk' }); } }
function s7(t) {
  const T = 45.7, FL = 246, BD = 52.28, boom = t > BD + .75; bg(boom ? '07b' : '07', t, 0);
  if (!boom) { // live display and keys on the big calculator
    const v = String(F(1e7 * (.1 + .9 * rnd(F(t * 14), 2)))).slice(0, 8); rect(300, 73, 95, 22, C.yellow); txt(v, 392, 84, 16, C.dark, { al: 1 }); if (t > 49 && F(t * 6) % 2) txt('ERROR', 346, 104, 8, C.coral, { out: C.dark }); const q = F(t * 8); rect(270 + (q * 3 % 4) * 28 - F(q % 4), 112 + (q % 4) * 23, 24, 18, 'rgba(255,240,213,.45)'); if (t > BD) { const k = seg(t, BD, BD + .75); for (let i = 0; i < 14 * k; i++) rect(330 + Math.cos(i * 2.4) * i * 7, 120 + Math.sin(i * 2.4) * i * 6, 14, 3, C.dark); } }
  else { // neon board where the calculator stood
    rect(192, 10, 252, 206, C.dark); rect(195, 13, 246, 200, C.purple); rect(198, 16, 240, 194, C.navy); for (let i = 0; i < 26; i++) { const on = (i + F(t * 5)) % 2, x = i < 13 ? 204 + i * 19 : 204 + (i - 13) * 19, y = i < 13 ? 20 : 203; rect(x, y, 4, 4, on ? C.yellow : C.gold); } for (let i = 0; i < 7; i++) { txt(['7×0=?', '12%', '∑?', '3+3-6', '÷0', '99-99', '=0'][i], 235 + (i * 67) % 180, 150 + (i % 3) * 18, 8, '#4a4378'); rect(220 + (i * 67) % 180, 150 + (i % 3) * 18, 30, 1, C.coral2); } }
  // little calculators marching in, popping when he waves
  for (let i = 0; i < 6; i++) { const t0 = T + .5 + i * .35, w0 = i % 2 ? 46.9 : 48.5; if (t > t0 && t < w0 + .5) { const x = lerp(-30, 40 + i * 26, eOut((t - t0) / .8)), y = FL - 12 - Math.abs(Math.sin(t * 5 + i)) * 8; if (t < w0) calc(x, y, 22, 28, String(F(rnd(F(t * 8), i) * 999)), t + i, { body: i % 2 ? C.teal2 : C.purple }); burst(t, w0, x, y, { n: 18, seed: i, life: .6 }); } }
  let a = 'signature', f = sig(t), x = 190; if (t < T + .5) { a = 'surprise'; f = once(t, T, 4, 8); } if (t > 49 && t < BD) { a = t < 50.4 ? 'duck' : 'retry'; f = t < 50.4 ? once(t, 49, 4, 8) : loop(t, 6); } if (t > BD && t < BD + 1.1) { a = 'wave'; f = loop(t, 12); } if (t > 55.4) { x = lerp(190, 232, seg(t, 55.4, 55.9)); a = 'dance'; f = dance(t); } if (t > 57.1) { a = 'signature'; f = sig(t); }
  if (t > 49 && t < BD + .3) { for (let i = 0; i < 16; i++) paper(t, i); numbers(t, seg(t, 49, 50)); }
  if (t > 46.2 && t < 49) { numbers(t, .3); }
  hero(t, x, FL, a, f);
  if (t > 49.4 && t < BD) { for (let i = 0; i < 3; i++) { const q = t * 5 + i * 2.1; txt('?', x + Math.cos(q) * 26, FL - 96 + Math.sin(q) * 6, 16, C.yellow, { out: C.dark, w: 700 }); } }
  if (t > BD + .7) { for (let i = 0; i < 4; i++) burst(t, BD + .75 + i * .14, 320 + (i % 2 ? 50 : -50), 90 + (i > 1 ? 50 : 0), { n: 44, sp: 170, life: 1.3, size: 3, seed: i }); confetti(t, BD + .8, { n: 80 }); flash(t, BD + .75, C.cream, .2); }
  if (t > BD + .9) title(['বাদ দে', 'ভাই!'], 318, 58, 54, t, BD + .95, { d: .45, side: C.purple }); else if (t > 45.86 && t < 48.9) title(['বাদ দে ভাই!'], 196, 88, 52, t, 46.0, { d: .4, side: C.purple });
  if (t > 55.4) for (let i = 0; i < 3; i++) { const n = ['friend', 'tea', 'social'][i], xx = [120, 306, 372][i]; spr(n, t < 55.9 ? 'walk' : 'dance', t < 55.9 ? loop(t, 10) : dance(t), lerp(i ? 520 : -40, xx, eOut(seg(t, 55.2 + i * .15, 55.9 + i * .15))), FL - 2); }
  hud(t, { hp: t > 49 && t < BD ? 1 - (t - 49) / 3.6 : 1, col: t > 49 && t < BD ? C.coral : C.teal, right: t < 49 ? null : t < BD ? 'HISAB 99%' : 'HISAB 0%' }); toast(t, BD + .2, 55.2, 'POWER-UP', 'BAD DE BHAI', (a, b) => { txt('X', a, b, 24, C.yellow, { w: 700 }); }, 48, 112); lyric(t);
  if (t > BD + .15 && t < BD + 1.25) { const q = 5 * (1 - Math.abs(t - BD - .75) / .7); E.shake((F(t * 30) % 2 ? 1 : -1) * q, (F(t * 15) % 2 ? 1 : -1) * q * .6); }
  if (t > 57.9) { const u = seg(t, 57.9, 58.9), y = lerp(-40, 120, eOut(u * 1.6)), q = Math.abs(Math.cos(u * 9.42)), w = Math.max(4, 46 * q); if (u < .66) calc(240, y, w, 60, '0', t); else { rect(240 - w / 2 - 2, y - 32, w + 4, 64, C.dark); rect(240 - w / 2, y - 30, w, 60, C.purple3); rect(240 - w / 2 + 2, y - 26, Math.max(1, w - 4), 50, C.teal); if (w > 20) heart(240, y, 2); } }
}

function panel(x, y, w, h, col, fn) { rect(x - 3, y - 3, w + 6, h + 6, C.dark); rect(x - 2, y - 2, w + 4, h + 4, C.cream); rect(x, y, w, h, col); E.c.save(); E.c.beginPath(); E.c.rect(R(x), R(y), w, h); E.c.clip(); fn(); E.c.restore(); }
const stripes = (t, x, y, w, h, col) => { for (let q = -8; q < w / 14 + 8; q += 2) for (let j = 0; j < h; j += 2) rect(x + q * 14 + j * .5 + (t * 20) % 28, y + j, 14, 2, col); };
function s8(t) {
  const T = 58.9, FL = 248, off = t > 61.6; bg('08', t, 0); ripple(t, 335, 56, 60, 60);
  const SP = t > 63.18; if (!SP) {
    // the phone: live selfie, counters
    if (off) { for (let y = 26; y < 166; y++) { const a = 180 - (y - 26) * .06, b = 323 - (y - 26) * .03; rect(a, y, b - a, 1, y < 28 || y > 163 ? C.dark : (F(y / 3) + F(t * 12)) % 9 ? C.navy : '#221f45'); } txt('OFFLINE', 250, 76, 16, C.cream, { w: 700 }); txt('?', 250, 118, 40, C.coral, { w: 700 }); }
    const n = off ? '0K' : (F((t - T) * 6) + 1) + 'K', n2 = off ? '99K' : (F((t - T) * 5)) + 'K'; rect(202, 172, 34, 14, C.navy); txt(n, 204, 180, 16, C.cream, { al: 0 }); rect(272, 172, 38, 14, C.navy); txt(n2, 274, 180, 16, C.cream, { al: 0 });
    if (t > 59.7) flash(t, 59.72, '#ffffff', .22);
    hero(t, 366, FL, t < 61.5 ? 'selfie' : t < 62.3 ? 'pockets' : 'shrug', t < 61.5 ? loop(t, 6) : t < 62.3 ? once(t, 61.5, 8, 10) : once(t, 62.3, 6, 9)); spr('social', off ? 'think' : 'phone', loop(t, 7), 440, FL - 4, { flip: true });
    const m = off ? 26 : 16; for (let i = 0; i < m; i++) { const u = (t * (.4 + rnd(i, 1) * .3) + rnd(i, 2)) % 1, x = 150 + rnd(i, 3) * 200 + Math.sin(u * 7 + i) * 12, y = 250 - u * 240; if (off) txt('?', x + (i % 3) * 40, y, i % 2 ? 24 : 16, [C.coral, C.yellow, C.cream][i % 3], { out: C.dark, w: 700 }); else i % 3 === 2 ? thumb(x, y, false, C.coral) : i % 3 ? heart(x, y, 2) : thumb(x, y, true, C.teal); }
    if (t > 60.3 && t < 61.55) bubble(400, 122, 112, 24, { s: 'ভাব বেড়েছে!', tail: 1 }); if (t > 62 && t < 63.2) bubble(404, 122, 112, 24, { s: 'হারায় গেছে!', tail: 1 });
  } else { const q = t > 64.86, u = t - (q ? 64.86 : 63.18), k = eBack(u / .28); grid(t, C.navy, C.purple2, 24, 30);
    panel(lerp(-240, 20, k), 44, 208, 170, q ? '#33507c' : C.yellow, () => { const x = lerp(-240, 20, k); stripes(t, x, 44, 208, 170, q ? '#2a4470' : C.gold); const i = E.img(q ? 'bigface_neutral' : F(t * 6) % 2 ? 'bigface_laugh' : 'bigface_smile'); E.c.drawImage(i, R(x + 104 - i.width / 2), 214 - i.height - 0); if (!q) for (let j = 0; j < 3; j++) txt('HA', x + 34 + j * 66, 66 + (F(t * 8 + j) % 2) * 5, 16, C.coral, { out: C.dark, w: 700 }); else txt('. . .', x + 104, 78, 24, C.cream, { out: C.dark, w: 700 }); });
    panel(lerp(520, 252, k), 44, 208, 170, q ? C.coral : C.teal2, () => { const x = lerp(520, 252, k); stripes(t, x, 44, 208, 170, q ? C.coral2 : '#1a6b6d'); big('bust_uncle', x + 52, 216 - bob(t)); big('bust_social', x + 158, 218 - (1 - bob(t))); bubble(x + 104, 66, q ? 122 : 100, 24, { s: q ? 'কী হইছে ভাই?' : 'দুঃখ নাই?', col: q ? C.purple : C.coral, tail: -1 }); });
    if (F(t * 8) % 2 && u < .3) flash(t, t - .05, C.cream, .2); }
  hud(t, { hp: clamp((t - T) / 6.4), col: C.coral, right: null }); banner(t > 65 ? 'OPINION METER: FULL' : 'SOCIAL REACTION OVERLOAD', 330, t > 63.1 ? 26 : 30, t, t > 65 ? 65 : 60.0, t > 65 ? 66.4 : t > 63 ? 65 : 63.1, { col: t > 65 ? C.coral : C.teal, ink: t > 65 ? C.cream : C.dark, side: C.dark }); lyric(t);
}

function s9(t) {
  const T = 66.2, ST = 68.93, FL = 240, on = t < ST, tt = on ? t : ST; bg('09', t, 0);
  if (!on) { E.c.globalAlpha = .45; rect(0, 0, W, H, C.navy); E.c.globalAlpha = 1; }
  for (let i = 0; i < 4; i++) { const x = 110 + i * 82; if (on && F(t * 10 + i * 3) % 3 === 0) rect(x, 128 - (F(t * 20) % 8), 3, 3, C.yellow); } // sparks
  // belts: the front belt carries stamped bubbles
  for (let i = 0; i < 24; i++) rect(((i * 24 - tt * 70) % 576 + 576) % 576 - 40, 132, 14, 3, C.purple3); const SG = ['এটা কর', 'ওটা কর', 'শোনো', 'না না', 'আরে!'];
  for (let i = 0; i < 6; i++) { const x = ((i * 96 - tt * 84) % 576 + 576) % 576 - 50, y = 116 - (on ? F(t * 12 + i) % 2 : 0); bubble(x, y, 60, 22, { s: SG[i % 5], size: 12, col: i % 2 ? C.coral : C.purple }); }
  for (let i = 0; i < 3; i++) { const u = ((tt * 1.1 + i / 3) % 1); const px = 128 + i * 120, h = 20 + Math.abs(Math.sin(tt * 5 + i)) * 24; rect(px - 9, 40, 18, h, C.dark); rect(px - 7, 40, 14, h - 2, C.teal2); rect(px - 16, 38 + h, 32, 9, C.dark); rect(px - 14, 39 + h, 28, 6, C.yellow); }
  // big stray suggestions hop over the floor
  let x = 60, y = FL, a = 'run', f = loop(t, 14); x = lerp(-20, 120, seg(t, T, T + .5)); const d1 = 66.95, d2 = 67.75;
  [[d1 + .1, 1], [d2 + .2, 0]].forEach(([q, hi], i) => { const u = t - q + .55; if (u > 0 && u < 1.3 && on) { const X = 470 - u * 560; bubble(X, FL - (hi ? 78 : 14) + (hi ? 0 : -Math.abs(Math.sin(u * 7)) * 5), 66, 24, { s: ['করো!', 'সাজেশন'][i] }); } });
  if (hit(t, d1, .5)) { a = 'duck'; f = once(t, d1, 4, 14); } { const u = (t - d2) / .55; if (u > 0 && u < 1) { a = 'jump'; f = clamp(F(u * 6), 0, 5); y += hop(u, 60); } } if (t > 68.2) x = lerp(120, 196, seg(t, 68.2, 68.5)); if (t > 68.5 && t < ST) { const u = (t - 68.5) / (ST - 68.5); a = 'jump'; f = clamp(F(u * 5), 0, 4); x = lerp(196, 262, u); y = lerp(FL, 164, u) + hop(u, 34); } else if (t >= ST) { const u = clamp((t - ST - .06) / .38); x = lerp(262, 180, u); y = lerp(164, FL, u) + hop(u, 26); a = u < 1 ? 'land' : 'victory'; f = u < 1 ? 1 : loop(t, 10); }
  if (!on) { rect(228, 150, 80, 66, 'rgba(0,0,0,0)'); burst(t, ST, 262, 184, { n: 40, sp: 150, seed: 3, life: .7 }); flash(t, ST, C.cream, .15); }
  hero(t, x, y, a, f); if (on && F(t * 6) % 2) txt('!', 264, 138, 24, C.yellow, { out: C.dark, w: 700 });
  if (t > 68.3 && on) pop('PRESS IT!', 160, 128, t, 68.3, ST);
  banner('BOSS LEVEL', 260, 46, t, T + .1, T + 1.25, { size: 24, col: C.coral, ink: C.cream, side: C.dark }); banner('OPINION MACHINE DISABLED', 240, 66, t, ST + .05, 69.9, { col: C.teal }); hud(t, { hp: 1, right: null }); if (on && t > T + 1.25) { rect(304, 6, 170, 28, C.dark); meter(309, 22, 160, clamp(1 - (t - T) / 3.3 * .3), C.coral, 'UNWANTED SUGGESTIONS', 12); } lyric(t);
}

const PATH = [[182, 168], [224, 171], [231, 182], [222, 205], [244, 219], [276, 213], [291, 192], [300, 172], [340, 158], [382, 165], [386, 186], [400, 207]];
const at = (u) => { u = clamp(u) * (PATH.length - 1); const i = Math.min(PATH.length - 2, F(u)); return [lerp(PATH[i][0], PATH[i + 1][0], u - i), lerp(PATH[i][1], PATH[i + 1][1], u - i)]; };
const LAND = [[232, 90, 40, 72.95], [285, 105, 34, 73.3], [398, 126, 44, 73.7], [135, 200, 42, 74.05], [265, 180, 40, 74.35], [190, 215, 34, 74.55], [340, 232, 50, 74.8], [330, 160, 60, 75.0], [410, 205, 44, 75.1]];
const reveal = (shapes) => { E.c.save(); E.c.beginPath(); for (const [x, y, r] of shapes) for (let j = -R(r); j <= r; j += 2) { const w = F(Math.sqrt(Math.max(0, r * r - j * j)) / 2) * 2; if (w > 0) E.c.rect(R(x) - w, R(y) + j, w * 2, 2); } E.c.clip(); pic('map', 0, 0); E.c.restore(); };
function s10(t) {
  const T = 69.7; bg('10b', t, 0); const DR = 71.95, DE = 73.2;
  // other people's hands scribble grey roads first
  const er = seg(t, 71.35, 71.95), pr = seg(t, 69.95, 71.2); [[[470, 60], [330, 100], [250, 90], [180, 150], [90, 240]], [[60, 200], [170, 190], [260, 150], [330, 180], [460, 230]], [[250, 262], [270, 200], [220, 140], [300, 70], [400, 90]]].forEach((p, i) => { for (let q = 0; q < pr * 60; q++) { const u = q / 60 * (p.length - 1), k = Math.min(p.length - 2, F(u)), x = lerp(p[k][0], p[k + 1][0], u - k) + Math.sin(q * .9 + i) * 5, y = lerp(p[k][1], p[k + 1][1], u - k) + Math.cos(q * 1.3) * 4; if (er * 520 > x) continue; rect(x, y, 6, 4, ['#8a7f95', C.coral, C.teal][i]); if (q >= F(pr * 60) - 1 && er === 0) { rect(x + 2, y - 26, 6, 26, C.dark); rect(x + 3, y - 25, 4, 20, C.yellow); pic(['head_uncle', 'head_friend', 'head_social'][i], x - 10, y - 58); } } });
  if (er > 0 && er < 1) { const x = er * 520; rect(x - 14, 40, 22, 220, C.cream); for (let i = 0; i < 12; i++) rect(x + rnd(i, F(t * 20)) * 24, 50 + i * 17, 3, 2, C.coral); }
  // his own golden road and the city that grows along it
  const pu = seg(t, DR, DE); if (pu > 0) { const sh = []; for (let i = 0; i <= 40; i++) if (i / 40 <= pu) { const [x, y] = at(i / 40); sh.push([x, y, 13]); } LAND.forEach(([x, y, r, t0]) => { if (t > t0) sh.push([x, y, r * eBack((t - t0) / .4)]); }); if (t > 75.3) reveal([[290, 150, 400 * seg(t, 75.3, 75.7)]]); reveal(sh); LAND.forEach(([x, y, r, t0], i) => { burst(t, t0, x, y, { n: 16, sp: 70, life: .5, seed: i }); }); const [px, py] = at(pu); if (pu < 1) { sparkle(t, px, py, 6, C.yellow); } }
  // hero: enters with the golden pencil, draws, then travels as the player token
  const hx = lerp(-190, 20, eOut(seg(t, 71.15, 71.5))), out = eIn(seg(t, 73.3, 73.8)) * -220, [px, py] = pu > 0 && pu < 1 ? at(pu) : [185, 169]; if (t > 71.1 && t < 73.9) pic('hero_draw', clamp(px - 165, -20, 190) * (pu > 0 ? 1 : 0) + (pu > 0 ? 0 : hx) + out, pu > 0 ? py - 139 : 30 + (F(t * 12) % 2));
  if (t > 74.2) { const u = eIO(seg(t, 74.3, 75.9)), [x, y] = at(u), h = Math.abs(Math.sin(u * 28)) * 8; shadow(x, y + 2, 16); disc(x, y - 18 - h, 17, C.dark); disc(x, y - 18 - h, 16, C.yellow); E.c.drawImage(E.img('portrait'), R(x - 15), R(y - 34 - h)); }
  banner('PLAYER CONTROL ENABLED', 330, 232, t, 71.95, 72.9, { col: C.teal, side: C.purple }); banner('CREATE YOUR OWN LEVEL', 262, 244 - 14, t, 70.2, 71.2, { col: C.purple, ink: C.cream }); banner('CUSTOM WORLD CREATED', 262, 34, t, 74.6, 76.3, { col: C.yellow }); hud(t, { hp: 1, right: null }); lyric(t);
  if (t > 75.75) E.zoom(t > 75.95 ? 3 : 2, 400, 190);
}

function stageBg(t) { bg('11', t, 0); rect(150, 40, 180, 30, C.dark); rect(153, 43, 174, 24, C.purple); rect(155, 45, 170, 20, C.navy); txt('COMPETITION', 240, 55, 16, C.yellow, { w: 700 }); for (let i = 0; i < 18; i++) rect(156 + i * 9.6, 41, 3, 2, (i + F(t * 5)) % 2 ? C.yellow : C.coral); E.c.globalAlpha = .16 + .14 * pulse(t); for (let i = 0; i < 4; i++) { E.c.fillStyle = [C.yellow, C.teal, C.coral, C.yellow][i]; for (let y = 36; y < 230; y += 2) { const w = 6 + (y - 36) * .3; E.c.fillRect(R(60 + i * 120 + Math.sin(t * 1.3 + i) * (y - 36) * .4 - w / 2), y, R(w), 1); } } E.c.globalAlpha = 1; }
function s11a(t) {
  const SL = 78.95; stageBg(t); spr('uncle', t < SL ? 'victory' : 'shock', loop(t, 9), 243, 169); spr('social', t < SL ? 'clap' : 'shock', loop(t, 9), 325, 200); pic('trophy_s', 262, 147);
  let x = 160, y = 191, a = 'idle', f = loop(t, 7); if (t > 76.7) { a = 'shrug'; f = once(t, 76.7, 6, 8); } if (t > 77.75) { a = 'victory'; f = loop(t, 12); } if (t > SL) { const u = seg(t, SL, SL + .45); x = lerp(160, 92, u); y = lerp(191, 240, eIn(u)) + hop(u, 16); a = 'slip'; f = once(t, SL, 4, 9); } if (t > 80.4) { a = 'land'; f = 3; y = 240; x = 92; } if (t > 80.75) { a = 'laugh'; f = loop(t, 9); }
  hero(t, x, y, a, f); if (t > SL + .44) burst(t, SL + .45, 92, 238, { n: 22, sp: 70, g: 90, cols: [C.cream, '#b9b0c4'], life: .5 }); if (t > SL + .5 && t < 80.4) for (let i = 0; i < 4; i++) sparkle(t + i * .2, 92 + Math.cos(t * 6 + i * 1.57) * 26, 164 + Math.sin(t * 6 + i * 1.57) * 7, 3, C.yellow);
  if (t > 79.5 && t < 80.4) bubble(176, 90, 92, 26, { s: 'কী হইছে?', size: 15, tail: 1 }); if (t > 80.4 && t < 81.7) bubble(128, 122, 124, 26, { s: 'কিছু হয় নাই!', col: C.teal2, size: 15, tail: -1 });
  if (t < SL) confetti(t, 76.5, { n: 50 }); banner('SECOND PLACE', 92, 84, t, 76.4, 77.75, { col: '#c9c0d6', side: C.purple }); banner('STILL WINNING', 92, 84, t, 77.8, SL, { col: C.yellow, side: C.coral });
}
function s11(t) {
  const RW = 81.65, RE = 82.55, J = 84.0; if (t < RW) s11a(t); else if (t < RE) { s11a(clamp(80.6 - (t - RW) * 4.3, 76.6, 81)); E.vhs(t); txt('<< REWIND', 240, 130, 32, C.yellow, { out: C.dark, ow: 2, w: 700 }); }
  else { bg('11B', t, 0); leaves(t, 8); N4.forEach((n, i) => spr(n, t < J ? 'shrug' : 'clap', loop(t, 9), [54, 122, 358, 426][i], 240, { flip: i > 1 })); let x = 240, y = 232, a = 'retry', f = loop(t, 7); const u = (t - J + .24) / .62; if (u > 0 && u < 1) { y += hop(u, 48); a = 'jump'; f = clamp(F(u * 6), 0, 5); } else if (u >= 1) { a = 'victory'; f = loop(t, 12); } for (let i = 0; i < 12; i++) { const q = (t * .8 + i / 12) % 1; rect(184 + (i * 37) % 112, 232 - q * 120, 2, 5, i % 2 ? C.teal : C.yellow); } hero(t, x, y, a, f); if (t > 82.6 && t < 83.72) bubble(126, 122, 84, 26, { s: 'কী করবি?', size: 15, tail: 1 }); if (t > 83.76) { title(['আবার ট্রাই!'], 240, 78, 54, t, 83.76, { d: .3 }); confetti(t, 83.9, { n: 60 }); } banner('TRY AGAIN', 240, 60, t, RE + .05, 83.7, { col: C.teal }); }
  hud(t, { hp: t < 78.95 ? 1 : t < RE ? .3 : seg(t, 83.7, 84.4), col: t > 78.95 && t < 83.7 ? C.coral : C.teal, right: 'LEVEL 11' }); lyric(t, { x: 296, y: 17 });
}

// ===== freedom =====
const WIN = Array.from({ length: 90 }, (_, i) => [28 + rnd(i, 1) * 424, 92 + rnd(i, 2) * 54, rnd(i, 3)]);
function roof(t, night = 0) { bg('12', t, 0); if (night > 0) { E.c.globalAlpha = F(night * 6) / 6 * .55; rect(0, 0, W, 214, '#1b1450'); E.c.globalAlpha = 1; for (let i = 0; i < 40; i++) if (rnd(i, 9) < night) rect(rnd(i, 7) * W, rnd(i, 8) * 74, F(t * 3 + i) % 5 ? 1 : 2, 1, C.cream); } const b = (beat(t) - beat(84.9)) / 14; WIN.forEach(([x, y, r]) => { if (r < b) rect(x, y, 2, 2, F(t * 2 + r * 20) % 9 ? C.yellow : C.cream); });
  for (let i = 0; i < 26; i++) { const x = i * 19.2, y = 26 + Math.sin(i / 25 * 9.42) * 5 + 5; rect(x, y, 20, 1, C.dark); const m = F(beat(t) * 2 + i) % 3; if (i % 2) { rect(x + 5, y + 1, 5, 5, [C.yellow, C.coral, C.teal][(i + F(beat(t))) % 3]); if (m === 0) rect(x + 6, y + 2, 2, 2, C.cream); } } }
function medley(t) { // one last run through the finished levels; every obstacle bursts
  const M = 97.65, st = 1.0843, n = clamp(F((t - M) / st), 0, 5), t0 = M + n * st, u = (t - t0) / st, k = ['02', '04', '05', '07b', '09', '13'][n], FL = [212, 246, 238, 246, 240, 236][n]; bg(k, t, R(lerp(-30, 30, u))); if (k === '07b') { rect(192, 10, 252, 206, C.dark); rect(195, 13, 246, 200, C.purple); rect(198, 16, 240, 194, C.navy); }
  const HT = t0 + st * .5, O = [(x, y) => { book(x, y + 20); }, (x, y) => rot('tomato_s', x, y - 10, F(t * -9)), (x, y) => bubble(x, y - 30, 72, 26, { s: 'বিয়ে?' }), (x, y) => calc(x, y - 26, 40, 54, 'ERROR', t), (x, y) => bubble(x, y - 30, 80, 26, { s: 'সাজেশন' }), (x, y) => { for (let i = 0; i < 3; i++) coin(t + i * .1, x + i * 14, y - 60); }][n], ox = lerp(520, 300, clamp((t - t0) / (HT - t0)));
  if (t < HT) O(ox, FL - 18); else { burst(t, HT, 300, FL - 46, { n: 46, sp: 170, life: .8, size: 3, seed: n }); burst(t, HT, 300, FL - 46, { n: 26, sp: 80, life: .8, size: 2, seed: n + 9 }); }
  const x = 176 + u * 40, near = Math.abs(t - HT) < .22; hero(t, x, FL + (near ? -14 : 0), near ? 'jump' : 'run', near ? 3 : loop(t, 15)); for (let i = 0; i < 6; i++) rect(x - 30 - i * 12 - F(t * 40) % 8, FL - 4 - (i * 7) % 40, 8, 1, C.cream);
  if (n > 0) spr('social', 'walk', loop(t, 15), x - 62, FL + 2); if (n > 1) spr('friend', 'walk', loop(t + .1, 15), x - 98, FL + 2); if (n > 2) spr('tea', 'walk', loop(t + .2, 15), x - 134, FL + 2); if (n > 3) spr('uncle', 'walk', loop(t + .3, 15), x - 168, FL + 2);
  bush(n % 2, 480 - u * 640, 232); rect(0, 0, 0, 0, C.dark); if (t < t0 + .07 && n) { for (let i = 0; i < 24; i++) rect(((i * 97) % 24) * 20, F(i / 24 * 13) * 21, 40, 21, [C.yellow, C.teal, C.purple][i % 3]); }
  title(t < 99.45 ? ['আরে বাদ দে ভাই!'] : t < 101.1 ? ['বাদ দে ভাই!'] : E.V.tall ? ['নিজের মতো', 'বাঁচতে চাই!'] : ['নিজের মতো বাঁচতে চাই!'], 240, E.V.tall && t > 101 ? 48 : 72, t < 101.1 ? (E.V.tall ? 36 : 44) : 36, t, t < 99.45 ? 97.75 : t < 101.1 ? 99.55 : 101.2, { d: .3, side: C.purple }); combo(t, M - 6, E.V.tall ? 344 : 440, E.V.tall ? 24 : 40);
}
const MAPN = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
function world(t, t0) { // pull back: the frame you were in is one tile of the whole cartridge
  grid(t, C.navy, '#221f45', 24, 10); for (let i = 0; i < 40; i++) rect(rnd(i, 1) * W, rnd(i, 2) * H, 1 + (F(t * 4 + i) % 6 === 0), 1, C.cream); const X = (i) => { const r = F(i / 4), q = i % 4; return [30 + (r % 2 ? 3 - q : q) * 108, 34 + r * 68]; };
  for (let i = 0; i < 11; i++) { const [a, b] = X(i), [p, q] = X(i + 1), n = 10; for (let j = 0; j <= n; j++) rect(lerp(a, p, j / n) + 46, lerp(b, q, j / n) + 25, 5, 5, (j + F(t * 8)) % 4 ? C.gold : C.yellow); }
  MAPN.forEach((k, i) => { const [x, y] = X(i), on = t > t0 + .3 + i * .07; rect(x - 3, y - 3, 102, 60, C.dark); rect(x - 2, y - 2, 100, 58, on ? C.yellow : C.purple); pic('thumb_' + k, x, y); if (on) { rect(x + 78, y + 38, 16, 14, C.dark); bits(['000001', '000011', '100110', '111100', '011000'], x + 80, y + 40, C.teal, 2); } });
  const [hx, hy] = X(11); const h = Math.abs(Math.sin(t * 7)) * 5; disc(hx + 48, hy + 20 - h, 19, C.dark); disc(hx + 48, hy + 20 - h, 17, C.yellow); E.c.drawImage(E.img('portrait'), R(hx + 33), R(hy + 4 - h));
}
function s12(t) {
  const M = 97.65, X = 104.2, WD = 108.2, FL = 246; if (t >= M && t < X) { medley(t); hud(t, { hp: 1 }); lyric(t); return; }
  if (t >= WD) { world(t, WD); if (t < WD + .55) { const k = 1 - eIO((t - WD) / .55), s = clamp(k); const w = lerp(96, W, s), h = lerp(54, H, s), x = lerp(30 + 0, 0, s), y = lerp(34 + 136, 0, s); const q = E.snap(); roof(t, 1); lineup(t, FL); const p = E.snap(); E.c.drawImage(q, 0, 0); E.c.drawImage(p, R(x), R(y), R(w), R(h)); } banner('ALL LEVELS COMPLETE', 240, 248, t, WD + .6, 111.2, { size: E.V.tall ? 16 : 24, side: C.coral }); lyric(t, { y: 16 }); hud(t, { k: 1 - seg(t, WD, WD + .3) }); return; }
  const p = t < 88 ? 0 : t < 91.9 ? 1 : t < 94.9 ? 2 : t < X ? 3 : 4;
  if (p === 2) { bg('12B', t, 0); rect(0, 0, W, 62, '#ffb27a'); for (let y = 0; y < 66; y++) { const c1 = ['#7048C8', '#a45bc0', '#e0708f', '#ff8f6e', '#ffb27a'][Math.min(4, F(y / 14))]; for (let x = 0; x < W; x += 2) if (y < 56 || (x / 2 + y) % 3) rect(x, y, 2, 1, (y % 14 > 9 && (x / 2 + y) % 2) ? ['#a45bc0', '#e0708f', '#ff8f6e', '#ffb27a', '#ffcf9a'][Math.min(4, F(y / 14))] : c1); } clouds2(t); birds(t, 34, 6); const ps = ['big_shrug', 'big_wave', 'big_vic', 'big_vic'][F(clamp((t - 92) / .8132, 0, 3))]; big(ps, E.V.tall ? 240 : 210, 252 - bob(t), {}); for (let i = 0; i < 9; i++) { const u = (t * .3 + i / 9) % 1; rect(30 + i * 52 + Math.sin(t * 2 + i) * 9, 220 - u * 170, 6, 7, [C.coral, C.yellow, C.teal, C.purple][i % 4]); rect(33 + i * 52 + Math.sin(t * 2 + i) * 9, 227 - u * 170, 1, 9, C.dark); } title(['নিজের মতো', 'চলতে চাই!'], E.V.tall ? 240 : 362, E.V.tall ? 34 : 116, 34, t, 92.1, { d: .5 }); confetti(t, 92, { n: 50 }); }
  else { roof(t, p === 3 ? .5 : p === 4 ? 1 : 0); if (p === 4) for (let i = 0; i < 12; i++) firework(t, bt(129) + i * .4066 - .1, 40 + rnd(i, 4) * 400, 46 + rnd(i, 5) * 40, [C.yellow, C.teal, C.coral, C.purple3][i % 4], 30 + rnd(i, 6) * 16);
    if (p === 1) title(['হইলে হইব,', 'না হইলে নাই'], 240, 74, 42, t, 88.05, { d: .5 }); if (p === 3) title(['হইলে হইব,', 'না হইলে নাই'], 240, 74, 42, t, 94.95, { d: .5, side: C.purple }); if (p === 4) title(['নিজের মতো', 'বাঁচতে চাই!'], 240, 74, 42, t, t < 107.4 ? 104.35 : 104.35, { d: .5 });
    lineup(t, FL, p); if (p > 0) confetti(t, 88, { n: p === 4 ? 100 : 60 }); }
  if (p === 0) { banner('FREEDOM MODE UNLOCKED', E.V.tall ? 236 : 262, 66, t, 85.0, 87.3, { side: C.coral }); } hud(t, { hp: 1, right: null }); if (E.V.hud) { meter(354, 16, 120, seg(t, 85.4, 87.4), C.teal, t > 87.4 ? 'CONFIDENCE: MAX' : 'CONFIDENCE'); if (t > 86.6) meter(354, 38, 120, seg(t, 86.8, 88.6), C.yellow, t > 88.6 ? 'FREEDOM: MAX' : 'FREEDOM'); } lyric(t);
}
function clouds2(t) { for (let i = 0; i < 4; i++) { const x = ((rnd(i, 3) * 620 + t * (5 + i * 2)) % 620) - 90, y = 18 + i * 9; rect(x, y, 60, 3, '#ffcf9a'); rect(x + 10, y - 3, 34, 3, '#ffe3b8'); rect(x - 8, y + 3, 80, 2, '#ff8f6e'); } }
function lineup(t, FL, p = 4) { const xs = E.V.tall ? [[132, -6], [184, 2], [296, 2], [348, -6]] : [[92, 0], [166, 4], [314, 4], [388, 0]]; xs.forEach(([x, dy], i) => { const t0 = 85.3 + i * .8132, k = eOut(seg(t, t0, t0 + .5)), alt = p === 1 || (p === 4 && t > 106); if (t < t0) return; spr(N4[i], k < 1 ? 'walk' : alt ? 'dance' : 'signature', k < 1 ? loop(t, 12) : alt ? dance(t, (i % 2) * .5) : sig(t), lerp(i < 2 ? -40 : 520, x, k), FL - 8 + dy, { flip: k < 1 && i > 1 }); }); hero(t, 240, FL, p === 4 && t > 107.35 ? 'victory' : 'signature', p === 4 && t > 107.35 ? loop(t, 10) : sig(t)); if (pulse(t) > .7) for (const x of [240, ...xs.map((q) => q[0])]) rect(x - 24, FL + 1, 4, 2, C.cream), rect(x + 20, FL + 1, 4, 2, C.cream); }

function s13(t) {
  const SEL = 115.35; if (t < SEL) { const FL = 236, cam = R(lerp(-12, 12, seg(t, 110.8, SEL))); bg('13', t, cam); birds(t, 44, 5); ripple(t, 40, 190, 380, 28); let x = lerp(150, 240, seg(t, 110.8, 112.2)), a = 'walk', f = loop(t, 9); if (t > 112.2) { a = 'idle'; f = loop(t, 6); } if (t > 112.6) { a = 'shrug'; f = once(t, 112.75, 6, 6); } if (t > 113.9) { a = 'laugh'; f = loop(t, 7); }
    N4.forEach((n, i) => spr(n, 'laugh', loop(t + i * .13, 7), [58, 112, 372, 426][i], FL - 8, { flip: i > 1 })); hero(t, x, FL, a, f); bush(0, -50 - cam * 2, 230); bush(1, 410 - cam * 2, 232); leaves(t, 7); if (t > 113.1) { bubble(240, 112, 34, 26, { icon: (a, b) => heart(a, b, 2), col: C.navy, tail: 1 }); } hud(t, { hp: 1, right: 'FREEDOM' }); lyric(t); if (t > SEL - .42 && !E.V.tall) wipe(t, SEL, 240, 150, C.yellow, C.cream); return; }
  const YES = 118.6, GO = 119.85, OFF = 121.75; select(t, {}); const pose = t < 117 ? 'big_front' : t < YES ? 'big_shrug' : t < GO ? 'big_wave' : t < 121 ? 'big_vic' : 'big_front'; big(pose, 104, 246 - bob(t)); logo(t, SEL + .1); const x = 262; rowBox(x, 108, 196, 24, true); txt('GAME COMPLETE', x + 98, 120, 16, C.yellow, { w: 700 });
  txt('PLAY AGAIN?', 360, 154, 24, C.cream, { out: C.dark, w: 700 }); const yes = t > YES, bl = t > GO ? F(t * 14) % 2 : 1; txt('YES', 322, 186, 24, yes ? C.yellow : '#8a7f95', { w: 700, out: C.dark, a: yes ? bl : 1 }); txt('NO', 402, 186, 24, yes ? '#8a7f95' : C.yellow, { w: 700, out: C.dark }); const cx = lerp(372, 284, eBack(seg(t, YES - .12, YES + .1))), cy = 181 + (F(t * 4) % 2); bits(['1000', '1100', '1110', '1111', '1110', '1100', '1000'], cx, cy, C.dark, 2); bits(['1000', '1100', '1110', '1111', '1110', '1100', '1000'], cx - 1, cy - 1, C.coral, 2);
  N4.forEach((n, i) => { const h = E.img('head_' + n); pic(h, 276 + i * 49 - 6, 212 - (F(beat(t) * 2 + i) % 4 === 0 ? 3 : 0)); }); if (t > GO) { confetti(t, GO, { n: 40 }); } wipe(t, SEL, 240, 150, C.yellow, C.cream);
  if (t > OFF) { const k = (1 - eIO(seg(t, OFF, 122.3))) * 137, a = 135 - k, b = 135 + k; rect(0, 0, W, a, C.navy); rect(0, b, W, H - b, C.navy); rect(0, a - 2, W, 3, C.yellow); rect(0, b - 1, W, 3, C.yellow); if (k < 3) rect(0, 133, W, 4, C.cream); }
}

// ===== timeline =====
const S = [[0, s1], [13.3, s2], [20.3, s3], [23.35, s4], [27.4, s5], [33.85, s6], [45.7, s7], [58.9, s8], [66.2, s9], [69.7, s10], [76.25, s11], [84.9, s12], [110.8, s13]];
const TR = [[3.42, 360, 206, C.yellow, C.cream, null, 60, 200], [13.3, 412, 170, C.yellow, C.cream, null, 60, 180], [20.3, 330, 120, C.yellow, C.cream, (x, y) => bulb(0, x, y + 6, 1, 0), 256, 36], [23.35, 317, 178, C.teal, C.cream, (x, y, k) => k < .9 && globe(F(k * 9), x, y, 27), 240, 180], [27.4, 360, 120, C.cream, C.coral, (x, y) => { for (let i = -5; i < 6; i++) rect(x - 60 + (i % 3) * 8, y + i * 12, 90, 3, '#8a7f95'); }, 82, 120], [33.85, 240, 112, C.teal2, C.cream, (x, y) => mute(x, y, 4), 240, 210], [45.7, 432, 54, C.yellow, C.dark, (x, y) => calc(x, y, 40, 52, 'x24', 0), 340, 84], [58.9, 240, 120, C.purple, C.teal, (x, y) => { rect(x - 20, y - 32, 40, 64, C.dark); rect(x - 17, y - 28, 34, 54, C.teal); heart(x, y, 3); }, 266, 100], [66.2, 240, 130, C.coral, C.cream, (x, y) => { bubble(x, y, 60, 36, { col: C.cream, tail: 1 }); for (let i = 0; i < 3; i++) rect(x - 15 + i * 13, y - 2, 5, 5, C.coral); }, 262, 184], [76.25, 400, 190, C.yellow, C.dark, (x, y) => pic('trophy', x - 20, y - 20), 160, 150], [84.9, 240, 150, C.yellow, C.cream, (x, y) => pic('trophy', x - 20, y - 20), 240, 200], [110.8, 240, 200, C.purple, C.yellow, null, 240, 200]];
export function frame(t) {
  let i = S.length - 1; while (i && t < S[i][0]) i--; S[i][1](t);
  for (const [at, x, y, col, ring, icon, x2, y2] of TR) if (Math.abs(t - at) < .43 && !(E.V.tall && at > 100)) wipe(t, at, x, y, col, ring, icon, x2, y2);
  // blank page drops over the frozen factory and becomes the notebook
  if (t > 69.35 && t < 70.05) { const a = eIn(seg(t, 69.35, 69.7)), b = eOut(seg(t, 69.7, 70.05)); rect(0, -H * (1 - a) + H * b, W, H, '#fdebcb'); const y = t < 69.7 ? H * a : H * b; rect(0, y - 3, W, 6, C.coral); if (t < 69.7) for (let j = 0; j < 14; j++) rect(0, H * a - j * 20, W, 1, '#e3cfb2'); }
  toast(t, 69.25, 70.95, 'ACHIEVEMENT', 'MY LIFE, MY CONTROL', (x, y) => pic('trophy_s', x - 12, y - 12), 48);
}
