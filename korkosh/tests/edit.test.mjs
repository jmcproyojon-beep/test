// Run: node --test korkosh/tests/   (needs ffmpeg on PATH)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, encodeWav, integratedLufs } from '../js/dsp.js';
import { keptAfterCuts, shortenPauses, joinRanges, toFileTime, speedPitch, applyEdits, applyFades, removeClicks, finalReport, defaultEdits } from '../js/edit.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(here, '..', 'sample', 'korkosh-sample.mp3'), '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
const sample = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const tone = (hz, secs, amp = 0.3) => Float32Array.from({ length: Math.round(secs * SR) }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / SR));
const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
const dB = (v) => 20 * Math.log10(v + 1e-12);
// Pitch of a steady tone: count of upward zero crossings between the first and the last one.
const pitchOf = (x) => { let first = -1, last = -1, c = 0; for (let i = SR / 4; i < x.length - SR / 4; i++) if (x[i] <= 0 && x[i + 1] > 0) { const t = i - x[i] / (x[i + 1] - x[i]); if (first < 0) first = t; else c++; last = t; } return (c * SR) / (last - first); };
const residual = (x, hz) => { // what is left after removing the best-fitting sine, relative to the tone
  let s = 0, c = 0; const a = SR / 4, b = a + Math.round((Math.floor(hz) * SR) / hz);
  for (let i = a; i < b; i++) { s += x[i] * Math.sin((2 * Math.PI * hz * i) / SR); c += x[i] * Math.cos((2 * Math.PI * hz * i) / SR); }
  s *= 2 / (b - a); c *= 2 / (b - a);
  const r = x.map((v, i) => v - s * Math.sin((2 * Math.PI * hz * i) / SR) - c * Math.cos((2 * Math.PI * hz * i) / SR));
  return dB(rms(r, a, b)) - dB(rms(x, a, b));
};

test('cuts: overlapping and reversed-order ranges leave the right parts, joined without a click', () => {
  const n = 10 * SR;
  assert.deepEqual(keptAfterCuts(n, [[6, 7], [0, 1], [0.5, 2]]), [[2 * SR, 6 * SR], [7 * SR, n]]);
  const x = tone(200, 10);
  const y = joinRanges(x, keptAfterCuts(n, [[3.0013, 4]]));
  assert.equal(y.length, n - Math.round(4 * SR) + Math.round(3.0013 * SR));
  let step = 0, normal = 0;
  for (let i = 1; i < y.length; i++) step = Math.max(step, Math.abs(y[i] - y[i - 1]));
  for (let i = 1; i < n; i++) normal = Math.max(normal, Math.abs(x[i] - x[i - 1]));
  assert.ok(step < normal * 1.5, `largest step ${step} vs ${normal}`);
  assert.throws(() => applyEdits([x], { ...defaultEdits(), cuts: [[0, 10]] }), /nothing/);
});

test('long pauses shrink to the limit; speech and steady music stay', () => {
  const speech = (s) => tone(180, s, 0.3).map((v) => v + (Math.random() - 0.5) * 0.002);
  const quiet = (s) => Float32Array.from({ length: s * SR }, () => (Math.random() - 0.5) * 0.002);
  const x = Float32Array.from([...speech(2), ...quiet(3), ...speech(2), ...quiet(0.25), ...speech(1)]);
  const kept = shortenPauses([x], [[0, x.length]], 0.5);
  const len = kept.reduce((s, [a, b]) => s + b - a, 0) / SR;
  assert.ok(Math.abs(len - 5.75) < 0.05, `8.25 s became ${len.toFixed(2)} s, expected 5.75`);
  const music = tone(220, 5);
  assert.deepEqual(shortenPauses([music], [[0, music.length]], 0.3), [[0, music.length]]);
});

test('a moment in the edited audio maps back to the right moment of the file', () => {
  const kept = keptAfterCuts(10 * SR, [[0, 2], [5, 6]]);
  assert.equal(toFileTime(0, kept, 1), 2);
  assert.equal(toFileTime(4, kept, 1), 7);
  assert.equal(toFileTime(2, kept, 2), 7);
  assert.equal(toFileTime(99, kept, 1), 10);
});

test('speed changes the length and not the pitch; pitch changes the pitch and not the length', () => {
  const x = tone(440, 4);
  for (const speed of [0.75, 1.25, 1.5]) {
    const [y] = speedPitch([x], speed, 0);
    assert.ok(Math.abs(y.length / SR - 4 / speed) < 0.001, `length ${y.length / SR}`);
    assert.ok(Math.abs(pitchOf(y) - 440) < 1, `speed ${speed}: ${pitchOf(y)} Hz`);
    assert.ok(residual(y, 440) < -25, `speed ${speed}: distortion ${residual(y, 440).toFixed(1)} dB`);
  }
  for (const st of [-3, 4]) {
    const [y] = speedPitch([x], 1, st), want = 440 * 2 ** (st / 12);
    assert.ok(Math.abs(y.length - x.length) <= 2);
    assert.ok(Math.abs(pitchOf(y) - want) < 2, `pitch ${st}: ${pitchOf(y)} Hz, expected ${want}`);
  }
  const [v] = speedPitch([sample], 1.2, 0);
  assert.ok(Math.abs(integratedLufs([v]) - integratedLufs([sample])) < 0.7, 'speech keeps its loudness');
  assert.equal(speedPitch([sample], 1, 0)[0], sample, 'no change means no processing');
});

test('stereo channels stay locked together when stretched', () => {
  const [l, r] = speedPitch([sample, sample.map((v) => v * 0.5)], 0.9, 2);
  for (let i = 0; i < l.length; i += 997) assert.ok(Math.abs(l[i] * 0.5 - r[i]) < 1e-5);
});

test('click repair removes clicks and leaves clean speech alone', () => {
  // The sample has real jumps of its own every 1.3 s (2.6 s, 3.9 s…); the added clicks stay off them.
  const x = sample.slice(), spots = [];
  for (let k = 0; k < 30; k++) { const p = Math.round((0.53 + k * 0.35) * SR); if (p + 10 > x.length) break; spots.push(p); for (let i = 0; i < 6; i++) x[p + i] += (i % 2 ? -0.5 : 0.5); }
  const { out, count } = removeClicks(x);
  const cut = (y) => { let s = 0; for (const p of spots) for (let i = p - 5; i < p + 15; i++) s += (y[i] - sample[i]) ** 2; return 10 * Math.log10(s); };
  assert.ok(count >= spots.length * 0.95, `${count} of ${spots.length} found`);
  assert.ok(cut(out) < cut(x) - 20, `click energy ${cut(x).toFixed(1)} → ${cut(out).toFixed(1)} dB`);
  const clean = removeClicks(sample);
  const away = clean.out.filter((v, i) => v !== sample[i] && Math.abs(((i + 0.65 * SR) % (1.3 * SR)) - 0.65 * SR) > 120).length;
  assert.ok(away === 0, `${away} samples changed away from the sample's own jumps`);
});

test('fades start and end at silence and leave the middle untouched', () => {
  const x = tone(300, 5), [y] = applyFades([x.slice()], 1, 2);
  assert.ok(Math.abs(y[0]) < 1e-6 && Math.abs(y[y.length - 1]) < 1e-3);
  assert.equal(y[2 * SR + 40], x[2 * SR + 40]);
  assert.ok(Math.abs(dB(rms(y, 0.45 * SR, 0.55 * SR)) - dB(rms(x, 0.45 * SR, 0.55 * SR)) + 6) < 0.6, 'half way is about −6 dB');
});

test('loudness range matches ffmpeg; correlation reads mono, wide and inverted', () => {
  const x = Float32Array.from([...tone(500, 8, 0.4), ...tone(500, 8, 0.1), ...tone(500, 8, 0.25), ...sample]);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'korkosh-')), 'lra.wav'); fs.writeFileSync(f, Buffer.from(encodeWav([x])));
  const ref = Number(execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "${f}" -af ebur128 -f null - 2>&1`], { encoding: 'utf8' }).match(/LRA:\s+([\d.]+) LU/g).pop().replace(/[^\d.]/g, ''));
  const { lra } = finalReport([x]);
  assert.ok(Math.abs(lra - ref) <= 0.5, `korkosh ${lra.toFixed(2)} vs ffmpeg ${ref}`);
  assert.ok(Math.abs(finalReport([x, x]).correlation - 1) < 1e-6);
  assert.ok(Math.abs(finalReport([x, x.map((v) => -v)]).correlation + 1) < 1e-6);
});
