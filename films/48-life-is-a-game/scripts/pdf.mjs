// Prints output/storyboard.html (made by deliver.py) to the storyboard PDF, plus one page as a PNG for checking.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const D = new URL('../output/', import.meta.url).pathname;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.goto('file://' + D + 'storyboard.html'); await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: D + 'final/Full_13_Scene_Storyboard.pdf', preferCSSPageSize: true, printBackground: true });
const s = await p.$$('section'); await s[5].screenshot({ path: D + 'sb.png' }); await b.close();
