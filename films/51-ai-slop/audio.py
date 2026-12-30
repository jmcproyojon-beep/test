"""Mix: narrator, three CC0 cues (FreePD) and effects made in code. Times come from cues.js, so they follow the voice."""
import json,re,subprocess,numpy as np
SR=48000; J=open('cues.js',encoding='utf-8').read(); P=json.loads(re.search(r'window\.P=(\[.*?\]);\n',J,re.S)[1]); D=float(re.search(r'FILM_DUR=([\d.]+)',J)[1]); VE=float(re.search(r'VOICE_END=([\d.]+)',J)[1]); N=int(D*SR)
at=lambda i:P[i]['t']; en=lambda i:P[i]['e']; wd=lambda i,j:P[i]['w'][j][1]; rg=np.random.default_rng(5)
def rd(p,ss=0,d=None): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(ss)]+(['-t',str(d)] if d else [])+['-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
T=lambda d:np.arange(int(d*SR))/SR; n_=lambda x:x/np.abs(x).max()
def bp(x,lo,hi): f=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(f/(1+(q/hi)**4)/(1+(lo/np.maximum(q,1))**4),len(x))
ns=lambda d:rg.normal(size=int(d*SR))
def whoosh(d=.4,a=300,b=3500): t=np.linspace(0,1,int(d*SR)); x=ns(d); return n_((bp(x,a,b/3)*(1-t)+bp(x,b/3,b)*t)*np.sin(np.pi*t**.7)**2)
def rip(d=.55): t=T(d); e=np.repeat(rg.uniform(.2,1,int(d*90)+2),SR//90+1)[:len(t)]; return n_(bp(ns(d),900,9000)*e*np.minimum(1,t*60)*np.exp(-np.maximum(0,t-d*.7)*18))
def slap(): t=T(.16); return n_(bp(ns(.16),300,5200)*np.exp(-t*55)+.6*np.sin(2*np.pi*130*t)*np.exp(-t*40))
def rust(d=.22): t=T(d); return n_(bp(ns(d),1800,9000)*np.sin(np.pi*t/d)**2*np.repeat(rg.uniform(.1,1,int(d*60)+2),SR//60+1)[:len(t)])
def pop(f=420): t=T(.1); return n_(np.sin(2*np.pi*np.cumsum(f*(2.4)**(t/.1))/SR)*np.exp(-t*22)*np.minimum(1,t*600))
def boom(d=1.1,f=46): t=T(d); return n_(np.sin(2*np.pi*np.cumsum(f+80*np.exp(-t*20))/SR)*np.exp(-t*3.6)+.25*bp(ns(d),80,900)*np.exp(-t*14))
def ting(f=2100,d=.9): t=T(d); return n_(sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*q) for k,a,q in ((1,1,5),(1.51,.6,7),(2.43,.5,9),(3.9,.25,14)))*np.minimum(1,t*2000))
def bikebell():
    o=np.zeros(int(1.2*SR))
    for s in (0,.09,.18,.5,.59,.68): x=ting(2350,.45)*(.9 if s<.4 else .7); k=int(s*SR); o[k:k+len(x)]+=x[:len(o)-k]
    return n_(o)
def bub(d=1.):
    o=np.zeros(int(d*SR))
    for s in np.sort(rg.uniform(0,d-.09,int(d*16))): x=pop(rg.uniform(300,900))[:int(.06*SR)]*rg.uniform(.3,1); k=int(s*SR); o[k:k+len(x)]+=x
    return n_(o)
def scratch(): t=T(.5); f=700+1500*np.abs(np.sin(2*np.pi*3.1*t)); return n_((np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*.4+bp(ns(.5),800,6000))*np.exp(-t*4)*np.minimum(1,t*200)*(np.abs(np.sin(2*np.pi*3.1*t))**.5))
def glitch(d=.35): t=T(d); k=np.repeat(rg.uniform(120,3800,int(d*45)+2),SR//45+1)[:len(t)]; g=np.repeat(rg.integers(0,2,int(d*45)+2),SR//45+1)[:len(t)]; return n_((np.sign(np.sin(2*np.pi*k*t))*.6+ns(d)*.4)*g*np.exp(-t*3))
def melt(d=1.9): t=T(d); return n_(np.sin(2*np.pi*np.cumsum(420*np.exp(-t*1.5)+18*np.sin(2*np.pi*5*t))/SR)*np.sin(np.pi*t/d)*.7+.3*bp(ns(d),100,700)*np.sin(np.pi*t/d))
def riser(d=1.2): t=np.linspace(0,1,int(d*SR)); return n_((bp(ns(d),300,2500)*(1-t)+bp(ns(d),2500,9000)*t)*t**2.2+.25*np.sin(2*np.pi*np.cumsum(160+700*t**2)/SR)*t**2)
def click(): t=T(.05); return n_(bp(ns(.05),1500,7000)*np.exp(-t*260)+.5*np.sin(2*np.pi*240*t)*np.exp(-t*90))
def key(): t=T(.06); return n_(bp(ns(.06),1800,8000)*np.exp(-t*rg.uniform(260,360))+.5*np.sin(2*np.pi*rg.uniform(180,240)*t)*np.exp(-t*90))
def rattle(d=.6): t=T(d); return n_(bp(ns(d),1500,6500)*(np.sin(2*np.pi*11*t)>.55)*np.exp(-t*2)+.4*ting(1500,d)*(np.sin(2*np.pi*11*t)>.8))
def creak(d=.8): t=T(d); f=170+60*np.sin(2*np.pi*1.3*t)+30*rg.normal()*t; return n_(np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*np.repeat(rg.uniform(0,1,int(d*70)+2),SR//70+1)[:len(t)]*np.sin(np.pi*t/d)*.5+bp(ns(d),400,2000)*.3*np.sin(np.pi*t/d))
def machine(d): t=T(d); return n_((np.sin(2*np.pi*58*t)+.5*np.sin(2*np.pi*117*t))*(.6+.4*np.sin(2*np.pi*4.2*t))+.9*bp(ns(d),200,2400)*(np.sin(2*np.pi*4.2*t)>.7)+.2*bp(ns(d),2000,6000))*np.minimum(1,t*6)*np.minimum(1,(d-t)*4)
def buzz(): t=T(.4); return n_(np.tanh(3*np.sin(2*np.pi*104*t))*np.exp(-t*6)*np.minimum(1,t*300))
def shine(): return n_(sum(np.concatenate([np.zeros(int(i*.06*SR)),ting(1300*1.26**i,.9)*.8,np.zeros(int((4-i)*.06*SR))])[:int(1.1*SR)] for i in range(5)))
def tock(): t=T(.09); return n_(np.sin(2*np.pi*760*t)*np.exp(-t*70)+.4*np.sin(2*np.pi*1900*t)*np.exp(-t*110))
E=[]; e=lambda t,x,g,pan=0:E.append((t,x,g,pan))
# 1
e(0,glitch(.3),.16); e(.02,boom(),.5); e(wd(0,2)-.3,glitch(.25),.13); e(.8,melt(),.16); e(at(1)-.12,whoosh(),.16)
for i in range(18): e(wd(1,2)+i*.075,tock(),.05+.002*i,(-1)**i*.4)
e(en(1)-.28,boom(1.2,42),.55); e(en(1)-.26,slap(),.2)
SC=[at(2)-.3,at(7)-.2,at(14)-.18,at(21)-.2,at(28)-.25,at(35)-.3,at(44)-.2]
for i,t in enumerate(SC): e(t,rip() if i in(0,4) else whoosh(.42,300,5000),.26 if i in(0,4) else .13); e(t+.03,rust(.3),.07)
# 2
e(at(2),slap(),.09); e(at(3)-.1,rust(),.12); e(wd(4,3)-.05,pop(300),.14); e(wd(4,4)-.05,slap(),.24); e(at(5)-.15,whoosh(.45),.12); e(at(5)+.15,boom(.6,60),.22); e(at(5),pop(),.12); e(at(6)-.05,rattle(),.16); e(at(6),pop(520),.1); e(en(6)-.6,riser(.95),.09)
# 3
e(at(7)+.05,pop(),.12); e(wd(7,3)-.5,whoosh(.7,200,2500),.08); e(wd(7,3)+.2,ting(1500),.09)
for i in range(22):
    if at(8)+i/9<at(9): e(at(8)+i/9,rust(.12) if i%2 else pop(300+rg.uniform(0,500)),.055,rg.uniform(-.6,.6))
e(wd(8,5)-.1,slap(),.16); e(at(9)-.1,whoosh(),.12); e(at(9),pop(),.12)
for i in range(5): e(at(10)+i*.29,whoosh(.24,700,7000),.09); e(at(10)+i*.29+.05,tock(),.04)
for i in (11,12,13): e(at(i)-.1,whoosh(.2,700,7000),.08); e(at(i)+.06,slap(),.22); e(at(i)+.08,pop(420+60*(i-11)),.2)
# 4
for i in range(3): e(at(14)+i*.12,rust(.14),.08,(i-1)*.5); e(at(14)+.45+i*.14,pop(360+i*70),.1,(i-1)*.5)
e(wd(14,2)-.05,slap(),.2); e(at(15)-.05,whoosh(),.11); e(at(15)+.25,boom(.5,70),.2); e(wd(16,2),rust(),.1)
for i in range(14): e(wd(17,2)+i/9+.18,rust(.08),.07,-.5); e(wd(17,2)+i/9+.19,slap(),.045,-.5)
e(wd(17,4),slap(),.2); e(wd(17,3),creak(.7),.05); e(at(18),pop(),.1); e(wd(19,1)-.02,ting(2600,1.2),.24,.5); e(wd(19,1)+.12,ting(2600,.6),.1,.5); e(at(20),shine(),.1); e(at(20)+.06,slap(),.14)
# 5
e(at(21),slap(),.09); e(wd(21,1),pop(),.12); e(at(22)-.1,whoosh(),.12)
for i in (0,2,3): e(at(23)+.3+i*.22,pop(420+i*90),.12)
e(wd(24,2),slap(),.14); e(wd(24,2)+.1,ting(1800,.6),.08)
for k,d in enumerate((0,.12,.24,.36,.5)): e(at(25)+d+.2,slap(),.15); e(at(25)+d+.2,pop(260+k*70),.08)
e(at(26)-.03,glitch(.45),.15); e(at(27)-.25,whoosh(),.1); e(at(27),bub(en(27)-at(27)),.13); e(wd(27,3),pop(240),.2); e(wd(27,3)+.02,bub(.3),.14); e(wd(27,5),pop(200),.2); e(en(27)-.12,scratch(),.26); e(en(27)-.06,boom(.8,50),.32)
# 6
e(at(28)-.05,rattle(.4),.1); e(wd(28,1)-.12,creak(),.13); e(wd(28,1),shine(),.13); e(wd(28,1),boom(1.4,44),.35); e(at(29)-.05,machine(at(31)-at(29)+.05),.10)
for i in range(6): e(at(29)+.3+i*.62,pop(300+i*50),.06); e(at(29)+.55+i*.62,tock(),.07,.5)
e(wd(29,1),slap(),.12); e(at(30)+.12,slap(),.12); [e(wd(30,2)+.15+i*.13,rust(.14),.1,(i-1)*.5) for i in range(3)]
[e(at(31)+.1+i*.03,tock(),.035,rg.uniform(-.7,.7)) for i in range(24)]; e(at(31),rust(.3),.12); e(at(32)-.05,boom(1.4,40),.6); e(at(32)-.03,slap(),.25)
[e(at(33)-.05+i*.07,rust(.12),.08,rg.uniform(-.5,.5)) for i in range(5)]; [e(wd(33,1)+.08+i*.1,rip(.16),.15,rg.uniform(-.5,.5)) for i in range(5)]; [e(wd(33,1)+.12+i*.1,slap(),.13) for i in range(5)]; e(wd(34,2),pop(260),.16); e(wd(34,2)-.05,slap(),.12)
# 7
e(at(35),pop(260),.12); e(wd(35,3),whoosh(.5,200,1800),.12); e(at(36)-.02,boom(1.,50),.5); e(at(36),slap(),.25); e(at(37),rust(),.1); e(at(38)+.13,boom(.5,75),.32); e(at(38)+.13,ting(900,.5),.09); e(at(38)+.3,pop(),.1); e(wd(38,3),ting(2000),.12)
[e(at(39)+i*.36,glitch(.09),.045) for i in range(6)]; [e(at(39)+i*.36,click(),.08) for i in range(6)]; e(wd(39,4)+.1,ting(2000),.12); [e(at(40)-.05+i*.07,rust(.16),.09,rg.uniform(-.6,.6)) for i in range(6)]; e(at(40)+.1,shine(),.08)
e(at(41)-.15,bikebell(),.16,.3); e(at(42)+.55,bikebell(),.07,-.6); e(at(41),slap(),.1); [e(at(42)-.05+i*.05,pop(360+i*60),.10,(i-3.5)/5) for i in range(8)]; [e(at(43)-.05+i*.05,pop(300+i*45),.10,(i-3.5)/5) for i in range(8)]
# 8
x=T(at(45)-at(44)); e(at(44)-.05,n_(bp(ns(len(x)/SR),700,3500)*(.5+.5*np.sin(2*np.pi*9*x)))*np.minimum(1,(x[-1]-x)*3),.05); e(at(45)+.05,ting(2500,.7),.1); e(at(45)+.2,slap(),.2); e(at(45)+.25,shine(),.11); e(wd(45,0)+.05,slap(),.1); e(wd(45,3),pop(),.1)
e(at(46)-.05,whoosh(),.1); e(at(46)+.35,pop(),.12); e(at(47),pop(300),.2); e(at(47)+.02,slap(),.12); e(at(48)-.2,whoosh(.3),.09); [e(at(48)-.08+i/18,key(),.12) for i in range(13)]; e(at(48)+.92,click(),.2); e(at(48)+.98,ting(1700,.5),.08)
e(at(49)-.05,rust(.3),.1); e(at(49)+.25,slap(),.1); [e(at(49)+.4+i*.3,rust(.13),.05) for i in range(6)]; e(at(50),pop(240),.16); e(wd(50,2),slap(),.16); e(VE-.9,riser(1.0),.13)
g=VE+.12; o=g+1.45
# 9, 10
e(g,glitch(.5),.2); e(g,boom(1.3,42),.55); e(g+.75,glitch(.2),.12); e(o-.15,rip(),.28); e(o-.05,rust(.3),.1); e(o+.35,pop(300),.16); e(o+.7,slap(),.14); e(o+1.1,whoosh(.3),.1); [e(o+1.45+i/20,key(),.15) for i in range(20)]; e(o+1.7,pop(500),.14); e(o+2.1,slap(),.12); e(o+3.42,click(),.3); e(o+3.48,shine(),.17)
# ---- music
def bed(f,ss,a,b,g,fi=.4,fo=.5): 
    m=rd('assets/music/'+f,ss,b-a+.2); m=m/np.sqrt((m**2).mean())*g; k=int((b-a)*SR); m=m[:k]; t=np.arange(len(m))/SR; m*=(np.minimum(1,t/fi)*np.minimum(1,np.maximum(0,(b-a)-t)/fo))[:,None]; return int(a*SR),m
U=np.zeros((N+SR,2)); B=[bed('Lurking_Sloth.mp3',8,at(2)-.2,at(21),.050,.3,.4),bed('Managing_Mischief.mp3',16,at(21),en(27)-.1,.055,.2,.05),bed('Lurking_Sloth.mp3',40,at(29),at(33)-.1,.026,.8,.8),bed('Ukulele_Song.mp3',24.2,at(37)-.1,VE-.3,.052,.8,.5),bed('Ukulele_Song.mp3',56.5,o-.05,D,.10,.15,1.5)]
for k,m in B: U[k:k+len(m)]+=m[:len(U)-k]
# cold pad under the hook and the return of the smile
for a,b in ((0,at(2)-.1),(g,o)): t=T(b-a); q=sum(np.sin(2*np.pi*f*t+i)*(.6+.4*np.sin(2*np.pi*.3*t+i)) for i,f in enumerate((55,82.4,110.6,164.8,220.9,311)))/6; q*=np.minimum(1,t*8)*np.minimum(1,(b-a-t)*6)*.075; k=int(a*SR); U[k:k+len(q)]+=q[:,None]
v=rd('work/voice.wav')[:N]; v=np.vstack([v,np.zeros((N-len(v),2))]); U=U[:N]
env=np.sqrt(np.convolve(v[:,0]**2,np.ones(4800)/4800,'same')); on=np.convolve((env>.012).astype(float),np.hanning(int(.3*SR))/np.hanning(int(.3*SR)).sum(),'same'); F=np.fft.rfftfreq(N,1/SR); dip=1-.38*np.exp(-(np.log2(np.maximum(F,1)/2200)/1.2)**2); UD=np.fft.irfft(np.fft.rfft(U,axis=0)*dip[:,None],N,axis=0); U=U*(1-on)[:,None]*1.05+UD*on[:,None]*.5
FX=np.zeros((N,2))
for t,x,g_,pan in E:
    k=int(max(0,t)*SR); x=x[:max(0,N-k)]*g_; FX[k:k+len(x)]+=np.stack([x*np.sqrt((1-pan)/2)*1.41,x*np.sqrt((1+pan)/2)*1.41],1)
def save(p,x): subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_s16le',p],input=x.astype(np.float32).tobytes(),check=True)
def lufs(p): r=subprocess.run(['ffmpeg','-nostats','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]),float(re.findall(r'Peak:\s+(-?[\d.]+)',r)[-1])
save('work/v.wav',v); gv=10**((-15-lufs('work/v.wav')[0])/20); mix=v*gv+U+FX*.9
for _ in range(3): a=np.abs(mix); mix=np.where(a>.62,np.sign(mix)*(.62+.21*np.tanh((a-.62)/.21)),mix); save('out/audio.wav',mix); L=lufs('out/audio.wav'); mix=mix*10**((-14-L[0])/20) if abs(L[0]+14)>.3 else mix
db=lambda x:round(20*np.log10(np.sqrt((x**2).mean())+1e-9),1); print('mix',L,'voice',db(v*gv),'music',db(U),'fx',db(FX*.9),len(E),'effects')
