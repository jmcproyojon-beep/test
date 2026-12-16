// Korkosh processing worker (module worker).
//   chunk:  hum notch → low cut → RNNoise on one slice of one channel
//   finish: loudness normalise + true-peak limit on the joined result

import { Rnnoise } from '../vendor/rnnoise/rnnoise.js';
import { removeHum, lowCut, denoiseChannel, integratedLufs, normalise, truePeakDb } from './dsp.js';

const rnnoiseReady = Rnnoise.load();

const runChunk = async ({ samples, preroll, hum, lowcut, noise, strength }) => {
  let x = samples;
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
    } else if (type === 'warmup') {
      await rnnoiseReady;
      self.postMessage({ id, ok: true });
    }
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message ? err.message : err) });
  }
};
