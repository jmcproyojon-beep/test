const { chromium } = require('playwright');
(async () => {
  const [,, ...ps] = process.argv;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const vp = process.env.MOBILE ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const pg = await b.newPage({ viewport: vp });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await pg.goto('file://' + process.cwd() + '/dist/index.html' + (process.env.HASH || ''));
  await pg.waitForTimeout(1500);
  for (const p of ps) {
    if (p.startsWith('#')) { await pg.evaluate(h => location.hash = h, p); await pg.waitForTimeout(1600); }
    else { await pg.evaluate(v => window.__jump && window.__jump(+v), p); await pg.waitForTimeout(900); }
    await pg.screenshot({ path: `/tmp/claude-0/s/966578025783/scratchpad/shot-${(process.env.MOBILE?'m':'d')}-${p.replace(/[#\/]/g,'_')}.png` });
  }
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no errors');
  await b.close();
})();
