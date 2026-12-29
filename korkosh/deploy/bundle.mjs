// Puts the CSS, the app and both workers inside index.html, so that opening the page is one request:
// if the page arrives, the app works. Usage: node bundle.mjs <site folder> (needs esbuild on the path).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
const swap = (text, from, to) => {
  if (text.split(from).length !== 2) throw new Error(`Expected exactly one: ${from}`);
  return text.replace(from, () => to);
};
const build = (file, ...flags) => execFileSync('esbuild', [join(dir, file), '--minify-whitespace', '--minify-syntax', '--charset=utf8', '--target=es2022', ...flags], { encoding: 'utf8', maxBuffer: 1e8 });

// A worker started from a blob has no folder of its own, so its vendor files are addressed from the site root.
const worker = swap(build('js/worker.js', '--bundle', '--format=esm', '--external:../vendor/*'), 'import("../vendor/rnnoise/rnnoise.js")', 'import(self.location.origin+"/vendor/rnnoise/rnnoise.js")');
const mp3 = swap(build('js/mp3worker.js'), 'importScripts("../vendor/lame/lame.min.js")', 'importScripts(self.location.origin+"/vendor/lame/lame.min.js")');

writeFileSync(join(dir, 'js/app.tmp.js'), [
  ['./worker.js', worker], ['./mp3worker.js', mp3],
].reduce((s, [name, code]) => swap(s, `new URL('${name}', import.meta.url)`, `URL.createObjectURL(new Blob([${JSON.stringify(code)}], { type: 'text/javascript' }))`), readFileSync(join(dir, 'js/app.js'), 'utf8')));
const app = build('js/app.tmp.js', '--bundle', '--format=esm');
const css = build('css/korkosh.css', '--loader:.css=css');
if (/<\/script/i.test(app) || /<\/style/i.test(css)) throw new Error('A closing tag inside the bundle would end it early');

let html = readFileSync(join(dir, 'index.html'), 'utf8');
html = swap(html, '<link rel="stylesheet" href="css/korkosh.css">', `<style>${css}</style>`);
html = swap(html, '<script type="module" src="js/app.js" onerror="korkoshFailed()"></script>', `<script type="module">${app}</script>`);
writeFileSync(join(dir, 'index.html'), html);
