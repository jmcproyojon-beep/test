// Korkosh audio analysis: what is this file, and what does it need?
// Pure functions (no DOM), run in the worker. Measures:
//   voice vs music, noise floor, mains hum, spectral balance, dynamics, stereo width.
// `autoSettings` turns those measurements into concrete, editable settings and a plain report.

import { EQ_BANDS } from './engine.js';

const SR = 48000;
const db = (p) => 10 * Math.log10(p + 1e-20);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round = (v, step = 0.5) => Math.round(v / step) * step;
const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))))];

// In-place iterative radix-2 FFT on re/im (length power of two).
const fft = (re, im) => {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
};

// Log-spaced analysis points shared with the EQ graph (20 Hz – 20 kHz).
export const SPEC_POINTS = 96;
export const specFreq = (i) => 20 * 1000 ** (i / (SPEC_POINTS - 1));

// Average spectrum in 1/6-octave bands (dB, energy per band, so pink noise is flat).
const spectrum = (mono) => {
  const N = 8192, half = N / 2, hz = SR / N;
  const win = new Float64Array(N).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
  const power = new Float64Array(half);
  const frames = Math.max(1, Math.min(160, Math.floor(mono.length / N)));
  const step = frames > 1 ? (mono.length - N) / (frames - 1) : 0;
  const re = new Float64Array(N), im = new Float64Array(N);
  let used = 0;
  for (let f = 0; f < frames; f++) {
    const s = Math.floor(f * step);
    let e = 0;
    for (let i = 0; i < N; i++) { const v = (mono[s + i] || 0); re[i] = v * win[i]; im[i] = 0; e += v * v; }
    if (e / N < 1e-8) continue; // skip silence so pauses do not tilt the result
    fft(re, im);
    for (let k = 0; k < half; k++) power[k] += re[k] * re[k] + im[k] * im[k];
    used++;
  }
  const out = new Float32Array(SPEC_POINTS);
  for (let i = 0; i < SPEC_POINTS; i++) {
    const fc = specFreq(i), lo = fc / 2 ** (1 / 12), hiF = fc * 2 ** (1 / 12);
    let p = 0;
    for (let k = Math.max(1, Math.floor(lo / hz)); k <= Math.min(half - 1, Math.ceil(hiF / hz)); k++) p += power[k];
    out[i] = db(p / Math.max(1, used));
  }
  return out;
};

// Goertzel power at one frequency.
const goertzel = (x, f) => {
  const w = (2 * Math.PI * f) / SR, c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) { const s0 = x[i] + c * s1 - s2; s2 = s1; s1 = s0; }
  return (s1 * s1 + s2 * s2 - c * s1 * s2) / x.length;
};

const humScore = (x, base) => {
  let best = -99;
  for (const h of [1, 2, 3]) {
    const f = base * h, on = goertzel(x, f);
    const off = (goertzel(x, f - 9) + goertzel(x, f + 9) + goertzel(x, f - 15) + goertzel(x, f + 15)) / 4;
    best = Math.max(best, db(on) - db(off));
  }
  return best;
};

// Takes up to 60 s from the middle of the file (or all of a shorter file).
const excerpt = (ch, secs = 60) => {
  const n = ch.length, len = Math.min(n, secs * SR), s = Math.floor((n - len) / 2);
  return ch.subarray(s, s + len);
};

export const analyse = (channels) => {
  const L = excerpt(channels[0]);
  const R = channels[1] ? excerpt(channels[1]) : null;
  const n = L.length;
  const mono = new Float32Array(n);
  let mid = 0, side = 0, peak = 0;
  for (let i = 0; i < n; i++) {
    const l = L[i], r = R ? R[i] : l;
    mono[i] = 0.5 * (l + r);
    mid += (l + r) ** 2; side += (l - r) ** 2;
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
  }
  const sideRatio = R ? Math.sqrt(side / (mid + 1e-20)) : 0;

  // 50 ms frames for level statistics, 400 ms for dynamics.
  const frameDb = (size) => {
    const out = [];
    for (let s = 0; s + size <= n; s += size) { let e = 0; for (let i = s; i < s + size; i++) e += mono[i] * mono[i]; out.push(db(e / size)); }
    return out;
  };
  const short = frameDb(0.05 * SR), long = frameDb(0.4 * SR);
  const sShort = [...short].sort((a, b) => a - b), sLong = [...long].sort((a, b) => a - b);
  const level = pct(sShort, 0.95), floor = pct(sShort, 0.1);
  const snr = level - floor;
  // Pauses: time spent close to the noise floor. Speech is full of them; music rarely is.
  const pauses = snr > 15 ? short.filter((v) => v < floor + 0.3 * snr).length / Math.max(1, short.length) : 0;
  const gated = sLong.filter((v) => v > pct(sLong, 0.95) - 20);
  const lra = gated.length ? pct(gated, 0.95) - pct(gated, 0.1) : 0;
  const rms = db(mid / (4 * n + 1e-20)); // RMS of the mono mix
  const crest = 20 * Math.log10(peak + 1e-12) - rms;

  // Syllable-rate modulation (2–8 Hz) of the 50 ms envelope: strong in speech.
  let mod = 0;
  if (short.length > 40) {
    const env = short.map((v) => 10 ** (v / 20));
    const m = env.reduce((a, b) => a + b, 0) / env.length;
    const sd = Math.sqrt(env.reduce((a, b) => a + (b - m) ** 2, 0) / env.length);
    mod = sd / (m + 1e-12);
  }

  const spec = spectrum(mono);
  const band = (lo, hi) => { let s = 0, c = 0; for (let i = 0; i < SPEC_POINTS; i++) { const f = specFreq(i); if (f >= lo && f < hi) { s += 10 ** (spec[i] / 10); c++; } } return db(s / Math.max(1, c)); };
  const lowShare = band(30, 120) - band(300, 3000); // music has much more deep bass than speech

  const voiceScore = clamp(
    0.4 * clamp((pauses - 0.12) / 0.15, 0, 1) +
    0.25 * clamp(mod / 0.8, 0, 1) +
    0.2 * (sideRatio < 0.08 ? 1 : sideRatio < 0.2 ? 0.5 : 0) +
    0.15 * (lowShare < -12 ? 1 : lowShare < -6 ? 0.5 : 0), 0, 1);

  const hum50 = humScore(mono.subarray(0, Math.min(n, 20 * SR)), 50);
  const hum60 = humScore(mono.subarray(0, Math.min(n, 20 * SR)), 60);
  const humHz = hum60 > hum50 ? 60 : 50;
  const humDb = Math.max(hum50, hum60);

  return {
    kind: voiceScore >= 0.55 ? 'voice' : 'song', voiceScore,
    channels: R ? 2 : 1, sideRatio, peakDb: 20 * Math.log10(peak + 1e-12), crest, lra,
    level, floor, snr, pauses, mod, lowShare,
    hum: humDb > 14 ? humHz : 0, humDb,
    spectrum: Array.from(spec),
  };
};

// Target tonal balance (dB per 1/6 octave, relative): gentle downward tilt.
const targetCurve = (kind, f) => {
  if (kind === 'voice') return f < 120 ? -18 + 12 * Math.log2(f / 60) : f < 500 ? 0 : -3.5 * Math.log2(f / 500);
  return f < 60 ? -4 + 4 * Math.log2(f / 30) : -2.6 * Math.log2(f / 60);
};

// Per-band correction: how far the file sits from the target near each EQ band.
const eqCorrection = (a, kind) => {
  const dev = [];
  for (let i = 0; i < SPEC_POINTS; i++) {
    const f = specFreq(i);
    dev.push(f >= 40 && f <= 16000 ? a.spectrum[i] - targetCurve(kind, f) : NaN);
  }
  const valid = dev.filter((v) => Number.isFinite(v)).sort((x, y) => x - y);
  const ref = pct(valid, 0.5); // align overall level
  return EQ_BANDS.map((b) => {
    let s = 0, c = 0;
    for (let i = 0; i < SPEC_POINTS; i++) {
      const f = specFreq(i);
      const w = Math.exp(-((Math.log2(f / b.f)) ** 2) / 0.5); // about one octave wide
      if (Number.isFinite(dev[i]) && w > 0.05) { s += (dev[i] - ref) * w; c += w; }
    }
    return c ? -(s / c) : 0;
  });
};

// How far a frequency region sits above the target, in dB (positive = too much there).
const excess = (a, kind, lo, hi) => {
  const dev = [];
  for (let i = 0; i < SPEC_POINTS; i++) { const f = specFreq(i); if (f >= 40 && f <= 16000) dev.push(a.spectrum[i] - targetCurve(kind, f)); }
  const ref = pct([...dev].sort((x, y) => x - y), 0.5);
  let s = 0, c = 0;
  for (let i = 0; i < SPEC_POINTS; i++) { const f = specFreq(i); if (f >= lo && f <= hi) { s += a.spectrum[i] - targetCurve(kind, f) - ref; c++; } }
  return c ? s / c : 0;
};

const STYLE_FOR = { song: 'balanced', voice: 'pro' };

// Builds settings for the detected kind on top of a style preset, plus a report of what and why.
export const autoSettings = (a, base, presets) => {
  const kind = a.kind;
  const styleId = base.mode === kind && presets[kind][base.preset] ? base.preset : STYLE_FOR[kind];
  const style = presets[kind][styleId];
  const corr = eqCorrection(a, kind);
  const limit = kind === 'voice' ? 4 : 4.5;
  const eq = style.eq.map((g, i) => clamp(round(g + clamp(corr[i] * 0.55, -limit, limit)), -12, 12));
  const report = [];
  const fmt = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1).replace(/\.0$/, '')}`;

  report.push({ k: 'detect', t: kind === 'voice' ? 'Voice detected' : 'Music detected', d: `${Math.round((kind === 'voice' ? a.voiceScore : 1 - a.voiceScore) * 100)}% sure · ${a.channels === 2 ? 'stereo' : 'mono'}` });

  // Cleaning
  let noise = false, strength = 85;
  if (kind === 'voice') {
    noise = a.snr < 62;
    strength = clamp(Math.round(110 - a.snr), 55, 95);
    report.push({ k: 'clean', t: noise ? `Noise removal ${strength}%` : 'Noise removal off', d: `background at ${a.floor.toFixed(0)} dB, speech ${a.snr.toFixed(0)} dB above it` });
  } else {
    report.push({ k: 'clean', t: 'Noise removal off', d: 'it would remove music too' });
  }
  const hum = a.hum > 0;
  report.push({ k: 'hum', t: hum ? `Hum ${a.hum} Hz removed` : 'No hum', d: hum ? `${a.humDb.toFixed(0)} dB above its surroundings` : 'nothing to remove' });

  // Tone
  const changes = EQ_BANDS.map((b, i) => ({ b, d: eq[i] - style.eq[i] })).filter((x) => Math.abs(x.d) >= 1);
  report.push({ k: 'eq', t: 'Tone balanced', d: changes.length ? changes.map((x) => `${x.b.label} ${fmt(x.d)} dB`).join(' · ') : 'already balanced; style EQ only' });

  // Harsh (কর্কশ) voice: too much 2–5 kHz bite, or sharp "s" sounds at 5–10 kHz
  let deess = style.deess || 0, smooth = style.smooth || 0;
  if (kind === 'voice') {
    const harsh = excess(a, kind, 2000, 5000), sib = excess(a, kind, 5000, 10000);
    smooth = clamp(Math.round(smooth + Math.max(0, harsh) * 12), 0, 90);
    deess = clamp(Math.round(deess + Math.max(0, sib) * 10), 0, 90);
    report.push({ k: 'soft', t: `Harshness softened ${smooth}%`, d: harsh > 1 ? `2–5 kHz bite ${harsh.toFixed(1)} dB above a smooth voice` : 'voice is not harsh; light touch only' });
    report.push({ k: 'deess', t: `De-esser ${deess}%`, d: sib > 1 ? `sharp "s" sounds ${sib.toFixed(1)} dB too bright` : 'sibilance is under control' });
  }

  // Dynamics
  const thr = clamp(Math.round(a.level - (kind === 'voice' ? 14 : 10)), -40, -6);
  const wide = a.lra > 10 || a.crest > 18;
  const ratio = kind === 'voice' ? (styleId === 'agent' ? 4 : styleId === 'conversational' ? 2 : 3) : wide ? 3 : a.lra > 6 ? 2 : 1.5;
  const comp = { ...style.comp, on: true, threshold: thr, ratio };
  report.push({ k: 'comp', t: `Compressor ${ratio}:1 at ${thr} dB`, d: `level range ${a.lra.toFixed(1)} LU, peaks ${a.crest.toFixed(0)} dB over average` });

  // Width
  let width = style.width;
  if (kind === 'song' && a.channels === 2) {
    width = a.sideRatio < 0.12 ? 125 : a.sideRatio > 0.6 ? 95 : 110;
    report.push({ k: 'width', t: `Width ${width}%`, d: a.sideRatio < 0.12 ? 'narrow mix opened up' : a.sideRatio > 0.6 ? 'very wide mix narrowed for mono safety' : 'gentle widening' });
  }

  // 3-band balance and bass
  const multi = style.multi || 0, monoBass = kind === 'song' && a.channels === 2;
  if (multi) report.push({ k: 'multi', t: `3-band balance ${multi}%`, d: monoBass ? 'bass, middle and highs held steady separately; bass kept in the centre' : 'bass, middle and highs held steady separately' });

  const target = style.target;
  report.push({ k: 'loud', t: `Loudness ${target} LUFS`, d: `true-peak limited to ${base.ceiling} dB` });

  return {
    kind, styleId, report,
    settings: {
      preset: styleId, eq, eqF: EQ_BANDS.map((b) => b.f), comp, sat: style.sat, multi, monoBass, width, target, deess, smooth,
      lowcut: true, noise, strength, hum, humHz: a.hum || base.humHz || 50,
      channels: kind === 'voice' ? 'mono' : a.channels === 2 ? 'stereo' : 'mono',
    },
  };
};
