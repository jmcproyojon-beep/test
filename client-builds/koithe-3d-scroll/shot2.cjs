// Screenshot the scroll story: node shot2.cjs [mobile]
const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/966578025783/scratchpad/s2';
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const mob = process.argv[2] === 'mobile';
  const b = await chromium.launch();
  const pg = await b.newPage(mob ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) errs.push(m.text()); });
  await pg.goto('file://' + process.cwd() + '/dist/index.html');
  await pg.waitForTimeout(2500);
  const H = await pg.evaluate(() => document.documentElement.scrollHeight);
  const tag = mob ? 'm' : 'd';
  const fr = (process.env.FR || '0,0.04,0.09,0.14,0.2,0.25,0.31,0.37,0.43,0.5,0.56,0.62,0.68,0.74,0.8,0.87,0.95').split(',').map(Number);
  for (const f of fr) {
    await pg.evaluate((y) => { window.__lenis ? window.__lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); }, Math.round(f * (H - (mob ? 844 : 900))));
    await pg.waitForTimeout(1400);
    await pg.screenshot({ path: `${OUT}/${tag}-home-${f}.png` });
  }
  for (const h of (process.env.ROUTES || '#/menu,#/product/salted-cream-cold-brew,#/blog,#/stores').split(',')) {
    await pg.evaluate((x) => (location.hash = x), h); await pg.waitForTimeout(2200);
    await pg.screenshot({ path: `${OUT}/${tag}-${h.replace(/[#\/]/g, '_')}.png` });
  }
  console.log('height', H, errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
