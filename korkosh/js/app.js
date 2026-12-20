// Korkosh v2: plays the moment a file opens, masters live (every change is heard at once),
// and exports exactly what you hear, normalised to the loudness target.

import { SR, downmix, encodeWav } from './dsp.js';
import { Chain, EQ_BANDS, PRESETS, renderOffline } from './engine.js';

const $ = (id) => document.getElementById(id);
const CHUNK = 20 * SR;
const PREROLL = SR;
const MAX_REC_S = 15 * 60;

// ---------- storage (never fatal) ----------
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  del: (k) => { try { localStorage.removeItem(k); } catch { /* private mode */ } },
};
const SETTINGS_KEY = 'korkosh.v2';
const THEME_KEY = 'korkosh.theme';
const clone = (o) => JSON.parse(JSON.stringify(o));

const presetValues = (mode, id) => { const p = PRESETS[mode][id]; return { eq: [...p.eq], comp: { ...p.comp }, sat: p.sat, width: p.width, target: p.target }; };
const modeDefaults = (mode) => {
  const preset = mode === 'song' ? 'balanced' : 'natural';
  return {
    mode, preset, ...presetValues(mode, preset),
    lowcut: true, noise: mode === 'voice', strength: 85, hum: mode === 'voice', humHz: 50,
    ceiling: -1, channels: mode === 'song' ? 'stereo' : 'mono', format: 'wav24',
  };
};
const loadAll = () => {
  try {
    const saved = JSON.parse(store.get(SETTINGS_KEY) || 'null');
    if (saved && saved.song && saved.voice) return { mode: saved.mode === 'voice' ? 'voice' : 'song', song: { ...modeDefaults('song'), ...saved.song }, voice: { ...modeDefaults('voice'), ...saved.voice } };
  } catch { /* fall through */ }
  return { mode: 'song', song: modeDefaults('song'), voice: modeDefaults('voice') };
};
const all = loadAll();
let S = all[all.mode];
const save = () => store.set(SETTINGS_KEY, JSON.stringify(all));

// ---------- app state ----------
const app = {
  name: '', isVideo: false, videoDur: 0,
  original: null,      // Float32Array[] at 48 kHz
  source: null,        // what feeds the chain: original, or cleaned when noise/hum removal is on
  cleanKey: '', cleanVersion: 0,
  lufsOrig: NaN, gainDb: 0, analysisVersion: 0,
  exporting: false,
};

// ---------- worker pools ----------
const POOL = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
let workers = [];
let msgId = 0;
const pending = new Map();
const onWorkerMessage = ({ data }) => {
  const p = pending.get(data.id);
  if (!p) return;
  if (data.progress !== undefined && !data.parts) { p.progress?.(data.progress); return; }
  pending.delete(data.id);
  if (data.error) p.reject(new Error(data.error)); else p.resolve(data);
};
const startWorkers = () => {
  workers = Array.from({ length: POOL }, () => {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    w.onmessage = onWorkerMessage;
    w.onerror = (e) => { for (const [, p] of pending) p.reject(new Error(e.message || 'Worker failed')); pending.clear(); };
    return w;
  });
};
let mp3Worker = null;
const call = (w, msg, transfer = [], progress) => new Promise((resolve, reject) => {
  const id = ++msgId;
  pending.set(id, { resolve, reject, progress });
  w.postMessage({ ...msg, id }, transfer);
});
const runPool = async (jobs, onDone) => {
  const results = new Array(jobs.length);
  let next = 0;
  await Promise.all(workers.map(async (w) => {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await call(w, jobs[i].msg, jobs[i].transfer);
      onDone();
    }
  }));
  return results;
};

// ---------- helpers ----------
const fmt = (s) => { if (!Number.isFinite(s)) s = 0; const m = Math.floor(s / 60); const r = s - m * 60; return `${m}:${r.toFixed(1).padStart(4, '0')}`; };
const num = (v, d = 1) => (Number.isFinite(v) ? (v < 0 ? '−' : '') + Math.abs(v).toFixed(d) : '—');
const setStatus = (text, kind = '') => { const el = $('status'); el.textContent = text; el.className = 'status' + (kind ? ' ' + kind : ''); };
const duration = () => (app.original ? app.original[0].length / SR : 0);
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const work = new Set();
const setWork = (key, label) => { if (label) work.add(`${key}:${label}`); else for (const w of [...work]) if (w.startsWith(key + ':')) work.delete(w); const b = $('workBadge'); const last = [...work].pop(); b.hidden = !last; if (last) b.textContent = last.split(':')[1]; };

// ---------- live audio graph ----------
let ctx = null, chain, gProc, gOrig, master, anL, anR, kL, kR, anSpec;
let bufOrig = null, bufSrc = null, srcOrig = null, srcProc = null;
let startAt = 0, offset = 0, playing = false, looping = false, ab = 'after', raf = 0;

const ensureCtx = () => {
  if (ctx) return ctx;
  try { ctx = new AudioContext({ sampleRate: SR, latencyHint: 'interactive' }); } catch { ctx = new AudioContext(); }
  chain = new Chain(ctx);
  gProc = ctx.createGain(); gOrig = ctx.createGain(); master = ctx.createGain();
  chain.connect(gProc); gProc.connect(master); gOrig.connect(master); master.connect(ctx.destination);
  const split = ctx.createChannelSplitter(2);
  master.connect(split);
  const analyser = (size, smooth = 0) => { const a = ctx.createAnalyser(); a.fftSize = size; a.smoothingTimeConstant = smooth; return a; };
  anL = analyser(2048); anR = analyser(2048);
  split.connect(anL, 0); split.connect(anR, 1);
  // K-weighting (BS.1770) per channel for the live loudness reading
  const kweight = (ch) => {
    const shelf = ctx.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 1681.97; shelf.gain.value = 4;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38.13; hp.Q.value = 0.5;
    const a = analyser(16384);
    split.connect(shelf, ch); shelf.connect(hp); hp.connect(a);
    return a;
  };
  kL = kweight(0); kR = kweight(1);
  anSpec = analyser(4096, 0.72);
  master.connect(anSpec);
  chain.apply(S, { loudnessGainDb: app.gainDb, ramp: false });
  applyAB(false);
  if (app.original) buildBuffers();
  return ctx;
};

const toBuffer = (channels) => { const b = ctx.createBuffer(channels.length, channels[0].length, SR); channels.forEach((c, i) => b.copyToChannel(c, i)); return b; };
const buildBuffers = () => {
  if (!ctx || !app.original) return;
  bufOrig = toBuffer(app.original);
  bufSrc = app.source === app.original ? bufOrig : toBuffer(app.source);
  if (playing) restartAt(now());
};

const now = () => {
  if (!playing) return offset;
  const t = ctx.currentTime - startAt;
  const d = duration();
  return looping ? ((t % d) + d) % d : Math.min(t, d);
};
const matchGain = () => ($('match').checked && Number.isFinite(app.lufsOrig) ? 10 ** ((S.target - app.lufsOrig) / 20) : 1);
const applyAB = (ramp = true) => {
  if (!ctx) return;
  const t = ctx.currentTime;
  const set = (p, v) => (ramp ? p.setTargetAtTime(v, t, 0.015) : (p.value = v));
  set(gProc.gain, ab === 'after' ? 1 : 0);
  set(gOrig.gain, ab === 'before' ? matchGain() : 0);
};
const stopSources = () => { for (const s of [srcOrig, srcProc]) if (s) { s.onended = null; try { s.stop(); } catch { /* done */ } } srcOrig = srcProc = null; };
const restartAt = (t) => { stopSources(); offset = t; playing = false; startSources(); };

const startSources = () => {
  const d = duration();
  if (offset >= d - 0.02 && !looping) offset = 0;
  srcOrig = ctx.createBufferSource(); srcOrig.buffer = bufOrig; srcOrig.connect(gOrig);
  srcProc = ctx.createBufferSource(); srcProc.buffer = bufSrc; srcProc.connect(chain.input);
  for (const s of [srcOrig, srcProc]) { s.loop = looping; s.loopStart = 0; s.loopEnd = d; }
  srcProc.onended = () => { if (playing && !looping) { pause(); offset = 0; draw(); } };
  const when = ctx.currentTime + 0.02;
  srcOrig.start(when, offset); srcProc.start(when, offset);
  startAt = when - offset;
  playing = true;
  const video = $('video');
  if (app.isVideo && video.src) { video.currentTime = offset; video.play().catch(() => {}); }
  setPlayIcon();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
};

const play = () => {
  if (!app.original) return;
  ensureCtx();
  ctx.resume();
  if (!bufOrig) buildBuffers();
  startSources();
};
const pause = () => {
  if (playing) offset = now();
  playing = false;
  stopSources();
  const video = $('video'); if (!video.hidden) video.pause();
  setPlayIcon();
};
const seek = (t) => {
  t = Math.max(0, Math.min(duration(), t));
  const video = $('video'); if (!video.hidden) video.currentTime = t;
  if (playing) restartAt(t); else { offset = t; draw(); }
};
const setPlayIcon = () => { $('playIcon').innerHTML = playing ? '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>' : '<path d="M7 4.5v15l13-7.5z"/>'; $('play').setAttribute('aria-label', playing ? 'Pause (Space)' : 'Play (Space)'); };
const setAB = (v) => { ab = v; for (const b of $('ab').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.ab === v)); applyAB(); $('screenLabel').textContent = `${v === 'after' ? (S.mode === 'song' ? 'Mastered' : 'Cleaned') : 'Original'} · ${app.name}`; draw(); };
const setLoop = (on) => { looping = on; $('loop').setAttribute('aria-pressed', String(on)); if (playing) restartAt(now()); };

// Settings changed: hear it at once; loudness catches up in the background.
let applyQueued = false;
const liveApply = () => {
  if (applyQueued) return;
  applyQueued = true;
  requestAnimationFrame(() => { applyQueued = false; if (chain) chain.apply(S, { loudnessGainDb: app.gainDb }); applyAB(); drawEq(); });
};
const changed = ({ analysis = true, clean = false } = {}) => {
  save(); liveApply(); updateExportLine();
  if (clean) scheduleClean();
  if (analysis) scheduleAnalysis();
};

// ---------- loudness analysis (preview gain) ----------
// Renders up to three 15 s excerpts through the chain and measures them, so the preview
// plays near the target loudness without rendering a whole song on every knob turn.
let analysisTimer = 0;
const scheduleAnalysis = () => { clearTimeout(analysisTimer); analysisTimer = setTimeout(runAnalysis, 600); };
const excerpt = (channels) => {
  const n = channels[0].length, len = 15 * SR;
  if (n <= 3 * len) return channels;
  const starts = [0.25, 0.5, 0.75].map((f) => Math.floor(n * f - len / 2));
  return channels.map((c) => { const o = new Float32Array(3 * len); starts.forEach((s, k) => o.set(c.subarray(s, s + len), k * len)); return o; });
};
const runAnalysis = async () => {
  if (!app.source || !workers.length) return;
  const v = ++app.analysisVersion;
  setWork('an', 'Matching loudness');
  try {
    const rendered = await renderOffline(excerpt(app.source), SR, S, { loudnessGainDb: 0, limiter: false });
    if (v !== app.analysisVersion) return;
    const { lufs } = await call(workers[0], { type: 'lufs', channels: rendered });
    if (v !== app.analysisVersion) return;
    app.gainDb = Number.isFinite(lufs) ? Math.max(-24, Math.min(24, S.target - lufs)) : 0;
    liveApply();
  } catch (err) {
    setStatus(`Loudness preview failed: ${err.message}`, 'err');
  } finally {
    if (v === app.analysisVersion) setWork('an');
  }
};

// ---------- cleaning (noise / hum) ----------
let cleanTimer = 0;
const cleanKeyOf = () => JSON.stringify([S.noise && S.strength, S.hum && S.humHz]);
const scheduleClean = () => { clearTimeout(cleanTimer); cleanTimer = setTimeout(runClean, 350); };
const runClean = async () => {
  if (!app.original) return;
  const key = cleanKeyOf();
  if (key === app.cleanKey) return;
  const v = ++app.cleanVersion;
  if (!S.noise && !S.hum) {
    app.source = app.original; app.cleanKey = key; buildBuffers(); scheduleAnalysis();
    $('cleanState').textContent = 'Off: you hear the file as it is.';
    return;
  }
  const len = app.original[0].length;
  const jobs = [];
  app.original.forEach((ch) => {
    for (let start = 0; start < len; start += CHUNK) {
      const s0 = Math.max(0, start - PREROLL);
      const samples = ch.slice(s0, Math.min(len, start + CHUNK));
      jobs.push({ msg: { type: 'chunk', samples, preroll: start - s0, hum: S.hum ? S.humHz : 0, lowcut: false, noise: S.noise, strength: S.strength / 100 }, transfer: [samples.buffer] });
    }
  });
  let done = 0;
  const label = (p) => `Cleaning ${Math.round(p * 100)}%`;
  setWork('clean', label(0));
  $('cleanState').textContent = 'Cleaning in the background… you can keep listening.';
  try {
    const outs = await runPool(jobs, () => { done++; if (v === app.cleanVersion) setWork('clean', label(done / jobs.length)); });
    if (v !== app.cleanVersion) return;
    const perCh = Math.ceil(len / CHUNK);
    app.source = app.original.map((_, c) => { const j = new Float32Array(len); for (let k = 0; k < perCh; k++) j.set(outs[c * perCh + k].out, k * CHUNK); return j; });
    app.cleanKey = key;
    buildBuffers();
    scheduleAnalysis();
    $('cleanState').textContent = 'Done: you are hearing the cleaned version.';
  } catch (err) {
    if (v === app.cleanVersion) setStatus(`Cleaning failed: ${err.message}`, 'err');
  } finally {
    if (v === app.cleanVersion) setWork('clean');
  }
};

// ---------- loading ----------
const decode = async (arrayBuffer) => {
  const c = new OfflineAudioContext(1, 1, SR);
  const buf = await c.decodeAudioData(arrayBuffer);
  return Array.from({ length: Math.min(2, buf.numberOfChannels) }, (_, i) => buf.getChannelData(i).slice());
};

const setOriginal = async (channels, name, videoFile = null) => {
  pause(); offset = 0;
  app.original = channels; app.source = channels; app.name = name;
  app.cleanKey = S.noise || S.hum ? '' : cleanKeyOf();
  app.lufsOrig = NaN; app.gainDb = 0;
  app.isVideo = Boolean(videoFile);
  const video = $('video');
  if (videoFile) { video.src = URL.createObjectURL(videoFile); video.hidden = false; video.onloadedmetadata = () => { app.videoDur = video.duration; }; }
  else { video.removeAttribute('src'); video.hidden = true; app.videoDur = 0; }
  $('empty').hidden = true;
  $('tDur').textContent = fmt(duration());
  peaks.key = '';
  for (const id of ['play', 'stop', 'loop']) $(id).disabled = false;
  for (const b of $('ab').querySelectorAll('button')) b.disabled = false;
  $('download').disabled = false;
  setAB('after');
  buildBuffers();
  updateExportLine();
  draw();
  const ch = channels.length === 1 ? 'mono' : 'stereo';
  setStatus(`Ready to play · ${fmt(duration())} · ${ch} · ${name}`, 'ok');
  // Measure the original (for fair A/B) and start cleaning / loudness matching in the background.
  call(workers[0], { type: 'lufs', channels }).then(({ lufs }) => { app.lufsOrig = lufs; applyAB(); setStatus(`Ready · ${fmt(duration())} · ${ch} · original ${num(lufs)} LUFS → target ${num(S.target, 0)} LUFS`, 'ok'); }).catch(() => {});
  scheduleClean();
  scheduleAnalysis();
};

const openFile = async (file) => {
  if (!file) return;
  setStatus(`Opening ${file.name}…`);
  try {
    const channels = await decode(await file.arrayBuffer());
    const isVideo = /^video\//.test(file.type) || /\.(mp4|mov|m4v)$/i.test(file.name);
    await setOriginal(channels, file.name, isVideo ? file : null);
  } catch {
    setStatus(`“${file.name}” could not be opened. Try WAV, MP3, M4A, FLAC or MP4.`, 'err');
  }
};
const openSample = async () => {
  setStatus('Loading the sample…');
  try { const res = await fetch(new URL('../sample/korkosh-sample.mp3', import.meta.url)); await setOriginal(await decode(await res.arrayBuffer()), 'korkosh-sample.mp3'); }
  catch (err) { setStatus(`The sample could not be loaded: ${err.message}`, 'err'); }
};

// ---------- drawing ----------
const fitCanvas = (cv) => {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return { g: cv.getContext('2d'), w, h, dpr };
};
const peaks = { key: '', data: null };
const drawWave = () => {
  const { g, w, h, dpr } = fitCanvas($('wave'));
  g.clearRect(0, 0, w, h);
  if (!app.original) return;
  const key = `${w}|${app.original[0].length}`;
  if (peaks.key !== key) {
    const n = app.original[0].length, step = n / w, out = new Float32Array(w);
    for (let x = 0; x < w; x++) { const a = Math.floor(x * step), b = Math.min(n, Math.floor((x + 1) * step)); let m = 0; for (const ch of app.original) for (let i = a; i < b; i += 3) { const v = Math.abs(ch[i]); if (v > m) m = v; } out[x] = m; }
    const max = Math.max(1e-6, ...out);
    peaks.data = out.map((v) => v / max); peaks.key = key;
  }
  const mid = h / 2, amp = h / 2 - 8 * dpr;
  const total = duration(), px = total ? (now() / total) * w : 0;
  const played = ab === 'after' ? css('--wave-after') : css('--screen-ink');
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, played); grad.addColorStop(0.5, played); grad.addColorStop(1, played);
  for (let x = 0; x < w; x += 1) {
    const y = Math.max(1, peaks.data[x] * amp);
    g.fillStyle = x <= px ? grad : css('--wave-before');
    g.globalAlpha = x <= px ? 1 : 0.9;
    g.fillRect(x, mid - y, 1, 2 * y);
  }
  g.globalAlpha = 1;
  g.fillStyle = css('--screen-text'); g.font = `${10 * dpr}px "IBM Plex Mono", monospace`;
  const every = total > 600 ? 60 : total > 120 ? 15 : total > 30 ? 5 : 1;
  for (let t = every; t < total; t += every) { const x = (t / total) * w; g.fillRect(x, h - 6 * dpr, 1, 6 * dpr); if ((t / every) % 2 === 0 || total <= 30) g.fillText(fmt(t).replace(/\.\d$/, ''), x + 3 * dpr, h - 4 * dpr); }
  g.fillStyle = '#ffffff'; g.shadowColor = played; g.shadowBlur = 10 * dpr;
  g.fillRect(Math.round(px), 0, Math.max(2, 2 * dpr), h);
  g.shadowBlur = 0;
};

const BANDS = 72;
const specState = new Float32Array(BANDS).fill(0);
const specPeak = new Float32Array(BANDS).fill(0);
let specBuf = null;
const drawSpectrum = () => {
  const { g, w, h, dpr } = fitCanvas($('spectrum'));
  g.clearRect(0, 0, w, h);
  if (anSpec && playing) {
    if (!specBuf) specBuf = new Float32Array(anSpec.frequencyBinCount);
    anSpec.getFloatFrequencyData(specBuf);
    const hzPerBin = ctx.sampleRate / anSpec.fftSize;
    for (let b = 0; b < BANDS; b++) {
      const f0 = 30 * (18000 / 30) ** (b / BANDS), f1 = 30 * (18000 / 30) ** ((b + 1) / BANDS);
      let m = -120;
      for (let i = Math.floor(f0 / hzPerBin); i <= Math.ceil(f1 / hzPerBin) && i < specBuf.length; i++) m = Math.max(m, specBuf[i]);
      const v = Math.max(0, Math.min(1, (m + 95) / 80));
      specState[b] = v > specState[b] ? v : specState[b] * 0.9 + v * 0.1;
      specPeak[b] = Math.max(specPeak[b] - 0.008, specState[b]);
    }
  } else {
    for (let b = 0; b < BANDS; b++) { specState[b] *= 0.85; specPeak[b] = Math.max(0, specPeak[b] - 0.02); }
  }
  const gap = 2 * dpr, bw = (w - gap * (BANDS - 1)) / BANDS;
  const grad = g.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, css('--accent')); grad.addColorStop(0.65, css('--wave-after')); grad.addColorStop(1, css('--amber'));
  for (let b = 0; b < BANDS; b++) {
    const x = b * (bw + gap), bh = specState[b] * (h - 4 * dpr);
    g.fillStyle = grad; g.fillRect(x, h - bh, bw, bh);
    g.fillStyle = css('--screen-text'); g.fillRect(x, h - specPeak[b] * (h - 4 * dpr) - 2 * dpr, bw, 1.5 * dpr);
  }
};

const hold = [{ v: -90, t: 0 }, { v: -90, t: 0 }];
const timeBuf = new Float32Array(2048);
const kBuf = new Float32Array(16384);
const peakDb = (an) => { an.getFloatTimeDomainData(timeBuf); let p = 0; for (const v of timeBuf) { const a = Math.abs(v); if (a > p) p = a; } return 20 * Math.log10(p || 1e-9); };
const msOf = (an) => { an.getFloatTimeDomainData(kBuf); let s = 0; for (const v of kBuf) s += v * v; return s / kBuf.length; };
const drawMeters = () => {
  const { g, w, h, dpr } = fitCanvas($('level'));
  g.clearRect(0, 0, w, h);
  const live = playing && anL;
  const vals = live ? [peakDb(anL), peakDb(anR)] : [-90, -90];
  const x = (d) => ((Math.max(-48, Math.min(0, d)) + 48) / 48) * (w - 22 * dpr) + 18 * dpr;
  g.font = `${9 * dpr}px "IBM Plex Mono", monospace`;
  ['L', 'R'].forEach((label, i) => {
    const y = (8 + i * 22) * dpr, bh = 14 * dpr;
    g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x(-48), y, x(0) - x(-48), bh);
    const v = vals[i];
    const grad = g.createLinearGradient(x(-48), 0, x(0), 0);
    grad.addColorStop(0, css('--accent')); grad.addColorStop(0.75, css('--wave-after')); grad.addColorStop(0.92, css('--amber')); grad.addColorStop(1, css('--signal'));
    g.fillStyle = grad; g.fillRect(x(-48), y, Math.max(0, x(v) - x(-48)), bh);
    if (v > hold[i].v || performance.now() - hold[i].t > 1200) { hold[i] = { v, t: performance.now() }; }
    g.fillStyle = hold[i].v > -1 ? css('--signal') : '#ffffff'; g.fillRect(x(hold[i].v), y - 1 * dpr, 2 * dpr, bh + 2 * dpr);
    g.fillStyle = css('--screen-text'); g.fillText(label, 2 * dpr, y + 11 * dpr);
  });
  for (const d of [-48, -24, -12, -6, -3, 0]) { g.fillStyle = css('--screen-text'); g.fillRect(x(d), h - 14 * dpr, 1, 4 * dpr); g.fillText(String(d), x(d) - 6 * dpr, h - 2 * dpr); }
  if (live) {
    const mom = -0.691 + 10 * Math.log10(msOf(kL) + msOf(kR) || 1e-12);
    $('mMom').textContent = mom > -70 ? num(mom) : '—';
    $('mPeak').textContent = num(Math.max(...vals));
    const gr = ab === 'after' && S.comp.on ? -chain.comp.reduction : 0;
    $('mGr').textContent = gr.toFixed(1);
    $('grBar').style.width = `${Math.min(100, (gr / 12) * 100)}%`;
  } else {
    $('mMom').textContent = '—'; $('mGr').textContent = '0.0'; $('grBar').style.width = '0';
  }
};

const draw = () => { $('tNow').textContent = fmt(now()); drawWave(); drawSpectrum(); drawMeters(); };
const loop = () => { draw(); if (playing || specState.some((v) => v > 0.01)) raf = requestAnimationFrame(loop); };

// EQ curve: real filter responses from an off-screen copy of the chain.
let eqChain = null;
const FREQS = new Float32Array(200).map((_, i) => 20 * 1000 ** (i / 199));
const drawEq = () => {
  const { g, w, h, dpr } = fitCanvas($('eqCurve'));
  g.clearRect(0, 0, w, h);
  if (!eqChain) eqChain = new Chain(new OfflineAudioContext(2, 128, SR));
  eqChain.apply(S, { ramp: false });
  const total = new Float32Array(FREQS.length);
  const mag = new Float32Array(FREQS.length), ph = new Float32Array(FREQS.length);
  for (const f of [eqChain.hp1, eqChain.hp2, ...eqChain.eq]) { f.getFrequencyResponse(FREQS, mag, ph); for (let i = 0; i < mag.length; i++) total[i] += 20 * Math.log10(mag[i] || 1e-9); }
  const y = (db) => h / 2 - (Math.max(-15, Math.min(15, db)) / 15) * (h / 2 - 8 * dpr);
  const x = (i) => (i / (FREQS.length - 1)) * w;
  g.strokeStyle = 'rgba(190,170,255,0.15)'; g.lineWidth = 1;
  for (const db of [-12, -6, 0, 6, 12]) { g.beginPath(); g.moveTo(0, y(db)); g.lineTo(w, y(db)); g.stroke(); }
  g.fillStyle = css('--screen-text'); g.font = `${9 * dpr}px "IBM Plex Mono", monospace`;
  for (const [hz, label] of [[100, '100'], [1000, '1k'], [10000, '10k']]) { const xi = (Math.log(hz / 20) / Math.log(1000)) * w; g.fillRect(xi, 0, 1, h); g.fillText(label, xi + 3 * dpr, h - 4 * dpr); }
  const fill = g.createLinearGradient(0, 0, 0, h);
  fill.addColorStop(0, css('--wave-after') + '55'); fill.addColorStop(1, css('--wave-after') + '00');
  g.beginPath(); g.moveTo(0, y(0));
  for (let i = 0; i < FREQS.length; i++) g.lineTo(x(i), y(total[i]));
  g.lineTo(w, y(0)); g.closePath(); g.fillStyle = fill; g.fill();
  g.beginPath();
  for (let i = 0; i < FREQS.length; i++) (i ? g.lineTo : g.moveTo).call(g, x(i), y(total[i]));
  g.strokeStyle = css('--wave-after'); g.lineWidth = 2 * dpr; g.stroke();
};

// ---------- recording ----------
let rec = null;
const startRec = async () => {
  if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) { setStatus('Recording needs the page over https or localhost.', 'err'); return; }
  try {
    ensureCtx(); await ctx.resume(); pause();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    const code = 'class R extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor("korkosh-rec",R)';
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    const node = new AudioWorkletNode(ctx, 'korkosh-rec');
    const mute = ctx.createGain(); mute.gain.value = 0;
    const input = ctx.createMediaStreamSource(stream);
    input.connect(node); node.connect(mute); mute.connect(ctx.destination);
    const parts = []; let count = 0;
    node.port.onmessage = ({ data }) => { parts.push(data); count += data.length; };
    const t0 = performance.now();
    const timer = setInterval(() => { const s = (performance.now() - t0) / 1000; $('recLabel').textContent = `Stop ${fmt(s)}`; if (s >= MAX_REC_S) stopRec(); }, 100);
    rec = { stream, node, input, mute, parts, timer, count: () => count };
    $('recBtn').classList.add('recording');
    setStatus('Recording raw audio (browser noise filters off). Press Stop when done.');
  } catch (err) {
    setStatus(err && err.name === 'NotAllowedError' ? 'Microphone access was blocked. Allow it in the browser to record.' : `Recording failed: ${err.message}`, 'err');
  }
};
const stopRec = () => {
  if (!rec) return;
  clearInterval(rec.timer);
  rec.input.disconnect(); rec.node.disconnect(); rec.mute.disconnect();
  rec.stream.getTracks().forEach((t) => t.stop());
  const data = new Float32Array(rec.count()); let o = 0; for (const p of rec.parts) { data.set(p, o); o += p.length; }
  rec = null;
  $('recBtn').classList.remove('recording'); $('recLabel').textContent = 'Record';
  if (data.length < SR * 0.5) { setStatus('The recording was too short.', 'err'); return; }
  const d = new Date();
  setOriginal([data], `Recording ${d.getHours()}-${String(d.getMinutes()).padStart(2, '0')}.wav`);
};

// ---------- export ----------
const baseName = () => (app.name || 'audio').replace(/\.[^.]+$/, '');
const extOf = () => (S.format === 'mp3' ? 'mp3' : 'wav');
const updateExportLine = () => {
  $('dlLabel').textContent = `Download ${S.format === 'mp3' ? 'MP3' : 'WAV'}`;
  const ch = S.channels === 'mono' ? 1 : 2;
  const fmtLabel = { wav24: 'WAV 24-bit', wav16: 'WAV 16-bit', mp3: 'MP3 320 kbps' }[S.format];
  let text = `${fmtLabel} · 48 kHz · ${ch === 1 ? 'mono' : 'stereo'} · ${num(S.target, 0)} LUFS · ${num(S.ceiling, 0)} dB peak`;
  if (app.original) {
    const secs = duration();
    const bytes = S.format === 'mp3' ? (secs * 320000) / 8 : secs * SR * ch * (S.format === 'wav16' ? 2 : 3);
    text = `${baseName()}-korkosh.${extOf()} · ${text} · about ${(bytes / 1048576).toFixed(1)} MB`;
  }
  $('fileLine').textContent = text;
  $('mTarget').textContent = num(S.target, 0);
};
const dlProgress = (frac, label) => { $('dlBar').hidden = frac === null; if (frac !== null) $('dlFill').style.width = `${Math.round(frac * 100)}%`; if (label) $('dlLabel').textContent = label; };

const exportFile = async () => {
  if (!app.source || app.exporting) return;
  app.exporting = true; $('download').disabled = true;
  try {
    dlProgress(0.1, 'Mastering…');
    let out = await renderOffline(app.source, SR, S, { loudnessGainDb: app.gainDb, limiter: true });
    if (S.channels === 'mono') out = downmix(out);
    if (app.isVideo && app.videoDur) { const n = Math.round(app.videoDur * SR); out = out.map((c) => { const r = new Float32Array(n); r.set(c.subarray(0, n)); return r; }); }
    dlProgress(0.45, 'Setting loudness…');
    const fin = await call(workers[0], { type: 'normalise', channels: out, target: S.target, ceiling: S.ceiling }, out.map((c) => c.buffer));
    let blob;
    if (S.format === 'mp3') {
      dlProgress(0.6, 'Encoding MP3…');
      mp3Worker ||= Object.assign(new Worker(new URL('./mp3worker.js', import.meta.url)), { onmessage: onWorkerMessage });
      const res = await call(mp3Worker, { channels: fin.out, sampleRate: SR, kbps: 320 }, [], (p) => dlProgress(0.6 + p * 0.38, 'Encoding MP3…'));
      blob = new Blob(res.parts, { type: 'audio/mpeg' });
    } else {
      dlProgress(0.8, 'Writing WAV…');
      blob = new Blob([encodeWav(fin.out, S.format === 'wav16' ? 16 : 24)], { type: 'audio/wav' });
    }
    dlProgress(1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${baseName()}-korkosh.${extOf()}`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 15000);
    setStatus(`Saved ${a.download} · ${(blob.size / 1048576).toFixed(1)} MB · ${num(fin.lufs)} LUFS · true peak ${num(fin.truePeak)} dBTP`, 'ok');
  } catch (err) {
    setStatus(`Export failed: ${err.message}`, 'err');
  } finally {
    app.exporting = false; $('download').disabled = !app.original; dlProgress(null); updateExportLine();
  }
};

// ---------- controls ----------
const setSeg = (id, value) => { for (const b of $(id).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === String(value))); };
const renderPresets = () => {
  $('presets').innerHTML = '';
  for (const [id, p] of Object.entries(PRESETS[S.mode])) {
    const b = document.createElement('button');
    b.textContent = p.label; b.dataset.id = id; b.setAttribute('aria-pressed', String(S.preset === id));
    $('presets').append(b);
  }
};
const buildEqBands = () => {
  $('eqBands').innerHTML = EQ_BANDS.map((b, i) => `<div class="band"><b id="eqv${i}">0</b><input type="range" id="eq${i}" min="-12" max="12" step="0.5" aria-label="${b.label} (dB)"><span>${b.label}</span><small>${b.f >= 1000 ? `${b.f / 1000}k` : b.f} Hz</small></div>`).join('');
};
const fmtDb = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;
const syncUI = () => {
  for (const b of $('modeTabs').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode));
  renderPresets();
  S.eq.forEach((v, i) => { $(`eq${i}`).value = v; $(`eqv${i}`).textContent = fmtDb(v); });
  $('lowcutOn').checked = S.lowcut; $('lowcutNote').textContent = `Removes rumble under ${S.mode === 'voice' ? 80 : 30} Hz`;
  $('compOn').checked = S.comp.on; $('compControls').classList.toggle('off', !S.comp.on);
  $('cThr').value = S.comp.threshold; $('cThrOut').textContent = `${num(S.comp.threshold, 0)} dB`;
  setSeg('cRatio', S.comp.ratio);
  $('cAtk').value = S.comp.attack; $('cAtkOut').textContent = `${S.comp.attack} ms`;
  $('cRel').value = S.comp.release; $('cRelOut').textContent = `${S.comp.release} ms`;
  $('sat').value = S.sat; $('satOut').textContent = `${S.sat}%`;
  $('width').value = S.width; $('widthOut').textContent = `${S.width}%`;
  $('noiseOn').checked = S.noise; $('strength').value = S.strength; $('strengthOut').textContent = `${S.strength}%`;
  $('strengthRow').classList.toggle('off', !S.noise);
  $('noiseWarn').hidden = !(S.noise && S.mode === 'song');
  $('humOn').checked = S.hum; setSeg('humFreq', S.humHz); $('humFreq').classList.toggle('off', !S.hum);
  setSeg('target', S.target); setSeg('ceiling', S.ceiling); setSeg('channels', S.channels); setSeg('format', S.format);
  updateExportLine();
  drawEq();
};
const markCustom = () => { S.preset = 'custom'; for (const b of $('presets').querySelectorAll('button')) b.setAttribute('aria-pressed', 'false'); };

const applyTheme = (t) => {
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  $('themeLabel').textContent = dark ? 'Light' : 'Dark';
  draw(); drawEq();
};

const bind = () => {
  document.querySelectorAll('[data-act="open"]').forEach((b) => b.addEventListener('click', () => $('fileIn').click()));
  document.querySelector('[data-act="sample"]').addEventListener('click', openSample);
  $('fileIn').addEventListener('change', (e) => { openFile(e.target.files[0]); e.target.value = ''; });
  $('play').addEventListener('click', () => (playing ? pause() : play()));
  $('stop').addEventListener('click', () => { pause(); offset = 0; const v = $('video'); if (!v.hidden) v.currentTime = 0; draw(); });
  $('loop').addEventListener('click', () => setLoop(!looping));
  $('ab').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setAB(b.dataset.ab); });
  $('match').addEventListener('change', () => applyAB());
  $('recBtn').addEventListener('click', () => (rec ? stopRec() : startRec()));
  $('download').addEventListener('click', exportFile);

  // waveform: click or drag to seek
  const wave = $('wave');
  const seekFromEvent = (e) => { const r = wave.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * duration()); };
  let dragging = false;
  wave.addEventListener('pointerdown', (e) => { if (!duration()) return; dragging = true; wave.setPointerCapture(e.pointerId); seekFromEvent(e); });
  wave.addEventListener('pointermove', (e) => { if (dragging && !playing) seekFromEvent(e); });
  wave.addEventListener('pointerup', (e) => { if (dragging && playing) seekFromEvent(e); dragging = false; });

  $('modeTabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.dataset.mode === S.mode) return;
    all.mode = b.dataset.mode; S = all[all.mode];
    syncUI(); changed({ clean: true });
    if (ab === 'after') setAB('after');
  });
  $('presets').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    Object.assign(S, presetValues(S.mode, b.dataset.id), { preset: b.dataset.id });
    syncUI(); changed();
  });
  $('eqBands').addEventListener('input', (e) => {
    const i = Number(e.target.id.replace('eq', '')); if (!Number.isInteger(i)) return;
    S.eq[i] = Number(e.target.value); $(`eqv${i}`).textContent = fmtDb(S.eq[i]);
    markCustom(); changed();
  });
  $('eqFlat').addEventListener('click', () => { S.eq = [0, 0, 0, 0, 0]; markCustom(); syncUI(); changed(); });
  $('lowcutOn').addEventListener('change', (e) => { S.lowcut = e.target.checked; drawEq(); changed(); });
  $('compOn').addEventListener('change', (e) => { S.comp.on = e.target.checked; $('compControls').classList.toggle('off', !S.comp.on); markCustom(); changed(); });
  const slider = (id, outId, setter, fmtOut) => $(id).addEventListener('input', (e) => { const v = Number(e.target.value); setter(v); $(outId).textContent = fmtOut(v); markCustom(); changed(); });
  slider('cThr', 'cThrOut', (v) => { S.comp.threshold = v; }, (v) => `${num(v, 0)} dB`);
  slider('cAtk', 'cAtkOut', (v) => { S.comp.attack = v; }, (v) => `${v} ms`);
  slider('cRel', 'cRelOut', (v) => { S.comp.release = v; }, (v) => `${v} ms`);
  slider('sat', 'satOut', (v) => { S.sat = v; }, (v) => `${v}%`);
  slider('width', 'widthOut', (v) => { S.width = v; }, (v) => `${v}%`);
  $('cRatio').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.comp.ratio = Number(b.dataset.v); setSeg('cRatio', S.comp.ratio); markCustom(); changed(); });

  $('noiseOn').addEventListener('change', (e) => { S.noise = e.target.checked; syncUI(); changed({ clean: true }); });
  $('strength').addEventListener('input', (e) => { $('strengthOut').textContent = `${e.target.value}%`; });
  $('strength').addEventListener('change', (e) => { S.strength = Number(e.target.value); changed({ clean: true }); });
  $('humOn').addEventListener('change', (e) => { S.hum = e.target.checked; syncUI(); changed({ clean: true }); });
  $('humFreq').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.humHz = Number(b.dataset.v); setSeg('humFreq', S.humHz); changed({ clean: true }); });

  const seg = (id, key, parse, opts) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S[key] = parse(b.dataset.v); setSeg(id, S[key]); changed(opts); });
  seg('target', 'target', Number);
  seg('ceiling', 'ceiling', Number);
  seg('channels', 'channels', String, { analysis: false });
  seg('format', 'format', String, { analysis: false });

  $('resetBtn').addEventListener('click', () => { all[S.mode] = modeDefaults(S.mode); S = all[S.mode]; syncUI(); changed({ clean: true }); setStatus('This mode is back to its defaults.'); });
  $('themeBtn').addEventListener('click', () => { const next = $('themeLabel').textContent === 'Dark' ? 'dark' : 'light'; store.set(THEME_KEY, next); applyTheme(next); });

  document.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) && !['checkbox', 'range'].includes(e.target.type)) return;
    if (!app.original) return;
    if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
    if (e.code === 'KeyB') setAB(ab === 'after' ? 'before' : 'after');
    if (e.code === 'KeyL') setLoop(!looping);
  });

  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { dragDepth++; $('drop').hidden = false; } });
  window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('drop').hidden = true; });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => { e.preventDefault(); dragDepth = 0; $('drop').hidden = true; openFile(e.dataTransfer.files[0]); });

  new ResizeObserver(() => { peaks.key = ''; draw(); drawEq(); }).observe(document.body);
};

const init = () => {
  if (location.protocol === 'file:') { setStatus('Open Korkosh through a web server: run “node serve.mjs” in the korkosh folder.', 'err'); return; }
  startWorkers();
  buildEqBands();
  syncUI();
  bind();
  applyTheme(store.get(THEME_KEY));
  workers.forEach((w) => call(w, { type: 'warmup' }).catch((err) => setStatus(`Noise removal could not start: ${err.message}`, 'err')));
  fetch(new URL('../sample/korkosh-sample.mp3', import.meta.url), { method: 'HEAD' })
    .then((r) => { if (!r.ok) document.querySelector('[data-act="sample"]').hidden = true; })
    .catch(() => { document.querySelector('[data-act="sample"]').hidden = true; });
};

init();
