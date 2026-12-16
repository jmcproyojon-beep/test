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
const measure = (f) => {
  const p = JSON.parse(execSync(`ffprobe -v error -show_entries stream=sample_rate,channels,bits_per_sample:format=duration -of json "${f}"`, { encoding: 'utf8' }));
  const e = execSync(`ffmpeg -hide_banner -nostats -i "${f}" -af ebur128=peak=true -f null - 2>&1`, { encoding: 'utf8' });
  const num = (re) => Number(e.match(re).pop().replace(/[^\d.-]/g, ''));
  return { sr: +p.streams[0].sample_rate, ch: p.streams[0].channels, bits: p.streams[0].bits_per_sample, dur: +(+p.format.duration).toFixed(3), lufs: num(/I:\s+(-?[\d.]+) LUFS/g), tp: num(/Peak:\s+(-?[\d.]+) dBFS/g) };
};
const rms = (f, a, b) => Number(execSync(`ffmpeg -hide_banner -i "${f}" -af "atrim=${a}:${b},astats=metadata=0" -f null - 2>&1`, { encoding: 'utf8' }).match(/RMS level dB: (-?[\d.inf]+)/)[1]);

(async () => {
  const server = spawn(process.execPath, [path.join(ROOT, 'serve.mjs'), '--port', String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 600));
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ['microphone'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push(m.text()); });

  const ready = async () => { await page.waitForFunction(() => /^Ready/.test(document.getElementById('status').textContent), null, { timeout: 120000 }); return page.$eval('#status', (e) => e.textContent); };
  const exportAs = async (name) => { await page.waitForFunction(() => !document.getElementById('download').disabled); const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]); const f = path.join(OUT, name); await d.saveAs(f); return { f, suggested: d.suggestedFilename() }; };
  const seg = async (id, v) => { await page.click(`#${id} button[data-v="${v}"]`); };
  const T = async (name, fn) => { try { await fn(); } catch (e) { log(name, false, String(e.message).slice(0, 300)); } };

  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.screenshot({ path: path.join(SHOTS, 'korkosh-empty.png') });

  let base;
  await T('sample loads, cleans and exports at −14 LUFS / −1 dBTP', async () => {
    await page.click('[data-act="sample"]');
    const st = await ready();
    const { f, suggested } = await exportAs('sample.wav'); base = f;
    const m = measure(f);
    const sampleRaw = path.join(ROOT, 'sample', 'korkosh-sample.mp3');
    const nIn = rms(sampleRaw, 0.1, 1.2), nOut = rms(f, 0.1, 1.2);
    log('sample loads, cleans and exports at −14 LUFS / −1 dBTP', m.sr === 48000 && m.bits === 24 && m.ch === 1 && Math.abs(m.lufs + 14) <= 0.5 && m.tp <= -0.9 && nOut < nIn - 25, { status: st, suggested, ...m, noiseFloorIn: nIn, noiseFloorOut: nOut });
    await page.screenshot({ path: path.join(SHOTS, 'korkosh-ready.png') });
  });

  await T('play, original (B key), level-match, seek, stop', async () => {
    await page.click('#play'); await page.waitForTimeout(1200);
    const t1 = await page.$eval('#tNow', (e) => e.textContent);
    await page.keyboard.press('b');
    const bypass = await page.$eval('#bypass', (e) => e.getAttribute('aria-pressed'));
    await page.screenshot({ path: path.join(SHOTS, 'korkosh-playing-original.png') });
    await page.keyboard.press('b');
    const box = await page.locator('#wave').boundingBox();
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
    await page.waitForTimeout(300);
    const t2 = await page.$eval('#tNow', (e) => e.textContent);
    await page.click('#stop');
    const t3 = await page.$eval('#tNow', (e) => e.textContent);
    log('play, original (B key), level-match, seek, stop', t1 !== '0:00.0' && bypass === 'true' && /^0:0[5-6]/.test(t2) && t3 === '0:00.0', { afterPlay: t1, bypass, afterSeekToMiddle: t2, afterStop: t3 });
  });

  await T('noise switch off raises the noise floor', async () => {
    await page.click('label.switch:has(#noiseOn)');
    await page.waitForTimeout(500); await ready();
    const { f } = await exportAs('noise-off.wav');
    const off = rms(f, 0.1, 1.2), on = rms(base, 0.1, 1.2);
    log('noise switch off raises the noise floor', off > on + 15, { on, off });
    await page.click('label.switch:has(#noiseOn)'); await page.waitForTimeout(500); await ready();
  });

  await T('podcast loudness, −2 dB, 16-bit, keep channels', async () => {
    await seg('target', '-16'); await seg('ceiling', '-2'); await seg('bits', '16');
    await page.waitForTimeout(500); await ready();
    const { f } = await exportAs('podcast.wav');
    const m = measure(f);
    log('podcast loudness, −2 dB, 16-bit', Math.abs(m.lufs + 16) <= 0.5 && m.tp <= -1.9 && m.bits === 16, m);
    await seg('target', '-14'); await seg('ceiling', '-1'); await seg('bits', '24'); await page.waitForTimeout(500); await ready();
  });

  await T('settings are remembered after a reload', async () => {
    await page.fill('#strength', '40'); await page.dispatchEvent('#strength', 'change');
    await page.reload(); await page.waitForTimeout(500);
    const v = await page.$eval('#strength', (e) => e.value);
    await page.click('#resetBtn');
    const reset = await page.$eval('#strength', (e) => e.value);
    log('settings are remembered after a reload; Reset restores defaults', v === '40' && reset === '85', { afterReload: v, afterReset: reset });
  });

  await T('stereo video: picture shows, WAV length equals the video', async () => {
    const vid = path.join(OUT, 'clip.mp4');
    execSync(`ffmpeg -v error -y -f lavfi -i testsrc2=s=640x360:r=25:d=6 -f lavfi -i "sine=f=300:d=6,aformat=channel_layouts=stereo" -i "${path.join(ROOT, 'sample', 'korkosh-sample.mp3')}" -filter_complex "[2]atrim=0:6,aformat=channel_layouts=stereo[a]" -map 0 -map "[a]" -c:v libx264 -pix_fmt yuv420p -c:a aac -t 6 "${vid}"`);
    await seg('channels', 'keep');
    await page.setInputFiles('#fileIn', vid);
    const st = await ready();
    const shown = await page.$eval('#video', (e) => !e.hidden);
    await page.waitForTimeout(800);
    const { f } = await exportAs('video.wav');
    const m = measure(f);
    log('stereo video: picture shows, WAV is 6.000 s and stereo', shown && Math.abs(m.dur - 6) < 0.001 && m.ch === 2, { status: st, ...m });
    await page.screenshot({ path: path.join(SHOTS, 'korkosh-video.png') });
    await seg('channels', 'mono'); await page.waitForTimeout(500); await ready();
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
