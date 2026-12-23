// A8 engine: painted plates + hand-inked rig. Deterministic: every value is a function of time.
const W=1920,H=1080,PI=Math.PI,R=Math.PI/180;
const sin=Math.sin,cos=Math.cos,abs=Math.abs,min=Math.min,max=Math.max;
const cl=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
const ss=(x,a=0,b=1)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const out3=x=>1-Math.pow(1-cl(x),3);
const rnd=n=>{let x=Math.imul(n^0x9E3779B9,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16;return(x>>>0)/4294967296};
const IMG={},SPR={};
let BEAT=[],BOIL=0;
function beatAt(t){let i=0;if(t<=BEAT[0])return(t-BEAT[0])/.4725;while(i<BEAT.length-2&&BEAT[i+1]<=t)i++;return i+(t-BEAT[i])/(BEAT[i+1]-BEAT[i])}
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const bo=(n,a=1)=>(rnd(n*31+BOIL*977)-.5)*2*a; // line boil
function cam(g,cx,cy,z,fn){const hw=960/z,hh=540/z;cx=cl(cx,hw,W-hw);cy=cl(cy,hh,H-hh);g.save();g.translate(960,540);g.scale(z,z);g.translate(-cx,-cy);fn();g.restore()}
function plate(g,n){g.drawImage(IMG[n],0,0,W,H)}
function shimmer(g,n,y0,y1,t,a=5){const im=IMG[n],k=im.width/W;for(let y=y0;y<y1;y+=7){const d=(y-y0)/(y1-y0),o=a*(.3+d)*sin(t*2.3+y*.09)+a*.5*sin(t*3.7-y*.05);g.drawImage(im,0,y*k,im.width,7.5*k,o-6,y,W+12,7.6)}}
function wash(g,c,a,op='source-over'){g.save();g.globalCompositeOperation=op;g.globalAlpha=a;g.fillStyle=c;g.fillRect(-W,-H,3*W,3*H);g.restore()}
function glow(g,x,y,r,c,a=1,op='screen'){if(a<=0)return;g.save();g.globalCompositeOperation=op;g.globalAlpha=a;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(.4,c+'66');q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
function rays(g,x,y,t,a,c='#fff0b8',n=9,L=1900){g.save();g.globalCompositeOperation='screen';for(let i=0;i<n;i++){const an=i/n*2*PI+t*.05+rnd(i+5)*.4,w=.05+.06*rnd(i+50);const q=g.createRadialGradient(x,y,20,x,y,L);q.addColorStop(0,c);q.addColorStop(1,c+'00');g.globalAlpha=a*(.45+.3*sin(t*.9+i*2));g.fillStyle=q;g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(an-w)*L,y+sin(an-w)*L);g.lineTo(x+cos(an+w)*L,y+sin(an+w)*L);g.fill()}g.restore()}
function dust(g,t,n,c,a=.7,seed=0,up=1){g.save();for(let i=0;i<n;i++){const s=seed+i*7,z=.4+rnd(s);const x=((rnd(s+1)*2100+t*(12+20*rnd(s+2))+30*sin(t*.6+i))%2100)-90,y=H-(((rnd(s+3)*1200+up*t*(10+25*rnd(s+4)))%1200+1200)%1200)+60;g.globalAlpha=a*(.35+.65*abs(sin(t*.8+i*1.7)));g.fillStyle=c;g.beginPath();g.arc(x,y,1.2+3.2*z*rnd(s+5),0,7);g.fill()}g.restore()}
function rain(g,t,n,a=.4,x0=0,y0=0,w=W,h=H,len=46,c='#cfe4ff'){g.save();g.beginPath();g.rect(x0,y0,w,h);g.clip();g.strokeStyle=c;g.lineCap='round';for(let i=0;i<n;i++){const z=.5+.8*rnd(i+3),v=1300*z;const y=y0+((rnd(i+9)*h*1.3+t*v)%(h*1.3))-len,x=x0+((rnd(i+17)*w*1.1-(y-y0)*.1)%(w*1.1)+w*1.1)%(w*1.1);g.globalAlpha=a*z*.8;g.lineWidth=1.1*z+.5;g.beginPath();g.moveTo(x,y);g.lineTo(x-len*.1*z,y+len*z);g.stroke()}g.restore()}
function vignette(g,a=.45,c='8,10,28'){const q=g.createRadialGradient(960,520,520,960,540,1180);q.addColorStop(0,`rgba(${c},0)`);q.addColorStop(1,`rgba(${c},${a})`);g.fillStyle=q;g.fillRect(0,0,W,H)}
function grain(g){g.save();g.globalCompositeOperation='overlay';g.globalAlpha=.16;const ox=-rnd(BOIL+3)*200,oy=-rnd(BOIL+4)*200;g.translate(ox,oy);g.fillStyle=SPR.grainP;g.fillRect(0,0,W+220,H+220);g.restore()}
// ---------- character ----------
const HERO={hair:1,scarf:'#c9542a',scarf2:'#8f3718',skin:'#f4ead2',ink:'#17141a'};
function head(g,x,y,r,o={}){const d=o.dir||1,f=o.front?0:.34*d,lk=o.look||[0,0],ink=o.flat||o.ink||HERO.ink;g.save();g.translate(x,y);g.rotate((o.tilt||0)*R*(o.front?1:d));
 const circ=(rr)=>{g.beginPath();for(let i=0;i<=72;i++){const a=i/72*2*PI,q=rr*(1+.006*sin(a*3+rnd(BOIL)*6)+.004*sin(a*5+rnd(BOIL+9)*6));g[i?'lineTo':'moveTo'](cos(a)*q*.985,sin(a)*q)}g.closePath()};
 if(o.flat){circ(r);g.fillStyle=o.flat;g.fill()}else{
 if(o.rim){circ(r*1.0);g.lineWidth=r*.24;g.strokeStyle=o.rim;g.stroke()}
 circ(r);g.fillStyle=o.skin||HERO.skin;g.fill();
 g.save();circ(r);g.clip();g.fillStyle=o.shade||'rgba(120,92,96,.30)';g.beginPath();const sd=(o.lit||1);g.rect(-2*r,-2*r,4*r,4*r);g.arc(sd*.34*r,-.2*r,r*1.0,0,2*PI,true);g.fill();g.restore();
 circ(r);g.lineWidth=max(1.6,r*.075);g.strokeStyle=ink;g.stroke();
 if(!o.back){g.fillStyle=ink;const ex=(f+lk[0]*.16)*r,ey=(.10+lk[1]*.2)*r,sp=o.front?.34:.26;for(const s of[-1,1]){g.beginPath();const px=ex+s*sp*r,wd=(o.front?1:(s*d>0?.85:1));if(o.blink>.5){g.lineWidth=r*.06;g.lineCap='round';g.moveTo(px-r*.08,ey);g.quadraticCurveTo(px,ey+r*.05,px+r*.08,ey);g.stroke()}else{g.ellipse(px,ey,r*.072*wd*(o.wide||1),r*.105*(o.wide||1),0,0,7);g.fill()}}
  const m=o.mouth||0;g.lineWidth=max(1.4,r*.055);g.lineCap='round';g.beginPath();const mx=ex*1.05,my=.50*r,mw=(.13+.05*abs(m))*r;g.moveTo(mx-mw,my-m*.07*r);g.quadraticCurveTo(mx,my+m*.13*r,mx+mw,my-m*.07*r);g.stroke();
  if(o.tear){g.fillStyle='#bfe6ff';g.beginPath();g.ellipse(ex-sp*r,ey+r*(.2+.5*o.tear),r*.05,r*.09,0,0,7);g.fill()}}}
 if(o.hair!==0&&(o.hair||!o.hat)){const w=o.wind||0;g.fillStyle=o.flat||o.hairc||'#1c1720';g.beginPath();
  if(o.back){g.moveTo(-1.04*r,.35*r);g.bezierCurveTo(-1.25*r,-.9*r,-.5*r,-1.3*r,0,-1.27*r);g.bezierCurveTo(.6*r,-1.32*r,1.25*r,-.8*r,1.03*r,.35*r);for(let i=0;i<=7;i++){g.lineTo((.98-i*.28)*r,(.50+(i%2)*.17+bo(i+60,.02))*r)}}
  else{const F=[[-1.03,.12],[-1.2,-.45],[-1.0,-.98],[-.5,-1.27],[.1,-1.33],[.68,-1.16],[1.06,-.72],[1.05,-.02],[.9,-.25],[.78,-.52],[.62,-.18],[.4,-.58],[.12,-.22],[-.08,-.60],[-.4,-.25],[-.52,-.55],[-.8,-.2],[-.86,.14]];const m=o.front?1:d;F.forEach((p,i)=>{const sp=i>7?(w*.06*sin(o.t*7+i)):0;const X=(p[0]*m+bo(i+80,.012)+sp)*r,Y=(p[1]+bo(i+120,.012))*r;F[i].q=[X,Y]});const Q=F.map(p=>p.q);g.moveTo(...Q[0]);for(let i=1;i<8;i++){const a=Q[i],b=Q[i+1];i<7?g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2):g.lineTo(...a)}for(let i=8;i<14;i++){const a=Q[i-1],b=Q[i];g.quadraticCurveTo((a[0]+b[0])/2+.03*r,(a[1]+b[1])/2-.05*r,b[0],b[1])}g.quadraticCurveTo(-1.02*m*r,.18*r,...Q[0])
   }
  g.closePath();g.lineJoin='round';g.fill();g.lineWidth=r*.05;g.strokeStyle=o.flat||ink;g.stroke();
  if(!o.flat&&!o.back){g.strokeStyle=o.hl||'rgba(150,150,190,.5)';g.lineWidth=r*.05;g.lineCap='round';g.beginPath();g.arc(0,0,r*1.07,-2.15,-1.5);g.stroke()}}
 if(o.hat==='tupi'){g.fillStyle='#fbfaf2';g.strokeStyle=ink;g.lineWidth=r*.06;g.beginPath();g.moveTo(-.86*r,-.5*r);g.quadraticCurveTo(-.8*r,-1.22*r,0,-1.25*r);g.quadraticCurveTo(.8*r,-1.22*r,.86*r,-.5*r);g.quadraticCurveTo(0,-.72*r,-.86*r,-.5*r);g.fill();g.stroke()}
 if(o.hat==='cap'){g.fillStyle=o.hatc||'#3f6b74';g.strokeStyle=ink;g.lineWidth=r*.06;g.beginPath();g.moveTo(-.95*r,-.38*r);g.bezierCurveTo(-.95*r,-1.4*r,.95*r,-1.4*r,.95*r,-.38*r);g.lineTo(d*1.5*r,-.32*r);g.lineTo(d*.9*r,-.5*r);g.closePath();g.fill();g.stroke()}
 if(o.hat==='bun'){g.fillStyle='#231b22';g.beginPath();g.arc(-d*.75*r,-.8*r,.42*r,0,7);g.fill();g.beginPath();g.moveTo(-1.02*r,.1*r);g.bezierCurveTo(-1.2*r,-1.4*r,1.2*r,-1.4*r,1.02*r,-.05*r);g.quadraticCurveTo(.3*r,-.75*r,-1.02*r,.1*r);g.fill()}
 if(o.beard&&!o.flat){g.fillStyle='#f3f1ea';g.strokeStyle=ink;g.lineWidth=r*.05;g.beginPath();g.moveTo(-.55*r+f*r,.62*r);g.quadraticCurveTo(f*r*1.4,1.65*r,.62*r+f*r,.62*r);g.quadraticCurveTo(f*r,.78*r,-.55*r+f*r,.62*r);g.fill();g.stroke()}
 g.restore()}
function ik(ax,ay,bx,by,l1,l2,bend){let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy),D=cl(d,abs(l1-l2)+.01,l1+l2-.01);if(d>.001){dx*=D/d;dy*=D/d}const a=Math.acos(cl((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1)),b=Math.atan2(dy,dx)+bend*a;return[[ax+cos(b)*l1,ay+sin(b)*l1],[ax+dx,ay+dy]]}
// p: lean, lF/lB [hip,knee], aF/aB [sh,el] degrees (0=down,+ = forward), tF/tB world targets, hip:[x,y] for seated
function hero(g,x,y,S,p={}){const o={...HERO,...p},d=o.dir||1,L=.215*S,Tn=.27*S,A=.155*S,hr=.114*S,lw=max(2.2,.026*S);const V=(a,l)=>[d*sin(a*R)*l,cos(a*R)*l];
 const lF=o.lF||[7,0],lB=o.lB||[-7,0];const leg=l=>{const k=V(l[0],L),f=V(l[0]-l[1],L);return[k,[k[0]+f[0],k[1]+f[1]]]};
 let a=leg(lF),b=leg(lB);const hx=o.hip?o.hip[0]:x,hy=o.hip?o.hip[1]:y-max(a[1][1],b[1][1])-(o.lift||0)*S;
 const legs=[a,b].map(q=>q.map(c=>[hx+c[0],hy+c[1]]));if(o.fF)legs[0]=ik(hx,hy,o.fF[0],o.fF[1],L,L,-d);if(o.fB)legs[1]=ik(hx,hy,o.fB[0],o.fB[1],L,L,-d);
 const ln=(o.lean||0)*R,sx=hx+d*sin(ln)*Tn,sy=hy-cos(ln)*Tn,nx=sx+d*sin(ln)*.06*S,ny=sy-.055*S;const hdx=nx+d*sin(ln+(o.nod||0)*R)*hr*.8,hdy=ny-hr*.82;
 const arm=(q,t,bend)=>{if(t)return ik(sx,sy+.02*S,t[0],t[1],A,A,bend*d);const e=V(q[0],A),h=V(q[0]+q[1],A);return[[sx+e[0],sy+.02*S+e[1]],[sx+e[0]+h[0],sy+.02*S+e[1]+h[1]]]};
 const F=arm(o.aF||[8,10],o.tF,o.bF||1),B=arm(o.aB||[-8,10],o.tB,o.bB||1);
 const line=(pts,w,c)=>{g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(...pts[0]);if(pts.length===3){const[m0,m1,m2]=pts,k=.82;g.lineTo(mix(m0[0],m1[0],k),mix(m0[1],m1[1],k));g.quadraticCurveTo(m1[0]+bo(m1.s||9,.6),m1[1],mix(m1[0],m2[0],1-k),mix(m1[1],m2[1],1-k));g.lineTo(...m2)}else g.lineTo(...pts[1]);g.stroke()};
 const foot=q=>[q,[q[0]+d*.045*S,q[1]]],sh=[sx,sy+.02*S],hp=[hx,hy];
 const segs=[[[sh,...B],lw],[[hp,...legs[1]],lw],[foot(legs[1][1]),lw*1.25],[[hp,[sx,sy-.03*S]],lw*1.05],[[hp,...legs[0]],lw],[foot(legs[0][1]),lw*1.25]],front=[[[sh,...F],lw]];
 g.save();if(o.alpha!=null)g.globalAlpha*=o.alpha;const C=o.flat||o.ink;
 if(o.shadow!==0&&!o.flat&&!o.hip){g.save();g.globalAlpha*=o.shadow||.35;g.fillStyle='#12101c';g.beginPath();g.ellipse(hx-d*.02*S,y+.012*S,.17*S,.022*S,0,0,7);g.fill();g.restore()}
 if(o.rim&&!o.flat)for(const[s,w]of[...segs,...front])line(s,w+.014*S,o.rim);
 for(const[s,w]of segs)line(s,w,C);const dot=h=>{g.fillStyle=C;g.beginPath();g.arc(h[0],h[1],lw*.85,0,7);g.fill()};dot(B[1]);if(o.armOver!==1&&F[1][1]<sy){for(const[s,w]of front)line(s,w,C);dot(F[1])}
 if(o.robe&&!o.flat){g.fillStyle=o.robe;g.strokeStyle=C;g.lineWidth=lw*.45;g.beginPath();g.moveTo(sx-.05*S,sy);g.lineTo(sx+.05*S,sy);g.lineTo(hx+.085*S,hy+.09*S);g.lineTo(hx-.085*S,hy+.09*S);g.closePath();g.fill();g.stroke()}
 if(o.dup&&!o.flat){g.fillStyle=o.dup;g.strokeStyle=C;g.lineWidth=lw*.4;g.beginPath();g.moveTo(sx-d*.07*S,sy-.02*S);g.quadraticCurveTo(sx+d*.08*S,sy+.05*S,sx+d*.02*S,sy+.02*S);g.quadraticCurveTo(hx-d*.05*S,hy-.05*S,hx-d*.11*S+bo(5,1),hy+.02*S);g.closePath();g.fill();g.stroke()}
 if(o.scarf)scarf(g,nx,ny+.035*S,S,d,o,C,lw);
 head(g,hdx,hdy,hr,{...o,lit:o.litx||d,front:o.front,tilt:(o.tilt||0)+(o.lean||0)*.35});
 if(o.armOver===1||F[1][1]>=sy){for(const[s,w]of front)line(s,w,C);dot(F[1])}
 g.restore();return{hF:F[1],hB:B[1],head:[hdx,hdy],hr,hip:hp,sh}}
function scarf(g,x,y,S,d,o,C,lw){const w=o.wind==null?.35:o.wind,t=o.t||0;const tail=(len,ph,wd)=>{const n=9,up=[],dn=[];let px=x-d*.03*S,py=y;for(let i=0;i<=n;i++){const k=i/n,an=mix(80,mix(80,4,cl(w)),ss(k*1.6)),wv=sin(t*(3+5*w)-k*5+ph)*(.10+.32*w)*k;const ax=-d*cos(an*R),ay=sin(an*R);const st=len*S/n;if(i){px+=(ax*cos(wv)-ay*sin(wv)*-d*-1)*st;py+=(ay*cos(wv)+wv*.9)*st}const W2=wd*S*(.65+.5*k);up.push([px+ay*W2*.5,py-abs(ax)*W2*.5]);dn.push([px-ay*W2*.5,py+abs(ax)*W2*.5])}
   const P=()=>{g.beginPath();up.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));dn.slice().reverse().forEach(q=>g.lineTo(...q));g.closePath()};
   if(o.rim&&!o.flat){P();g.lineWidth=.022*S;g.strokeStyle=o.rim;g.lineJoin='round';g.stroke()}
   P();g.fillStyle=o.flat||(ph?o.scarf2:o.scarf);g.fill();if(!o.flat){g.strokeStyle='rgba(255,236,200,.55)';g.lineWidth=max(.8,.0045*S);for(const i of[2,4,6,8]){g.beginPath();g.moveTo(...up[i]);g.lineTo(...dn[i]);g.stroke()}g.beginPath();up.forEach((q,i)=>g[i?'lineTo':'moveTo']((q[0]+dn[i][0])/2,(q[1]+dn[i][1])/2));g.stroke();P();g.lineWidth=lw*.38;g.strokeStyle=C;g.stroke()}};
 const LL=o.tail||.30;tail(LL*.8,1.6,.05);tail(LL,0,.06);
 g.beginPath();g.ellipse(x,y-.012*S,.078*S,.04*S,-.12*d,0,7);if(o.rim&&!o.flat){g.lineWidth=.022*S;g.strokeStyle=o.rim;g.stroke()}g.fillStyle=o.flat||o.scarf;g.fill();if(!o.flat){g.lineWidth=lw*.4;g.strokeStyle=C;g.stroke();g.fillStyle=o.scarf2;g.beginPath();g.ellipse(x-d*.01*S,y+.012*S,.058*S,.016*S,-.12*d,0,7);g.fill()}}
// cycles; ph in beats. walk = one step per beat, run = one step per half beat
const STEP=.36,RSTEP=.66;
function walk(b,a=1){const s=sin(b*PI),c=cos(b*PI);const kn=v=>8+46*max(0,v);return{lF:[25*a*s+3,kn(c)*a],lB:[-25*a*s+3,kn(-c)*a],aF:[-22*a*s,14+8*s],aB:[22*a*s,14-8*s],lean:4*a,nod:2*sin(b*2*PI),lift:0}}
function run(b){const q=b*2,s=sin(q*PI),c=cos(q*PI);const kn=v=>18+78*max(0,v);return{lF:[42*s+14,kn(c)],lB:[-42*s+14,kn(-c)],aF:[-50*s,78],aB:[50*s,78],lean:17,lift:.035*abs(sin(q*PI+.4))}}
const march=b=>{const q=b,f=q-Math.floor(q),e=Math.floor(q)%2,k=sin(cl(f*1.6)*PI);return{lF:e?[34*k,46*k]:[-4,0],lB:e?[-4,0]:[34*k,46*k],aF:e?[-26*k,8]:[26*k,8],aB:e?[26*k,8]:[-26*k,8]}};
// ---------- props ----------
function buildSprites(){
 const gr=mk(256,256),gg=gr.getContext('2d'),id=gg.createImageData(256,256);for(let i=0;i<65536;i++){const v=128+(rnd(i)-.5)*110+(rnd((i>>9)*77+(i&255)>>2)-.5)*46;id.data.set([v,v,v,255],i*4)}gg.putImageData(id,0,0);SPR.grainP=document.createElement('canvas').getContext('2d').createPattern(gr,'repeat');
 for(const col of[0,1]){const c=mk(300,410),g=c.getContext('2d');g.fillStyle='#efe6cf';g.beginPath();g.moveTo(3,5);for(let i=0;i<=12;i++)g.lineTo(3+i*24.5,3+rnd(i)*5);for(let i=0;i<=16;i++)g.lineTo(296-rnd(i+30)*4,5+i*25);for(let i=0;i<=12;i++)g.lineTo(297-i*24.5,407-rnd(i+60)*6);g.closePath();g.fill();g.save();g.clip();
  g.fillStyle='rgba(150,120,70,.13)';for(let i=0;i<26;i++){g.beginPath();g.ellipse(rnd(i+200)*300,rnd(i+300)*410,8+40*rnd(i+400),5+18*rnd(i+500),rnd(i)*3,0,7);g.fill()}
  g.fillStyle='#191519';g.textAlign='center';g.font='700 50px "Hind Siliguri"';g.fillText('নিখোঁজ',150,56);
  g.fillStyle=col?'#f0b860':'#b9b4aa';g.fillRect(38,74,224,216);g.beginPath();g.rect(38,74,224,216);g.clip();
  g.fillStyle=col?'#e58f4e':'#97928a';g.fillRect(38,210,224,90);
  hero(g,150,0,560,{front:1,hip:[150,418],shadow:0,scarf:col?'#c9542a':'#6d6862',scarf2:col?'#8f3718':'#494541',skin:col?'#f8ecd0':'#eeeae2',wind:0,mouth:col?1:0,tail:.2,t:1,shade:'rgba(60,60,60,.28)'});g.restore();
  g.strokeStyle='#2a2428';g.lineWidth=3;g.strokeRect(38,74,224,216);g.lineCap='round';g.strokeStyle='rgba(40,34,38,.62)';g.lineWidth=6;for(let r=0;r<4;r++){let x=40;const yy=316+r*22,e=r==3?170:258;while(x<e){const w=12+rnd(r*20+x)*34;g.beginPath();g.moveTo(x,yy);g.lineTo(min(e,x+w),yy);g.stroke();x+=w+13}}
  SPR[col?'posterC':'poster']=c}}
function poster(g,x,y,w,rot=0,o={}){const h=w*410/300;g.save();g.translate(x,y);g.rotate(rot*R);if(o.sx!=null)g.scale(o.sx,1);if(o.alpha!=null)g.globalAlpha*=o.alpha;if(o.sh!==0){g.fillStyle='rgba(20,16,30,.30)';g.fillRect(-w/2+w*.03,-h/2+w*.035,w,h)}g.drawImage(SPR[o.c?'posterC':'poster'],-w/2,-h/2,w,h);if(o.tint){g.globalCompositeOperation='source-atop';}
 if(o.curl){g.fillStyle='rgba(40,30,40,.25)';g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2-w*o.curl,h/2);g.lineTo(w/2,h/2-w*o.curl);g.fill();g.fillStyle='#fbf5e4';g.beginPath();g.moveTo(w/2-w*o.curl,h/2);g.lineTo(w/2,h/2-w*o.curl);g.lineTo(w/2-w*o.curl*.8,h/2-w*o.curl*.8);g.fill()}
 if(o.dark){g.fillStyle=`rgba(18,14,50,${o.dark})`;g.fillRect(-w/2,-h/2,w,h)}g.restore()}
function sheet(g,x,y,w,a,fl,o={}){const c=cl(cos(fl)+.3,-1,1),h=w*1.36;g.save();g.translate(x,y);g.rotate(a);g.transform(c,sin(fl)*.28,0,1,0,0);if(o.alpha!=null)g.globalAlpha*=o.alpha;if(c>0)g.drawImage(SPR.poster,-w/2,-h/2,w,h);else{g.fillStyle='#e6dcc4';g.fillRect(-w/2,-h/2,w,h)}const k=abs(sin(fl))*.35+(o.dark||0);g.fillStyle=`rgba(${o.dc||'22,16,52'},${k})`;g.fillRect(-w/2,-h/2,w,h);if(o.rim){g.strokeStyle=o.rim;g.lineWidth=2;g.strokeRect(-w/2,-h/2,w,h)}g.restore()}
function swarm(g,t,n,o={}){const s0=o.seed||0,vx=o.vx||-380,vy=o.vy||60;for(let i=0;i<n;i++){const s=s0+i*13,z=(o.z0||.35)+(o.z1||.9)*Math.pow(rnd(s),2.2);const span=2500,x=((rnd(s+1)*span+t*vx*z)%span+span)%span-290,y=((rnd(s+2)*1400+t*vy*z+40*sin(t*1.3+i))%1400+1400)%1400-160;sheet(g,x,y,(o.w||110)*z,sin(t*1.1*z+i)*.7,t*(1.6+2*rnd(s+4))+i,{dark:o.dark,dc:o.dc,rim:o.rim,alpha:o.alpha})}}
function bird(g,x,y,s,ph,c='#fffaf0',c2='#d9cdbb'){const f=sin(ph);g.save();g.translate(x,y);g.lineJoin='round';g.fillStyle=c2;g.beginPath();g.moveTo(-.1*s,0);g.quadraticCurveTo(-.35*s,-.55*s*f-.1*s,-.95*s,-.55*s*f);g.quadraticCurveTo(-.4*s,-.1*s*f,.15*s,.08*s);g.fill();g.fillStyle=c;g.beginPath();g.moveTo(-.62*s,.1*s);g.quadraticCurveTo(0,-.12*s,.5*s,-.05*s);g.lineTo(.68*s,0);g.quadraticCurveTo(.2*s,.2*s,-.62*s,.1*s);g.fill();g.beginPath();g.moveTo(.22*s,0);g.quadraticCurveTo(.1*s,-.7*s*f-.1*s,-.35*s,-1.0*s*f);g.quadraticCurveTo(-.3*s,-.2*s*f,-.12*s,.05*s);g.fill();g.restore()}
// rickshaw sprite 2008x1376, ground at 1370, faces right
function rickshaw(g,x,y,w,b,o={}){const k=w/2008,d=o.dir||1;g.save();g.translate(x,y-(o.parked?0:abs(sin(b*2*PI))*3*k*2));g.scale(d*k,k);g.translate(-1004,-1370);if(!o.parked)g.rotate(sin(b*2*PI)*.002);
 g.save();g.globalAlpha*=.38;g.fillStyle='#12101c';g.beginPath();g.ellipse(1050,1372,960,26,0,0,7);g.fill();g.restore();
 g.drawImage(IMG.rickshaw,0,0);
 if(!o.empty){hero(g,0,0,780,{hip:[770,668],dir:1,fF:[925,930],fB:[890,935],robe:'#f6f3ea',hat:'tupi',hair:0,beard:1,scarf:null,shadow:0,skin:'#ead2ad',rim:o.rim,tF:o.laugh?[930,250+20*sin(b*PI*2)]:[905,425],armOver:1,aB:[24,40],lean:3,mouth:o.laugh?1:-.3,tilt:4*sin(b*PI)});if(!o.laugh){g.strokeStyle='#3a3a44';g.lineWidth=22;g.lineCap='round';g.beginPath();g.moveTo(912,440);g.lineTo(900,392);g.stroke();g.fillStyle='#8c8f9a';g.beginPath();g.arc(897,380,25,0,7);g.fill();g.strokeStyle='#17141a';g.lineWidth=6;g.stroke()}
  const c=b*PI*1.5;hero(g,0,0,950,{hip:[1085,628],dir:1,lean:30,fF:[1205+90*cos(c),1085+90*sin(c)],fB:[1205-90*cos(c),1085-90*sin(c)],tF:[1385,585],tB:[1370,575],hat:'cap',hatc:'#355f8a',hair:0,scarf:'#3f86a8',scarf2:'#28566e',skin:'#e6c79c',rim:o.rim,shadow:0,wind:.6,t:o.t||0,tail:.22,mouth:o.laugh?1:0})}
 if(!o.parked){g.strokeStyle='rgba(240,240,250,.55)';g.lineWidth=7;for(const[cx,cy,r]of[[425,1085,225],[1730,1085,222]])for(let i=0;i<3;i++){const a=b*2.4+i*2.1;g.beginPath();g.arc(cx,cy,r*(.6+.18*i),a,a+.55);g.stroke()}}
 if(o.shout){const q=o.shout;for(const[sx,sg]of[[10,-1],[350,1]])for(let i=0;i<3;i++){const r=70+i*70+(1-q)*60;g.globalAlpha=cl(q*1.2-i*.18);g.strokeStyle=o.wave||'#fff3c8';g.lineWidth=12;g.beginPath();g.arc(sx,130,r,sg>0?-.6:PI-.6,sg>0?.6:PI+.6);g.stroke()}}
 g.restore()}
function horn(g,x,y,r,sh){// close loudspeaker mouth
 g.save();g.translate(x+bo(1,sh),y+bo(2,sh));const q=g.createRadialGradient(-r*.2,-r*.2,r*.05,0,0,r);q.addColorStop(0,'#2b2c36');q.addColorStop(.35,'#555865');q.addColorStop(.8,'#8d919d');q.addColorStop(1,'#b9bcc4');g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.lineWidth=r*.05;g.strokeStyle='#17141a';g.stroke();g.lineWidth=r*.02;for(const k of[.78,.5]){g.beginPath();g.arc(0,0,r*k,0,7);g.stroke()}g.fillStyle='#b4b7c0';g.beginPath();g.arc(0,0,r*.17,0,7);g.fill();g.stroke();g.save();g.globalAlpha=.35;g.fillStyle='#15131f';g.beginPath();g.arc(0,0,r,.1,PI*.9);g.arc(-r*.15,-r*.3,r*1.0,PI*.8,.25,true);g.fill();g.restore();g.restore()}
const FOLK=[{hat:'cap',hatc:'#7a4e3a',scarf:'#6a7f52',scarf2:'#4b5b39',skin:'#ecd3ac'},{hat:'bun',scarf:null,dup:'#b8476a',skin:'#f0dcb8'},{hat:'tupi',scarf:null,robe:'#dfe6e4',skin:'#e3c49a'},{hair:1,scarf:'#4d6f9c',scarf2:'#34506f',skin:'#ecd8b6'},{hat:'bun',scarf:null,dup:'#3f8f86',skin:'#e9cba2'},{hat:'cap',hatc:'#41556b',scarf:null,robe:'#b9a27a',skin:'#e8cda4'}].map(f=>({hair:0,...f}));
function phone(g,x,y,s,a=1){g.save();g.translate(x,y);g.rotate(-.2);g.fillStyle='#17141a';g.fillRect(-.03*s,-.055*s,.06*s,.11*s);g.fillStyle='#bfe9ff';g.fillRect(-.023*s,-.046*s,.046*s,.09*s);g.restore();glow(g,x,y,.22*s,'#7fc8ff',.4*a)}

let LAY=null;function layer(g,a,fn,off=[0]){if(!LAY)LAY=mk(W,H);const c=LAY.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,W,H);c.setTransform(g.getTransform());fn(c);g.save();g.setTransform(1,0,0,1,0,0);for(const[i,o]of off.entries()){g.globalAlpha=a/(i+1);g.drawImage(LAY,o,0)}g.restore()}
function hornCU(g,s,cx,cy,k){const sh=5*s.hp,z=k*(1+.035*s.hp);g.save();g.translate(cx+bo(1,sh),cy+bo(2,sh));g.rotate(bo(3,.012));const I=IMG.rickshaw,px=189;g.save();g.translate((px-178)*z,0);for(const m of[-1,1]){g.save();g.scale(-m,1);g.drawImage(I,0,0,168,290,-px*z,-125*z,168*z,290*z);g.restore()}g.restore();g.drawImage(I,166,0,45,290,-12*z,-125*z,45*z,290*z);g.drawImage(I,210,185,14,105,32*z,60*z,14*z,105*z);g.restore()}
