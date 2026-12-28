import {createRequire} from 'module'; const {chromium}=createRequire('/')('playwright'); const b=await chromium.launch();
for(const [h,w,H,o] of [['',1920,1080,'YouTube_Thumbnail_Kon_AI_v2_1920x1080'],['#t',1080,1920,'Shorts_Cover_Kon_AI_1080x1920']]){ const p=await b.newPage({viewport:{width:w,height:H}}); await p.goto('file://'+process.cwd()+'/thumb.html'+h); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({path:`output/${o}.png`}); await p.screenshot({path:`output/${o}.jpg`,type:'jpeg',quality:93}); }
await b.close();
