import * as esbuild from 'esbuild';
import fs from 'fs';

const r = await esbuild.build({
  entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', write: false,
  target: 'es2020', legalComments: 'none', loader: { '.png': 'dataurl', '.jpg': 'dataurl' },
});
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const uri = (f) => 'data:image/png;base64,' + fs.readFileSync('src/assets/' + f).toString('base64');
let html = fs.readFileSync('src/index.html', 'utf8')
  .replaceAll('{{MARK_ICON}}', uri('koi-mark.png'))
  .replaceAll('{{LOGO_WHITE}}', uri('koi-logo-white.png'))
  .replaceAll('{{LOGO_BLACK}}', uri('koi-logo-black.png'));
html = html.replace(/<!--APP-->[\s\S]*<!--\/APP-->/, () => `<script>${js}</script>`);
fs.mkdirSync('dist/images', { recursive: true });
fs.writeFileSync('dist/index.html', html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');

// Single-file version: every frame, photo and the loop video inlined as data URIs.
const M = 'dist/media', mime = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4' };
const d64 = (p) => `data:${mime[p.split('.').pop()]};base64,` + fs.readFileSync(p).toString('base64');
const frames = {};
for (const dir of ['beans', 'brew', 'layers', 'swirl', 'beans-m', 'brew-m', 'layers-m', 'swirl-m']) if (fs.existsSync(`${M}/${dir}`)) for (const f of fs.readdirSync(`${M}/${dir}`).sort()) frames[`${dir}/${f}`] = d64(`${M}/${dir}/${f}`);
let one = html;
for (const f of ['float.mp4', 'float.jpg', 'cup.jpg', 'grounds.jpg', 'bean.png']) one = one.split(`media/${f}`).join(d64(`${M}/${f}`));
one = one.replace('<body', () => `<script>window.__MEDIA=${JSON.stringify(frames)}</script>\n<body`);
fs.writeFileSync('dist/koithe-single.html', one);
console.log('dist/koithe-single.html', (one.length / 1048576).toFixed(1) + ' MB');
