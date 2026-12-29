// Korkosh processing worker (module worker).
//   edit:   cuts, shorter pauses, speed and pitch on the whole file
//   chunk:  click repair → hum notch → low cut → RNNoise on one slice of one channel
//   finish: loudness normalise + true-peak limit on the joined result

import { analyse } from './analyse.js';
import { applyEdits, applyFades, removeClicks, finalReport } from './edit.js';
import { removeHum, lowCut, denoiseChannel, integratedLufs, normalise, truePeakDb } from './dsp.js';

// The bundled copy first; the same version from jsDelivr if the site was published without it.
const RNNOISE_CDN = 'https://cdn.jsdelivr.net/npm/@shiguredo/rnnoise-wasm@2025.1.5/dist/rnnoise.js';
const loadRnnoise = async () => {
  try {
    return (await import('../vendor/rnnoise/rnnoise.js')).Rnnoise;
  } catch {
    return (await import(RNNOISE_CDN)).Rnnoise;
  }
};
const rnnoiseReady = loadRnnoise().then((Rnnoise) => Rnnoise.load());

const runChunk = async ({ samples, preroll, clicks, hum, lowcut, noise, strength }) => {
  let x = clicks ? removeClicks(samples).out : samples;
  if (hum) x = removeHum(x, hum);
  if (lowcut) x = lowCut(x);
  if (noise) {
    const rnnoise = await rnnoiseReady;
    const state = rnnoise.createDenoiseState();
    try {
      x = denoiseChannel(state, rnnoise.frameSize, x, strength);
    } finally {
      state.destroy();
    }
  }
  return x.slice(preroll);
};

const runFinish = ({ original, channels, target, ceiling }) => {
  const lufsIn = integratedLufs(original);
  const out = normalise(channels, target, ceiling);
  return { out, lufsIn, lufsOut: integratedLufs(out), truePeak: truePeakDb(out) };
};

self.onmessage = async ({ data }) => {
  const { id, type } = data;
  try {
    if (type === 'chunk') {
      const out = await runChunk(data);
      self.postMessage({ id, out }, [out.buffer]);
    } else if (type === 'finish') {
      const result = runFinish(data);
      self.postMessage({ id, ...result }, result.out.map((c) => c.buffer));
    } else if (type === 'lufs') {
      self.postMessage({ id, lufs: integratedLufs(data.channels) });
    } else if (type === 'normalise') {
      const out = normalise(data.channels, data.target, data.ceiling);
      if (data.fadeIn || data.fadeOut) applyFades(out, data.fadeIn, data.fadeOut);
      const result = { out, lufs: integratedLufs(out), truePeak: truePeakDb(out), ...finalReport(out) };
      self.postMessage({ id, ...result }, out.map((c) => c.buffer));
    } else if (type === 'edit') {
      const { channels, kept } = applyEdits(data.channels, data.edits);
      self.postMessage({ id, channels, kept }, channels.map((c) => c.buffer));
    } else if (type === 'analyse') {
      self.postMessage({ id, analysis: analyse(data.channels) });
    } else if (type === 'warmup') {
      await rnnoiseReady;
      self.postMessage({ id, ok: true });
    }
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message ? err.message : err) });
  }
};
