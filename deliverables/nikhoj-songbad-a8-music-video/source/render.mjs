import{createRequire}from'module';import fs from'fs';import http from'http';import path from'path';import{spawn}from'child_process';
const pw=createRequire('/opt/')('playwright');const[,,k,a,b]=process.argv;const FPS=24;
const root=path.resolve('web');const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURI(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0);await new Promise(r=>srv.on('listening',r));
const br=await pw.chromium.launch();const p=await br.newPage({viewport:{width:1920,height:1080}});let bad=0;p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});
await p.goto(`http://localhost:${srv.address().port}/index.html`);await p.waitForFunction('window.ready||window.err',null,{timeout:90000});
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r',''+FPS,'-i','-','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','medium','-crf','19','-maxrate','6M','-bufsize','12M','-g','48','-threads','2','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',`seg/${k}.mp4`],{stdio:['pipe','inherit','inherit']});
for(let f=+a;f<+b;f++){const d=Buffer.from(await p.evaluate(t=>frame(t,.95),f/FPS),'base64');if(!ff.stdin.write(d))await new Promise(r=>ff.stdin.once('drain',r));if((f-a)%240==0)console.log(k,f-a,b-a)}
ff.stdin.end();const c=await new Promise(r=>ff.on('close',r));await br.close();srv.close();console.log('done',k,'ffmpeg',c,'errors',bad);process.exit(c||bad?1:0)
