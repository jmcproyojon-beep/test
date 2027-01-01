// Render index.html (a page with window.renderAt(t) and window.DEMO) to out/video.mp4 with headless Chromium.
//   node render.mjs [--workers 3] [--stills 5,30,60] [--scale 0.5] [--from 0 --to 10]
// Each worker renders a contiguous range of frames to its own segment; the segments are joined losslessly and
// muxed with out/audio.wav when it exists.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn, execFileSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const TAG = process.argv.includes('--v') ? 'v_' : 'h_';
const WORKERS = +arg('workers', 3), SCALE = +arg('scale', 1), STILLS = arg('stills', null);
fs.mkdirSync(path.join(DIR, 'out'), { recursive: true });

const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webm': 'video/webm', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => server.listen(0, ok));
const PAGE_URL = `http://127.0.0.1:${server.address().port}/index.html${process.argv.includes('--v') ? '?v' : ''}`;
const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-accelerated-2d-canvas'] });

async function openPage() {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(PAGE_URL); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  return page;
}
const grab = (page, t) => page.evaluate(async ([t, s]) => { await window.renderAt(t); const c = document.getElementById('c'); if (s === 1) return c.toDataURL('image/jpeg', 0.93); const o = document.createElement('canvas'); o.width = c.width * s; o.height = c.height * s; o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.9); }, [t, SCALE]);

if (STILLS) {
  const page = await openPage();
  for (const s of STILLS.split(',')) { const t = +s; const d = await grab(page, t); fs.writeFileSync(path.join(DIR, 'out', `${TAG}still_${t.toFixed(2)}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log('still', t); }
  await browser.close(); server.close(); process.exit(0);
}
const page0 = await openPage();
const { fps, duration } = await page0.evaluate(() => window.DEMO); await page0.close();
const T0 = +arg('from', 0), T1 = +arg('to', duration);
const f0 = Math.round(T0 * fps), f1 = Math.round(T1 * fps), N = f1 - f0;
console.log(`rendering ${N} frames (${T0}-${T1}s) with ${WORKERS} workers`);
let done = 0; const t0 = Date.now();
async function worker(w) {
  const a = f0 + Math.floor(N * w / WORKERS), b = f0 + Math.floor(N * (w + 1) / WORKERS), out = path.join(DIR, 'out', `${TAG}seg${w}.mp4`);
  const page = await openPage();
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) {
    const d = await grab(page, f / fps); const buf = Buffer.from(d.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise((ok) => ff.stdin.once('drain', ok));
    if (++done % 150 === 0) console.log(`${done}/${N}  ${((Date.now() - t0) / done).toFixed(0)} ms/frame`);
  }
  ff.stdin.end(); await new Promise((ok) => ff.on('close', ok)); await page.close();
  return out;
}
const segs = await Promise.all([...Array(WORKERS).keys()].map(worker));
await browser.close(); server.close();
fs.writeFileSync(path.join(DIR, 'out', `${TAG}segs.txt`), segs.map((s) => `file '${s}'`).join('\n'));
const audio = path.join(DIR, 'out', 'audio.wav'), final = path.join(DIR, 'out', `${TAG}video.mp4`);
const args = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(DIR, 'out', `${TAG}segs.txt`)];
if (fs.existsSync(audio) && T0 === 0) args.push('-ss', '0', '-i', audio, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest');
else args.push('-c', 'copy');
execFileSync('ffmpeg', [...args, '-movflags', '+faststart', final]);
console.log('wrote', final, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
