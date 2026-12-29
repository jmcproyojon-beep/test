// Korkosh DSP: pure functions on Float32Array channels at 48 kHz.
// Used by the worker (processing) and by the tests (Node).

export const SR = 48000;
export const RNNOISE_LATENCY = 960; // two 480-sample frames, measured on speech

// ---------- biquads (RBJ Audio EQ Cookbook) ----------

export const biquadCoefs = (type, f, q, sr = SR, gainDb = 0) => {
  const w = (2 * Math.PI * f) / sr;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  const A = 10 ** (gainDb / 40);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'highpass') {
    b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2;
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
  } else if (type === 'lowpass') {
    b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2;
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
  } else if (type === 'notch') {
    b0 = 1; b1 = -2 * cos; b2 = 1;
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
  } else if (type === 'peaking') {
    b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A;
    a0 = 1 + alpha / A; a1 = -2 * cos; a2 = 1 - alpha / A;
  } else {
    throw new Error(`Unknown filter type: ${type}`);
  }
  return { b: [b0 / a0, b1 / a0, b2 / a0], a: [1, a1 / a0, a2 / a0] };
};

export const applyBiquad = (x, { b, a }) => {
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
};

// Removes mains hum: notches at the base frequency and its next three harmonics.
export const removeHum = (x, baseHz) => {
  let y = x;
  for (let k = 1; k <= 4; k++) y = applyBiquad(y, biquadCoefs('notch', baseHz * k, 30));
  return y;
};

// Low cut: 24 dB/octave at 80 Hz (two cascaded Butterworth sections).
export const lowCut = (x, hz = 80) => {
  const c1 = biquadCoefs('highpass', hz, 0.5412);
  const c2 = biquadCoefs('highpass', hz, 1.3066);
  return applyBiquad(applyBiquad(x, c1), c2);
};

// ---------- AI noise removal ----------

// Strength 0..1 sets how far the original noise is pushed down (0 dB → −60 dB).
export const strengthToDryGain = (strength) => 10 ** (-(strength * 60) / 20);

// Runs RNNoise over one channel. `state` comes from rnnoise.createDenoiseState().
// The output is shifted back by the model's latency so it lines up with the input.
export const denoiseChannel = (state, frameSize, x, strength, onProgress) => {
  const pad = RNNOISE_LATENCY + frameSize;
  const total = x.length + pad;
  const wet = new Float32Array(Math.ceil(total / frameSize) * frameSize);
  const frame = new Float32Array(frameSize);
  for (let i = 0; i < wet.length; i += frameSize) {
    for (let j = 0; j < frameSize; j++) frame[j] = (i + j < x.length ? x[i + j] : 0) * 32768;
    state.processFrame(frame);
    for (let j = 0; j < frameSize; j++) wet[i + j] = frame[j] / 32768;
    if (onProgress && (i / frameSize) % 500 === 0) onProgress(i / wet.length);
  }
  const dry = strengthToDryGain(strength);
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const w = wet[i + RNNOISE_LATENCY];
    out[i] = w + dry * (x[i] - w);
  }
  return out;
};

// ---------- loudness (ITU-R BS.1770-4 / EBU R128, 48 kHz) ----------

const K_SHELF = { b: [1.53512485958697, -2.69169618940638, 1.19839281085285], a: [1, -1.69065929318241, 0.73248077421585] };
const K_HPF = { b: [1, -2, 1], a: [1, -1.99004745483398, 0.99007225036621] };

export const integratedLufs = (channels) => {
  const block = 0.4 * SR, hop = 0.1 * SR;
  const kw = channels.map((ch) => applyBiquad(applyBiquad(ch, K_SHELF), K_HPF));
  const len = kw[0].length;
  if (len < block) return -Infinity;
  const powers = [];
  for (let s = 0; s + block <= len; s += hop) {
    let sum = 0;
    for (const ch of kw) {
      let e = 0;
      for (let i = s; i < s + block; i++) e += ch[i] * ch[i];
      sum += e / block;
    }
    powers.push(sum);
  }
  const L = (p) => -0.691 + 10 * Math.log10(p);
  const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const abs = powers.filter((p) => p > 0 && L(p) > -70);
  if (!abs.length) return -Infinity;
  const relGate = L(mean(abs)) - 10;
  const kept = abs.filter((p) => L(p) > relGate);
  return L(mean(kept));
};

// K-weighted energy of every 100 ms, summed over the channels.
export const kEnergy = (channels) => {
  const hop = 0.1 * SR, out = new Float64Array(Math.floor(channels[0].length / hop));
  for (const ch of channels) {
    const k = applyBiquad(applyBiquad(ch, K_SHELF), K_HPF);
    for (let b = 0; b < out.length; b++) { let e = 0; for (let i = b * hop; i < (b + 1) * hop; i++) e += k[i] * k[i]; out[b] += e / hop; }
  }
  return out;
};

export const gain = (channels, db) => {
  const g = 10 ** (db / 20);
  return channels.map((ch) => ch.map((v) => v * g));
};

// ---------- true peak (4× oversampling) and limiter ----------

const TAPS = 8; // per side
const PHASES = [0.25, 0.5, 0.75];
const KERNELS = PHASES.map((p) => {
  const k = new Float32Array(2 * TAPS);
  for (let t = -TAPS + 1; t <= TAPS; t++) {
    const d = t - p; // distance from the in-between point to sample (i + t)
    const sinc = Math.sin(Math.PI * d) / (Math.PI * d);
    const win = 0.5 + 0.5 * Math.cos((Math.PI * d) / TAPS); // Hann
    k[t + TAPS - 1] = sinc * win;
  }
  return k;
});

// Highest absolute value between sample i and i+1, at 4× resolution.
const interPeak = (x, i) => {
  let m = Math.max(Math.abs(x[i]), Math.abs(x[i + 1] || 0));
  for (const k of KERNELS) {
    let v = 0;
    for (let t = -TAPS + 1; t <= TAPS; t++) {
      const j = i + t;
      if (j >= 0 && j < x.length) v += x[j] * k[t + TAPS - 1];
    }
    m = Math.max(m, Math.abs(v));
  }
  return m;
};

// Per-sample true-peak estimate; only interpolates near loud samples, for speed.
const truePeakCurve = (x, floor) => {
  const tp = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    tp[i] = a > floor || Math.abs(x[i + 1] || 0) > floor ? interPeak(x, i) : a;
  }
  return tp;
};

export const truePeakDb = (channels) => {
  let m = 0;
  for (const ch of channels) {
    const tp = truePeakCurve(ch, 0);
    for (let i = 0; i < tp.length; i++) if (tp[i] > m) m = tp[i];
  }
  return 20 * Math.log10(m || 1e-12);
};

// Look-ahead limiter: no true peak goes above `ceilingDb`.
// The gain is linked across channels so the stereo image stays put.
export const limitTruePeak = (channels, ceilingDb, { lookaheadMs = 1.5, releaseMs = 60 } = {}) => {
  const ceiling = 10 ** (ceilingDb / 20);
  const n = channels[0].length;
  const need = new Float32Array(n).fill(1);
  for (const ch of channels) {
    const tp = truePeakCurve(ch, ceiling * 0.7);
    for (let i = 0; i < n; i++) if (tp[i] > ceiling) need[i] = Math.min(need[i], ceiling / tp[i]);
  }
  const W = Math.max(1, Math.round((lookaheadMs / 1000) * SR));
  // a[i] = min(need[i .. i+W-1])
  const a = new Float32Array(n);
  const dq = []; // monotonic deque of indices
  for (let i = n - 1; i >= 0; i--) {
    while (dq.length && need[dq[dq.length - 1]] >= need[i]) dq.pop();
    dq.push(i);
    while (dq[0] > i + W - 1) dq.shift();
    a[i] = need[dq[0]];
  }
  // b[i] = mean(a[i-W+1 .. i]): a smooth ramp that is still ≤ need at every peak.
  const g = new Float32Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += a[i];
    if (i >= W) sum -= a[i - W];
    g[i] = sum / Math.min(i + 1, W);
  }
  // Release: fall instantly, rise slowly.
  const rel = 1 - Math.exp(-1 / ((releaseMs / 1000) * SR));
  let cur = 1;
  for (let i = 0; i < n; i++) {
    cur = g[i] < cur ? g[i] : cur + (g[i] - cur) * rel;
    g[i] = cur;
  }
  return channels.map((ch) => ch.map((v, i) => v * g[i]));
};

// Normalise to a loudness target, then hold the true peak under the ceiling.
// Repeats a few times, because limiting takes a little loudness away; very spiky audio
// may stay under the target rather than be squashed further.
export const normalise = (channels, targetLufs, ceilingDb) => {
  let out = channels;
  for (let pass = 0; pass < 4; pass++) {
    const now = integratedLufs(out);
    if (!Number.isFinite(now) || (pass > 0 && Math.abs(targetLufs - now) < 0.2)) return out;
    out = gain(out, targetLufs - now);
    out = limitTruePeak(out, ceilingDb);
  }
  return out;
};

export const downmix = (channels) => {
  if (channels.length === 1) return channels;
  const out = new Float32Array(channels[0].length);
  for (const ch of channels) for (let i = 0; i < out.length; i++) out[i] += ch[i] / channels.length;
  return [out];
};

// ---------- WAV ----------

export const encodeWav = (channels, bits = 24, sr = SR) => {
  const nch = channels.length;
  const n = channels[0].length;
  const bps = bits / 8;
  const dataBytes = n * nch * bps;
  const buf = new ArrayBuffer(44 + dataBytes);
  const v = new DataView(buf);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + dataBytes, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nch, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * nch * bps, true); v.setUint16(32, nch * bps, true); v.setUint16(34, bits, true);
  str(36, 'data'); v.setUint32(40, dataBytes, true);
  const max = 2 ** (bits - 1) - 1;
  let o = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < nch; c++) {
      // TPDF dither for 16-bit; 24-bit needs none.
      const d = bits === 16 ? (Math.random() - Math.random()) / max : 0;
      const s = Math.max(-1, Math.min(1, channels[c][i] + d));
      const q = Math.round(s * max);
      if (bits === 16) v.setInt16(o, q, true);
      else { v.setUint8(o, q & 0xff); v.setUint8(o + 1, (q >> 8) & 0xff); v.setUint8(o + 2, (q >> 16) & 0xff); }
      o += bps;
    }
  }
  return buf;
};
