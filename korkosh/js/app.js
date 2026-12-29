// Korkosh: plays the moment a file opens, masters live (every change is heard at once),
// and exports exactly what you hear, normalised to the loudness target.

import { SR, downmix, encodeWav } from './dsp.js';
import { Chain, EQ_BANDS, PRESETS, ROOMS, renderOffline } from './engine.js';
import { defaultEdits, fadeGain, toFileTime } from './edit.js';
import { autoSettings, SPEC_POINTS, specFreq } from './analyse.js';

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
const MINE_KEY = 'korkosh.mine';
const clone = (o) => JSON.parse(JSON.stringify(o));

const presetValues = (mode, id) => { const p = PRESETS[mode][id]; return { eq: [...p.eq], eqF: EQ_BANDS.map((b) => b.f), comp: { ...p.comp }, sat: p.sat, width: p.width, target: p.target, deess: p.deess || 0, smooth: p.smooth || 0, multi: p.multi || 0 }; };
const modeDefaults = (mode) => {
  const preset = mode === 'song' ? 'balanced' : 'pro';
  return {
    mode, preset, ...presetValues(mode, preset),
    lowcut: true, noise: mode === 'voice', strength: 85, hum: mode === 'voice', humHz: 50,
    clicks: false, space: 0, room: mode === 'voice' ? 'booth' : 'room', monoBass: false,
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
  raw: null,           // the opened file, Float32Array[] at 48 kHz
  original: null,      // raw after timeline edits (cuts, pauses, speed, pitch)
  kept: [], speed: 1, editVersion: 0, markA: null, markB: null,
  source: null,        // what feeds the chain: original, or cleaned when noise/hum removal is on
  cleanKey: '', cleanVersion: 0,
  lufsOrig: NaN, gainDb: 0, analysisVersion: 0,
  inspect: null, inspectVersion: 0, // what the analysis found (voice or music, noise, hum, spectrum)
  exporting: false,
};

// Timeline edits and fades belong to the open file, not to a preset.
let E = defaultEdits();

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
    w.onerror = (e) => { w.failed = e.message || 'the audio worker could not load; reload the page'; for (const [, p] of pending) p.reject(new Error(w.failed)); pending.clear(); };
    return w;
  });
};
let mp3Worker = null;
const call = (w, msg, transfer = [], progress) => new Promise((resolve, reject) => {
  if (w.failed) { reject(new Error(w.failed)); return; } // a dead worker never answers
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
let ctx = null, chain, gFade, gProc, gOrig, master, anL, anR, kL, kR, anSpec;
let bufOrig = null, bufSrc = null, srcOrig = null, srcProc = null;
let startAt = 0, offset = 0, playing = false, looping = false, ab = 'after', raf = 0;

const ensureCtx = () => {
  if (ctx) return ctx;
  try { ctx = new AudioContext({ sampleRate: SR, latencyHint: 'interactive' }); } catch { ctx = new AudioContext(); }
  chain = new Chain(ctx);
  gProc = ctx.createGain(); gOrig = ctx.createGain(); master = ctx.createGain();
  gFade = ctx.createGain();
  chain.connect(gFade); gFade.connect(gProc); gProc.connect(master); gOrig.connect(master); master.connect(ctx.destination);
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
  chain.apply(S, { loudnessGainDb: app.gainDb, inputLufs: app.lufsOrig, ramp: false });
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

const marks = () => (app.markA !== null && app.markB !== null && app.markB - app.markA > 0.05 ? [app.markA, app.markB] : null);
const loopRange = () => marks() || [0, duration()]; // Loop repeats the marked part, or everything
// Fades follow the playhead on the audio clock. A loop plays without them.
const scheduleFades = (when, from) => {
  const g = gFade.gain, d = duration();
  g.cancelScheduledValues(0);
  if (looping || (!E.fadeIn && !E.fadeOut)) { g.setValueAtTime(1, ctx.currentTime); return; }
  const curve = (a, b) => {
    if (b - a < 0.02) return;
    g.setValueCurveAtTime(Float32Array.from({ length: 64 }, (_, i) => fadeGain(a + ((b - a) * i) / 63, d, E.fadeIn, E.fadeOut)), when + a - from, b - a);
  };
  g.setValueAtTime(fadeGain(from, d, E.fadeIn, E.fadeOut), ctx.currentTime);
  const outAt = Math.max(0, d - E.fadeOut), inEnd = Math.min(E.fadeIn, outAt);
  curve(from, inEnd); curve(Math.max(from, outAt), d - 0.001);
};

const now = () => {
  if (!playing) return offset;
  const t = ctx.currentTime - startAt;
  if (!looping) return Math.max(0, Math.min(t, duration()));
  const [a, b] = loopRange();
  return t < b ? Math.max(0, t) : a + ((t - a) % (b - a));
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
  const [loopA, loopB] = loopRange();
  if (looping && (offset < loopA || offset >= loopB)) offset = loopA;
  srcOrig = ctx.createBufferSource(); srcOrig.buffer = bufOrig; srcOrig.connect(gOrig);
  srcProc = ctx.createBufferSource(); srcProc.buffer = bufSrc; srcProc.connect(chain.input);
  for (const s of [srcOrig, srcProc]) { s.loop = looping; s.loopStart = loopA; s.loopEnd = loopB; }
  srcProc.onended = () => { if (playing && !looping) { pause(); offset = 0; draw(); } };
  const when = ctx.currentTime + 0.02;
  srcOrig.start(when, offset); srcProc.start(when, offset);
  scheduleFades(when, offset);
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
const setPlayIcon = () => { $('playIcon').innerHTML = playing ? '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>' : '<path d="M7 4.5v15l13-7.5z"/>'; $('qbPlayIcon').innerHTML = $('playIcon').innerHTML; $('play').setAttribute('aria-label', playing ? 'Pause (Space)' : 'Play (Space)'); };
const setAB = (v) => { ab = v; $('qbABLabel').textContent = v === 'after' ? 'আগে / পরে' : 'আসলটা শুনছেন'; for (const b of $('ab').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.ab === v)); applyAB(); $('screenLabel').textContent = app.name ? `${v === 'after' ? (S.mode === 'song' ? 'Mastered' : 'Cleaned') : 'Original'} · ${app.name}` : 'No file'; draw(); };
const setLoop = (on) => { looping = on; $('loop').setAttribute('aria-pressed', String(on)); if (playing) restartAt(now()); };

// Settings changed: hear it at once; loudness catches up in the background.
let applyQueued = false;
const liveApply = () => {
  if (applyQueued) return;
  applyQueued = true;
  requestAnimationFrame(() => { applyQueued = false; if (chain) chain.apply(S, { loudnessGainDb: app.gainDb, inputLufs: app.lufsOrig }); applyAB(); drawEq(); drawComp(); renderChain(); });
};
const changed = ({ analysis = true, clean = false } = {}) => {
  save(); liveApply(); updateExportLine(); remember();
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
    const rendered = await renderOffline(excerpt(app.source), SR, S, { loudnessGainDb: 0, inputLufs: app.lufsOrig, limiter: false });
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
const cleanKeyOf = () => JSON.stringify([S.noise && S.strength, S.hum && S.humHz, S.clicks]);
const scheduleClean = () => { clearTimeout(cleanTimer); cleanTimer = setTimeout(runClean, 350); };
const runClean = async () => {
  if (!app.original) return;
  const key = cleanKeyOf();
  if (key === app.cleanKey) return;
  const v = ++app.cleanVersion;
  if (!S.noise && !S.hum && !S.clicks) {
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
      jobs.push({ msg: { type: 'chunk', samples, preroll: start - s0, clicks: S.clicks, hum: S.hum ? S.humHz : 0, lowcut: false, noise: S.noise, strength: S.strength / 100 }, transfer: [samples.buffer] });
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
  app.raw = channels; app.name = name; E = defaultEdits(); app.editVersion++;
  useTimeline(channels, [[0, channels[0].length]], 1);
  $('quickbar').hidden = false; document.body.classList.add('has-audio');
  app.lufsOrig = NaN; app.gainDb = 0;
  app.isVideo = Boolean(videoFile);
  const video = $('video');
  if (videoFile) { video.src = URL.createObjectURL(videoFile); video.hidden = false; video.onloadedmetadata = () => { app.videoDur = video.duration; }; }
  else { video.removeAttribute('src'); video.hidden = true; app.videoDur = 0; }
  $('empty').hidden = true;
  $('tDur').textContent = fmt(duration());
  $('finalReport').hidden = true;
  for (const id of ['play', 'stop', 'loop']) $(id).disabled = false;
  for (const b of $('ab').querySelectorAll('button')) b.disabled = false;
  $('download').disabled = false;
  setAB('after');
  syncEdit(); restartHistory();
  buildBuffers();
  updateExportLine();
  draw();
  const ch = channels.length === 1 ? 'mono' : 'stereo';
  setStatus(`Ready to play · ${fmt(duration())} · ${ch} · ${name}`, 'ok');
  // Measure the original (for fair A/B) and start cleaning / loudness matching in the background.
  const v = app.editVersion;
  call(workers[0], { type: 'lufs', channels }).then(({ lufs }) => { if (v !== app.editVersion) return; app.lufsOrig = lufs; liveApply(); applyAB(); setStatus(`Ready · ${fmt(duration())} · ${ch} · original ${num(lufs)} LUFS → target ${num(S.target, 0)} LUFS`, 'ok'); }).catch(() => {});
  scheduleClean();
  scheduleAnalysis();
  inspectAudio(channels);
};

// Swaps in a new timeline (a new file, or the same file cut, stretched…) and drops work meant for the old one.
const useTimeline = (channels, kept, speed) => {
  app.original = channels; app.source = channels; app.kept = kept; app.speed = speed;
  app.markA = app.markB = null;
  app.cleanVersion++; app.analysisVersion++; setWork('clean'); setWork('an');
  app.cleanKey = S.noise || S.hum || S.clicks ? '' : cleanKeyOf();
  peaks.key = '';
};

// ---------- timeline edits ----------
const isEdited = () => Boolean(E.cuts.length || E.pause || E.speed !== 1 || E.pitch);
let editTimer = 0;
const scheduleEdit = () => { syncEdit(); remember(); clearTimeout(editTimer); editTimer = setTimeout(runEdit, 250); };
const runEdit = async () => {
  if (!app.raw) return;
  const v = ++app.editVersion, e = clone(E);
  setWork('edit', 'Editing…');
  try {
    const res = isEdited() ? await call(workers[workers.length - 1], { type: 'edit', channels: app.raw, edits: e }) : { channels: app.raw, kept: [[0, app.raw[0].length]] };
    if (v !== app.editVersion) return;
    const at = now(), was = playing;
    pause();
    useTimeline(res.channels, res.kept, e.speed);
    offset = at < duration() ? at : 0;
    buildBuffers();
    $('tDur').textContent = fmt(duration());
    if (was) play();
    syncEdit(); updateExportLine(); draw();
    const saved = app.raw[0].length / SR - duration();
    setStatus(`Edited · now ${fmt(duration())}${Math.abs(saved) > 0.05 ? ` (${saved > 0 ? `${saved.toFixed(1)} s shorter` : `${(-saved).toFixed(1)} s longer`})` : ''} · the opened file is untouched`, 'ok');
    call(workers[0], { type: 'lufs', channels: res.channels }).then(({ lufs }) => { if (v !== app.editVersion) return; app.lufsOrig = lufs; liveApply(); }).catch(() => {});
    scheduleClean(); scheduleAnalysis();
  } catch (err) {
    if (v === app.editVersion) setStatus(`This edit did not work: ${err.message}`, 'err');
  } finally {
    if (v === app.editVersion) setWork('edit');
  }
};
const setMark = (which) => {
  const t = now();
  if (which === 'A') { app.markA = t; if (app.markB !== null && app.markB <= t) app.markB = null; }
  else { app.markB = t; if (app.markA === null) app.markA = 0; if (app.markA >= t) app.markA = null; }
  if (playing && looping) restartAt(now());
  syncEdit(); draw();
};
const cutMarked = (keep) => {
  const m = marks(); if (!m) return;
  const [a, b] = m.map((t) => toFileTime(t, app.kept, app.speed)), end = app.raw[0].length / SR;
  const whole = m[0] <= 0.05 && m[1] >= duration() - 0.05;
  if (whole) { setStatus(keep ? 'The whole file is marked, so nothing changes.' : 'The whole file is marked. Mark a smaller part to cut.', 'err'); return; }
  if (keep) E.cuts.push([0, a], [b, end]); else E.cuts.push([a, b]);
  scheduleEdit();
};
const syncEdit = () => {
  const m = marks(), locked = !app.raw || app.isVideo;
  $('markLabel').textContent = app.markA === null && app.markB === null ? 'Nothing marked' : `${app.markA === null ? '…' : fmt(app.markA)} → ${app.markB === null ? '…' : fmt(app.markB)}`;
  $('markA').disabled = $('markB').disabled = !app.raw;
  $('keepBtn').disabled = $('cutBtn').disabled = !m || locked;
  $('clearMarks').disabled = app.markA === null && app.markB === null;
  setSeg('pause', E.pause);
  for (const b of $('pause').querySelectorAll('button')) b.disabled = locked;
  $('speed').value = Math.round(E.speed * 100); $('speedOut').textContent = `${Math.round(E.speed * 100)}%`; $('speed').disabled = locked;
  $('pitch').value = E.pitch; $('pitchOut').textContent = E.pitch ? `${fmtDb(E.pitch)} st` : '0'; $('pitch').disabled = !app.raw;
  for (const k of ['fadeIn', 'fadeOut']) { $(k).value = E[k]; $(`${k}Out`).textContent = E[k] ? `${E[k]} s` : 'off'; $(k).disabled = !app.raw; }
  $('editReset').disabled = !(isEdited() || E.fadeIn || E.fadeOut);
  $('editNote').hidden = !app.isVideo;
  renderChain();
};

// ---------- undo / redo ----------
const hist = { list: [], i: -1, timer: 0 };
const snapshot = () => JSON.stringify({ all, E });
const syncHistory = () => { $('undoBtn').disabled = hist.i <= 0; $('redoBtn').disabled = hist.i >= hist.list.length - 1; };
const restartHistory = () => { clearTimeout(hist.timer); hist.list = [snapshot()]; hist.i = 0; syncHistory(); };
const commitHistory = () => {
  clearTimeout(hist.timer);
  const s = snapshot();
  if (s === hist.list[hist.i]) return;
  hist.list = [...hist.list.slice(0, hist.i + 1), s].slice(-60); hist.i = hist.list.length - 1;
  syncHistory();
};
const remember = () => { clearTimeout(hist.timer); hist.timer = setTimeout(commitHistory, 350); }; // one step per gesture, not per pixel
const stepHistory = (d) => {
  commitHistory();
  if (!hist.list[hist.i + d]) return;
  hist.i += d;
  const was = JSON.stringify([E.cuts, E.pause, E.speed, E.pitch]), s = JSON.parse(hist.list[hist.i]);
  Object.assign(all, s.all); S = all[all.mode]; E = s.E;
  syncUI(); changed({ clean: true }); setAB(ab);
  if (app.raw && was !== JSON.stringify([E.cuts, E.pause, E.speed, E.pitch])) scheduleEdit();
  else if (playing) restartAt(now());
  syncHistory(); draw();
};

// Listens to the file once (voice or music, noise, hum, tone, dynamics) so Action can set everything.
const inspectAudio = (channels) => {
  app.inspect = null; renderAction(); $('report').innerHTML = ''; $('undoAuto').hidden = true;
  const v = ++app.inspectVersion;
  call(workers[workers.length > 1 ? 1 : 0], { type: 'analyse', channels })
    .then(({ analysis }) => { if (v !== app.inspectVersion) return; app.inspect = analysis; renderAction(); renderPresets(); drawEq(); })
    .catch((err) => { if (v === app.inspectVersion) setStatus(`Analysis failed: ${err.message}`, 'err'); });
};

// ---------- Action: automatic clean or master ----------
let undoSnap = null;
const renderAction = () => {
  const a = app.inspect, btn = $('actionBtn');
  btn.disabled = !a;
  btn.classList.toggle('busy', Boolean(app.original && !a));
  $('actionSub').textContent = !app.original ? 'Open or record audio first'
    : !a ? 'Listening to your audio…'
    : a.kind === 'voice' ? 'Voice found · press to auto clean & polish' : 'Music found · press to auto master';
};
const renderReport = (res) => {
  const icon = { soft: '〰', deess: 'ʃ', detect: '◉', clean: '✧', hum: '∿', eq: '≋', comp: '◢', width: '↔', loud: '▲', multi: '☰' };
  $('report').innerHTML = res.report.map((r) => `<li data-k="${r.k}"><i>${icon[r.k] || '•'}</i><b>${r.t}</b><span>${r.d}</span></li>`).join('');
};
const runAction = (styleId) => {
  const a = app.inspect; if (!a) return;
  if (!undoSnap) undoSnap = clone(all);
  const base = { ...S, preset: styleId || (S.preset === 'auto' ? S.autoStyle : S.preset) };
  if (a.kind !== S.mode) base.preset = '';
  const res = autoSettings(a, base, PRESETS);
  if (res.kind !== S.mode) { all.mode = res.kind; S = all[res.kind]; }
  Object.assign(S, clone(res.settings), { preset: 'auto', autoStyle: res.styleId });
  syncUI(); changed({ clean: true }); setAB('after');
  renderReport(res);
  $('undoAuto').hidden = false;
  setStatus(`Action applied: ${res.kind === 'voice' ? 'voice cleaned & polished' : 'song mastered'} in “${PRESETS[res.kind][res.styleId].label}” style. Everything below stays editable.`, 'ok');
  if (!playing) play();
};
const undoAction = () => {
  if (!undoSnap) return;
  Object.assign(all, undoSnap); S = all[all.mode]; undoSnap = null;
  syncUI(); changed({ clean: true });
  $('undoAuto').hidden = true; $('report').innerHTML = '<li><i>↺</i><b>Undone</b><span>your previous settings are back</span></li>';
};

// ---------- signal chain map ----------
const renderChain = () => {
  const eqOn = S.eq.some((v) => v);
  const edits = [E.cuts.length && 'cut', E.pause && 'pauses', E.speed !== 1 && `${Math.round(E.speed * 100)}%`, E.pitch && `${fmtDb(E.pitch)} st`, (E.fadeIn || E.fadeOut) && 'fade'].filter(Boolean);
  const nodes = [
    ['Edit', edits.length > 0, edits.join(' · ') || 'as opened', 'editH'],
    ['Clean', S.noise || S.hum || S.clicks, [S.noise && `AI ${S.strength}%`, S.hum && `hum ${S.humHz} Hz`, S.clicks && 'clicks'].filter(Boolean).join(' · ') || 'off', 'cleanH'],
    ['Low cut', S.lowcut, S.lowcut ? `${S.mode === 'voice' ? 80 : 30} Hz` : 'off', 'eqH'],
    ['EQ', eqOn, eqOn ? S.eq.map((v) => fmtDb(v)).join(' ') : 'flat', 'eqH'],
    ['Soften', (S.smooth || 0) > 0 || (S.deess || 0) > 0, `soft ${S.smooth || 0}% · de-ess ${S.deess || 0}%`, 'cleanH'],
    ['3-band', S.multi > 0, S.multi ? `${S.multi}%` : 'off', 'dynH'],
    ['Compressor', S.comp.on, S.comp.on ? `${S.comp.ratio}:1 at ${num(S.comp.threshold, 0)}` : 'off', 'dynH'],
    ['Warmth', S.sat > 0, `${S.sat}%`, 'dynH'],
    ['Space', S.space > 0, S.space ? `${ROOMS[S.room]?.label} ${S.space}%` : 'off', 'dynH'],
    ['Width', S.width !== 100 || S.monoBass, `${S.width}%${S.monoBass ? ' · mono bass' : ''}`, 'dynH'],
    ['Loudness', true, `${num(S.target, 0)} LUFS`, 'exportH'],
    ['Limiter', true, `${num(S.ceiling, 0)} dBTP`, 'exportH'],
  ];
  $('chainMap').innerHTML = nodes.map(([t, on, v, go]) => `<button class="node${on ? ' on' : ''}" data-go="${go}"><b>${t}</b><span>${v}</span></button>`).join('<i class="arrow" aria-hidden="true"></i>');
};

const openFile = async (file) => {
  if (!file) return;
  setStatus(`Opening ${file.name}…`);
  try {
    const channels = await decode(await file.arrayBuffer());
    const isVideo = /^video\//.test(file.type) || /\.(mp4|mov|m4v)$/i.test(file.name);
    await setOriginal(channels, file.name, isVideo ? file : null);
  } catch {
    setStatus(`“${file.name}” could not be decoded by this browser. WAV, MP3, M4A/AAC, FLAC, OGG, Opus and MP4 work everywhere; for other formats, convert to WAV or MP3 first.`, 'err');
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
  const fades = ab === 'after' && (E.fadeIn || E.fadeOut);
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, played); grad.addColorStop(0.5, played); grad.addColorStop(1, played);
  for (let x = 0; x < w; x += 1) {
    const y = Math.max(1, peaks.data[x] * amp * (fades ? fadeGain((x / w) * total, total, E.fadeIn, E.fadeOut) : 1));
    g.fillStyle = x <= px ? grad : css('--wave-before');
    g.globalAlpha = x <= px ? 1 : 0.9;
    g.fillRect(x, mid - y, 1, 2 * y);
  }
  g.globalAlpha = 1;
  g.fillStyle = css('--screen-text'); g.font = `${10 * dpr}px "IBM Plex Mono", monospace`;
  // space time labels by the canvas width so they never overlap on a phone
  const pxPerSec = w / dpr / total;
  const every = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find((s) => s * pxPerSec >= 22) || 1200;
  const labelEvery = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200].find((s) => s % every === 0 && s * pxPerSec >= 52) || every;
  for (let t = every; t < total; t += every) { const x = (t / total) * w; g.fillRect(x, h - 6 * dpr, 1, 6 * dpr); if (t % labelEvery === 0) g.fillText(fmt(t).replace(/\.\d$/, ''), x + 3 * dpr, h - 4 * dpr); }
  if (app.markA !== null || app.markB !== null) {
    const a = app.markA === null ? null : (app.markA / total) * w, b = app.markB === null ? null : (app.markB / total) * w;
    g.fillStyle = css('--amber');
    if (a !== null && b !== null) { g.globalAlpha = 0.2; g.fillRect(a, 0, b - a, h); g.globalAlpha = 1; }
    if (a !== null) { g.fillRect(a, 0, 2 * dpr, h); g.fillRect(a, 0, 8 * dpr, 4 * dpr); }
    if (b !== null) { g.fillRect(b - 2 * dpr, 0, 2 * dpr, h); g.fillRect(b - 8 * dpr, 0, 8 * dpr, 4 * dpr); }
  }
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

let compTick = 0;
const draw = () => { $('tNow').textContent = fmt(now()); drawWave(); drawSpectrum(); drawMeters(); if (playing && ++compTick % 6 === 0) drawComp(); };
const loop = () => { draw(); if (playing || specState.some((v) => v > 0.01)) raf = requestAnimationFrame(loop); };

// EQ graph: your audio's measured spectrum, the EQ curve, and draggable band dots.
let eqChain = null;
const FREQS = new Float32Array(200).map((_, i) => 20 * 1000 ** (i / 199));
const SPECF = new Float32Array(SPEC_POINTS).map((_, i) => specFreq(i));
const BAND_RANGE = [[30, 300], [100, 1000], [300, 4000], [1200, 9000], [4000, 18000]];
let eqHandles = [];
const eqGeom = () => {
  const cv = $('eqCurve'), dpr = window.devicePixelRatio || 1;
  const w = cv.width, h = cv.height, pad = 10 * dpr;
  return {
    w, h, dpr,
    x: (f) => (Math.log(f / 20) / Math.log(1000)) * w,
    f: (x) => 20 * 1000 ** Math.max(0, Math.min(1, x / w)),
    y: (db) => h / 2 - (Math.max(-15, Math.min(15, db)) / 15) * (h / 2 - pad),
    db: (y) => ((h / 2 - y) / (h / 2 - pad)) * 15,
  };
};
const response = (freqs) => {
  const total = new Float32Array(freqs.length), mag = new Float32Array(freqs.length), ph = new Float32Array(freqs.length);
  for (const f of [eqChain.hp1, eqChain.hp2, ...eqChain.eq, eqChain.smooth]) { f.getFrequencyResponse(freqs, mag, ph); for (let i = 0; i < mag.length; i++) total[i] += 20 * Math.log10(mag[i] || 1e-9); }
  return total;
};
const drawEq = () => {
  const { g, w, h, dpr } = fitCanvas($('eqCurve'));
  const G = eqGeom();
  g.clearRect(0, 0, w, h);
  if (!eqChain) eqChain = new Chain(new OfflineAudioContext(2, 128, SR));
  eqChain.apply(S, { ramp: false });
  const total = response(FREQS);
  g.strokeStyle = 'rgba(218,183,22,0.14)'; g.lineWidth = 1;
  for (const db of [-12, -6, 0, 6, 12]) { g.beginPath(); g.moveTo(0, G.y(db)); g.lineTo(w, G.y(db)); g.stroke(); }
  g.fillStyle = css('--screen-text'); g.font = `${9 * dpr}px "IBM Plex Mono", monospace`;
  for (const [hz, label] of [[50, '50'], [100, '100'], [500, '500'], [1000, '1k'], [5000, '5k'], [10000, '10k']]) { const xi = G.x(hz); g.fillRect(xi, 0, 1, h); g.fillText(label, xi + 3 * dpr, h - 4 * dpr); }
  // measured spectrum of the file (before), and what the EQ makes of it (after)
  if (app.inspect) {
    const spec = app.inspect.spectrum, rf = response(SPECF);
    const mids = spec.filter((_, i) => SPECF[i] > 100 && SPECF[i] < 10000).sort((a, b) => a - b);
    const ref = mids[Math.floor(mids.length / 2)] || 0;
    const ys = (db) => h / 2 - (Math.max(-30, Math.min(30, db)) / 30) * (h / 2 - 10 * dpr);
    g.beginPath(); g.moveTo(0, h);
    for (let i = 0; i < SPEC_POINTS; i++) g.lineTo(G.x(SPECF[i]), ys(spec[i] - ref));
    g.lineTo(w, h); g.closePath(); g.fillStyle = 'rgba(176,187,147,0.16)'; g.fill();
    g.beginPath();
    for (let i = 0; i < SPEC_POINTS; i++) (i ? g.lineTo : g.moveTo).call(g, G.x(SPECF[i]), ys(spec[i] - ref + rf[i]));
    g.strokeStyle = css('--amber'); g.lineWidth = 1.5 * dpr; g.setLineDash([4 * dpr, 3 * dpr]); g.stroke(); g.setLineDash([]);
  }
  const fill = g.createLinearGradient(0, 0, 0, h);
  fill.addColorStop(0, css('--wave-after') + '55'); fill.addColorStop(1, css('--wave-after') + '00');
  g.beginPath(); g.moveTo(0, G.y(0));
  for (let i = 0; i < FREQS.length; i++) g.lineTo(G.x(FREQS[i]), G.y(total[i]));
  g.lineTo(w, G.y(0)); g.closePath(); g.fillStyle = fill; g.fill();
  g.beginPath();
  for (let i = 0; i < FREQS.length; i++) (i ? g.lineTo : g.moveTo).call(g, G.x(FREQS[i]), G.y(total[i]));
  g.strokeStyle = css('--wave-after'); g.lineWidth = 2 * dpr; g.stroke();
  // band dots
  eqHandles = EQ_BANDS.map((b, i) => ({ x: G.x(S.eqF[i]), y: G.y(S.eq[i]) }));
  eqHandles.forEach((p, i) => {
    g.beginPath(); g.arc(p.x, p.y, (i === eqDrag ? 9 : 7) * dpr, 0, Math.PI * 2);
    g.fillStyle = i === eqDrag ? css('--amber') : css('--wave-after'); g.fill();
    g.lineWidth = 2 * dpr; g.strokeStyle = css('--screen'); g.stroke();
    g.fillStyle = css('--screen-ink'); g.font = `600 ${9 * dpr}px "IBM Plex Mono", monospace`;
    g.fillText(String(i + 1), p.x - 3 * dpr, p.y - 11 * dpr);
  });
  g.font = `${9 * dpr}px "IBM Plex Mono", monospace`;
  if (app.inspect) {
    g.fillStyle = 'rgba(176,187,147,0.8)'; g.fillText('▇ your audio', 8 * dpr, 13 * dpr);
    g.fillStyle = css('--amber'); g.fillText('┅ after EQ', 104 * dpr, 13 * dpr);
  }
  g.fillStyle = css('--wave-after'); g.fillText('● drag to edit', w - 92 * dpr, 13 * dpr);
};
let eqDrag = -1;
const nearestHandle = (handles, e, cv, max = 24) => {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const px = (e.clientX - r.left) * (cv.width / r.width), py = (e.clientY - r.top) * (cv.height / r.height);
  let best = -1, bd = max * dpr;
  handles.forEach((p, i) => { const d = Math.hypot(p.x - px, p.y - py); if (d < bd) { bd = d; best = i; } });
  return { best, px, py };
};
const setBandFromGraph = (i, px, py) => {
  const G = eqGeom();
  const [lo, hi] = BAND_RANGE[i];
  const f = Math.max(lo, Math.min(hi, G.f(px)));
  S.eqF[i] = f >= 1000 ? Math.round(f / 50) * 50 : Math.round(f / 5) * 5;
  S.eq[i] = Math.max(-12, Math.min(12, Math.round(G.db(py) * 2) / 2));
  $(`eq${i}`).value = S.eq[i]; $(`eqv${i}`).textContent = fmtDb(S.eq[i]); $(`eqf${i}`).textContent = fmtHz(S.eqF[i]);
  markCustom(); changed();
};

// Compressor graph: input level → output level. Drag the knee (threshold) and the top end (ratio).
let compHandles = [], compDrag = -1;
const compGeom = () => {
  const cv = $('compGraph'), dpr = window.devicePixelRatio || 1, pad = 16 * dpr;
  const w = cv.width, h = cv.height;
  return { w, h, dpr, pad, X: (d) => pad + ((d + 60) / 60) * (w - 2 * pad), Y: (d) => h - pad - ((d + 60) / 60) * (h - 2 * pad), dX: (x) => ((x - pad) / (w - 2 * pad)) * 60 - 60, dY: (y) => ((h - pad - y) / (h - 2 * pad)) * 60 - 60 };
};
const drawComp = () => {
  const cv = $('compGraph'); if (!cv) return;
  const { g, w, h, dpr } = fitCanvas(cv);
  const G = compGeom();
  g.clearRect(0, 0, w, h);
  g.strokeStyle = 'rgba(218,183,22,0.14)'; g.lineWidth = 1;
  g.fillStyle = css('--screen-text'); g.font = `${9 * dpr}px "IBM Plex Mono", monospace`;
  for (const d of [-48, -36, -24, -12, 0]) {
    g.beginPath(); g.moveTo(G.X(d), G.pad); g.lineTo(G.X(d), h - G.pad); g.stroke();
    g.beginPath(); g.moveTo(G.pad, G.Y(d)); g.lineTo(w - G.pad, G.Y(d)); g.stroke();
    g.fillText(String(d), G.X(d) - 6 * dpr, h - 4 * dpr);
  }
  g.setLineDash([3 * dpr, 3 * dpr]); g.beginPath(); g.moveTo(G.X(-60), G.Y(-60)); g.lineTo(G.X(0), G.Y(0)); g.stroke(); g.setLineDash([]);
  const { threshold: t, ratio: r, on } = S.comp;
  const out = (x) => (x < t ? x : t + (x - t) / r);
  g.beginPath();
  for (let x = -60; x <= 0; x += 0.5) (x === -60 ? g.moveTo : g.lineTo).call(g, G.X(x), G.Y(out(x)));
  g.strokeStyle = on ? css('--wave-after') : css('--screen-text'); g.lineWidth = 2.5 * dpr; g.stroke();
  // shaded "squeezed" area
  if (on) { g.beginPath(); g.moveTo(G.X(t), G.Y(t)); g.lineTo(G.X(0), G.Y(0)); g.lineTo(G.X(0), G.Y(out(0))); g.closePath(); g.fillStyle = css('--amber') + '33'; g.fill(); }
  compHandles = [{ x: G.X(t), y: G.Y(t) }, { x: G.X(0), y: G.Y(out(0)) }];
  compHandles.forEach((p, i) => {
    g.beginPath(); g.arc(p.x, p.y, (i === compDrag ? 9 : 7) * dpr, 0, Math.PI * 2);
    g.fillStyle = i === compDrag ? css('--amber') : css('--wave-after'); g.fill(); g.lineWidth = 2 * dpr; g.strokeStyle = css('--screen'); g.stroke();
  });
  g.fillStyle = css('--screen-ink'); g.font = `600 ${10 * dpr}px "IBM Plex Mono", monospace`;
  g.fillText(`threshold ${num(t, 0)} dB`, G.pad + 4 * dpr, G.pad + 10 * dpr);
  g.fillText(`ratio ${r}:1`, G.pad + 4 * dpr, G.pad + 24 * dpr);
  // live gain reduction
  if (playing && chain && on) { const gr = -chain.comp.reduction; g.fillStyle = css('--amber'); g.fillText(`squeezing ${gr.toFixed(1)} dB`, G.pad + 4 * dpr, G.pad + 38 * dpr); }
};
const setCompFromGraph = (i, px, py) => {
  const G = compGeom();
  if (i === 0) S.comp.threshold = Math.max(-40, Math.min(0, Math.round(G.dX(px))));
  else {
    const t = S.comp.threshold, o = Math.min(-0.1, Math.max(t + 0.1, G.dY(py)));
    S.comp.ratio = Math.max(1, Math.min(10, Math.round(((0 - t) / (o - t)) * 10) / 10));
  }
  if (!S.comp.on) { S.comp.on = true; $('compOn').checked = true; $('compControls').classList.remove('off'); }
  $('cThr').value = S.comp.threshold; $('cThrOut').textContent = `${num(S.comp.threshold, 0)} dB`;
  setSeg('cRatio', S.comp.ratio); $('cRatioOut').textContent = `${S.comp.ratio}:1`;
  markCustom(); changed();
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

// What the saved file measures, and what the big services will do with it.
const renderFinal = (fin) => {
  const turn = (ref) => { const d = fin.lufs - ref; return d > 0.5 ? `turned down ${d.toFixed(1)} dB` : d < -1 ? `${(-d).toFixed(1)} dB under its level` : 'plays at full level'; };
  const mono = fin.out.length === 1 ? 'mono file' : fin.correlation > 0.3 ? 'safe on one speaker' : fin.correlation > 0 ? 'very wide; check on a phone' : 'parts vanish on one speaker; lower Width';
  const rows = [
    ['Loudness', `${num(fin.lufs)} LUFS`, `target ${num(S.target, 0)}`, Math.abs(fin.lufs - S.target) < 1],
    ['True peak', `${num(fin.truePeak)} dBTP`, `limit ${num(S.ceiling, 0)}`, fin.truePeak <= S.ceiling + 0.1],
    ['Loudness range', Number.isFinite(fin.lra) ? `${num(fin.lra)} LU` : '—', fin.lra < 3 ? 'very even' : fin.lra < 10 ? 'natural' : 'wide, quiet parts may get lost', true],
    ['Punch', `${num(fin.truePeak - fin.lufs)} dB`, fin.truePeak - fin.lufs < 7 ? 'heavily squeezed' : 'peaks stand out well', fin.truePeak - fin.lufs >= 7],
    ['Mono check', fin.out.length === 1 ? '—' : num(fin.correlation, 2), mono, fin.out.length === 1 || fin.correlation > 0],
    ['YouTube · Spotify', '−14 LUFS', turn(-14), true],
    ['Apple Music', '−16 LUFS', turn(-16), true],
  ];
  $('finalRows').innerHTML = rows.map(([t, v, d, ok]) => `<li class="${ok ? 'ok' : 'look'}"><b>${t}</b><em>${v}</em><span>${d}</span></li>`).join('');
  $('finalReport').hidden = false;
};

const exportFile = async () => {
  if (!app.source || app.exporting) return;
  app.exporting = true; $('download').disabled = true;
  try {
    dlProgress(0.1, 'Mastering…');
    // a room's echo gets time to ring out after the last sound
    const tail = S.space > 0 && !app.isVideo && !E.fadeOut ? Math.round((ROOMS[S.room]?.secs || 1) * SR) : 0;
    const source = tail ? app.source.map((c) => { const p = new Float32Array(c.length + tail); p.set(c); return p; }) : app.source;
    let out = await renderOffline(source, SR, S, { loudnessGainDb: app.gainDb, inputLufs: app.lufsOrig, limiter: true });
    if (S.channels === 'mono') out = downmix(out);
    if (app.isVideo && app.videoDur) { const n = Math.round(app.videoDur * SR); out = out.map((c) => { const r = new Float32Array(n); r.set(c.subarray(0, n)); return r; }); }
    dlProgress(0.45, 'Setting loudness…');
    const fin = await call(workers[0], { type: 'normalise', channels: out, target: S.target, ceiling: S.ceiling, fadeIn: E.fadeIn, fadeOut: E.fadeOut }, out.map((c) => c.buffer));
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
    renderFinal(fin);
  } catch (err) {
    setStatus(`Export failed: ${err.message}`, 'err');
  } finally {
    app.exporting = false; $('download').disabled = !app.original; dlProgress(null); updateExportLine();
  }
};

// ---------- your own presets ----------
const SOUND = ['eq', 'eqF', 'comp', 'sat', 'width', 'target', 'deess', 'smooth', 'multi', 'space', 'room', 'monoBass', 'lowcut'];
const mine = (() => { try { const m = JSON.parse(store.get(MINE_KEY)); return { song: m.song || [], voice: m.voice || [] }; } catch { return { song: [], voice: [] }; } })();
const saveMine = () => {
  const name = (prompt('এই সাউন্ডের একটা নাম দিন · Name this sound') || '').trim().slice(0, 28);
  if (!name) return;
  const list = mine[S.mode].filter((p) => p.name !== name);
  list.push({ name, sound: clone(Object.fromEntries(SOUND.map((k) => [k, S[k]]))) });
  mine[S.mode] = list.slice(-12); store.set(MINE_KEY, JSON.stringify(mine));
  S.preset = `mine:${name}`; save(); renderPresets(); setStatus(`“${name}” saved on this device.`, 'ok');
};
const dropMine = (name) => {
  if (!confirm(`“${name}” মুছে ফেলবেন? · Delete it?`)) return;
  mine[S.mode] = mine[S.mode].filter((p) => p.name !== name); store.set(MINE_KEY, JSON.stringify(mine));
  if (S.preset === `mine:${name}`) S.preset = 'custom';
  save(); renderPresets();
};

// ---------- controls ----------
const setSeg = (id, value) => { for (const b of $(id).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === String(value))); };
const renderPresets = () => {
  $('presets').innerHTML = '';
  $('presetLabel').textContent = S.mode === 'voice' ? 'Voice style' : 'Preset';
  if (S.preset === 'auto') {
    const b = document.createElement('button');
    b.className = 'auto'; b.dataset.id = 'auto'; b.setAttribute('aria-pressed', 'true');
    b.textContent = `✦ Auto · ${PRESETS[S.mode][S.autoStyle]?.label || ''}`;
    $('presets').append(b);
  }
  for (const [id, p] of Object.entries(PRESETS[S.mode])) {
    const b = document.createElement('button');
    b.textContent = p.label; b.dataset.id = id; b.setAttribute('aria-pressed', String(S.preset === id));
    $('presets').append(b);
  }
  for (const { name } of mine[S.mode]) {
    const b = document.createElement('button'), x = document.createElement('i');
    b.className = 'mine'; b.textContent = name; b.dataset.id = `mine:${name}`; b.setAttribute('aria-pressed', String(S.preset === `mine:${name}`));
    x.textContent = '✕'; x.title = 'Delete'; x.dataset.drop = name; b.append(x);
    $('presets').append(b);
  }
  const add = document.createElement('button');
  add.className = 'add'; add.dataset.id = 'add'; add.textContent = '+ Save my sound';
  $('presets').append(add);
};
const buildEqBands = () => {
  $('eqBands').innerHTML = EQ_BANDS.map((b, i) => `<div class="band"><b id="eqv${i}">0</b><input type="range" id="eq${i}" min="-12" max="12" step="0.5" aria-label="${b.label} (dB)"><span>${b.label}</span><small id="eqf${i}">${fmtHz(b.f)}</small></div>`).join('');
};
const fmtHz = (f) => (f >= 1000 ? `${+(f / 1000).toFixed(2)}k Hz` : `${Math.round(f)} Hz`);
const fmtDb = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;
const syncUI = () => {
  for (const b of $('modeTabs').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode));
  renderPresets();
  S.eq.forEach((v, i) => { $(`eq${i}`).value = v; $(`eqv${i}`).textContent = fmtDb(v); $(`eqf${i}`).textContent = fmtHz(S.eqF[i]); });
  $('lowcutOn').checked = S.lowcut; $('lowcutNote').textContent = `Removes rumble under ${S.mode === 'voice' ? 80 : 30} Hz`;
  $('compOn').checked = S.comp.on; $('compControls').classList.toggle('off', !S.comp.on);
  $('cThr').value = S.comp.threshold; $('cThrOut').textContent = `${num(S.comp.threshold, 0)} dB`;
  setSeg('cRatio', S.comp.ratio); $('cRatioOut').textContent = `${S.comp.ratio}:1`;
  $('cAtk').value = S.comp.attack; $('cAtkOut').textContent = `${S.comp.attack} ms`;
  $('cRel').value = S.comp.release; $('cRelOut').textContent = `${S.comp.release} ms`;
  $('sat').value = S.sat; $('satOut').textContent = `${S.sat}%`;
  $('width').value = S.width; $('widthOut').textContent = `${S.width}%`;
  for (const k of ['deess', 'smooth']) { $(k).value = S[k] || 0; $(`${k}Out`).textContent = `${S[k] || 0}%`; }
  $('multi').value = S.multi; $('multiOut').textContent = `${S.multi}%`;
  $('space').value = S.space; $('spaceOut').textContent = `${S.space}%`; setSeg('room', S.room); $('room').classList.toggle('off', !S.space);
  $('monoBassOn').checked = S.monoBass; $('clicksOn').checked = S.clicks;
  $('noiseOn').checked = S.noise; $('strength').value = S.strength; $('strengthOut').textContent = `${S.strength}%`;
  $('strengthRow').classList.toggle('off', !S.noise);
  $('noiseWarn').hidden = !(S.noise && S.mode === 'song');
  $('humOn').checked = S.hum; setSeg('humFreq', S.humHz); $('humFreq').classList.toggle('off', !S.hum);
  setSeg('target', S.target); setSeg('ceiling', S.ceiling); setSeg('channels', S.channels); setSeg('format', S.format);
  updateExportLine();
  drawEq(); drawComp(); renderAction(); syncEdit();
};
const markCustom = () => { S.preset = 'custom'; for (const b of $('presets').querySelectorAll('button')) b.setAttribute('aria-pressed', 'false'); };

const applyTheme = (t) => {
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  $('themeLabel').textContent = dark ? 'Light' : 'Dark';
  draw(); drawEq(); drawComp();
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
    if (b.dataset.id === 'auto') { runAction(); return; }
    if (b.dataset.id === 'add') { saveMine(); return; }
    if (e.target.dataset.drop) { dropMine(e.target.dataset.drop); return; }
    if (b.dataset.id.startsWith('mine:')) {
      const own = mine[S.mode].find((p) => `mine:${p.name}` === b.dataset.id);
      if (own) { Object.assign(S, clone(own.sound), { preset: b.dataset.id }); syncUI(); changed(); }
      return;
    }
    // After Action, choosing a style re-runs the automatic settings in that style.
    if (S.preset === 'auto' && app.inspect && app.inspect.kind === S.mode) { runAction(b.dataset.id); return; }
    Object.assign(S, presetValues(S.mode, b.dataset.id), { preset: b.dataset.id });
    syncUI(); changed();
  });
  $('eqBands').addEventListener('input', (e) => {
    const i = Number(e.target.id.replace('eq', '')); if (!Number.isInteger(i)) return;
    S.eq[i] = Number(e.target.value); $(`eqv${i}`).textContent = fmtDb(S.eq[i]);
    markCustom(); changed();
  });
  $('eqFlat').addEventListener('click', () => { S.eq = [0, 0, 0, 0, 0]; S.eqF = EQ_BANDS.map((b) => b.f); markCustom(); syncUI(); changed(); });
  $('actionBtn').addEventListener('click', () => runAction());
  $('undoAuto').addEventListener('click', undoAction);
  $('chainMap').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    const panel = $(b.dataset.go).closest('.panel');
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    panel.classList.remove('flash'); void panel.offsetWidth; panel.classList.add('flash');
  });
  // graph editing (mouse and touch)
  const graph = (cv, handles, setter, onDrag, reset) => {
    let active = -1;
    cv.addEventListener('pointerdown', (e) => { const { best, px, py } = nearestHandle(handles(), e, cv); if (best < 0) return; active = best; onDrag(best); cv.setPointerCapture(e.pointerId); setter(best, px, py); e.preventDefault(); });
    cv.addEventListener('pointermove', (e) => {
      const { best, px, py } = nearestHandle(handles(), e, cv);
      cv.style.cursor = active >= 0 ? 'grabbing' : best >= 0 ? 'grab' : 'default';
      if (active >= 0) setter(active, px, py);
    });
    const end = () => { active = -1; onDrag(-1); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('dblclick', (e) => { const { best } = nearestHandle(handles(), e, cv); if (best >= 0) reset(best); });
  };
  graph($('eqCurve'), () => eqHandles, setBandFromGraph, (i) => { eqDrag = i; drawEq(); },
    (i) => { S.eq[i] = 0; S.eqF[i] = EQ_BANDS[i].f; markCustom(); syncUI(); changed(); });
  graph($('compGraph'), () => compHandles, setCompFromGraph, (i) => { compDrag = i; drawComp(); },
    () => { Object.assign(S.comp, PRESETS[S.mode][S.mode === 'voice' ? 'pro' : 'balanced'].comp); markCustom(); syncUI(); changed(); });
  $('lowcutOn').addEventListener('change', (e) => { S.lowcut = e.target.checked; drawEq(); changed(); });
  $('compOn').addEventListener('change', (e) => { S.comp.on = e.target.checked; $('compControls').classList.toggle('off', !S.comp.on); markCustom(); changed(); });
  const slider = (id, outId, setter, fmtOut) => $(id).addEventListener('input', (e) => { const v = Number(e.target.value); setter(v); $(outId).textContent = fmtOut(v); markCustom(); changed(); });
  slider('cThr', 'cThrOut', (v) => { S.comp.threshold = v; }, (v) => `${num(v, 0)} dB`);
  slider('cAtk', 'cAtkOut', (v) => { S.comp.attack = v; }, (v) => `${v} ms`);
  slider('cRel', 'cRelOut', (v) => { S.comp.release = v; }, (v) => `${v} ms`);
  slider('sat', 'satOut', (v) => { S.sat = v; }, (v) => `${v}%`);
  slider('width', 'widthOut', (v) => { S.width = v; }, (v) => `${v}%`);
  $('cRatio').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.comp.ratio = Number(b.dataset.v); setSeg('cRatio', S.comp.ratio); $('cRatioOut').textContent = `${S.comp.ratio}:1`; markCustom(); changed(); });

  slider('multi', 'multiOut', (v) => { S.multi = v; }, (v) => `${v}%`);
  slider('space', 'spaceOut', (v) => { S.space = v; $('room').classList.toggle('off', !v); }, (v) => `${v}%`);
  $('room').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.room = b.dataset.v; if (!S.space) S.space = 25; markCustom(); syncUI(); changed(); });
  $('monoBassOn').addEventListener('change', (e) => { S.monoBass = e.target.checked; markCustom(); changed(); });
  $('clicksOn').addEventListener('change', (e) => { S.clicks = e.target.checked; changed({ clean: true }); });

  $('markA').addEventListener('click', () => setMark('A'));
  $('markB').addEventListener('click', () => setMark('B'));
  $('keepBtn').addEventListener('click', () => cutMarked(true));
  $('cutBtn').addEventListener('click', () => cutMarked(false));
  $('clearMarks').addEventListener('click', () => { app.markA = app.markB = null; if (playing && looping) restartAt(now()); syncEdit(); draw(); });
  $('pause').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; E.pause = Number(b.dataset.v); scheduleEdit(); });
  $('speed').addEventListener('input', (e) => { $('speedOut').textContent = `${e.target.value}%`; });
  $('speed').addEventListener('change', (e) => { E.speed = Number(e.target.value) / 100; scheduleEdit(); });
  $('pitch').addEventListener('input', (e) => { $('pitchOut').textContent = `${fmtDb(Number(e.target.value))} st`; });
  $('pitch').addEventListener('change', (e) => { E.pitch = Number(e.target.value); scheduleEdit(); });
  for (const k of ['fadeIn', 'fadeOut']) {
    $(k).addEventListener('input', (e) => { E[k] = Number(e.target.value); syncEdit(); draw(); });
    $(k).addEventListener('change', () => { remember(); if (playing) restartAt(now()); });
  }
  $('editReset').addEventListener('click', () => { E = defaultEdits(); scheduleEdit(); });
  $('undoBtn').addEventListener('click', () => stepHistory(-1));
  $('redoBtn').addEventListener('click', () => stepHistory(1));

  $('noiseOn').addEventListener('change', (e) => { S.noise = e.target.checked; syncUI(); changed({ clean: true }); });
  for (const k of ['deess', 'smooth']) $(k).addEventListener('input', (e) => { S[k] = Number(e.target.value); $(`${k}Out`).textContent = `${S[k]}%`; markCustom(); changed(); });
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
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if (e.code === 'KeyZ' && !e.altKey) { e.preventDefault(); stepHistory(e.shiftKey ? 1 : -1); }
      if (e.code === 'KeyY' && !e.altKey) { e.preventDefault(); stepHistory(1); }
      return;
    }
    if (e.code === 'KeyI') setMark('A');
    if (e.code === 'KeyO') setMark('B');
    if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
    if (e.code === 'KeyB') setAB(ab === 'after' ? 'before' : 'after');
    if (e.code === 'KeyL') setLoop(!looping);
    if (e.code === 'KeyA' && app.inspect) runAction();
  });

  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { dragDepth++; $('drop').hidden = false; } });
  window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('drop').hidden = true; });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => { e.preventDefault(); dragDepth = 0; $('drop').hidden = true; openFile(e.dataTransfer.files[0]); });

  new ResizeObserver(() => { peaks.key = ''; draw(); drawEq(); drawComp(); }).observe(document.body);
};

// ---------- installable app: install button, shared files, shortcuts ----------
let installEvt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const setupApp = () => {
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('installBtn').hidden = false; });
  window.addEventListener('appinstalled', () => { installEvt = null; $('installBtn').hidden = true; setStatus('কর্কশ ইনস্টল হয়েছে — হোম স্ক্রিন থেকে খুলুন।', 'ok'); });
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !isStandalone();
  if (ios) $('installBtn').hidden = false;
  $('installBtn').addEventListener('click', async () => {
    if (installEvt) { installEvt.prompt(); const { outcome } = await installEvt.userChoice; if (outcome === 'accepted') $('installBtn').hidden = true; installEvt = null; return; }
    $('iosTip').hidden = false;
  });
  $('iosTipClose').addEventListener('click', () => { $('iosTip').hidden = true; });

  // quick bar (phones)
  $('qbPlay').addEventListener('click', () => $('play').click());
  $('qbAB').addEventListener('click', () => { if (app.original) setAB(ab === 'after' ? 'before' : 'after'); });
  $('qbAction').addEventListener('click', () => { if (!$('actionBtn').disabled) $('actionBtn').click(); else $('actionBtn').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $('qbSave').addEventListener('click', () => { $('exportH').scrollIntoView({ behavior: 'smooth', block: 'start' }); });

  // launched from a shortcut, a shared file or "Open with"
  const q = new URLSearchParams(location.search);
  const mode = q.get('mode');
  if (mode && mode !== S.mode) document.querySelector(`#modeTabs [data-mode="${mode}"]`)?.click();
  if (q.get('act') === 'record') setTimeout(() => $('recBtn').click(), 300);
  if (q.get('shared')) {
    caches.open('korkosh-share').then(async (c) => {
      const r = await c.match('/shared-file'); if (!r) return;
      const blob = await r.blob(); await c.delete('/shared-file');
      openFile(new File([blob], decodeURIComponent(r.headers.get('x-name') || 'shared-audio'), { type: blob.type }));
    }).catch(() => {});
  }
  if ('launchQueue' in window) window.launchQueue.setConsumer(async (p) => { if (p.files?.length) openFile(await p.files[0].getFile()); });
  if (q.has('source') || q.has('shared')) history.replaceState(null, '', location.pathname + location.hash);
};

const init = () => {
  if (location.protocol === 'file:') { setStatus('Open Korkosh through a web server: run “node serve.mjs” in the korkosh folder.', 'err'); return; }
  startWorkers();
  buildEqBands();
  syncUI();
  bind();
  applyTheme(store.get(THEME_KEY));
  setupApp();
  workers.forEach((w) => call(w, { type: 'warmup' }).catch((err) => setStatus(`Noise removal could not start: ${err.message}`, 'err')));
  fetch(new URL('../sample/korkosh-sample.mp3', import.meta.url), { method: 'HEAD' })
    // hide only when the sample truly is missing; a slow or failed check keeps the button
    .then((r) => { if (r.status === 404) document.querySelector('[data-act="sample"]').hidden = true; })
    .catch(() => {});
};

init();
try { sessionStorage.removeItem('korkosh.retry'); } catch { /* private window */ }
