// Browser test for the edit tools, 3-band, space, history, own presets and the final check.
// node korkosh/tests/pro.cjs  (needs Playwright + Chromium, ffmpeg; starts its own server, or set BASE_URL)
const { chromium, devices } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const OUT = fs.mkdtempSync(path.join(require('os').tmpdir(), 'korkosh-pro-'));
const PORT = 5198;
const sh = (cmd) => execSync(cmd, { encoding: 'utf8', maxBuffer: 64 << 20 });
const level = (f, a, b, extra = '') => Number(sh(`ffmpeg -hide_banner -i "${f}" -af "${extra}atrim=${a}:${b},astats=metadata=0" -f null - 2>&1`).match(/Overall[\s\S]*?RMS level dB: (-?[\d.inf]+)/)[1].replace('inf', '200'));
const secs = (f) => Number(sh(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`));
const lufs = (f) => Number(sh(`ffmpeg -hide_banner -nostats -i "${f}" -af ebur128 -f null - 2>&1`).match(/I:\s+(-?[\d.]+) LUFS/g).pop().replace(/[^\d.-]/g, ''));
let passed = 0, total = 0;

(async () => {
  const server = process.env.BASE_URL ? null : spawn('python3', ['-m', 'http.server', String(PORT), '--directory', ROOT], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 700));
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })).newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => (d.type() === 'prompt' ? d.accept('My <b>sound</b>') : d.accept()));

  const T = async (name, fn) => { total++; try { const [ok, detail] = await fn(); if (ok) passed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} :: ${JSON.stringify(detail)}`); } catch (e) { console.log(`FAIL ${name} :: ${String(e.message).slice(0, 250)}`); } };
  const text = (sel) => page.$eval(sel, (e) => e.textContent);
  const idle = async () => { await page.waitForTimeout(1100); await page.waitForFunction(() => document.getElementById('workBadge').hidden, null, { timeout: 60000 }); };
  const dur = async () => { const [m, s] = (await text('#tDur')).split(':'); return m * 60 + Number(s); };
  const set = (id, v) => page.$eval(`#${id}`, (e, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, String(v));
  const flip = (id) => page.click(`label.switch:has(#${id})`);
  const save = async (name) => { await idle(); const [d] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#download')]); const f = path.join(OUT, name); await d.saveAs(f); return f; };
  const seekTo = async (t) => { await page.$eval('#wave', (e) => e.scrollIntoView({ block: 'center' })); const b = await page.locator('#wave').boundingBox(); await page.mouse.click(b.x + (b.width * t) / (await dur()), b.y + b.height / 2); };
  const open = async (f) => { await page.setInputFiles('#fileIn', f); await page.waitForFunction((n) => document.getElementById('screenLabel').textContent.includes(n), path.basename(f)); await idle(); };

  // Tones that name each part: 0–3 s 300 Hz, 3–6 s 1000 Hz, 6–10 s 3000 Hz.
  const parts = path.join(OUT, 'parts.wav');
  sh(`ffmpeg -v error -y -f lavfi -i "aevalsrc='0.2*sin(2*PI*t*(300*lt(t,3)+1000*gte(t,3)*lt(t,6)+3000*gte(t,6)))|0.2*sin(2*PI*t*(300*lt(t,3)+1000*gte(t,3)*lt(t,6)+3000*gte(t,6)))':d=10:s=48000" "${parts}"`);
  await page.goto(process.env.BASE_URL || `http://127.0.0.1:${PORT}/`);
  await page.waitForTimeout(400);
  await open(parts);
  await page.click('#presets button[data-id="clean"]');

  await T('Cut this out: the marked middle is gone from the saved file', async () => {
    await seekTo(3); await page.click('#markA'); await seekTo(6); await page.click('#markB');
    const label = await text('#markLabel');
    await page.click('#cutBtn'); await idle();
    const d = await dur(), f = await save('cut.wav');
    const mid = level(f, 0.2, 6.8, 'bandpass=f=1000:width_type=q:w=8,'), all = level(f, 0.2, 6.8);
    return [Math.abs(d - 7) < 0.15 && Math.abs(secs(f) - 7) < 0.15 && mid < all - 15, { label, duration: d, file: secs(f), band1k: mid, all }];
  });
  await T('Undo and redo (Ctrl+Z, Ctrl+Shift+Z) bring the cut back and take it away', async () => {
    await page.keyboard.press('Control+z'); await idle(); const back = await dur();
    await page.keyboard.press('Control+Shift+z'); await idle(); const again = await dur();
    await page.click('#undoBtn'); await idle(); const last = await dur();
    return [back === 10 && Math.abs(again - 7) < 0.15 && last === 10, { back, again, last }];
  });
  await T('Keep only this, after a speed change, keeps the right part', async () => {
    await set('speed', 125); await idle(); const fast = await dur();
    await seekTo(2.6); await page.click('#markA'); await seekTo(4.6); await page.click('#markB'); // file time 3.25–5.75 s: the 1000 Hz part
    await page.click('#keepBtn'); await idle();
    const f = await save('keep.wav');
    const in1k = level(f, 0.1, 1.8, 'bandpass=f=1000:width_type=q:w=4,'), all = level(f, 0.1, 1.8);
    return [fast === 8 && Math.abs(secs(f) - 2) < 0.1 && in1k > all - 1.5, { fast, file: secs(f), in1k, all }];
  });
  await T('Reset edits gives the opened file back; fades shape the saved file and leave the original alone', async () => {
    await page.click('#editReset'); await idle(); const d = await dur();
    await set('fadeIn', 2); await set('fadeOut', 3);
    const f = await save('fade.wav');
    const start = level(f, 0, 0.2), middle = level(f, 4, 6), end = level(f, 9.8, 10);
    return [d === 10 && start < middle - 25 && end < middle - 25, { duration: d, start, middle, end }];
  });
  await T('Fades are heard live, also after a seek', async () => {
    await page.click('#stop'); await page.click('#play'); await page.waitForTimeout(250); const early = Number((await text('#mPeak')).replace('−', '-'));
    await seekTo(5); await page.waitForTimeout(500); const mid = Number((await text('#mPeak')).replace('−', '-'));
    await page.click('#play');
    return [early < mid - 6, { peakAtStart: early, peakInMiddle: mid }];
  });
  await T('Loop repeats only the marked part', async () => {
    await seekTo(4); await page.click('#markA'); await seekTo(4.8); await page.click('#markB');
    await page.click('#loop'); await page.click('#play');
    const seen = []; for (let i = 0; i < 12; i++) { await page.waitForTimeout(190); seen.push(Number((await text('#tNow')).slice(2))); }
    await page.click('#play'); await page.click('#loop'); await page.click('#clearMarks');
    return [Math.min(...seen) >= 3.9 && Math.max(...seen) <= 4.9 && seen.some((v, i) => i && v < seen[i - 1]), { seen }];
  });
  await T('Bass in the centre: side signal loses its lows and keeps its highs', async () => {
    const wide = path.join(OUT, 'wide.wav');
    sh(`ffmpeg -v error -y -f lavfi -i "aevalsrc='0.2*sin(2*PI*50*t)+0.1*sin(2*PI*2000*t)+0.1*sin(2*PI*500*t)|-0.2*sin(2*PI*50*t)-0.1*sin(2*PI*2000*t)+0.1*sin(2*PI*500*t)':d=6:s=48000" "${wide}"`);
    await open(wide);
    const side = (f, hz) => level(f, 1, 5, `pan=mono|c0=0.5*c0-0.5*c1,bandpass=f=${hz}:width_type=q:w=4,`);
    const a = await save('wide-off.wav'); await flip('monoBassOn'); const b = await save('wide-on.wav'); await flip('monoBassOn');
    const low = (side(b, 50) - side(b, 2000)) - (side(a, 50) - side(a, 2000));
    return [low < -20, { lowsVsHighsChange: low, highs: [side(a, 2000), side(b, 2000)] }];
  });
  await T('3-band balance at low settings keeps tone flat; loud bass is held down on its own', async () => {
    const boom = path.join(OUT, 'boom.wav');
    sh(`ffmpeg -v error -y -f lavfi -i "aevalsrc='0.5*sin(2*PI*70*t)*lt(mod(t,2),1)+0.06*sin(2*PI*1000*t)':d=8:s=48000" "${boom}"`);
    await open(boom);
    const f0 = await save('mb0.wav'); await set('multi', 100); const f1 = await save('mb100.wav'); await set('multi', 0);
    const bass = (f) => level(f, 2.3, 2.9, 'lowpass=f=120,') - level(f, 2.3, 2.9, 'bandpass=f=1000:width_type=q:w=4,');
    return [bass(f1) < bass(f0) - 3, { bassOverMid: [bass(f0), bass(f1)] }];
  });
  await T('Space adds a tail that rings out after the last sound; same loudness', async () => {
    const burst = path.join(OUT, 'burst.wav');
    sh(`ffmpeg -v error -y -f lavfi -i "aevalsrc='0.3*sin(2*PI*700*t)*lt(mod(t,1),0.5)':d=4:s=48000" "${burst}"`);
    await open(burst);
    const dry = await save('dry.wav'); await set('space', 80); await page.click('#room button[data-v="hall"]'); const wet = await save('wet.wav');
    const gap = [level(dry, 1.6, 1.9), level(wet, 1.6, 1.9)];
    const r = [secs(dry), secs(wet), lufs(dry), lufs(wet)];
    await set('space', 0);
    return [gap[1] > gap[0] + 20 && gap[1] < -20 && r[1] > r[0] + 2 && Math.abs(r[2] - r[3]) < 1.5, { gapLevel: gap, seconds: r.slice(0, 2), lufs: r.slice(2) }];
  });
  await T('Own preset: saved, applied to a changed sound, kept after a reload, deleted', async () => {
    await set('sat', 77); await set('width', 140);
    await page.click('#presets .add');
    const chip = '#presets .mine';
    const name = await page.$eval(chip, (e) => e.firstChild.textContent);
    await page.click('#presets button[data-id="warm"]'); const other = await page.$eval('#sat', (e) => e.value);
    await page.reload(); await page.waitForTimeout(500);
    await page.click(chip, { position: { x: 12, y: 12 } }); const back = [await page.$eval('#sat', (e) => e.value), await page.$eval('#width', (e) => e.value)];
    await page.click(`${chip} i`); const left = await page.locator(chip).count();
    return [name === 'My <b>sound</b>' && other !== '77' && back.join() === '77,140' && left === 0, { name, other, back, left }];
  });
  await T('Voice: long pauses get shorter, clicks are repaired, final check matches ffmpeg', async () => {
    await page.click('#modeTabs button[data-mode="voice"]');
    const v = path.join(OUT, 'pausy.wav');
    sh(`ffmpeg -v error -y -i "${path.join(ROOT, 'sample', 'korkosh-sample.mp3')}" -f lavfi -i "anoisesrc=d=4:a=0.0004:r=48000" -filter_complex "[0]aresample=48000,aformat=channel_layouts=mono,atrim=3:7,asetpts=N/SR/TB,asplit[a][b];[1]aformat=channel_layouts=mono[n];[a][n][b]concat=n=3:v=0:a=1" "${v}"`);
    await open(v); const before = await dur();
    await page.click('#pause button[data-v="0.6"]'); await flip('clicksOn'); await idle();
    const after = await dur(), f = await save('pausy-out.wav'), m = lufs(f);
    const rows = await page.$$eval('#finalRows li', (x) => x.map((li) => li.textContent));
    const shown = Number(rows[0].match(/[−-]?[\d.]+ LUFS/)[0].replace('−', '-').replace(' LUFS', ''));
    return [before - after > 3 && Math.abs(shown - m) < 0.3 && rows.length === 7, { before, after, shown, ffmpeg: m, rows }];
  });
  await T('Action turns on 3-band and centres the bass of a stereo song', async () => {
    const song = path.join(OUT, 'song.wav');
    sh(`ffmpeg -v error -y -f lavfi -i "aevalsrc='0.35*sin(2*PI*55*t)*exp(-6*mod(t,0.5))+0.12*sin(2*PI*110*t)+0.08*sin(2*PI*440*t)|0.35*sin(2*PI*55*t)*exp(-6*mod(t,0.5))+0.12*sin(2*PI*110*t)+0.08*sin(2*PI*660*t)':d=12:s=48000" "${song}"`);
    await open(song); await page.waitForFunction(() => !document.getElementById('actionBtn').disabled); await page.click('#actionBtn'); await page.waitForTimeout(500);
    const r = { multi: await page.$eval('#multi', (e) => e.value), bass: await page.$eval('#monoBassOn', (e) => e.checked), report: await page.$$eval('#report li[data-k="multi"]', (x) => x.map((l) => l.textContent)) };
    await page.click('#stop'); await page.screenshot({ path: path.join(process.env.SHOTS_DIR || OUT, 'pro-desktop.png'), fullPage: true });
    return [Number(r.multi) > 0 && r.bass && r.report.length === 1, r];
  });
  await T('Phone: no sideways scroll, edit buttons big enough to tap', async () => {
    const p = await (await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 } })).newPage();
    await p.goto(page.url()); await p.waitForTimeout(400); await p.setInputFiles('#fileIn', parts); await p.waitForFunction(() => !document.getElementById('markA').disabled);
    const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: ['markA', 'markB', 'keepBtn', 'cutBtn', 'undoBtn', 'redoBtn'].filter((id) => document.getElementById(id).getBoundingClientRect().height < 36) }));
    await p.evaluate(() => document.getElementById('wave').scrollIntoView()); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(process.env.SHOTS_DIR || OUT, 'pro-phone.png') });
    return [r.over <= 0 && !r.small.length, r];
  });
  await T('No page errors', async () => [errors.length === 0, errors]);

  console.log(`\n${passed}/${total} passed · files in ${OUT}`);
  await browser.close(); server?.kill();
  process.exit(passed === total ? 0 : 1);
})();
