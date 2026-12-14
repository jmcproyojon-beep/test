import * as esbuild from 'esbuild';
import fs from 'fs';

const r = await esbuild.build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false,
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
