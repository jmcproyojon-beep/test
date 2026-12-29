// Korkosh mastering chain, built from Web Audio nodes.
// The same function builds the live preview (AudioContext) and the export (OfflineAudioContext),
// so what you hear is what you download.
//
//   in → low cut → 5-band EQ → soften (harshness cut) → de-esser → 3-band balance → compressor → saturation → space (reverb)
//      → stereo width (bass kept mono) → output gain → limiter → out

export const EQ_BANDS = [
  { id: 'low', label: 'Bass', type: 'lowshelf', f: 90, q: 0.7 },
  { id: 'lowmid', label: 'Body', type: 'peaking', f: 250, q: 1.0 },
  { id: 'mid', label: 'Mid', type: 'peaking', f: 1000, q: 0.9 },
  { id: 'pres', label: 'Presence', type: 'peaking', f: 3500, q: 1.0 },
  { id: 'air', label: 'Air', type: 'highshelf', f: 10000, q: 0.7 },
];

export const MODES = { song: 'Song mastering', voice: 'Voice clean' };

// eq: dB per band, in EQ_BANDS order.
export const PRESETS = {
  song: {
    balanced: { label: 'Balanced', eq: [1, -1, 0, 1, 1.5], comp: { on: true, threshold: -18, ratio: 2, attack: 20, release: 200 }, sat: 10, width: 110, target: -14, multi: 20 },
    warm: { label: 'Warm', eq: [2.5, 0.5, -0.5, -1, -1.5], comp: { on: true, threshold: -20, ratio: 2.5, attack: 25, release: 250 }, sat: 30, width: 100, target: -14, multi: 20 },
    bright: { label: 'Bright', eq: [0, -1.5, 0, 2, 3.5], comp: { on: true, threshold: -18, ratio: 2, attack: 15, release: 180 }, sat: 10, width: 115, target: -14, multi: 20 },
    loud: { label: 'Loud', eq: [2, -1, 0, 1.5, 2], comp: { on: true, threshold: -24, ratio: 4, attack: 10, release: 120 }, sat: 25, width: 115, target: -9, multi: 45 },
    bass: { label: 'Bass boost', eq: [5, 0, -1, 0, 1], comp: { on: true, threshold: -20, ratio: 3, attack: 20, release: 200 }, sat: 20, width: 105, target: -11, multi: 35 },
    vocal: { label: 'Vocal up', eq: [-1, -2, 1, 3, 1.5], comp: { on: true, threshold: -20, ratio: 3, attack: 15, release: 180 }, sat: 10, width: 100, target: -14, multi: 25 },
    clean: { label: 'Clean', eq: [0, 0, 0, 0, 0], comp: { on: false, threshold: -18, ratio: 2, attack: 20, release: 200 }, sat: 0, width: 100, target: -14 },
  },
  voice: {
    pro: { label: 'Pro voice-over', eq: [1.5, -2.5, -0.5, 2.5, 2], comp: { on: true, threshold: -24, ratio: 3, attack: 8, release: 120 }, sat: 12, width: 100, target: -14, deess: 40, smooth: 20, multi: 25 },
    conversational: { label: 'Conversational', eq: [0.5, -1.5, 0, 1.5, 1], comp: { on: true, threshold: -22, ratio: 2, attack: 15, release: 200 }, sat: 5, width: 100, target: -16, deess: 30, smooth: 15 },
    agent: { label: 'Agent / AI voice', eq: [-3, -2, 1, 4, 1.5], comp: { on: true, threshold: -26, ratio: 4, attack: 5, release: 100 }, sat: 0, width: 100, target: -16, deess: 35, smooth: 10, multi: 35 },
    soft: { label: 'Soften harsh voice', eq: [1.5, -1, -0.5, -1.5, -2], comp: { on: true, threshold: -22, ratio: 2.5, attack: 12, release: 180 }, sat: 15, width: 100, target: -16, deess: 70, smooth: 65, multi: 20 },
    natural: { label: 'Natural', eq: [0, -1.5, 0, 1, 0.5], comp: { on: true, threshold: -22, ratio: 2.5, attack: 10, release: 150 }, sat: 0, width: 100, target: -14, deess: 25, smooth: 10 },
    podcast: { label: 'Podcast', eq: [1, -3, -1, 3, 1], comp: { on: true, threshold: -24, ratio: 3, attack: 8, release: 140 }, sat: 10, width: 100, target: -16, deess: 35, smooth: 15, multi: 30 },
    radio: { label: 'Radio', eq: [-2, 0, 2, 5, 1], comp: { on: true, threshold: -26, ratio: 4, attack: 5, release: 100 }, sat: 25, width: 100, target: -14, deess: 30, smooth: 0, multi: 45 },
    deep: { label: 'Deep voice', eq: [3, 1, -1, 0, -1], comp: { on: true, threshold: -22, ratio: 2.5, attack: 10, release: 150 }, sat: 10, width: 100, target: -14, deess: 25, smooth: 10 },
    clear: { label: 'Clear', eq: [0, -3, -1, 2.5, 3], comp: { on: true, threshold: -22, ratio: 2.5, attack: 10, release: 150 }, sat: 0, width: 100, target: -14, deess: 30, smooth: 0 },
  },
};

const satCurve = (amount) => {
  // amount 0..100 → drive 1..8; tanh, normalised so 1.0 stays 1.0
  const drive = 1 + (amount / 100) * 7;
  const n = 2048;
  const curve = new Float32Array(n);
  const norm = Math.tanh(drive);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(drive * x) / norm;
  }
  return curve;
};

// Rooms for the Space effect: length of the tail (s), how fast highs die away, gap before the first echo (ms).
export const ROOMS = { booth: { label: 'Studio', secs: 0.45, damp: 0.55, pre: 4 }, room: { label: 'Room', secs: 1.1, damp: 0.45, pre: 12 }, hall: { label: 'Hall', secs: 2.6, damp: 0.35, pre: 24 } };
const roomCache = {};
// The room's echo pattern: noise that fades out, darker as it fades. A fixed seed makes the preview and the export identical.
const roomEcho = (ctx, id) => {
  const { secs, damp, pre } = ROOMS[id], sr = ctx.sampleRate, key = `${id}|${sr}`;
  if (!roomCache[key]) {
    const n = Math.round(secs * sr), skip = Math.round((pre / 1000) * sr);
    roomCache[key] = [7919, 104729].map((seed) => {
      let r = seed, low = 0;
      const d = new Float32Array(n + skip);
      for (let i = 0; i < n; i++) {
        r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
        const t = i / n, a = 1 - damp * t ** 0.35; // the low-pass closes as the tail goes on
        low += a * a * (r / 2147483648 - 1 - low);
        d[skip + i] = low * 10 ** (-3 * t) * Math.min(1, i / (0.002 * sr)) * (1 - t) ** 0.5;
      }
      let e = 0; for (const v of d) e += v * v;
      return d.map((v) => v / Math.sqrt(e));
    });
  }
  const buf = ctx.createBuffer(2, roomCache[key][0].length, sr);
  roomCache[key].forEach((d, i) => buf.copyToChannel(d, i));
  return buf;
};

// 3-band balance: where each band starts to be held, relative to the file's loudness.
const MB = [{ under: 5, attack: 0.02, release: 0.18 }, { under: 7, attack: 0.012, release: 0.14 }, { under: 17, attack: 0.004, release: 0.09 }];
const MB_LOW = 160, MB_HIGH = 3200;

const dbToGain = (db) => 10 ** (db / 20);
// Web Audio reads lowpass/highpass Q in dB, so a linear Q (0.707 for Butterworth) is converted here.
const qDb = (q) => 20 * Math.log10(q);

export class Chain {
  constructor(ctx) {
    this.ctx = ctx;
    const c = ctx;
    // Upmix mono to stereo, so width and the L/R meters always see two channels.
    this.input = c.createGain();
    this.input.channelCount = 2; this.input.channelCountMode = 'explicit'; this.input.channelInterpretation = 'speakers';

    this.hp1 = c.createBiquadFilter(); this.hp1.type = 'highpass'; this.hp1.Q.value = qDb(0.5412);
    this.hp2 = c.createBiquadFilter(); this.hp2.type = 'highpass'; this.hp2.Q.value = qDb(1.3066);
    this.eq = EQ_BANDS.map((b) => { const f = c.createBiquadFilter(); f.type = b.type; f.frequency.value = b.f; f.Q.value = b.q; f.gain.value = 0; return f; });

    // Soften: a broad cut where a harsh (কর্কশ) voice pokes out, around 3 kHz.
    this.smooth = c.createBiquadFilter(); this.smooth.type = 'peaking'; this.smooth.frequency.value = 3200; this.smooth.Q.value = 1.1; this.smooth.gain.value = 0;
    // De-esser: split at 5.5 kHz (Linkwitz-Riley, so the bands sum back flat) and compress only the top band,
    // which pulls sharp "s"/"sh" sounds down without dulling the rest of the voice.
    const lr = (type) => [0, 1].map(() => { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = 5500; f.Q.value = qDb(Math.SQRT1_2); return f; });
    this.xLow = lr('lowpass'); this.xHigh = lr('highpass');
    this.deComp = c.createDynamicsCompressor(); this.deComp.knee.value = 0;
    // Browsers add automatic make-up gain to DynamicsCompressor; deTrim takes it back out so the de-esser only cuts.
    this.deTrim = c.createGain(); this.deComp.attack.value = 0.001; this.deComp.release.value = 0.06;
    this.deDry = c.createGain(); this.deWet = c.createGain(); this.deOut = c.createGain();

    // 3-band balance: bass, middle and highs are each held steady on their own, so a boomy note
    // no longer ducks the voice. The bass also passes the upper crossover's phase, so the bands sum flat.
    const biquad = (type, f, q = qDb(Math.SQRT1_2)) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const pair = (type, f) => [biquad(type, f), biquad(type, f)];
    this.mbSplit = { low: pair('lowpass', MB_LOW), rest: pair('highpass', MB_LOW), mid: pair('lowpass', MB_HIGH), high: pair('highpass', MB_HIGH), align: biquad('allpass', MB_HIGH, Math.SQRT1_2) };
    this.mbComp = MB.map((b) => { const d = c.createDynamicsCompressor(); d.knee.value = 0; d.attack.value = b.attack; d.release.value = b.release; return d; });
    this.mbTrim = MB.map(() => c.createGain());
    this.mbDry = c.createGain(); this.mbWet = c.createGain(); this.mbOut = c.createGain();

    this.comp = c.createDynamicsCompressor();
    this.comp.knee.value = 6;
    this.makeup = c.createGain();
    this.compBypass = c.createGain();

    this.satDry = c.createGain();
    this.satWet = c.createGain();
    this.shaper = c.createWaveShaper(); this.shaper.oversample = '4x';
    this.satSum = c.createGain();

    // Space: a small echo of a room, without its rumble
    this.room = c.createConvolver(); this.room.normalize = false; this.roomId = '';
    this.roomCut = biquad('highpass', 220);
    this.roomGain = c.createGain(); this.roomGain.gain.value = 0;

    // Bass mono: takes the stereo difference out of the lows (a 24 dB/octave cut on the side signal)
    this.sideCut = [c.createBiquadFilter(), c.createBiquadFilter()];
    this.sideCut.forEach((f, i) => { f.type = 'highpass'; f.Q.value = qDb(i ? 1.3066 : 0.5412); });

    // Mid/side width
    this.split = c.createChannelSplitter(2);
    this.toMidL = c.createGain(); this.toMidL.gain.value = 0.5;
    this.toMidR = c.createGain(); this.toMidR.gain.value = 0.5;
    this.toSideL = c.createGain(); this.toSideL.gain.value = 0.5;
    this.toSideR = c.createGain(); this.toSideR.gain.value = -0.5;
    this.mid = c.createGain();
    this.side = c.createGain();
    this.sideInv = c.createGain(); this.sideInv.gain.value = -1;
    this.merge = c.createChannelMerger(2);

    this.outGain = c.createGain();
    this.limiter = c.createDynamicsCompressor();
    this.limiter.knee.value = 0; this.limiter.ratio.value = 20; this.limiter.attack.value = 0.001; this.limiter.release.value = 0.08;
    this.output = c.createGain();

    // wiring
    this.input.connect(this.hp1); this.hp1.connect(this.hp2);
    let node = this.hp2;
    for (const f of this.eq) { node.connect(f); node = f; }
    node.connect(this.smooth);
    this.smooth.connect(this.deDry); this.deDry.connect(this.deOut);
    this.smooth.connect(this.xLow[0]); this.xLow[0].connect(this.xLow[1]); this.xLow[1].connect(this.deWet);
    this.smooth.connect(this.xHigh[0]); this.xHigh[0].connect(this.xHigh[1]); this.xHigh[1].connect(this.deComp); this.deComp.connect(this.deTrim); this.deTrim.connect(this.deWet);
    this.deWet.connect(this.deOut);
    this.deOut.connect(this.mbDry); this.mbDry.connect(this.mbOut);
    const run = (from, ...nodes) => nodes.reduce((a, b) => { a.connect(b); return b; }, from);
    const x = this.mbSplit, tail = (i) => [this.mbComp[i], this.mbTrim[i], this.mbWet];
    run(this.deOut, ...x.low, x.align, ...tail(0));
    run(this.deOut, ...x.rest); run(x.rest[1], ...x.mid, ...tail(1)); run(x.rest[1], ...x.high, ...tail(2));
    this.mbWet.connect(this.mbOut);
    this.eqOut = this.mbOut;
    this.eqOut.connect(this.comp); this.comp.connect(this.makeup);
    this.eqOut.connect(this.compBypass);
    this.makeup.connect(this.satDry); this.makeup.connect(this.shaper);
    this.compBypass.connect(this.satDry); this.compBypass.connect(this.shaper);
    this.shaper.connect(this.satWet);
    this.satDry.connect(this.satSum); this.satWet.connect(this.satSum);
    this.spaceSum = c.createGain();
    this.satSum.connect(this.spaceSum);
    run(this.satSum, this.room, this.roomCut, this.roomGain, this.spaceSum);
    this.spaceSum.connect(this.split);
    this.split.connect(this.toMidL, 0); this.split.connect(this.toMidR, 1);
    this.split.connect(this.toSideL, 0); this.split.connect(this.toSideR, 1);
    this.toMidL.connect(this.mid); this.toMidR.connect(this.mid);
    this.toSideL.connect(this.side); this.toSideR.connect(this.side);
    this.mid.connect(this.merge, 0, 0); this.mid.connect(this.merge, 0, 1);
    run(this.side, ...this.sideCut);
    this.sideCut[1].connect(this.merge, 0, 0); this.sideCut[1].connect(this.sideInv); this.sideInv.connect(this.merge, 0, 1);
    this.merge.connect(this.outGain); this.outGain.connect(this.limiter); this.limiter.connect(this.output);
    this.lastSat = null;
  }

  // Applies settings. `ramp` smooths live changes; offline renders set values at once.
  apply(s, { loudnessGainDb = 0, inputLufs = NaN, limiter = true, ramp = true } = {}) {
    const t = this.ctx.currentTime;
    const set = (param, v) => { if (ramp) param.setTargetAtTime(v, t, 0.03); else param.value = v; };
    const lowcutHz = s.lowcut ? (s.mode === 'voice' ? 80 : 30) : 10;
    set(this.hp1.frequency, lowcutHz); set(this.hp2.frequency, lowcutHz);
    this.eq.forEach((f, i) => { set(f.gain, s.eq[i]); set(f.frequency, (s.eqF && s.eqF[i]) || EQ_BANDS[i].f); });
    const smooth = s.smooth || 0, deess = s.deess || 0;
    set(this.smooth.gain, -(smooth / 100) * 7);
    // The de-esser follows the file's own loudness, so quiet and loud recordings get the same treatment.
    const inLevel = Number.isFinite(inputLufs) ? inputLufs : -20;
    const deT = Math.min(0, inLevel - 4 - (deess / 100) * 20), deR = 1 + (deess / 100) * 9;
    set(this.deComp.threshold, deT); set(this.deComp.ratio, deR);
    set(this.deTrim.gain, dbToGain(0.6 * deT * (1 - 1 / deR)));
    set(this.deDry.gain, deess > 0 ? 0 : 1); set(this.deWet.gain, deess > 0 ? 1 : 0);
    const multi = s.multi || 0, mbR = 1 + (multi / 100) * 2.5;
    MB.forEach((b, i) => {
      const thr = Math.max(-80, Math.min(0, inLevel - b.under * (0.6 + multi / 125)));
      set(this.mbComp[i].threshold, thr); set(this.mbComp[i].ratio, mbR);
      set(this.mbTrim[i].gain, dbToGain(0.6 * thr * (1 - 1 / mbR)));
    });
    set(this.mbDry.gain, multi > 0 ? 0 : 1); set(this.mbWet.gain, multi > 0 ? 1 : 0);
    const space = s.space || 0, roomId = space > 0 ? (ROOMS[s.room] ? s.room : 'room') : '';
    if (this.roomId !== roomId) { this.room.buffer = roomId ? roomEcho(this.ctx, roomId) : null; this.roomId = roomId; }
    set(this.roomGain.gain, space > 0 ? dbToGain(-30 + space * 0.26) : 0);
    for (const f of this.sideCut) set(f.frequency, s.monoBass ? 120 : 1);
    const comp = s.comp;
    set(this.comp.threshold, comp.threshold); set(this.comp.ratio, comp.ratio);
    set(this.comp.attack, comp.attack / 1000); set(this.comp.release, comp.release / 1000);
    // Auto make-up: about half the gain reduction at the threshold, so on/off stays near the same level.
    const makeupDb = comp.on ? Math.min(12, (-comp.threshold * (1 - 1 / comp.ratio)) * 0.35) : 0;
    set(this.makeup.gain, comp.on ? dbToGain(makeupDb) : 0);
    set(this.compBypass.gain, comp.on ? 0 : 1);
    if (this.lastSat !== s.sat) { this.shaper.curve = satCurve(s.sat); this.lastSat = s.sat; }
    const wet = s.sat / 100;
    set(this.satWet.gain, wet * 0.8); set(this.satDry.gain, 1 - wet * 0.8);
    set(this.side.gain, s.width / 100);
    set(this.outGain.gain, dbToGain(loudnessGainDb));
    const ceiling = s.ceiling - 0.3;
    set(this.limiter.threshold, limiter ? ceiling : 0);
    set(this.limiter.ratio, limiter ? 20 : 1);
  }

  connect(dest) { this.output.connect(dest); }
}

// Renders `channels` (Float32Array[] at sr) through a chain with settings `s`.
// Returns Float32Array[2].
export const renderOffline = async (channels, sr, s, opts) => {
  const len = channels[0].length;
  const ctx = new OfflineAudioContext(2, len, sr);
  const buf = ctx.createBuffer(channels.length, len, sr);
  channels.forEach((c, i) => buf.copyToChannel(c, i));
  const src = ctx.createBufferSource(); src.buffer = buf;
  const chain = new Chain(ctx);
  chain.apply(s, { ...opts, ramp: false });
  src.connect(chain.input); chain.connect(ctx.destination);
  src.start(0);
  const out = await ctx.startRendering();
  return [out.getChannelData(0).slice(), out.getChannelData(1).slice()];
};
