// 9:16 cut: the same game running in an arcade cabinet, drawn natively on a 270×480 grid (not a crop of the finished film).
import * as E from './engine.js'; import { frame } from './scenes.js';
const { C, R, F, clamp, lerp, seg, eOut, rnd, pulse, beat, bass } = E; const T0 = 85.1;
export const DUR = 30; const [game, gg] = E.mkc(480, 270); const out = document.getElementById('c').getContext('2d'); out.imageSmoothingEnabled = false;
export function promo(u) {
  const t = T0 + u; E.V.hud = false; E.V.lyric = false; E.V.tall = true; const src = E.cv.getContext('2d'); E.setCtx(src); frame(t);
  const fx = t > 108.75 && t < 110.8 ? lerp(166, 314, clamp((t - 108.75) / 1.9)) : 240; gg.drawImage(E.cv, 0, 0); E.setCtx(out); const { rect, txt } = E;
  rect(0, 0, 270, 480, C.navy); const o = F(t * 12) % 48; for (let y = -2; y < 21; y++) for (let x = -2; x < 13; x++) if ((x + y) & 1) rect(x * 24 + o - 24, y * 24 + o - 24, 24, 24, '#221f45');
  // marquee
  rect(0, 0, 270, 100, C.purple2); for (let i = 0; i < 14; i++) for (let y = 0; y < 100; y += 2) if (i % 2) rect(i * 28 - y * .4 + (t * 20) % 56 - 40, y, 12, 2, C.purple); E.pic('logo', 36, 4 - (pulse(t) > .75 ? 1 : 0)); for (let i = 0; i < 27; i++) { const on = (i + F(beat(t) * 4)) % 3 === 0; rect(i * 10 + 3, 2, 4, 3, on ? C.yellow : C.gold); rect(i * 10 + 3, 95, 4, 3, on ? C.yellow : C.gold); }
  // screen
  rect(0, 100, 270, 274, C.dark); rect(0, 101, 270, 2, C.teal); rect(0, 371, 270, 2, C.teal); out.drawImage(game, R(fx - 135), 0, 270, 268, 0, 103, 270, 268);
  // lyric panel
  const l = E.line(t); if (l) { let s = 27, g = E.glyph(l.text, s, C.cream, { font: 'Baloo', out: C.dark }); while (g.width > 262) g = E.glyph(l.text, --s, C.cream, { font: 'Baloo', out: C.dark }); const k = t - l.t0 < .1 ? 2 : 0; out.drawImage(g, R(135 - g.width / 2), R(393 - (g.ink[0] + g.ink[1]) / 2) + k); }
  // control deck
  rect(0, 412, 270, 68, C.dark); rect(0, 414, 270, 66, C.purple2); rect(0, 414, 270, 3, C.purple3); const b = F(beat(t) * 2), dx = [-1, 1, 0, 1, -1, 0][b % 6] * 7; E.disc(44, 452, 17, C.dark); E.disc(44, 451, 14, C.purple); for (let i = 0; i < 22; i++) rect(42 + dx * i / 22, 450 - i, 4, 1, C.cream); E.disc(44 + dx, 426, 9, C.dark); E.disc(44 + dx, 426, 7, C.coral); rect(41 + dx, 421, 3, 2, C.cream);
  for (let i = 0; i < 4; i++) { const on = b % 4 === i && pulse(t, 2) > .15, x = 178 + i * 24, y = 446 + (i % 2) * 14 - 4; E.disc(x, y + 3, 11, C.dark); E.disc(x, y + (on ? 2 : 0), 9, [C.coral, C.yellow, C.teal, C.purple3][i]); if (on) rect(x - 4, y - 3, 3, 2, C.cream); }
  txt('RAPAR RUBEL', 113, 436, 16, C.yellow, { out: C.dark }); const v = clamp(bass(t) * .7 + pulse(t) * .3); for (let i = 0; i < 12; i++) rect(72 + i * 7, 454, 5, 10, i / 12 < v ? (i > 8 ? C.coral : i > 5 ? C.yellow : C.teal) : C.dark);
}
