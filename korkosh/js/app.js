// Korkosh app: file / mic in → worker pool (hum, low cut, RNNoise) → loudness + true-peak → WAV out.

import { SR, downmix, encodeWav } from './dsp.js';

const $ = (id) => document.getElementById(id);
const CHUNK = 20 * SR;   // samples per job
const PREROLL = SR;      // 1 s of run-in so filters and RNNoise are settled at each chunk start
const MAX_REC_S = 15 * 60;

// ---------- storage (never fatal) ----------
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  del: (k) => { try { localStorage.removeItem(k); } catch { /* private mode */ } },
};
const SETTINGS_KEY = 'korkosh.settings.v1';
const THEME_KEY = 'korkosh.theme';
const DEFAULTS = { noise: true, strength: 85, hum: true, humHz: 50, lowcut: true, target: -14, ceiling: -1, bits: 24, channels: 'mono' };
const loadSettings = () => { try { return { ...DEFAULTS, ...JSON.parse(store.get(SETTINGS_KEY) || '{}') }; } catch { return { ...DEFAULTS }; } };
let settings = loadSettings();
const saveSettings = () => store.set(SETTINGS_KEY, JSON.stringify(settings));

// ---------- state ----------
const app = {
  name: '', isVideo: false, videoDur: 0,
  original: null,      // Float32Array[] at 48 kHz, as decoded
  compare: null,       // what the player plays as "Original" (downmixed when Mono)
  stage1: null, stage1Key: '', // cleaned, before loudness
  result: null, stats: null,
  version: 0, busy: false,
};

// ---------- worker pool ----------
const POOL = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
let workers = [];
let msgId = 0;
const pending = new Map();
const startWorkers = () => {
  workers = Array.from({ length: POOL }, () => {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => {
      const p = pending.get(data.id);
      if (!p) return;
      pending.delete(data.id);
      if (data.error) p.reject(new Error(data.error)); else p.resolve(data);
    };
    w.onerror = (e) => { for (const [, p] of pending) p.reject(new Error(e.message || 'Worker failed to start')); pending.clear(); };
    return w;
  });
};
const call = (w, msg, transfer = []) => new Promise((resolve, reject) => {
  const id = ++msgId;
  pending.set(id, { resolve, reject });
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
const db = (v, d = 1) => (Number.isFinite(v) ? (v < 0 ? '−' : '') + Math.abs(v).toFixed(d) : '—');
const setStatus = (text, kind = '') => { const el = $('status'); el.textContent = text; el.className = 'status' + (kind ? ' ' + kind : ''); };
const showBusy = (frac, text = 'Cleaning…') => { $('busy').hidden = frac === null; if (frac !== null) { $('busyBar').style.width = `${Math.round(frac * 100)}%`; $('busyText').textContent = `${text} ${Math.round(frac * 100)}%`; } };
const chosenChannels = () => (settings.channels === 'mono' || !app.original ? 1 : app.original.length);

// ---------- processing ----------
const stage1KeyOf = () => JSON.stringify([settings.noise, settings.strength, settings.hum && settings.humHz, settings.lowcut, settings.channels]);

const processAudio = async () => {
  if (!app.original) return;
  const v = ++app.version;
  app.busy = true;
  setControls();
  try {
    const src = settings.channels === 'mono' ? downmix(app.original) : app.original;
    app.compare = src;
    const key = stage1KeyOf();
    if (app.stage1Key !== key) {
      const len = src[0].length;
      const jobs = [];
      src.forEach((ch) => {
        for (let start = 0; start < len; start += CHUNK) {
          const s0 = Math.max(0, start - PREROLL);
          const samples = ch.slice(s0, Math.min(len, start + CHUNK));
          jobs.push({
            msg: { type: 'chunk', samples, preroll: start - s0, hum: settings.hum ? settings.humHz : 0, lowcut: settings.lowcut, noise: settings.noise, strength: settings.strength / 100 },
            transfer: [samples.buffer],
          });
        }
      });
      let done = 0;
      showBusy(0);
      const outs = await runPool(jobs, () => { done++; if (v === app.version) showBusy((done / jobs.length) * 0.85); });
      if (v !== app.version) return;
      const perCh = Math.ceil(len / CHUNK);
      app.stage1 = src.map((_, c) => {
        const joined = new Float32Array(len);
        for (let k = 0; k < perCh; k++) joined.set(outs[c * perCh + k].out, k * CHUNK);
        return joined;
      });
      app.stage1Key = key;
    }
    showBusy(0.9, 'Setting loudness…');
    const copy = app.stage1.map((c) => c.slice());
    const fin = await call(workers[0], { type: 'finish', original: src, channels: copy, target: settings.target, ceiling: settings.ceiling }, copy.map((c) => c.buffer));
    if (v !== app.version) return;
    app.result = fin.out;
    app.stats = { lufsIn: fin.lufsIn, lufsOut: fin.lufsOut, truePeak: fin.truePeak };
    buildBuffers();
    showBusy(null);
    const dur = app.result[0].length / SR;
    setStatus(`Ready · ${fmt(dur)} · 48 kHz · ${chosenChannels() === 1 ? 'mono' : 'stereo'} · Loudness ${db(fin.lufsIn)} → ${db(fin.lufsOut)} LUFS · true peak ${db(fin.truePeak)} dBTP`, 'ok');
    $('mLufs').textContent = db(fin.lufsOut);
    $('mPeak').textContent = db(fin.truePeak);
    $('screenLabel').textContent = `Cleaned · ${app.name}`;
  } catch (err) {
    if (v === app.version) { showBusy(null); setStatus(`Cleaning failed: ${err.message}`, 'err'); }
  } finally {
    if (v === app.version) { app.busy = false; setControls(); drawWave(); updateFileLine(); }
  }
};

let debounce = 0;
const scheduleProcess = () => { saveSettings(); updateFileLine(); clearTimeout(debounce); debounce = setTimeout(processAudio, 350); };

// ---------- loading ----------
const decode = async (arrayBuffer) => {
  const ctx = new OfflineAudioContext(1, 1, SR);
  const buf = await ctx.decodeAudioData(arrayBuffer);
  return Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c).slice());
};

const setOriginal = (channels, name, videoFile = null) => {
  pause(); offset = 0;
  app.original = channels;
  app.name = name;
  app.stage1 = null; app.stage1Key = ''; app.result = null; app.stats = null;
  app.isVideo = Boolean(videoFile);
  const video = $('video');
  if (videoFile) {
    video.src = URL.createObjectURL(videoFile);
    video.hidden = false;
    video.onloadedmetadata = () => { app.videoDur = video.duration; };
  } else {
    video.removeAttribute('src'); video.hidden = true; app.videoDur = 0;
  }
  $('empty').hidden = true;
  $('tDur').textContent = fmt(channels[0].length / SR);
  $('screenLabel').textContent = `Original · ${name}`;
  drawWave();
  processAudio();
};

const openFile = async (file) => {
  if (!file) return;
  setStatus(`Opening ${file.name}…`);
  try {
    const channels = await decode(await file.arrayBuffer());
    const isVideo = /^video\//.test(file.type) || /\.(mp4|mov|m4v)$/i.test(file.name);
    setOriginal(channels, file.name, isVideo ? file : null);
  } catch {
    setStatus(`“${file.name}” could not be opened. Try a WAV, MP3, M4A or MP4 file.`, 'err');
  }
};

const openSample = async () => {
  setStatus('Loading the sample…');
  try {
    const res = await fetch(new URL('../sample/korkosh-sample.mp3', import.meta.url));
    setOriginal(await decode(await res.arrayBuffer()), 'korkosh-sample.mp3');
  } catch (err) {
    setStatus(`The sample could not be loaded: ${err.message}`, 'err');
  }
};

// ---------- player ----------
let ctx = null, gBefore, gAfter, analyser, bufBefore = null, bufAfter = null;
let srcB = null, srcA = null, startAt = 0, offset = 0, playing = false, raf = 0, bypass = false;

const ensureCtx = () => {
  if (ctx) return ctx;
  ctx = new AudioContext({ sampleRate: SR });
  gBefore = ctx.createGain(); gAfter = ctx.createGain();
  analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
  gBefore.connect(analyser); gAfter.connect(analyser); analyser.connect(ctx.destination);
  return ctx;
};
const toBuffer = (channels) => { const b = ctx.createBuffer(channels.length, channels[0].length, SR); channels.forEach((c, i) => b.copyToChannel(c, i)); return b; };
const buildBuffers = () => { ensureCtx(); bufBefore = toBuffer(app.compare); bufAfter = toBuffer(app.result); if (playing) { const t = now(); pause(); offset = t; play(); } };
const now = () => (playing ? Math.min(ctx.currentTime - startAt, duration()) : offset);
const duration = () => (app.result ? app.result[0].length / SR : app.original ? app.original[0].length / SR : 0);
const matchGain = () => ($('match').checked && app.stats && Number.isFinite(app.stats.lufsIn) ? 10 ** ((app.stats.lufsOut - app.stats.lufsIn) / 20) : 1);
const applyGains = () => {
  if (!ctx) return;
  const t = ctx.currentTime;
  gAfter.gain.setTargetAtTime(bypass ? 0 : 1, t, 0.012);
  gBefore.gain.setTargetAtTime(bypass ? matchGain() : 0, t, 0.012);
};
const stopSources = () => { for (const s of [srcA, srcB]) { if (s) { s.onended = null; try { s.stop(); } catch { /* already stopped */ } } } srcA = srcB = null; };

const play = async () => {
  if (!app.result) return;
  ensureCtx();
  await ctx.resume();
  stopSources();
  if (offset >= duration() - 0.05) offset = 0;
  srcB = ctx.createBufferSource(); srcB.buffer = bufBefore; srcB.connect(gBefore);
  srcA = ctx.createBufferSource(); srcA.buffer = bufAfter; srcA.connect(gAfter);
  srcA.onended = () => { if (playing && now() >= duration() - 0.05) { pause(); offset = 0; tick(); } };
  applyGains();
  const when = ctx.currentTime + 0.03;
  srcB.start(when, offset); srcA.start(when, offset);
  startAt = when - offset;
  playing = true;
  const video = $('video');
  if (app.isVideo && video.src) { video.currentTime = offset; video.play().catch(() => {}); }
  setPlayIcon();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
};
const pause = () => {
  if (playing) offset = now();
  playing = false;
  stopSources();
  const video = $('video'); if (!video.hidden) video.pause();
  setPlayIcon();
};
const seek = (t) => { const wasPlaying = playing; pause(); offset = Math.max(0, Math.min(duration(), t)); const video = $('video'); if (!video.hidden) video.currentTime = offset; if (wasPlaying) play(); else tick(); };
const setPlayIcon = () => { $('playIcon').innerHTML = playing ? '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>' : '<path d="M7 4.5v15l13-7.5z"/>'; $('play').setAttribute('aria-label', playing ? 'Pause (Space)' : 'Play (Space)'); };
const setBypass = (on) => { bypass = on; $('bypass').setAttribute('aria-pressed', String(on)); applyGains(); drawWave(); $('screenLabel').textContent = `${on ? 'Original' : 'Cleaned'} · ${app.name}`; };

// ---------- drawing ----------
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let peaksCache = { key: '', before: null, after: null };
const columnPeaks = (channels, cols) => {
  const n = channels[0].length;
  const out = new Float32Array(cols);
  const step = n / cols;
  for (let c = 0; c < cols; c++) {
    const a = Math.floor(c * step), b = Math.min(n, Math.floor((c + 1) * step));
    let m = 0;
    for (const ch of channels) for (let i = a; i < b; i += 2) { const v = Math.abs(ch[i]); if (v > m) m = v; }
    out[c] = m;
  }
  return out;
};

const drawWave = () => {
  const cv = $('wave');
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d');
  g.clearRect(0, 0, w, h);
  const before = app.compare || app.original;
  if (!before) return;
  const key = `${w}|${app.version}|${Boolean(app.result)}|${before.length}`;
  if (peaksCache.key !== key) {
    // Both drawn on one scale: the original as recorded, the cleaned one after loudness.
    peaksCache = { key, before: columnPeaks(before, w), after: app.result ? columnPeaks(app.result, w) : null };
  }
  const mid = h / 2;
  const scale = (v) => Math.min(1, v) * (h / 2 - 6 * dpr);
  const drawFill = (peaks, color) => { g.fillStyle = color; g.beginPath(); for (let x = 0; x < w; x++) { const y = scale(peaks[x]); g.rect(x, mid - y, 1, Math.max(1, 2 * y)); } g.fill(); };
  drawFill(peaksCache.before, bypass || !peaksCache.after ? css('--screen-text') : css('--wave-before'));
  if (peaksCache.after && !bypass) drawFill(peaksCache.after, css('--wave-after'));
  // time ticks
  g.fillStyle = css('--screen-text'); g.font = `${10 * dpr}px "IBM Plex Mono", monospace`;
  const total = duration(); const every = total > 600 ? 60 : total > 120 ? 15 : total > 30 ? 5 : 1;
  for (let t = every; t < total; t += every) { const x = (t / total) * w; g.fillRect(x, h - 6 * dpr, 1, 6 * dpr); if ((t / every) % 2 === 0 || total <= 30) g.fillText(fmt(t).replace(/\.\d$/, ''), x + 3 * dpr, h - 4 * dpr); }
  // playhead
  const px = total ? (now() / total) * w : 0;
  g.fillStyle = '#ffffff'; g.fillRect(Math.round(px), 0, Math.max(1, dpr), h);
};

const levelHistory = { peak: -90, hold: -90, holdT: 0 };
const drawLevel = (peakDb, rmsDb) => {
  const cv = $('level');
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d');
  g.clearRect(0, 0, w, h);
  const x = (d) => ((Math.max(-48, Math.min(0, d)) + 48) / 48) * (w - 16 * dpr) + 8 * dpr;
  // scale
  g.fillStyle = css('--screen-text'); g.font = `${9 * dpr}px "IBM Plex Mono", monospace`;
  for (const d of [-48, -36, -24, -18, -12, -6, 0]) { g.fillRect(x(d), h - 18 * dpr, 1, 4 * dpr); g.fillText(String(d), x(d) - 6 * dpr, h - 4 * dpr); }
  // bars
  const bar = (y, val, color) => { g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x(-48), y, x(0) - x(-48), 14 * dpr); g.fillStyle = color; g.fillRect(x(-48), y, Math.max(0, x(val) - x(-48)), 14 * dpr); };
  bar(14 * dpr, rmsDb, css('--wave-after'));
  bar(36 * dpr, peakDb, peakDb > -1 ? css('--signal') : css('--wave-after'));
  // peak hold
  if (peakDb > levelHistory.hold || performance.now() - levelHistory.holdT > 1500) { levelHistory.hold = peakDb; levelHistory.holdT = performance.now(); }
  g.fillStyle = '#ffffff'; g.fillRect(x(levelHistory.hold), 34 * dpr, 2 * dpr, 18 * dpr);
  g.fillStyle = css('--screen-text'); g.fillText('RMS', 8 * dpr, 11 * dpr); g.fillText('PEAK', 8 * dpr, 33 * dpr);
};

const timeBuf = new Float32Array(2048);
const tick = () => {
  $('tNow').textContent = fmt(now());
  drawWave();
  if (playing && analyser) {
    analyser.getFloatTimeDomainData(timeBuf);
    let p = 0, s = 0;
    for (const v of timeBuf) { const a = Math.abs(v); if (a > p) p = a; s += v * v; }
    drawLevel(20 * Math.log10(p || 1e-9), 10 * Math.log10(s / timeBuf.length || 1e-12));
    raf = requestAnimationFrame(tick);
  } else {
    drawLevel(-90, -90);
  }
};

// ---------- recording ----------
let rec = null;
const startRec = async () => {
  if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) { setStatus('Recording needs the page to be opened over https or localhost.', 'err'); return; }
  try {
    ensureCtx(); await ctx.resume(); pause();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    const code = 'class R extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor("korkosh-rec",R)';
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    const node = new AudioWorkletNode(ctx, 'korkosh-rec');
    const mute = ctx.createGain(); mute.gain.value = 0;
    const input = ctx.createMediaStreamSource(stream);
    input.connect(node); node.connect(mute); mute.connect(ctx.destination);
    const parts = [];
    let count = 0;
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
  const data = new Float32Array(rec.count());
  let o = 0; for (const p of rec.parts) { data.set(p, o); o += p.length; }
  rec = null;
  $('recBtn').classList.remove('recording'); $('recLabel').textContent = 'Record';
  if (data.length < SR * 0.5) { setStatus('The recording was too short.', 'err'); return; }
  const d = new Date();
  setOriginal([data], `Recording ${d.getHours()}-${String(d.getMinutes()).padStart(2, '0')}.wav`);
};

// ---------- export ----------
const baseName = () => (app.name || 'voice').replace(/\.[^.]+$/, '');
const updateFileLine = () => {
  const ch = chosenChannels();
  let text = `WAV · 48 kHz · ${settings.bits}-bit · ${ch === 1 ? 'mono' : 'stereo'}`;
  if (app.original) {
    const bytes = 44 + app.original[0].length * ch * (settings.bits / 8);
    text += ` · ${baseName()}-korkosh.wav · about ${(bytes / 1048576).toFixed(1)} MB`;
  }
  $('fileLine').textContent = text;
};
const download = () => {
  if (!app.result) return;
  let out = app.result;
  if (app.isVideo && app.videoDur) {
    // Match the video's length exactly, so the file drops straight into an editor.
    const n = Math.round(app.videoDur * SR);
    out = out.map((c) => { const r = new Float32Array(n); r.set(c.subarray(0, n)); return r; });
  }
  const blob = new Blob([encodeWav(out, settings.bits)], { type: 'audio/wav' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${baseName()}-korkosh.wav`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  setStatus(`Saved ${a.download} · ${(blob.size / 1048576).toFixed(1)} MB`, 'ok');
};

// ---------- controls ----------
const setControls = () => {
  const ready = Boolean(app.result) && !app.busy;
  $('play').disabled = !app.result;
  $('stop').disabled = !app.result;
  $('bypass').disabled = !app.result;
  $('download').disabled = !ready;
};
const setSeg = (id, value) => { for (const b of $(id).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === String(value))); };
const applySettingsToUI = () => {
  $('noiseOn').checked = settings.noise; $('humOn').checked = settings.hum; $('lowcutOn').checked = settings.lowcut;
  $('strength').value = settings.strength; $('strengthOut').textContent = `${settings.strength}%`;
  setSeg('humFreq', settings.humHz); setSeg('target', settings.target); setSeg('ceiling', settings.ceiling); setSeg('bits', settings.bits); setSeg('channels', settings.channels);
  for (const [box, row] of [['noiseOn', 'noiseOn'], ['humOn', 'humOn'], ['lowcutOn', 'lowcutOn']]) $(box).closest('.row').classList.toggle('off', !$(row).checked);
  updateFileLine();
};

const bindSeg = (id, key, { parse = (v) => v, reprocess = true } = {}) => {
  $(id).addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    settings[key] = parse(b.dataset.v);
    setSeg(id, settings[key]);
    if (reprocess) scheduleProcess(); else { saveSettings(); updateFileLine(); }
  });
};

const applyTheme = (t) => {
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  $('themeLabel').textContent = dark ? 'Light' : 'Dark';
  peaksCache.key = ''; drawWave(); drawLevel(-90, -90);
};

const init = () => {
  if (location.protocol === 'file:') {
    setStatus('Open Korkosh through a web server, not as a file: run “node serve.mjs” in the korkosh folder.', 'err');
    return;
  }
  startWorkers();
  applySettingsToUI();
  applyTheme(store.get(THEME_KEY));
  setControls();
  workers.forEach((w) => call(w, { type: 'warmup' }).catch((err) => setStatus(`Noise removal could not start: ${err.message}`, 'err')));
  // Hide "Try the sample" on a copy published without the sample file.
  fetch(new URL('../sample/korkosh-sample.mp3', import.meta.url), { method: 'HEAD' })
    .then((r) => { if (!r.ok) document.querySelector('[data-act="sample"]').hidden = true; })
    .catch(() => { document.querySelector('[data-act="sample"]').hidden = true; });

  document.querySelectorAll('[data-act="open"]').forEach((b) => b.addEventListener('click', () => $('fileIn').click()));
  document.querySelector('[data-act="sample"]').addEventListener('click', openSample);
  $('fileIn').addEventListener('change', (e) => { openFile(e.target.files[0]); e.target.value = ''; });
  $('play').addEventListener('click', () => (playing ? pause() : play()));
  $('stop').addEventListener('click', () => { pause(); offset = 0; const video = $('video'); if (!video.hidden) video.currentTime = 0; tick(); });
  $('bypass').addEventListener('click', () => setBypass(!bypass));
  $('match').addEventListener('change', applyGains);
  $('recBtn').addEventListener('click', () => (rec ? stopRec() : startRec()));
  $('download').addEventListener('click', download);
  $('wave').addEventListener('click', (e) => { if (!duration()) return; const r = e.currentTarget.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * duration()); });

  for (const [id, key] of [['noiseOn', 'noise'], ['humOn', 'hum'], ['lowcutOn', 'lowcut']]) {
    $(id).addEventListener('change', (e) => { settings[key] = e.target.checked; e.target.closest('.row').classList.toggle('off', !e.target.checked); scheduleProcess(); });
  }
  $('strength').addEventListener('input', (e) => { $('strengthOut').textContent = `${e.target.value}%`; });
  $('strength').addEventListener('change', (e) => { settings.strength = Number(e.target.value); scheduleProcess(); });
  bindSeg('humFreq', 'humHz', { parse: Number });
  bindSeg('target', 'target', { parse: Number });
  bindSeg('ceiling', 'ceiling', { parse: Number });
  bindSeg('bits', 'bits', { parse: Number, reprocess: false });
  bindSeg('channels', 'channels');
  $('resetBtn').addEventListener('click', () => { settings = { ...DEFAULTS }; store.del(SETTINGS_KEY); applySettingsToUI(); scheduleProcess(); setStatus('Settings reset to the defaults.'); });
  $('themeBtn').addEventListener('click', () => {
    const dark = $('themeLabel').textContent === 'Dark';
    const next = dark ? 'dark' : 'light';
    store.set(THEME_KEY, next); applyTheme(next);
  });

  document.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) && e.target.type !== 'checkbox') return;
    if (e.code === 'Space' && app.result) { e.preventDefault(); playing ? pause() : play(); }
    if (e.code === 'KeyB' && app.result) setBypass(!bypass);
  });

  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { dragDepth++; $('drop').hidden = false; } });
  window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('drop').hidden = true; });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => { e.preventDefault(); dragDepth = 0; $('drop').hidden = true; openFile(e.dataTransfer.files[0]); });

  new ResizeObserver(() => { peaksCache.key = ''; drawWave(); drawLevel(-90, -90); }).observe($('screen'));
};

init();
