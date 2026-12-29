// Korkosh MP3 encoder (classic worker): LAME via lamejs, kept as a separate, unmodified file (LGPL).
try {
  importScripts('../vendor/lame/lame.min.js');
} catch (e) {
  importScripts('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js');
}

const toInt16 = (f) => {
  const out = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) out[i] = Math.max(-32768, Math.min(32767, Math.round(f[i] * 32767)));
  return out;
};

self.onmessage = ({ data }) => {
  const { id, channels, sampleRate, kbps } = data;
  try {
    const enc = new lamejs.Mp3Encoder(channels.length, sampleRate, kbps);
    const left = toInt16(channels[0]);
    const right = channels[1] ? toInt16(channels[1]) : null;
    const parts = [];
    const block = 1152 * 20;
    for (let i = 0; i < left.length; i += block) {
      const l = left.subarray(i, i + block);
      const buf = right ? enc.encodeBuffer(l, right.subarray(i, i + block)) : enc.encodeBuffer(l);
      if (buf.length) parts.push(new Uint8Array(buf));
      if ((i / block) % 20 === 0) self.postMessage({ id, progress: i / left.length });
    }
    const end = enc.flush();
    if (end.length) parts.push(new Uint8Array(end));
    self.postMessage({ id, parts }, parts.map((p) => p.buffer));
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message ? err.message : err) });
  }
};
