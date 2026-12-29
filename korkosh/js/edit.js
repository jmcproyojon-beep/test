// Timeline edits and repair: cuts, shorter pauses, speed, pitch, fades, click repair, final report.
// Pure functions on Float32Array channels at 48 kHz, used by the worker and by the tests.

import { SR, kEnergy } from './dsp.js';

const NO_EDITS = { cuts: [], pause: 0, speed: 1, pitch: 0, fadeIn: 0, fadeOut: 0 };
export const defaultEdits = () => ({ ...NO_EDITS, cuts: [] });

// ---------- which parts stay ----------
// Everything here is a list of [from, to) sample ranges of the opened file.

// The file minus the cut ranges (given in seconds).
export const keptAfterCuts = (n, cuts) => {
  const sorted = cuts.map(([a, b]) => [Math.max(0, Math.round(a * SR)), Math.min(n, Math.round(b * SR))]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const kept = [];
  let at = 0;
  for (const [a, b] of sorted) { if (a > at) kept.push([at, a]); at = Math.max(at, b); }
  if (at < n) kept.push([at, n]);
  return kept;
};

// Finds pauses longer than `maxPause` seconds and keeps only that much of each.
// The line between speech and pause follows the recording: above its noise floor, well under its speech.
export const shortenPauses = (channels, kept, maxPause) => {
  const hop = SR / 100;
  const n = channels[0].length;
  const level = new Float32Array(Math.ceil(n / hop));
  for (let f = 0; f < level.length; f++) {
    let e = 0;
    const end = Math.min(n, (f + 1) * hop);
    for (const ch of channels) for (let i = f * hop; i < end; i++) e += ch[i] * ch[i];
    level[f] = 10 * Math.log10(e / (hop * channels.length) + 1e-12);
  }
  const sorted = Float32Array.from(level).sort();
  const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  const floor = at(0.1), speech = at(0.9);
  if (speech - floor < 12) return kept; // no clear pauses (steady music, constant noise)
  const line = Math.min(speech - 18, Math.max(floor + 6, speech - 40));
  const out = [];
  for (const [a, b] of kept) {
    let from = a, quietFrom = -1;
    const close = (end) => {
      if (quietFrom >= 0 && end - quietFrom > maxPause * SR + hop) {
        const half = Math.round((maxPause * SR) / 2);
        out.push([from, quietFrom + half]);
        from = end - half;
      }
      quietFrom = -1;
    };
    for (let i = a; i < b; i += hop) {
      if (level[Math.floor(i / hop)] < line) { if (quietFrom < 0) quietFrom = i; } else close(i);
    }
    close(b);
    out.push([from, b]);
  }
  return out;
};

// Joins the kept ranges. Each join is a short equal-gain crossfade, so no cut clicks.
const FADE = Math.round(0.008 * SR);
export const joinRanges = (x, kept) => {
  if (kept.length === 1 && kept[0][0] === 0 && kept[0][1] === x.length) return x;
  const total = kept.reduce((s, [a, b]) => s + b - a, 0);
  const out = new Float32Array(total);
  let o = 0;
  kept.forEach(([a, b], k) => {
    out.set(x.subarray(a, b), o);
    if (k) {
      const prevEnd = kept[k - 1][1];
      const len = Math.min(FADE, b - a, x.length - prevEnd);
      for (let i = 0; i < len; i++) { const w = (i + 1) / (len + 1); out[o + i] = x[a + i] * w + x[prevEnd + i] * (1 - w); }
    }
    o += b - a;
  });
  return out;
};

// Where a moment of the edited audio sits in the opened file (both in seconds).
export const toFileTime = (t, kept, speed) => {
  let left = t * speed * SR;
  for (const [a, b] of kept) { if (left < b - a) return (a + left) / SR; left -= b - a; }
  return kept.length ? kept[kept.length - 1][1] / SR : 0;
};

// ---------- speed and pitch ----------

// Time stretch by overlapping short pieces, each picked where its shape best continues the last one (WSOLA).
// factor 2 = twice as long. All channels share the same picks, so the stereo image holds.
export const stretch = (channels, factor) => {
  if (Math.abs(factor - 1) < 1e-4) return channels;
  const n = channels[0].length;
  const N = Math.round(0.046 * SR / 2) * 2, H = N / 2, S = Math.round(0.011 * SR), STEP = 6;
  const outLen = Math.round(n * factor);
  const mono = channels.length === 1 ? channels[0] : channels[0].map((v, i) => 0.5 * (v + channels[1][i]));
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / N);
  const out = channels.map(() => new Float32Array(outLen + N));
  const score = (p, q, step) => {
    let c = 0, e = 1e-9;
    for (let i = 0; i < H; i += step) { const v = mono[q + i] || 0; c += v * (mono[p + i] || 0); e += v * v; }
    return c / Math.sqrt(e);
  };
  let prev = 0;
  for (let k = 0; k * H < outLen + H; k++) {
    const ideal = Math.round(((k - 1) * H) / factor);
    let pick = ideal;
    if (k > 0) {
      const want = prev + H; // the natural continuation of the last piece
      let best = -Infinity;
      for (let d = -S; d <= S; d += STEP) { const s = score(want, ideal + d, STEP); if (s > best) { best = s; pick = ideal + d; } }
      const near = pick; best = -Infinity;
      for (let q = near - STEP; q <= near + STEP; q++) { const s = score(want, q, 2); if (s > best) { best = s; pick = q; } }
    }
    prev = pick;
    const at = (k - 1) * H;
    channels.forEach((ch, c) => { const o = out[c]; for (let i = Math.max(0, -at); i < N && at + i < o.length; i++) o[at + i] += (ch[pick + i] || 0) * win[i]; });
  }
  return out.map((o) => o.slice(0, outLen));
};

// Reads the audio `ratio` times faster (pitch goes up with it), with a windowed-sinc filter.
export const resample = (x, ratio) => {
  const outLen = Math.round(x.length / ratio);
  const out = new Float32Array(outLen);
  const cut = Math.min(1, 1 / ratio) * 0.97, half = Math.ceil(16 / cut), RES = 512;
  const table = new Float32Array(half * RES + 2);
  for (let i = 0; i < table.length; i++) {
    const d = i / RES, a = Math.PI * d * cut;
    table[i] = d >= half ? 0 : (i ? Math.sin(a) / a : 1) * cut * (0.5 + 0.5 * Math.cos((Math.PI * d) / half));
  }
  for (let i = 0; i < outLen; i++) {
    const p = i * ratio, c = Math.floor(p);
    let v = 0;
    for (let j = Math.max(0, c - half + 1); j <= c + half && j < x.length; j++) { const t = Math.abs(p - j) * RES, k = t | 0; if (k < half * RES) v += x[j] * (table[k] + (table[k + 1] - table[k]) * (t - k)); }
    out[i] = v;
  }
  return out;
};

// speed 1.25 = 25% faster at the same pitch; pitch in semitones at the same length.
export const speedPitch = (channels, speed, semitones) => {
  const r = 2 ** (semitones / 12);
  const long = stretch(channels, r / speed);
  return semitones ? long.map((c) => resample(c, r)) : long;
};

// All timeline edits in order. Also returns the kept ranges, to map times back to the file.
export const applyEdits = (channels, e) => {
  let kept = keptAfterCuts(channels[0].length, e.cuts);
  if (!kept.length) throw new Error('nothing would be left after this cut');
  if (e.pause) kept = shortenPauses(channels, kept, e.pause);
  const joined = channels.map((c) => joinRanges(c, kept));
  return { channels: speedPitch(joined, e.speed, e.pitch), kept };
};

// Fades (seconds), smooth at both ends. Changes the arrays in place.
export const fadeGain = (t, dur, fadeIn, fadeOut) => {
  const ease = (p) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, p)));
  return (fadeIn ? ease(t / fadeIn) : 1) * (fadeOut ? ease((dur - t) / fadeOut) : 1);
};
export const applyFades = (channels, fadeIn, fadeOut) => {
  const n = channels[0].length, dur = n / SR;
  const a = Math.min(n, Math.ceil(fadeIn * SR)), b = Math.max(0, n - Math.ceil(fadeOut * SR));
  for (const ch of channels) for (let i = 0; i < n; i++) if (i < a || i >= b) ch[i] *= fadeGain(i / SR, dur, fadeIn, fadeOut);
  return channels;
};

// ---------- click repair ----------
// A linear predictor learns how the sound moves; samples it cannot explain, by a wide margin and
// for about 1 ms or less, are clicks. They are rebuilt from the sound on both sides.

const ORDER = 24, BLOCK = 2048, MAX_CLICK = 56;

const predictor = (x, a, b) => {
  const r = new Float64Array(ORDER + 1);
  for (let l = 0; l <= ORDER; l++) { let s = 0; for (let i = a + l; i < b; i++) s += x[i] * x[i - l]; r[l] = s; }
  r[0] = r[0] * 1.00001 + 1e-9;
  let c = new Float64Array(ORDER + 1); c[0] = 1;
  let err = r[0];
  for (let m = 1; m <= ORDER; m++) {
    let k = 0; for (let j = 0; j < m; j++) k -= c[j] * r[m - j];
    k /= err;
    const next = c.slice();
    for (let j = 1; j <= m; j++) next[j] = c[j] + k * c[m - j];
    c = next; err *= 1 - k * k;
  }
  return c; // residual e[i] = Σ c[j]·x[i−j]
};

// Rebuilds x[from..to) so the predictor's error around it is as small as possible (least squares).
const rebuild = (x, from, to, c) => {
  const m = to - from;
  const auto = new Float64Array(ORDER + 1);
  for (let l = 0; l <= ORDER; l++) for (let j = 0; j + l <= ORDER; j++) auto[l] += c[j] * c[j + l];
  const A = Array.from({ length: m }, (_, i) => Float64Array.from({ length: m }, (_, j) => (Math.abs(i - j) <= ORDER ? auto[Math.abs(i - j)] : 0)));
  const y = new Float64Array(m);
  for (let i = 0; i < m; i++) for (let l = -ORDER; l <= ORDER; l++) { const p = from + i + l; if (p < from || p >= to) y[i] -= auto[Math.abs(l)] * (x[p] || 0); }
  // Cholesky: A is symmetric and positive
  for (let i = 0; i < m; i++) {
    for (let j = Math.max(0, i - ORDER); j <= i; j++) {
      let s = A[i][j];
      for (let k = Math.max(0, i - ORDER); k < j; k++) s -= A[i][k] * A[j][k];
      A[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / A[j][j];
    }
  }
  for (let i = 0; i < m; i++) { let s = y[i]; for (let k = Math.max(0, i - ORDER); k < i; k++) s -= A[i][k] * y[k]; y[i] = s / A[i][i]; }
  for (let i = m - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < Math.min(m, i + ORDER + 1); k++) s -= A[k][i] * y[k]; y[i] = s / A[i][i]; }
  for (let i = 0; i < m; i++) x[from + i] = y[i];
};

export const removeClicks = (input) => {
  const x = input.slice();
  let count = 0;
  const e = new Float32Array(BLOCK);
  for (let s = ORDER; s < x.length; s += BLOCK) {
    const end = Math.min(x.length, s + BLOCK);
    if (end - s < 256) break;
    const c = predictor(x, Math.max(0, s - BLOCK / 2), Math.min(x.length, end + BLOCK / 2));
    for (let i = s; i < end; i++) { let v = 0; for (let j = 0; j <= ORDER; j++) v += c[j] * x[i - j]; e[i - s] = Math.abs(v); }
    const rank = Float32Array.from(e.subarray(0, end - s)).sort(), at = (p) => rank[Math.floor((end - s - 1) * p)];
    // Each pulse of a voice also surprises the predictor, but pulses repeat and a click does not:
    // comparing with the block's own strongest few percent keeps them safe.
    const line = Math.max(at(0.5) * 14, at(0.96) * 3.5, 0.004);
    const gaps = [];
    for (let i = 0; i < end - s; i++) {
      if (e[i] < line) continue;
      let last = i, peak = 0;
      for (let j = i; j < Math.min(end - s, i + 12); j++) peak = Math.max(peak, e[j]);
      const edge = Math.max(line * 0.35, peak * 0.15); // a strong click's own ringing sets where it ends
      for (let j = i + 1; j < Math.min(end - s, last + 12); j++) if (e[j] > edge) last = j;
      const from = Math.max(ORDER, s + i - 3), to = Math.min(x.length, s + last + 4);
      if (to - from <= MAX_CLICK) { rebuild(x, from, to, c); gaps.push([from, to]); }
      i = last + 1;
    }
    if (!gaps.length) continue;
    count += gaps.length;
    // The click disturbed the predictor too: learn again from the repaired sound and rebuild once more.
    const better = predictor(x, Math.max(0, s - BLOCK / 2), Math.min(x.length, end + BLOCK / 2));
    for (const [from, to] of gaps) rebuild(x, from, to, better);
  }
  return { out: x, count };
};

// ---------- final report ----------

// Loudness range (EBU Tech 3342), peak-to-loudness ratio and mono compatibility of a finished file.
export const finalReport = (channels) => {
  const energy = kEnergy(channels); // K-weighted energy of each 100 ms, all channels summed
  const st = [];
  for (let i = 0; i + 30 <= energy.length; i++) { let s = 0; for (let k = 0; k < 30; k++) s += energy[i + k]; st.push(s / 30); }
  const L = (p) => -0.691 + 10 * Math.log10(p + 1e-20);
  const loud = st.filter((p) => L(p) > -70);
  let lra = NaN;
  if (loud.length > 1) {
    const gate = L(loud.reduce((a, b) => a + b, 0) / loud.length) - 20;
    const v = loud.map(L).filter((d) => d > gate).sort((a, b) => a - b);
    lra = v[Math.round((v.length - 1) * 0.95)] - v[Math.round((v.length - 1) * 0.1)];
  }
  let correlation = 1;
  if (channels.length === 2) {
    let lr = 0, ll = 0, rr = 0;
    const [l, r] = channels;
    for (let i = 0; i < l.length; i++) { lr += l[i] * r[i]; ll += l[i] * l[i]; rr += r[i] * r[i]; }
    correlation = ll && rr ? lr / Math.sqrt(ll * rr) : 1;
  }
  return { lra, correlation };
};
