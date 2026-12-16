const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { execSync } = require('child_process');
const path = require('path');
const DIR = __dirname, OUT = path.join(DIR, 'out'), SH = path.join(DIR, 'shots');
const R = []; let base;
const log = (name, ok, detail) => { R.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + ' :: ' + JSON.stringify(detail)); };
const sh = (c) => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
function measure(f) {
  const pr = JSON.parse(sh(`ffprobe -v error -show_entries stream=sample_rate,channels,bits_per_sample,codec_name,bit_rate:format=duration -of json "${f}"`));
  let eb = ''; try { eb = execSync(`ffmpeg -hide_banner -nostats -i "${f}" -af ebur128=peak=true -f null - 2>&1`, { encoding: 'utf8' }); } catch (e) { eb = e.stdout || ''; }
  const I = +(eb.match(/I:\s+(-?[\d.]+) LUFS/g) || ['']).pop().replace(/[^\d.-]/g, '');
  const tp = +(eb.match(/Peak:\s+(-?[\d.]+) dBFS/g) || ['']).pop().replace(/[^\d.-]/g, '');
  const s = pr.streams[0];
  return { codec: s.codec_name, sr: +s.sample_rate, ch: s.channels, bits: s.bits_per_sample, kbps: s.bit_rate ? Math.round(s.bit_rate / 1000) : undefined, dur: +(+pr.format.duration).toFixed(3), lufs: I, truePeak: tp };
}
function rms(f, a, b, extra = '') { const o = execSync(`ffmpeg -hide_banner -i "${f}" -af "atrim=${a}:${b}${extra},astats=metadata=0" -f null - 2>&1`, { encoding: 'utf8' }); return +(o.match(/RMS level dB: (-?[\d.inf]+)/) || [0, 'NaN'])[1]; }
(async () => {
  const b = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY }, args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1000 }, ignoreHTTPSErrors: true, acceptDownloads: true, permissions: ['microphone'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const status = () => p.$eval('#status', e => e.textContent.trim());
  const waitReady = async (ms = 180000) => { await p.waitForTimeout(700); const t0 = Date.now(); while (Date.now() - t0 < ms) { const [st, pr] = await p.evaluate(() => [document.getElementById('status').textContent.trim(), getComputedStyle(document.getElementById('prog')).display]); if (/^Ready/.test(st) && pr === 'none') return st; await p.waitForTimeout(400); } return 'TIMEOUT ' + await status(); };
  const pageTo = async (n) => { await p.locator('#pageSel button', { hasText: n }).first().click(); await p.waitForTimeout(250); };
  const jsClick = (sel, text) => p.evaluate(([sel, text]) => { const els = [...document.querySelectorAll(sel)].filter(e => !text || e.textContent.replace(/\s+/g,' ').includes(text)); const el = els.find(e => e.offsetParent) || els[els.length - 1]; if (!el) throw new Error('no ' + sel + ' ' + text); el.click(); }, [sel, text]);
  const tab = async (t) => { await jsClick('.gtab', t).catch(() => {}); await p.waitForTimeout(250); };
  const pick = async (id, text) => { await jsClick(`#${id} button`, text); await p.waitForTimeout(250); };
  const sw = async (label, on) => p.evaluate(([label, on]) => { const els = [...document.querySelectorAll(`button.switch[aria-label="${label} on/off"]`)]; const el = els.find(e => e.offsetParent) || els[els.length - 1]; if ((el.getAttribute('aria-checked') === 'true') !== on) el.click(); return el.getAttribute('aria-checked'); }, [label, on]).then(async r => { await p.waitForTimeout(300); return r; });
  const setRange = async (id, v) => { await p.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [id, String(v)]); await p.waitForTimeout(200); };
  const exList = () => p.$eval('#exList', e => e.innerText.replace(/\n/g, ' | '));
  const exportAs = async (name, btn = '#download') => { await pageTo('Export'); await waitReady(); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 240000 }), jsClick(btn)]); const f = path.join(OUT, name + path.extname(d.suggestedFilename())); await d.saveAs(f); return { f, suggested: d.suggestedFilename() }; };
  const load = async (file) => { await p.setInputFiles('#fileIn', file); return waitReady(); };
  const T = async (name, fn) => { try { await fn(); } catch (e) { log(name, false, String(e.message || e).slice(0, 300)); } };

  await p.goto('https://gfxmentor.com/awaz/', { waitUntil: 'load', timeout: 90000 });

  await T('05 load', async () => { await waitReady(); await load(path.join(DIR, 'noisy.wav')); const { f } = await exportAs('r3-base'); base = f; });
  await T('09c Phone Call recheck', async () => { await pageTo('Clean'); await tab('Tone'); const before = await p.evaluate(() => [...document.querySelectorAll('button.switch')].filter(b => /EQ|Tone|Low cut/.test(b.getAttribute('aria-label'))).map(b => b.getAttribute('aria-label') + '=' + b.getAttribute('aria-checked'))); while ((await p.$eval('#pName', e => e.textContent.trim())) !== 'Phone Call') { await p.evaluate(() => document.getElementById('presetNext').click()); await p.waitForTimeout(200); } await p.waitForTimeout(800); const st = await waitReady(); const list = await exList(); const { f } = await exportAs('r3-phone'); const hi = rms(f, 1.5, 9, ',highpass=f=5000'), lo = rms(f, 1.5, 9, ',lowpass=f=250'), hiB = rms(base, 1.5, 9, ',highpass=f=5000'), loB = rms(base, 1.5, 9, ',lowpass=f=250'); log('09c Phone Call: lows and highs cut vs Natural', hi < hiB - 6 || lo < loB - 6, { switches: before, status: st, list, highs5k: [hiB, hi], lows250: [loB, lo] }); while ((await p.$eval('#pName', e => e.textContent.trim())) !== 'Natural') { await p.evaluate(() => document.getElementById('presetNext').click()); await p.waitForTimeout(150); } await waitReady(); });
  await T('12b Width with Stereo export', async () => { await pageTo('Export'); await pick('x_ch', 'Stereo'); await pageTo('Effects'); await tab('Space'); await sw('Width', true); await sw('Choir', true); await waitReady(); const { f } = await exportAs('r3-width'); const m = measure(f); const side = +execSync(`ffmpeg -hide_banner -i "${f}" -af "pan=mono|c0=0.5*c0-0.5*c1,astats=metadata=0" -f null - 2>&1`, { encoding: 'utf8' }).match(/RMS level dB: (-?[\d.inf]+)/)[1]; log('12b Width + Choir with Stereo export gives a real stereo image', m.ch === 2 && side > -60, { ...m, sideRMS_dB: side, list: await exList() }); });
  await T('21b mode panels', async () => { const r = {}; for (const m of ['Basic', 'FX', 'Advanced']) { await jsClick('#modeSel button', m); await p.waitForTimeout(700); await p.screenshot({ path: path.join(SH, `r3-mode-${m}.png`) }); r[m] = await p.evaluate(() => [...document.querySelectorAll('section,.panel,.rack,#fxPanel,#basicPanel,#cleanAz')].filter(e => e.offsetParent).map(e => e.id || e.className).slice(0, 8)); } log('21b Basic / FX / Advanced show different panels', JSON.stringify(r.Basic) !== JSON.stringify(r.FX), r); });
  log('99 page errors', errs.length === 0, errs.slice(0, 5));
  require('fs').writeFileSync(path.join(DIR, 'results3.json'), JSON.stringify(R, null, 1));
  await b.close();
})();
