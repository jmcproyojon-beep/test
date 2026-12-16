// Browser test: node korkosh/tests/e2e.cjs  (needs Playwright + Chromium, ffmpeg; starts its own server)
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const OUT = fs.mkdtempSync(path.join(require('os').tmpdir(), 'korkosh-e2e-'));
const SHOTS = process.env.SHOTS_DIR || OUT;
const PORT = 5199;
const results = [];
const log = (name, ok, detail) => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} :: ${JSON.stringify(detail)}`); };
const sh = (cmd) => execSync(cmd, { encoding: 'utf8', maxBuffer: 64 << 20 });
const measure = (f) => {
  const p = JSON.parse(sh(`ffprobe -v error -show_entries stream=codec_name,sample_rate,channels,bits_per_sample:format=duration -of json "${f}"`));
  const e = sh(`ffmpeg -hide_banner -nostats -i "${f}" -af ebur128=peak=true -f null - 2>&1`);
  const num = (re) => Number(e.match(re).pop().replace(/[^\d.-]/g, ''));
  const s = p.streams[0];
  return { codec: s.codec_name, sr: +s.sample_rate, ch: s.channels, bits: s.bits_per_sample, dur: +(+p.format.duration).toFixed(3), lufs: num(/I:\s+(-?[\d.]+) LUFS/g), tp: num(/Peak:\s+(-?[\d.]+) dBFS/g) };
};
const rms = (f, a, b, extra = '') => Number(sh(`ffmpeg -hide_banner -i "${f}" -af "${extra}atrim=${a}:${b},astats=metadata=0" -f null - 2>&1`).match(/Overall[\s\S]*?RMS level dB: (-?[\d.inf]+)/)[1]);

// A 3-minute stereo "song": different parts left and right, a kick, bass, chords and hiss.
const makeSong = (f, secs = 180) => sh(`ffmpeg -v error -y -f lavfi -i "aevalsrc='0.35*sin(2*PI*55*t)*exp(-6*mod(t,0.5))+0.12*sin(2*PI*110*t)+0.08*sin(2*PI*440*t)*(0.6+0.4*sin(2*PI*0.25*t))+0.05*sin(2*PI*1320*t)|0.35*sin(2*PI*55*t)*exp(-6*mod(t,0.5))+0.12*sin(2*PI*110*t)+0.08*sin(2*PI*660*t)*(0.6+0.4*cos(2*PI*0.25*t))+0.05*sin(2*PI*2640*t)':s=44100:d=${secs}" -f lavfi -i "anoisesrc=c=pink:a=0.01:d=${secs}:r=44100" -filter_complex "[1]aformat=channel_layouts=stereo[n];[0][n]amix=inputs=2:normalize=0,volume=-6dB" -b:a 256k "${f}"`);

(async () => {
  const server = spawn(process.execPath, [path.join(ROOT, 'serve.mjs'), '--port', String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 600));
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ['microphone'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push(m.text()); });

  const ready = async () => { await page.waitForFunction(() => /^Ready/.test(document.getElementById('status').textContent), null, { timeout: 60000 }); return page.$eval('#status', (e) => e.textContent); };
  const idle = async () => { await page.waitForTimeout(800); await page.waitForFunction(() => document.getElementById('workBadge').hidden, null, { timeout: 180000 }); };
  const exportAs = async (name) => {
    await idle();
    await page.waitForFunction(() => !document.getElementById('download').disabled);
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 180000 }), page.click('#download')]);
    const f = path.join(OUT, name); await d.saveAs(f);
    const status = await page.$eval('#status', (e) => e.textContent);
    return { f, suggested: d.suggestedFilename(), status };
  };
  const seg = async (id, v) => { await page.click(`#${id} button[data-v="${v}"]`); };
  const preset = async (id) => { await page.click(`#presets button[data-id="${id}"]`); };
  const T = async (name, fn) => { try { await fn(); } catch (e) { log(name, false, String(e.message).slice(0, 300)); } };

  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SHOTS, 'korkosh-empty.png') });

  const song = path.join(OUT, 'song.mp3');
  makeSong(song);

  await T('a 3-minute song plays at once after opening', async () => {
    const t0 = Date.now();
    await page.setInputFiles('#fileIn', song);
    await page.waitForFunction(() => !document.getElementById('play').disabled, null, { timeout: 20000 });
    const openMs = Date.now() - t0;
    await page.click('#play'); await page.waitForTimeout(1500);
    const t1 = await page.$eval('#tNow', (e) => e.textContent);
    const mom = await page.$eval('#mMom', (e) => e.textContent);
    await page.screenshot({ path: path.join(SHOTS, 'korkosh-playing.png') });
    log('a 3-minute song plays at once after opening', openMs < 6000 && t1 !== '0:00.0' && /\d/.test(mom), { openMs, timeAfterPlay: t1, liveLufs: mom, dur: await page.$eval('#tDur', (e) => e.textContent) });
  });

  await T('A/B (B key), loop, seek, live meters', async () => {
    await page.keyboard.press('b');
    const before = await page.$eval('#ab button[data-ab="before"]', (e) => e.getAttribute('aria-pressed'));
    const label = await page.$eval('#screenLabel', (e) => e.textContent);
    await page.keyboard.press('b');
    await page.click('#loop');
    const loop = await page.$eval('#loop', (e) => e.getAttribute('aria-pressed'));
    const box = await page.locator('#wave').boundingBox();
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
    await page.waitForTimeout(400);
    const t2 = await page.$eval('#tNow', (e) => e.textContent);
    const gr = await page.$eval('#mGr', (e) => e.textContent);
    await page.click('#loop');
    log('A/B (B key), loop, seek, live meters', before === 'true' && /^Original/.test(label) && loop === 'true' && /^1:3/.test(t2) && Number(gr) > 0, { before, label, loop, afterSeekToMiddle: t2, gainReduction: gr });
  });

  await T('EQ move redraws the curve and marks the preset custom', async () => {
    const a = await page.$eval('#eqCurve', (c) => c.toDataURL());
    await page.$eval('#eq0', (e) => { e.value = '8'; e.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(200);
    const b = await page.$eval('#eqCurve', (c) => c.toDataURL());
    const pressed = await page.$$eval('#presets button[aria-pressed="true"]', (x) => x.length);
    log('EQ move redraws the curve and marks the preset custom', a !== b && pressed === 0, { curveChanged: a !== b, presetsPressed: pressed });
    await preset('balanced');
  });

  await T('song export (Balanced): stereo WAV 24-bit at −14 LUFS / −1 dBTP', async () => {
    await page.click('#stop');
    const { f, suggested, status } = await exportAs('song-balanced.wav');
    const m = measure(f);
    const side = rms(f, 10, 20, 'pan=mono|c0=0.5*c0-0.5*c1,');
    log('song export (Balanced): stereo WAV 24-bit at −14 LUFS / −1 dBTP', m.ch === 2 && m.bits === 24 && Math.abs(m.lufs + 14) <= 0.5 && m.tp <= -0.9 && side > -40 && Math.abs(m.dur - 180) < 0.05, { suggested, status, ...m, sideRmsDb: side });
  });

  await T('Loud preset: −9 LUFS, MP3 320', async () => {
    await preset('loud');
    const target = await page.$eval('#target button[aria-pressed="true"]', (e) => e.dataset.v);
    await seg('format', 'mp3');
    const { f, suggested } = await exportAs('song-loud.mp3');
    const m = measure(f);
    log('Loud preset: −9 LUFS, MP3 320', target === '-9' && m.codec === 'mp3' && m.ch === 2 && Math.abs(m.lufs + 9) <= 0.7 && m.tp <= -0.3 && /\.mp3$/.test(suggested), { target, suggested, ...m });
    await seg('format', 'wav24'); await preset('balanced');
  });

  await T('settings are remembered after a reload; Reset restores defaults', async () => {
    await preset('warm');
    await page.reload(); await page.waitForTimeout(600);
    const kept = await page.$eval('#presets button[aria-pressed="true"]', (e) => e.dataset.id);
    await page.click('#resetBtn');
    const reset = await page.$eval('#presets button[aria-pressed="true"]', (e) => e.dataset.id);
    log('settings are remembered after a reload; Reset restores defaults', kept === 'warm' && reset === 'balanced', { afterReload: kept, afterReset: reset });
  });

  let base;
  await T('voice mode: sample cleaned, mono, −14 LUFS', async () => {
    await page.click('#modeTabs button[data-mode="voice"]');
    await page.click('[data-act="sample"]');
    await ready();
    await page.waitForFunction(() => /Done/.test(document.getElementById('cleanState').textContent), null, { timeout: 60000 });
    const { f } = await exportAs('voice.wav'); base = f;
    const m = measure(f);
    const sampleRaw = path.join(ROOT, 'sample', 'korkosh-sample.mp3');
    const nIn = rms(sampleRaw, 0.1, 1.2), nOut = rms(f, 0.1, 1.2);
    log('voice mode: sample cleaned, mono, −14 LUFS', m.ch === 1 && Math.abs(m.lufs + 14) <= 0.5 && m.tp <= -0.9 && nOut < nIn - 25, { ...m, noiseFloorIn: nIn, noiseFloorOut: nOut });
    await page.screenshot({ path: path.join(SHOTS, 'korkosh-voice.png') });
  });

  await T('noise switch off raises the noise floor', async () => {
    await page.click('label.switch:has(#noiseOn)');
    await page.waitForFunction(() => /Off|Done/.test(document.getElementById('cleanState').textContent));
    const { f } = await exportAs('noise-off.wav');
    const off = rms(f, 0.1, 1.2), on = rms(base, 0.1, 1.2);
    log('noise switch off raises the noise floor', off > on + 15, { on, off });
    await page.click('label.switch:has(#noiseOn)');
  });

  await T('stereo video: picture shows, WAV length equals the video', async () => {
    await page.click('#modeTabs button[data-mode="song"]');
    const vid = path.join(OUT, 'clip.mp4');
    sh(`ffmpeg -v error -y -f lavfi -i testsrc2=s=640x360:r=25:d=6 -i "${song}" -filter_complex "[1]atrim=0:6[a]" -map 0 -map "[a]" -c:v libx264 -pix_fmt yuv420p -c:a aac -t 6 "${vid}"`);
    await page.setInputFiles('#fileIn', vid);
    await ready();
    const shown = await page.$eval('#video', (e) => !e.hidden);
    await page.waitForTimeout(800);
    const { f } = await exportAs('video.wav');
    const m = measure(f);
    log('stereo video: picture shows, WAV is 6.000 s and stereo', shown && Math.abs(m.dur - 6) < 0.001 && m.ch === 2, m);
    await page.screenshot({ path: path.join(SHOTS, 'korkosh-video.png') });
  });

  await T('record from the microphone', async () => {
    await page.click('#recBtn'); await page.waitForTimeout(3000);
    const label = await page.$eval('#recLabel', (e) => e.textContent);
    await page.click('#recBtn');
    const st = await ready();
    log('record from the microphone (fake device, 3 s)', /^Stop 0:0[23]/.test(label) && /0:0[23]/.test(st), { label, status: st });
  });

  await T('dark theme and phone layout', async () => {
    await page.click('#themeBtn'); await page.waitForTimeout(300);
    const theme = await page.$eval('html', (e) => e.dataset.theme);
    await page.screenshot({ path: path.join(SHOTS, 'korkosh-dark.png') });
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await page.screenshot({ path: path.join(SHOTS, 'korkosh-phone.png'), fullPage: true });
    await page.click('#themeBtn');
    log('dark theme and phone layout (390 px, no sideways scroll)', theme === 'dark' && overflow <= 0, { theme, overflow });
  });

  log('no page errors', errors.length === 0, errors.slice(0, 5));
  await browser.close();
  server.kill();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed · files in ${OUT}`);
  process.exit(failed ? 1 : 0);
})();
