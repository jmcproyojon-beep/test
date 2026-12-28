// SVG logos (lobehub icons, MIT) -> 480 px app tiles + bare marks
import {createRequire} from 'module'; import fs from 'fs'; const {chromium}=createRequire('/')('playwright'); const b=await chromium.launch(); const p=await b.newPage({viewport:{width:480,height:480}});
fs.mkdirSync('work/tiles',{recursive:true});
for(const f of fs.readdirSync('logos').filter(f=>f.endsWith('.svg'))){ const s=fs.readFileSync('logos/'+f,'utf8'),n=f.slice(0,-4),dark=['grok','capcut'].includes(n);
 await p.setContent(`<style>*{margin:0}body{background:transparent}.t{width:480px;height:480px;border-radius:112px;background:${dark?'linear-gradient(160deg,#2a2d36,#07080b)':'linear-gradient(160deg,#fff,#e4ebfa)'};color:${dark?'#fff':'#0b0d14'};display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 4px ${dark?'rgba(255,255,255,.22)':'rgba(255,255,255,.9)'}}svg{width:296px;height:296px}</style><div class=t>${s}</div>`);
 await p.screenshot({path:`work/tiles/${n}.png`,omitBackground:true}); }
await b.close();
