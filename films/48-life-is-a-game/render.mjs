// node render.mjs --stills 1,5,9 | --from 0 --to 122.4 [--workers 4] [--page index.html] [--out frames]
// Every frame leaves the browser as a lossless PNG at the native pixel grid. Existing frames are kept, so a render can resume.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'); const DIR = path.dirname(new URL(import.meta.url).pathname), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const PAGE = arg('page', 'index.html'), OUT = path.join(DIR, 'output', arg('out', 'frames')), FPS = 30; fs.mkdirSync(OUT, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((k) => srv.listen(0, k));
const br = await chromium.launch({ args: ['--no-sandbox', '--disable-accelerated-2d-canvas'] });
const open = async () => { const p = await br.newPage(); p.on('pageerror', (e) => console.error('PAGE', e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); return p; };
const grab = async (p, t) => Buffer.from((await p.evaluate((t) => { window.renderAt(t); return document.getElementById('c').toDataURL('image/png'); }, t)).split(',')[1], 'base64');
const st = arg('stills'); if (st) { const p = await open(); const S = path.join(DIR, 'output', 'stills'); fs.mkdirSync(S, { recursive: true }); for (const s of st.split(',')) { try { fs.writeFileSync(path.join(S, (+s).toFixed(2).padStart(6, '0') + '.png'), await grab(p, +s)); } catch (e) { console.error(s, e.message.split('\n')[0]); } } }
else { const a = Math.round(arg('from', 0) * FPS), b = Math.round(arg('to', 122.4) * FPS), n = +arg('workers', 4); let q = a; await Promise.all([...Array(n)].map(async () => { const p = await open(); while (q < b) { const f = q++, o = path.join(OUT, String(f).padStart(5, '0') + '.png'); if (fs.existsSync(o)) continue; fs.writeFileSync(o + '.t', await grab(p, f / FPS)); fs.renameSync(o + '.t', o); } })); console.log('frames', a, b); }
await br.close(); srv.close();
