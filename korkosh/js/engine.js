// Korkosh mastering chain, built from Web Audio nodes.
// The same function builds the live preview (AudioContext) and the export (OfflineAudioContext),
// so what you hear is what you download.
//
//   in → low cut → 5-band EQ → compressor → saturation → stereo width → output gain → limiter → out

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
    balanced: { label: 'Balanced', eq: [1, -1, 0, 1, 1.5], comp: { on: true, threshold: -18, ratio: 2, attack: 20, release: 200 }, sat: 10, width: 110, target: -14 },
    warm: { label: 'Warm', eq: [2.5, 0.5, -0.5, -1, -1.5], comp: { on: true, threshold: -20, ratio: 2.5, attack: 25, release: 250 }, sat: 30, width: 100, target: -14 },
    bright: { label: 'Bright', eq: [0, -1.5, 0, 2, 3.5], comp: { on: true, threshold: -18, ratio: 2, attack: 15, release: 180 }, sat: 10, width: 115, target: -14 },
    loud: { label: 'Loud', eq: [2, -1, 0, 1.5, 2], comp: { on: true, threshold: -24, ratio: 4, attack: 10, release: 120 }, sat: 25, width: 115, target: -9 },
    bass: { label: 'Bass boost', eq: [5, 0, -1, 0, 1], comp: { on: true, threshold: -20, ratio: 3, attack: 20, release: 200 }, sat: 20, width: 105, target: -11 },
    vocal: { label: 'Vocal up', eq: [-1, -2, 1, 3, 1.5], comp: { on: true, threshold: -20, ratio: 3, attack: 15, release: 180 }, sat: 10, width: 100, target: -14 },
    clean: { label: 'Clean', eq: [0, 0, 0, 0, 0], comp: { on: false, threshold: -18, ratio: 2, attack: 20, release: 200 }, sat: 0, width: 100, target: -14 },
  },
  voice: {
    pro: { label: 'Pro voice-over', eq: [1.5, -2.5, -0.5, 2.5, 2], comp: { on: true, threshold: -24, ratio: 3, attack: 8, release: 120 }, sat: 12, width: 100, target: -14 },
    conversational: { label: 'Conversational', eq: [0.5, -1.5, 0, 1.5, 1], comp: { on: true, threshold: -22, ratio: 2, attack: 15, release: 200 }, sat: 5, width: 100, target: -16 },
    agent: { label: 'Agent / AI voice', eq: [-3, -2, 1, 4, 1.5], comp: { on: true, threshold: -26, ratio: 4, attack: 5, release: 100 }, sat: 0, width: 100, target: -16 },
    natural: { label: 'Natural', eq: [0, -1.5, 0, 1, 0.5], comp: { on: true, threshold: -22, ratio: 2.5, attack: 10, release: 150 }, sat: 0, width: 100, target: -14 },
    podcast: { label: 'Podcast', eq: [1, -3, -1, 3, 1], comp: { on: true, threshold: -24, ratio: 3, attack: 8, release: 140 }, sat: 10, width: 100, target: -16 },
    radio: { label: 'Radio', eq: [-2, 0, 2, 5, 1], comp: { on: true, threshold: -26, ratio: 4, attack: 5, release: 100 }, sat: 25, width: 100, target: -14 },
    deep: { label: 'Deep voice', eq: [3, 1, -1, 0, -1], comp: { on: true, threshold: -22, ratio: 2.5, attack: 10, release: 150 }, sat: 10, width: 100, target: -14 },
    clear: { label: 'Clear', eq: [0, -3, -1, 2.5, 3], comp: { on: true, threshold: -22, ratio: 2.5, attack: 10, release: 150 }, sat: 0, width: 100, target: -14 },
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

const dbToGain = (db) => 10 ** (db / 20);

export class Chain {
  constructor(ctx) {
    this.ctx = ctx;
    const c = ctx;
    // Upmix mono to stereo, so width and the L/R meters always see two channels.
    this.input = c.createGain();
    this.input.channelCount = 2; this.input.channelCountMode = 'explicit'; this.input.channelInterpretation = 'speakers';

    this.hp1 = c.createBiquadFilter(); this.hp1.type = 'highpass'; this.hp1.Q.value = 0.5412;
    this.hp2 = c.createBiquadFilter(); this.hp2.type = 'highpass'; this.hp2.Q.value = 1.3066;
    this.eq = EQ_BANDS.map((b) => { const f = c.createBiquadFilter(); f.type = b.type; f.frequency.value = b.f; f.Q.value = b.q; f.gain.value = 0; return f; });

    this.comp = c.createDynamicsCompressor();
    this.comp.knee.value = 6;
    this.makeup = c.createGain();
    this.compBypass = c.createGain();

    this.satDry = c.createGain();
    this.satWet = c.createGain();
    this.shaper = c.createWaveShaper(); this.shaper.oversample = '4x';
    this.satSum = c.createGain();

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
    this.eqOut = node;
    this.eqOut.connect(this.comp); this.comp.connect(this.makeup);
    this.eqOut.connect(this.compBypass);
    this.makeup.connect(this.satDry); this.makeup.connect(this.shaper);
    this.compBypass.connect(this.satDry); this.compBypass.connect(this.shaper);
    this.shaper.connect(this.satWet);
    this.satDry.connect(this.satSum); this.satWet.connect(this.satSum);
    this.satSum.connect(this.split);
    this.split.connect(this.toMidL, 0); this.split.connect(this.toMidR, 1);
    this.split.connect(this.toSideL, 0); this.split.connect(this.toSideR, 1);
    this.toMidL.connect(this.mid); this.toMidR.connect(this.mid);
    this.toSideL.connect(this.side); this.toSideR.connect(this.side);
    this.mid.connect(this.merge, 0, 0); this.mid.connect(this.merge, 0, 1);
    this.side.connect(this.merge, 0, 0); this.side.connect(this.sideInv); this.sideInv.connect(this.merge, 0, 1);
    this.merge.connect(this.outGain); this.outGain.connect(this.limiter); this.limiter.connect(this.output);
    this.lastSat = null;
  }

  // Applies settings. `ramp` smooths live changes; offline renders set values at once.
  apply(s, { loudnessGainDb = 0, limiter = true, ramp = true } = {}) {
    const t = this.ctx.currentTime;
    const set = (param, v) => { if (ramp) param.setTargetAtTime(v, t, 0.03); else param.value = v; };
    const lowcutHz = s.lowcut ? (s.mode === 'voice' ? 80 : 30) : 10;
    set(this.hp1.frequency, lowcutHz); set(this.hp2.frequency, lowcutHz);
    this.eq.forEach((f, i) => { set(f.gain, s.eq[i]); set(f.frequency, (s.eqF && s.eqF[i]) || EQ_BANDS[i].f); });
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
