const { chromium } = require('playwright');
const S = '/tmp/claude-0/s/966578025783/scratchpad/';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  const run = async (vp, tag) => {
    const pg = await b.newPage({ viewport: vp });
    pg.on('pageerror', e => errs.push(tag + ' ' + e.message));
    await pg.goto('file://' + process.cwd() + '/dist/index.html');
    await pg.waitForTimeout(1500);
    for (const p of [0, 0.39, 0.8]) { await pg.evaluate(v => window.__jump(v), p); await pg.waitForTimeout(1300); await pg.screenshot({ path: `${S}f-${tag}-${p}.png` }); }
    await pg.evaluate(() => location.hash = '#/menu'); await pg.waitForTimeout(2500);
    await pg.mouse.wheel(0, 700); await pg.waitForTimeout(1500);
    await pg.screenshot({ path: `${S}f-${tag}-menu.png` });
    if (tag === 'd') { await pg.click('.chip[data-f="Signature Macchiato"]'); await pg.waitForTimeout(1400); await pg.screenshot({ path: `${S}f-${tag}-filter.png` }); }
    await pg.evaluate(() => location.hash = '#/product/golden-bubble-milk-tea'); await pg.waitForTimeout(2500);
    await pg.click('.seg[data-g="Size"] button:nth-child(2)'); await pg.click('.tops-sel button[data-t="cream"]');
    await pg.click('#addBtn'); await pg.waitForTimeout(1200);
    await pg.screenshot({ path: `${S}f-${tag}-product.png` });
    await pg.click('#cartBtn'); await pg.waitForTimeout(900); await pg.screenshot({ path: `${S}f-${tag}-cart.png` });
    await pg.click('#checkout'); await pg.waitForTimeout(700);
    await pg.fill('#coName', 'Test'); await pg.fill('#coPhone', '01711-000000'); await pg.click('#placeBtn'); await pg.waitForTimeout(700);
    await pg.screenshot({ path: `${S}f-${tag}-done.png` });
    if (tag === 'm') { await pg.click('.mx'); await pg.waitForTimeout(400); await pg.click('#burger'); await pg.waitForTimeout(800); await pg.screenshot({ path: `${S}f-${tag}-nav.png` }); }
    await pg.close();
  };
  await run({ width: 1440, height: 900 }, 'd');
  await run({ width: 390, height: 844 }, 'm');
  console.log(errs.length ? errs.join('\n') : 'no page errors');
  await b.close();
})();
