// Run: node --test korkosh/tests/   (needs ffmpeg and ffprobe on PATH)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, RNNOISE_LATENCY, removeHum, lowCut, denoiseChannel, integratedLufs, normalise, truePeakDb, encodeWav, downmix } from '../js/dsp.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'korkosh-'));
const ff = (...args) => execFileSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const ffStderr = (...args) => { try { return execFileSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return e.stderr; } };
const ffLoud = (file) => {
  const out = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "${file}" -af ebur128=peak=true -f null - 2>&1`], { encoding: 'utf8' });
  return { I: Number(out.match(/I:\s+(-?[\d.]+) LUFS/g).pop().replace(/[^\d.-]/g, '')), TP: Number(out.match(/Peak:\s+(-?[\d.]+) dBFS/g).pop().replace(/[^\d.-]/g, '')) };
};
const readF32 = (file) => { const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)); };
const writeWav = (name, channels, bits = 24) => { const f = path.join(tmp, name); fs.writeFileSync(f, Buffer.from(encodeWav(channels, bits))); return f; };
const rmsDb = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return 10 * Math.log10(s / (b - a) || 1e-20); };
const tone = (hz, secs, amp) => Float32Array.from({ length: Math.round(secs * SR) }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / SR));

const sample = readF32(path.join(here, '..', 'sample', 'korkosh-sample.mp3'));

test('integrated loudness matches ffmpeg (EBU R128) within 0.1 LU', () => {
  const f = writeWav('sample.wav', [sample]);
  const mine = integratedLufs([sample]);
  const ref = ffLoud(f).I;
  assert.ok(Math.abs(mine - ref) <= 0.1, `korkosh ${mine.toFixed(2)} vs ffmpeg ${ref}`);
});

test('normalise hits −14 and −16 LUFS and keeps true peak under the ceiling (checked by ffmpeg)', () => {
  for (const [target, ceiling] of [[-14, -1], [-16, -2]]) {
    const out = normalise([sample.slice()], target, ceiling);
    const m = ffLoud(writeWav(`norm${target}.wav`, out));
    assert.ok(Math.abs(m.I - target) <= 0.5, `target ${target}: got ${m.I}`);
    assert.ok(m.TP <= ceiling + 0.1, `ceiling ${ceiling}: true peak ${m.TP}`);
    assert.ok(truePeakDb(out) <= ceiling + 0.05, `own true-peak meter ${truePeakDb(out)}`);
  }
});

test('hum removal cuts 50 Hz and its harmonics by more than 30 dB', () => {
  const x = tone(50, 3, 0.2).map((v, i) => v + 0.1 * Math.sin((2 * Math.PI * 150 * i) / SR));
  const y = removeHum(x, 50);
  const settled = SR; // skip the filter's first second
  assert.ok(rmsDb(y, settled) < rmsDb(x, settled) - 30, `${rmsDb(x, settled).toFixed(1)} → ${rmsDb(y, settled).toFixed(1)} dB`);
  const voiceBand = tone(1000, 3, 0.2);
  assert.ok(Math.abs(rmsDb(removeHum(voiceBand, 50), settled) - rmsDb(voiceBand, settled)) < 0.1, 'leaves 1 kHz untouched');
});

test('low cut removes 30 Hz rumble and keeps 1 kHz', () => {
  const rumble = tone(30, 2, 0.3), voice = tone(1000, 2, 0.3);
  assert.ok(rmsDb(lowCut(rumble), SR / 2) < rmsDb(rumble, SR / 2) - 25);
  assert.ok(Math.abs(rmsDb(lowCut(voice), SR / 2) - rmsDb(voice, SR / 2)) < 0.2);
});

test('WAV writer: 16 and 24-bit files that ffprobe reads back exactly', () => {
  for (const bits of [16, 24]) {
    const f = writeWav(`w${bits}.wav`, [sample, sample], bits);
    const info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=sample_rate,channels,bits_per_sample:format=duration', '-of', 'json', f], { encoding: 'utf8' }));
    assert.equal(Number(info.streams[0].sample_rate), SR);
    assert.equal(info.streams[0].channels, 2);
    assert.equal(info.streams[0].bits_per_sample, bits);
    assert.ok(Math.abs(Number(info.format.duration) - sample.length / SR) < 0.001);
  }
});

test('downmix averages channels', () => {
  const [m] = downmix([Float32Array.of(1, 0), Float32Array.of(0, 1)]);
  assert.deepEqual([...m], [0.5, 0.5]);
});

test('RNNoise removes the noise floor and stays time-aligned with the input', async () => {
  // rnnoise-wasm only runs in browsers and workers; pretend to be a worker.
  globalThis.WorkerGlobalScope ??= class {};
  globalThis.self ??= globalThis;
  globalThis.location ??= { href: 'file:///korkosh' };
  const { Rnnoise } = await import('../vendor/rnnoise/rnnoise.js');
  const rn = await Rnnoise.load();
  const st = rn.createDenoiseState();
  const y = denoiseChannel(st, rn.frameSize, sample, 0.85);
  st.destroy();
  assert.equal(y.length, sample.length);
  // The sample has 1.5 s of noise only at the start.
  const before = rmsDb(sample, 0.1 * SR, 1.2 * SR), after = rmsDb(y, 0.1 * SR, 1.2 * SR);
  assert.ok(after < before - 25, `noise floor ${before.toFixed(1)} → ${after.toFixed(1)} dB`);
  // Alignment: correlation peaks at lag 0 after latency compensation.
  const corr = (lag) => { let s = 0; for (let i = 2 * SR; i < 8 * SR; i++) s += sample[i] * y[i + lag]; return s; };
  const best = [-480, -240, 0, 240, 480].reduce((a, l) => (corr(l) > corr(a) ? l : a), 0);
  assert.equal(best, 0, `best alignment at ${best} samples (latency constant ${RNNOISE_LATENCY})`);
});
