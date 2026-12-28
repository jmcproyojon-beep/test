import {createRequire} from 'module'; const {chromium}=createRequire('/')('playwright');
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1920,height:1080}}); await p.goto('file://'+process.cwd()+'/thumb.html'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(300);
await p.screenshot({path:'output/YouTube_Thumbnail_Kon_AI_1920x1080.png'}); await b.close();
