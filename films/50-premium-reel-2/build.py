"""Beat-driven premium reel: the bangla-premium-reel engine + studio backlight behind the speaker, tool cards with live
mini screens, kicks and whips on the beat, more sound effects.
python3 build.py [--stills] [--at 3.2,5]     PART=0/4 python3 build.py = that quarter of the picture     PART=audio = the mix"""
import sys,os,json,subprocess,re,itertools
K=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work/skill/scripts'); sys.path.insert(0,K); PART=os.environ.get('PART')
src=open(f'{K}/reel.py',encoding='utf-8').read(); assert src.rstrip().endswith('\nmain()'); src=src.rstrip()[:-len('main()')]
def patch(a,b,n=1):
    global src; assert src.count(a)==n,(src.count(a),a); src=src.replace(a,b)
patch('cols=n if n<=3 else 2 if n==4 else 3;','cols=n if n<=2 or (n==3 and s.port) else 2;')
patch('bg=cv2.LUT(f,x.dimlut) if x.dim<1 else f.copy(); s.words','bg=SKY(f,x,t+OFF,s.fx,s.fy); s.words')
patch('bg=cv2.LUT(f,x.dimlut) if a is not None and x.dim<1 else f.copy()','bg=SKY(f,x,t,fx,fy)')
patch('def zoom(s,t): p=clamp((t-s.a)/max(.1,s.b-s.a)); return s.z[0]+(s.z[1]-s.z[0])*p','def zoom(s,t): p=clamp((t-s.a)/max(.1,s.b-s.a)); return s.z[0]+(s.z[1]-s.z[0])*p+KICK(t+OFF)+JUMP(t)')
patch('if n<off: f=H0.draw(n)','if n<off: f=TR(H0.draw(n),n/FPS,None,off-n)')
patch('s=next((s for s in S if s.a<=t+1e-6<s.b),S[-1]); f=s.draw(i,t)','s=next((s for s in S if s.a<=t+1e-6<s.b),S[-1]); f=TR(s.draw(i,t),t,s,0,S)')
patch('        if cta: pressbtn(f,cta[\'b\'],W/2,1490,n/FPS,cta[\'t0\'],total-.75,x)\n        return f','        f=FILM(f,n); BAR(f,n/FPS); SUBS.draw(f,(n-off)/FPS if n>=off else n/FPS+H0.f0/FPS,False,n<off); return f')
patch('G.tilt(L,u/.5) if u<.5 else L','G.tilt(L,u/.34) if u<.34 else L')       # cards arrive faster
patch('ev=[(t,k,g) for t,k,g in (H0.ev if H0 else [])]','ev=EXTRA(S)+[(t,k,g) for t,k,g in (H0.ev if H0 else [])]')
patch("s.T=Text(d['title'],min(96,fit(d['title'],W*.84,96)),G.THEME['card'],shadow=0)","s.T=Text(d['title'],min(110,fit(d['title'],W*.84,110)),'white')")
patch("tuple(G.rgb(G.THEME['card'])[::-1]),-1,cv2.LINE_AA,3)","tuple(G.rgb(G.THEME['yellow'])[::-1]),-1,cv2.LINE_AA,3)")
patch('f=TR(H0.draw(n),n/FPS,None,off-n)','f=TR(HOOKFX(H0.draw(n),n/FPS),n/FPS,None,off-n)')
patch('x=s.x; i=s.f0+j;','x=s.x; i=s.f0+j; i=i if i<HKR[1] else 2*HKR[1]-2-i;')      # the hook never runs into the next shot
patch('s.t1=.08; s.t2=s.t1+.45','s.t1=-.2; s.t2=.22'); patch("(s.t2-.14,'whoosh',.9)","(s.t2-.12,'whoosh',.9)")
patch('for n in range(N):','for n in PARTS(N):'); patch('w.close(); sheet(','w.close(); PARTEND(); sheet(')
patch("I,pk=A.build(src,info['audio'],segs,ev,total,wav,P.get('sfx',1.),pth(P.get('music')))","I,pk=A.build(src,info['audio'],segs,ev,total,wav,P.get('sfx',1.),None) if PART in (None,'audio') else (0,0); PARTAUDIO(I,pk)")
g=globals(); g['__file__']=f'{K}/reel.py'; exec(compile(src,'reel.py','exec'),g)
G.THEME.update(hi='#B9FBFF',yellow='#35D6FF',cream='#0B1A55',card='#0A1336'); _gl=G.glow; G.glow=lambda sh,rad,color=None,gain=1.:_gl(sh,rad,'#01030F' if color=='#3A2F08' else color,gain)
def _bgblue():
    """deep blue studio wall with fine dots, light from the top right; a little larger than the frame so it can drift"""
    h,w=H+120,W+120; yy,xx=np.mgrid[0:h,0:w].astype(np.float32); u,v=xx/w,yy/h; a=np.array([63,16,7],np.float32)*(1-v[...,None])+np.array([92,30,12],np.float32)*v[...,None]
    for cx,cy,rx,ry,c in ((.78,.16,.75,.42,(224,96,30)),(.12,.88,.7,.4,(190,60,70)),(.5,.52,.8,.5,(120,50,16))): k=np.exp(-(((u-cx)/rx)**2+((v-cy)/ry)**2)*2.2)[...,None]; a=a*(1-k*.8)+np.array(c,np.float32)*k*.8
    d=((xx%44-22)**2+(yy%44-22)**2)<5; a[d]+=np.array([60,38,22]); beam=np.exp(-((u*.9+v*.5-.86)/.07)**2)[...,None]; a+=beam*np.array([60,36,14]); return np.clip(a+np.random.default_rng(1).normal(0,1.1,(h,w,1)),0,255).astype(np.uint8)
G.cream=_bgblue
HERE=os.path.dirname(os.path.abspath(sys.argv[0])); OFF=2.0; BT=.5
if PART: cv2.setNumThreads(2)
_W=Writer
def Writer(p,pix,*enc):                       # part files carry no sound
    if PART and p==OUTP: enc=list(enc); k=enc.index('-i'); del enc[k:k+2]; k=enc.index('-c:a'); del enc[k:k+4]; enc.remove('-shortest'); p=f"{HERE}/work/part_{PART.replace('/','of')}.mp4"
    return _W(p,pix,*enc)
def PARTS(N):
    if not PART: return range(N)
    k,n=map(int,PART.split('/')); return range(N*k//n,N*(k+1)//n)
def PARTEND(): 
    if PART: print('part done'); sys.exit(0)
def PARTAUDIO(I,pk):
    if PART=='audio': print('audio',I,pk); sys.exit(0)
_rd=A._r; A._r=lambda p,ss=None,d=None:_rd(f'{HERE}/work/voice_hook.wav' if p.endswith('cut.mov') else p,ss,d)
# last touch of the Vivid look, and a tighter cut-out edge without the bright sky rim
_l=np.array([.114,.587,.299]); _s=1.03; VIV=((np.eye(3)*_s+(1-_s)*np.tile(_l,(3,1)))*np.array([[1.0],[.995],[.985]])).astype(np.float32)
class VReader(Reader):
    def get(s,i):
        f=super().get(i)
        if s.ch==1: return f
        if getattr(s,'_i',None)!=s.pos: s._f=cv2.transform(f,VIV); s._i=s.pos
        return s._f
Reader=VReader; import media as _m; _m.Reader=VReader; _mg=Matte.get; _k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))
def _get(s,i):
    a,f=_mg(s,i)
    if a is None: return a,f
    if getattr(s,'_i',None)!=i: m=cv2.LUT(cv2.min(cv2.min(f[:,:,0],f[:,:,1]),f[:,:,2]),HOLE); m[1150:]=0; m=m if HKR[0]<=i<HKR[1] else np.zeros_like(m); s._a=cv2.GaussianBlur(cv2.erode(cv2.subtract(a,m),_k),(0,0),1.1); s._i=i
    return s._a,f
Matte.get=_get; HOLE=np.clip((np.arange(256)-224)*255/22.,0,255).astype(np.uint8)      # bright sky caught between arm and head is not the speaker
# ---------- beat clock (film seconds; the music is exactly 120 BPM from film second 0)
def beat(t): b=t/BT; return b,b-np.floor(b+1e-6)
def KICK(t):
    if t<OFF: return 0.
    b,p=beat(t); return (.026 if int(b+1e-6)%2==0 else .012)*np.exp(-p*6)
def JUMP(t):                                  # each new sentence starts with a small punch
    c=[q for q in CUTS if q<=t+1e-6]; u=t-c[-1] if c else 9; return .05*(1-ease(u/.2)) if u<.2 else 0.
# ---------- studio backlight in place of the burnt-out white sky. Only sky pixels change; the buildings are dimmed.
_ss=np.clip((np.arange(256)-196)/46.,0,1); SKYL=((_ss*_ss*(3-2*_ss))*255).astype(np.uint8); _sky={}
def _grad():
    y=np.linspace(0,1,H)[:,None,None]; st=[(0,'#040817'),(.22,'#081238'),(.42,'#12308F'),(.56,'#1F4FE0'),(.68,'#3F7DFF'),(1,'#3F7DFF')]; o=np.zeros((H,1,3))
    for (a,c),(b,d) in zip(st,st[1:]): k=((y>=a)&(y<=b))[:,:,0:1]; p=(y-a)/(b-a); o=np.where(k,np.array(G.rgb(c)[::-1])*(1-p)+np.array(G.rgb(d)[::-1])*p,o)
    g=np.repeat(o,W,1); x=np.linspace(-1,1,W)[None,:,None]; g*=1-.28*x**2; return g.astype(np.float32)
def SKY(f,x,t,fx,fy):
    if 'g' not in _sky:
        g=_grad(); _sky['g']=np.clip(g+np.random.default_rng(2).normal(0,.8,(H,W,1)),0,255).astype(np.uint8); n=720; yy,xx=np.mgrid[0:n,0:n].astype(np.float32); r=np.hypot(xx-n/2,yy-n/2)/(n/2); h=np.clip(1-r,0,1)**1.7
        _sky['h']=np.dstack([h*c for c in (255,150,40)]).astype(np.uint8); v=G.Cv(1300,1300)
        for k in range(3): v.c.new_sub_path(); v.c.arc(650,650,455+k*62,0,7); v.c.set_line_width((9,3,2)[k]); v.c.set_source_rgba(*G.f3(G.THEME['yellow']),(.85,.4,.22)[k]); v.c.stroke()
        _sky['r']=v.arr()
    s=_sky['g'].copy(); b,p=beat(t); e=np.exp(-p*4.5); down=int(b+1e-6)%2==0; q=1360+int(150*e*(1 if down else .5)); h=cv2.resize(_sky['h'],(q,q)); X,Y=int(fx-q/2),int(fy-q/2+40); x0,y0,x1,y1=max(X,0),max(Y,0),min(X+q,W),min(Y+q,H)
    s[y0:y1,x0:x1]=cv2.add(s[y0:y1,x0:x1],cv2.convertScaleAbs(h[y0-Y:y1-Y,x0-X:x1-X],alpha=.55+.4*e)); blit_c(s,_sky['r'],fx,fy+30,1+.05*e*(1 if down else .4),.5+.45*e)
    m=cv2.GaussianBlur(cv2.LUT(cv2.min(cv2.min(f[:,:,0],f[:,:,1]),f[:,:,2]),SKYL),(0,0),1.6); m=cv2.merge([m]*3); return cv2.add(cv2.multiply(cv2.LUT(f,x.dimlut),cv2.bitwise_not(m),scale=1/255),cv2.multiply(s,m,scale=1/255))
def GOLD(c):
    """small speaker windows: the white sky turns into a warm yellow wall"""
    m=cv2.merge([cv2.LUT(cv2.min(cv2.min(c[:,:,0],c[:,:,1]),c[:,:,2]),SKYL)]*3); h=c.shape[0]; k=np.linspace(0,1,h)[:,None,None]; w=(np.array(G.rgb('#7AD8FF')[::-1])*(1-k)+np.array(G.rgb('#1B4FE0')[::-1])*k).repeat(c.shape[1],1).astype(np.uint8); return cv2.add(cv2.multiply(c,cv2.bitwise_not(m),scale=1/255),cv2.multiply(w,m,scale=1/255))
# ---------- whips between shots
def whip(f,k,d):
    """k 1..0: how far the shot is still flying"""
    M=np.float32([[1,0,d*k*k*520],[0,1,0]]); f=cv2.warpAffine(f,M,(W,H),borderMode=cv2.BORDER_REFLECT_101); return cv2.blur(f,(int(k*190)|1,1))
def TR(f,t,s,left,S=None):
    if isinstance(s,Speaker): f=POLL(np.ascontiguousarray(f),s,t)
    if s is None: return whip(f,(3-left)/3*.8,-1) if left<3 else f          # hook flies out
    j=S.index(s); u=round((t-s.a)*FPS); v=round((s.b-t)*FPS); d=1 if j%2 else -1; nxt=S[j+1] if j+1<len(S) else None
    if isinstance(s,Speaker) and u<4: return whip(f,(4-u)/4,d)
    if nxt is not None and isinstance(nxt,Speaker) and v<=2: return whip(f,(3-v)/3*.7,-(1 if (j+1)%2 else -1))
    if not isinstance(s,Speaker) and u<3: return cv2.addWeighted(f,1-(.5,.28,.1)[u],np.full_like(f,(255,240,200)),(.5,.28,.1)[u],0)   # flash into a card
    return f
_T={}
def tile(n,px):
    if (n,px) not in _T: im=cv2.imread(f'{HERE}/work/tiles/{n}.png',-1); im=G.premul(cv2.cvtColor(im,cv2.COLOR_BGRA2RGBA)); im=cv2.resize(im,(px,px),interpolation=cv2.INTER_AREA); _T[n,px]=im
    return _T[n,px]
def glowtile(n,px):
    k=('g',n,px)
    if k not in _T: m=px//3; o=np.zeros((px+2*m,px+2*m,4),np.uint8); over(o,tile(n,px),m,m); g=G.glow(o,px*.16,'#35B6FF',.8); q=G.glow(o,px*.1,'#01030F',.6); b=np.zeros_like(o); over(b,q,0,px*.07); over(b,g,0,0); over(b,o,0,0); _T[k]=b
    return _T[k]
def scaled4(s,k): return G.scaled(s,max(.02,k))
HL=[('chatgpt',150,640),('claude',930,640),('grok',118,930),('capcut',962,930),('nanobanana',160,1215),('codex',920,1215),('seedance',330,1400),('antigravity',750,1400)]
def HOOKFX(f,t):
    """eight tools burst out from behind the head in the first two seconds, then float on the beat"""
    b,p=beat(t); e=np.exp(-p*6)
    for k,(n,x,y) in enumerate(HL):
        q=(t-.62-k*.125)/.3
        if q>0: z=back(q,2.1); d=1-ease(q); blit_c(f,glowtile(n,168),x+(540-x)*d*.8,y+(800-y)*d*.8+np.sin(t*4+k)*8,z*(1+.07*e),clamp(q*3))
    return f
def POLL(f,s,t):
    d=s.d
    for n,tt,x,y in d.get('logos',[]):
        q=(t-tt)/.3
        if q>0: _,p=beat(t+OFF); blit_c(f,glowtile(n,190),x,y+np.sin(t*3)*7+(1-ease(q))*60,back(q,2.3)*(1+.06*np.exp(-p*6)),clamp(q*3))
    if d.get('tag'):
        a,b_,ta,tz=d['tag']; q=ease((t-ta)/.28)*(1-ease((t-tz)/.2))
        if q>.01:
            if not hasattr(s,'tg'): A_=Text(a,64,'white',shadow=0); B_=Text(b_,40,'yellow',True,shadow=0); w=max(A_.w,B_.w)+120; s.tg=np.zeros((190,w,4),np.uint8); over(s.tg,box(w,190,30,'#0A1336',.88,'#2F6BFF'),0,0); over(s.tg,box(14,130,7,Y_),30,30); over(s.tg,A_.img,68-A_.pad,34-A_.pad); over(s.tg,B_.img,68-B_.pad,124-B_.pad)
            blit(f,s.tg,60-(1-q)*760,1310)
    if d.get('poll'):
        L=d['poll']['logos']; t0=d['poll']['t']; tp=d['poll']['tap']; pk=d['poll']['pick']
        if not hasattr(s,'pl'): s.pl=box(980,250,44,'#0A1336',.86,'#2F6BFF'); s.nn=[Text('১২৩৪৫'[k],40,'white',shadow=0) for k in range(len(L))]
        q=(t-t0)/.3
        if q>0:
            blit(f,s.pl,50,1262+(1-ease(q))*260,clamp(q*3))
            for k,n in enumerate(L):
                z=(t-t0-.12-k*.125)/.28; X=50+980*(k+.5)/len(L)
                if z>0: hit=t-tp if k==pk else -1; m=1-.12*np.sin(np.pi*clamp(hit/.2)) if hit>0 else 1; blit_c(f,tile(n,140),X,1364,back(z,2.2)*m,clamp(z*3)); blit_c(f,s.nn[k].img,X,1466,1,clamp(z*3))
                if k==pk and 0<=t-tp<.5: w=(t-tp)/.5; blit_c(f,G.ripple(int(70+90*w),1-w),X,1364)
            cq=ease((t-tp+.6)/.55)
            if t>tp-.6: X=50+980*(pk+.5)/len(L); blit(f,s.x.cur,X-20+(1-cq)*380,1372+(1-cq)*300,clamp((t-tp+.6)*5))
    return f
_vg=None
def FILM(f,n):
    """one film look over everything: soft highlight bloom, cool shadows, gentle vignette, fine grain"""
    global _vg
    if _vg is None:
        yy,xx=np.mgrid[0:H,0:W].astype(np.float32); r_=np.sqrt(((xx-W/2)/(W*.78))**2+((yy-H*.47)/(H*.66))**2); v=np.clip(1-.34*np.clip(r_-.45,0,1)**1.6,0,1); v=cv2.merge([(v*255).astype(np.uint8)]*3); g=np.random.default_rng(11).normal(0,3.1,(H+64,W+64)); g=cv2.GaussianBlur(g,(0,0),.6)*1.6; k=np.arange(256)/255.; c=[]
        for lift,gain in ((.020,1.0),(.004,1.0),(0,1.012)): y=k+.055*np.sin(2*np.pi*(k-.5))*.5*-1*-1; y=k-.020*np.sin(2*np.pi*k)-.045*np.clip((k-.6)/.4,0,1)**2*(1-np.clip((k-.93)/.07,0,1)); y=y*gain+lift*(1-k)**3; c.append((np.clip(y,0,1)*255+.5).astype(np.uint8))
        _vg=(v,np.clip(g+128,0,255).astype(np.uint8),np.dstack([np.array([x]) for x in c]).reshape(1,256,3))
    v,g,c=_vg; s_=cv2.resize(f,(W//8,H//8),interpolation=cv2.INTER_AREA); s_=cv2.GaussianBlur(cv2.subtract(s_,(188,188,188,0)),(0,0),7); f=cv2.add(f,cv2.convertScaleAbs(cv2.resize(s_,(W,H)),alpha=.26)); f=cv2.LUT(f,c); f=cv2.multiply(f,v,scale=1/255)
    x,y=(n*37)%64,(n*53)%64; q=cv2.merge([g[y:y+H,x:x+W]]*3); return cv2.addWeighted(f,1,q,1,-128)
def BAR(f,t):
    """story progress: one segment per tool"""
    m=PROG; n=len(m)-1; w=(W-120-(n-1)*10)/n
    if t<OFF or t>m[-1]: return
    for k in range(n):
        x=60+k*(w+10); p=clamp((t-m[k])/(m[k+1]-m[k])); cv2.line(f,(int(x),56),(int(x+w),56),(120,84,52),7,cv2.LINE_AA)
        if p>0: cv2.line(f,(int(x),56),(int(x+w*p),56),bgr(Y_),7,cv2.LINE_AA)
def EXTRA(S):
    o=[(OFF-.02,'impact',1.),(.15,'riser',1.)]
    o+=[(.62+k*.125,'pop' if k%2 else 'pop2',1.1) for k in range(8)]
    for j,s in enumerate(S):
        d=s.d; o+=[(tt+OFF,'pop',1.3) for _,tt,_,_ in d.get('logos',[])]+([(d['tag'][2]+OFF,'swipe',1.)] if d.get('tag') else [])
        if d.get('poll'): o+=[(d['poll']['t']+OFF+.12+k*.125,'pop2' if k%2 else 'pop',1.1) for k in range(len(d['poll']['logos']))]+[(d['poll']['tap']+OFF,'click',1.3)]
        if isinstance(s,Speaker): o.append((s.a+OFF-.09,'swipe',1. if j%2 else .85))
        if type(s).__name__=='Outro': o+=[(s.a+OFF-.01,'impact',1.25),(s.a+OFF-1.45,'riser',1.1)]
        if type(s).__name__=='Board': o.append((s.a+OFF-.01,'impact',.7))
    return o
# ---------- sound effects, all made in code
def _n(x): return x/np.abs(x).max()
def swipe():
    n=int(.2*A.SR); t=np.linspace(0,1,n); g=np.random.default_rng(8).normal(size=n); y=A._bp(g,900,3000)*(1-t)+A._bp(g,2500,9000)*t; return _n(y*np.sin(np.pi*t**.6)**2)
def tick(): t=np.arange(int(.022*A.SR))/A.SR; g=np.random.default_rng(4).normal(size=len(t)); return _n(A._bp(g,2500,9000)*np.exp(-t*420)+.3*np.sin(2*np.pi*900*t)*np.exp(-t*260))
def key(k):
    """one mechanical key: finger down, plate, key up"""
    g=np.random.default_rng(40+k); n=int(.085*A.SR); t=np.arange(n)/A.SR; f=(1,.93,1.08,.88,1.15)[k]; y=A._bp(g.normal(size=n),1800*f,7000)*np.exp(-t*330)+.55*np.sin(2*np.pi*215*f*t)*np.exp(-t*95); u=int(.048*A.SR); y[u:]+=.42*A._bp(g.normal(size=n-u),2600*f,9000)*np.exp(-t[:n-u]*420); return _n(y*np.minimum(1,t*4000))
def bubble(f0=360,f1=980,d=.095): t=np.arange(int(d*A.SR))/A.SR; f=f0*(f1/f0)**(t/d); return _n(np.sin(2*np.pi*np.cumsum(f)/A.SR)*np.sin(np.pi*np.minimum(1,t/d))**.6*np.exp(-t*9)+.12*A._bp(np.random.default_rng(3).normal(size=len(t)),2000,8000)*np.exp(-t*300))
def impact(): t=np.arange(int(.75*A.SR))/A.SR; g=np.random.default_rng(6).normal(size=len(t)); return _n(np.sin(2*np.pi*np.cumsum(48+70*np.exp(-t*22))/A.SR)*np.exp(-t*5.5)+.35*A._bp(g,200,2600)*np.exp(-t*26))
def riser(): n=int(1.4*A.SR); t=np.linspace(0,1,n); g=np.random.default_rng(9).normal(size=n); y=A._bp(g,300,1500)*(1-t)+A._bp(g,2000,8000)*t; return _n((y/np.abs(y).max()+.3*np.sin(2*np.pi*np.cumsum(180+520*t**2)/A.SR))*t**2.4*np.minimum(1,(1-t)*60))
def shutter(): c=tick(); o=np.zeros(int(.12*A.SR)); o[:len(c)]+=c; k=int(.055*A.SR); o[k:k+len(c)]+=.8*c[::-1]; return _n(A._bp(o,700,8000))
def coin(): t=np.arange(int(.35*A.SR))/A.SR; y=np.where(t<.06,np.sin(2*np.pi*1568*t),np.sin(2*np.pi*2093*t))*np.exp(-np.maximum(0,t-.05)*13); return _n(y)
def buzz(): t=np.arange(int(.28*A.SR))/A.SR; return _n(np.tanh(3*np.sin(2*np.pi*118*t))*np.minimum(1,t*200)*np.exp(-t*7))
A.SFX.update(swipe=(swipe,.075),tick=(tick,.05),impact=(impact,.24),riser=(riser,.05),shutter=(shutter,.10),coin=(coin,.05),buzz=(buzz,.055)); A.SFX['whoosh']=(A.whoosh,.095); A.SFX['pop']=(bubble,.22); A.SFX['pop2']=(lambda:bubble(520,1500,.075),.18); A.SFX.update({'key%d'%k:((lambda k=k:key(k)),.24) for k in range(5)}); A.SFX['click']=(A.click,.14)
class Clip:
    """a stock clip decoded once to raw frames of the size it is shown at"""
    def __init__(s,p,w,h,ss,n,pos=.5,vf=''):
        s.w,s.h=w,h; o=f'{HERE}/work/clip_{os.path.basename(p)[:12]}_{w}x{h}_{ss}_{n}_{len(vf)}.raw'
        if not os.path.exists(o):
            i=['-framerate','30','-start_number',str(int(ss*30)),'-i',p] if '%' in p else ['-ss',str(ss),'-i',p]
            subprocess.run(['ffmpeg','-v','error','-y',*i,'-an','-vf',f"{vf}fps=30,scale={w}:{h}:force_original_aspect_ratio=increase:flags={'neighbor' if '%' in p else 'lanczos'},crop={w}:{h}:(iw-{w})/2:(ih-{h})*{pos}",'-frames:v',str(n),'-f','rawvideo','-pix_fmt','bgr24',o+'.t'],check=True); os.rename(o+'.t',o)
        s.m=np.memmap(o,np.uint8,'r').reshape(-1,h,w,3)
    def get(s,i): return s.m[min(max(i,0),len(s.m)-1)]
def media(sc,w,h):
    m=sc.d['media']; m=dict(src=m) if isinstance(m,str) else m
    return Clip(os.path.join(HERE,m['src']),w,h,m.get('ss',0),int((sc.b-sc.a)*FPS)+8,m.get('pos',.5),m.get('vf',''))
# ---------- tool cards: chip, live mini screen, tool name
PW,PH=872,650
Y_,HI,CR,DK='#35D6FF','#B9FBFF','#EAF3FF','#07102E'
def bgr(h): return tuple(int(v) for v in G.rgb(h)[::-1])
def mono(t,size,col):
    f=mono.c.setdefault(size,G.ImageFont.truetype('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf',size)); w=int(f.getlength(t))+8; h=int(size*1.5); m=G.Image.new('L',(w,h),0); G.ImageDraw.Draw(m).text((2,h*.72),t,font=f,fill=255,anchor='ls'); m=np.asarray(m); c=np.full(m.shape+(3,),bgr(col),np.uint8); return np.dstack([cv2.multiply(c,cv2.merge([m]*3),scale=1/255),m])
mono.c={}
def shape(w,h,fn): v=G.Cv(w,h); fn(v.c); return v.arr()
def box(w,h,r,col,a=1.,line=None): 
    def fn(c):
        G.rr(c,2,2,w-4,h-4,r); c.set_source_rgba(*G.f3(col),a); c.fill_preserve(); c.set_line_width(3); c.set_source_rgba(*(G.f3(line) if line else (0,0,0)),1 if line else 0); c.stroke()
    return shape(w,h,fn)
def clusters(t):
    o=[];
    for ch in t:
        if o and (ch in '্‌‍' or '\u0981'<=ch<='\u0983' or '\u09bc'<=ch<='\u09cd' or ch=='\u09d7' or o[-1][-1]=='্'): o[-1]+=ch
        else: o.append(ch)
    return [''.join(o[:k+1]) for k in range(len(o))]
def paste(P,im,x,y,r=22):                       # opaque picture with round corners
    h,w=im.shape[:2]; m=paste.m.setdefault((w,h,r),G.round_mask(w,h,r)); blit(P,np.dstack([cv2.multiply(im,cv2.merge([m]*3),scale=1/255),m]),x,y)
paste.m={}
def art(k,w=408,h=238):
    """four neutral banner layouts, drawn here (illustrations, not output of any tool)"""
    def fn(c):
        c.scale(w/408,h/238); L=lambda *s:c.set_source(G.lin(0,0,0,238,*s))
        L((0,('#FFC46B','#10235E','#EAF3FF','#35D6FF')[k],1),(1,('#E0527A','#050B24','#9CC4FF','#1C5BFF')[k],1)); c.rectangle(0,0,408,238); c.fill()
        if k==0:
            c.set_source_rgb(1,.97,.85); c.arc(292,82,44,0,7); c.fill()
            for (pts,col) in (((0,238,90,96,200,238),'#5B2A7A'),((110,238,232,120,370,238),'#3A1D63'),((250,238,350,140,440,238),'#1E1145')): c.move_to(*pts[:2]); c.line_to(*pts[2:4]); c.line_to(*pts[4:]); c.close_path(); c.set_source_rgb(*G.f3(col)); c.fill()
        if k==1:
            c.set_source_rgba(*G.f3(Y_),.22); c.arc(110,120,92,0,7); c.fill(); c.set_source_rgb(*G.f3(Y_)); G.rr(c,80,70,60,122,14); c.fill(); G.rr(c,96,44,28,30,6); c.fill(); c.set_source_rgb(*G.f3(DK)); G.rr(c,88,112,44,40,4); c.fill(); c.set_source_rgb(1,1,1); G.rr(c,226,66,146,26,8); c.fill(); c.set_source_rgba(1,1,1,.5); G.rr(c,226,104,110,14,7); c.fill(); G.rr(c,226,128,128,14,7); c.fill(); c.set_source_rgb(*G.f3(Y_)); G.rr(c,226,160,100,34,17); c.fill()
        if k==2:
            c.set_source_rgb(*G.f3(Y_)); c.arc(204,112,86,0,7); c.fill(); c.set_source_rgb(*G.f3(DK)); c.arc(204,98,38,0,7); c.fill(); c.move_to(118,238); c.curve_to(118,140,290,140,290,238); c.close_path(); c.fill()
        if k==3:
            c.set_source_rgb(*G.f3(DK)); G.rr(c,26,34,190,34,8); c.fill(); G.rr(c,26,80,150,34,8); c.fill(); c.set_source_rgba(*G.f3(DK),.45); G.rr(c,26,130,170,12,6); c.fill(); G.rr(c,26,150,130,12,6); c.fill(); c.set_source_rgb(1,1,1); c.arc(306,122,72,0,7); c.fill(); c.set_source_rgb(*G.f3(DK)); c.move_to(286,84); c.line_to(346,122); c.line_to(286,160); c.close_path(); c.fill()
    return shape(w,h,fn)[:,:,:3]
class Tool(Scene):
    need=False
    def prep(s):
        x,d=s.x,s.d; s.w,s.h=972,1240; s.X,s.Y=(W-s.w)//2,170; s.sh,s.mm=G.card(s.w,s.h,60,60); s.pm=G.round_mask(PW,PH,40); s.n=int(round((s.b-s.a)*FPS)); s.b0=(s.a+OFF)/BT
        s.ic=G.icon(d['icon'],62); s.chip=Text(d['chip'],min(62,fit(d['chip'],600,62,True)),'white',True,shadow=0); s.t=[]
        room=1240-56-76-34-PH; s.lg=tile(d['logo'],176) if d.get('logo') else None; lw=206 if s.lg is not None else 0; sm=Text(d['small'],72,'white',True,shadow=0) if d.get('small') else None; big=Text(d['name'],min(250 if not sm else 200,fit(d['name'],s.w-130-lw,250))); tot=(sm.h+26 if sm else 0)+big.h; y=s.Y+56+76+34+PH+(room-tot)/2-6
        while tot>room-50: big=Text(d['name'],big.size*.94); tot=(sm.h+26 if sm else 0)+big.h; y=s.Y+56+76+34+PH+(room-tot)/2-6
        if sm: s.small=(sm,s.X+60,y,d['small_t']); y+=sm.h+26
        else: s.small=None
        s.big=(big,W/2+lw/2 if not sm else s.X+60+lw+big.w/2,y+big.h/2,d['name_t']); x.boxes.append((s.a,d['name'],s.big[1]-big.w/2,y,s.big[1]+big.w/2,y+big.h)); x.info.append(dict(tool=d['name'],width_pct=round(big.w/W*100),t=round(d['name_t'],2)))
        s.ev+=[(s.a,'whoosh',1.),(d['name_t'],'pop',1.35)]+([(s.a+.14,'pop2',1.2)] if s.lg is not None else []); s.fb=box_med(track(x,s.ts(5))); fx,fy,fw,fh=s.fb; q=min(fh*2.0,W); s.crop=(int(clamp(fx+fw/2-q/2,0,W-q)),int(clamp(fy-fh*.55,0,H-q)),int(q)); s.cm=G.round_mask(190,190,95); s.ring=shape(230,230,lambda c:(c.arc(115,115,98,0,7),c.set_line_width(8),c.set_source_rgb(*G.f3(Y_)),c.stroke()))
        getattr(s,'p_'+d['ui'])()
    def half(s,k,div=2):
        """scene second of the k-th half (or quarter) beat after the card arrives"""
        return (np.ceil(s.b0*div-1e-3)+k)/div*BT-OFF-s.a
    def pill(s,t,w):
        s.pl=box(w,96,48,'#14275E',1,'#2F55B8'); s.pt=[Text(c,46,'white',True,shadow=0) if c.strip() else None for c in clusters(t)]; s.pw=w; s.pdt=min(.045,.9/len(s.pt))
        for k in range(0,len(s.pt),1): s.ev.append((s.a+.14+k*s.pdt,'key%d'%(k*7%5),.8+.35*(k%3==0)))
    def dpill(s,P,u,y):
        x=(PW-s.pw)//2; blit(P,s.pl,x,y); k=int((u-.14)/s.pdt); k=min(k,len(s.pt)-1); w=0
        if k>=0:
            T=s.pt[k] or s.pt[k-1]; blit(P,T.img,x+40-T.pad,y+48-46*.42-T.pad+min(0,46*.62-T.h) if False else y+(96-T.h)//2-T.pad); w=T.w
        if u<1.1 and int(u*6)%2==0: cv2.rectangle(P,(x+48+w,y+26),(x+52+w,y+70),bgr(Y_),-1)
        blit(P,s.send,x+s.pw-86,y+13) if hasattr(s,'send') else None
    def mk_send(s): s.send=shape(70,70,lambda c:(c.arc(35,35,33,0,7),c.set_source_rgb(*G.f3(Y_)),c.fill(),c.move_to(35,18),c.line_to(35,52),c.move_to(21,32),c.line_to(35,18),c.line_to(49,32),c.set_line_width(7),c.set_source_rgb(*G.f3(DK)),c.stroke()))
    # --- images from a prompt
    def p_image(s):
        s.mk_send(); s.pill('একটা ব্যানার বানাও',820); s.ar=[art(k) for k in range(4)]; s.at=[s.half(k+2) for k in range(4)]; s.ev+=[(s.a+t,'shutter',.9) for t in s.at]
    def u_image(s,P,u,e):
        s.dpill(P,u,18)
        for k in range(4):
            x,y=22+(k%2)*420,132+(k//2)*256; p=(u-s.at[k])/.22
            if p<=0:
                v=int(38+16*np.sin(u*9+k)); cv2.rectangle(P,(x,y),(x+408,y+238),(int(v*2.1),int(v*1.1),int(v*.55)),-1); continue
            im=s.ar[k]; q=ease(p); r=int((1-q)*26)
            if r: im=cv2.GaussianBlur(im,(0,0),r)
            im=cv2.convertScaleAbs(im,alpha=1,beta=float(90*(1-q))); z=1+.05*e; c=cv2.warpAffine(im,np.float32([[z,0,204*(1-z)],[0,z,119*(1-z)]]),(408,238)); paste(P,c,x,y)
    # --- before / after slider on a stock photo
    def p_edit(s):
        s.mk_send(); s.pill('ছবিটা আরও সুন্দর করো',820); c=Clip(f'{HERE}/stock/dhaka.mp4',828,500,1.0,2,.45).get(0); s.af=np.clip(cv2.transform(cv2.convertScaleAbs(c,alpha=1.1,beta=6),VIV),0,255).astype(np.uint8); g_=cv2.cvtColor(cv2.GaussianBlur(c,(0,0),1.6),cv2.COLOR_BGR2GRAY); s.be=cv2.merge([cv2.convertScaleAbs(g_,alpha=.62,beta=24)]*3); s.la,s.lb=[Text(t,44,'white',True) for t in ('আগে','পরে')]; s.hd=shape(76,76,lambda c:(c.arc(38,38,34,0,7),c.set_source_rgb(*G.f3(Y_)),c.fill(),c.move_to(30,26),c.line_to(18,38),c.line_to(30,50),c.move_to(46,26),c.line_to(58,38),c.line_to(46,50),c.set_line_width(6),c.set_source_rgb(*G.f3(DK)),c.stroke())); s.cr=Text('স্টক ফুটেজ: Pexels',24,'white',True); s.t0=s.d['name_t']-s.a; s.ev+=[(s.a+s.t0+j*2*BT,'swipe',.6) for j in range(int((s.b-s.a-s.t0)/(2*BT))+1)]
    def u_edit(s,P,u,e):
        s.dpill(P,u,18); y=132; q=u-s.t0; xs=828 if q<0 else int(828*(.5+.5*np.cos(np.pi*min(1,ease(clamp(q/.45))*.97)))) if q<.9 else int(30+210*(1-np.cos(np.pi*(q-.9)/1.0))); xs=max(xs,70) if q>0 else xs; im=s.af.copy(); im[:,:xs]=s.be[:,:xs]; paste(P,im,22,y,28)
        cv2.line(P,(22+xs,y),(22+xs,y+499),(255,255,255),5,cv2.LINE_AA)
        if 0<xs<828: blit(P,s.hd,22+xs-38,y+212)
        if xs>170: blit(P,s.la.img,44-s.la.pad,y+24-s.la.pad)
        if xs<650 : blit(P,s.lb.img,22+828-24-s.lb.w-s.lb.pad,y+24-s.lb.pad)
        blit(P,s.cr.img,44-s.cr.pad,y+462-s.cr.pad,.7)
    # --- counter
    def p_count(s):
        v=s.d['value']; dg='০১২৩৪৫৬৭৮৯'; s.v=v; s.tv=s.d['value_t']-s.a; s.f=lambda n:s.d.get('pre','')+''.join(dg[int(c)] for c in str(n)); s.cc={}; n=8; s.dur=.42; s.ev+=[(s.a+s.tv+j*s.dur/n,'tick',.9) for j in range(n)]+[(s.a+s.tv+s.dur,'coin',1.2)]
        s.co=shape(92,92,lambda c:(c.arc(46,46,42,0,7),c.set_source(G.lin(0,4,0,88,(0,HI,1),(1,Y_,1))),c.fill_preserve(),c.set_line_width(5),c.set_source_rgb(*G.f3('#0E6FC4')),c.stroke(),c.arc(46,46,28,0,7),c.set_line_width(4),c.stroke())); r=np.random.default_rng(3+v); s.fc=[(r.uniform(40,PW-40),r.uniform(0,1),r.uniform(.45,1.),r.uniform(0,6)) for _ in range(16)]
    def u_count(s,P,u,e):
        cx,cy=PW//2,PH//2; p=clamp((u-s.tv)/s.dur)
        for a,b,z,ph in s.fc:
            y=((b*900+u*430*z)%900)-120; c=s.co; k=abs(np.cos(u*5*z+ph))*.85+.15; w=max(4,int(92*z*k)); im=cv2.resize(c,(w,int(92*z)),interpolation=cv2.INTER_AREA); blit(P,im,a-w/2,y,.42 if p<1 else .7)
        cv2.ellipse(P,(cx,cy),(262,262),0,0,360,(120,62,24),20,cv2.LINE_AA)
        cv2.circle(P,(cx,cy),250,(36,16,8),-1,cv2.LINE_AA)
        if p>0: cv2.ellipse(P,(cx,cy),(262,262),-90,0,360*ease(p),bgr(Y_),20,cv2.LINE_AA)
        n=int(round(s.v*ease(p))); 
        if n not in s.cc: t=s.f(n); s.cc[n]=Text(t,min(300,fit(s.f(s.v),410,300)))
        blit_c(P,s.cc[n].img,cx,cy,1+.05*e+(.18*(1-ease((u-s.tv-s.dur)/.2)) if p>=1 else 0))
    # --- three films made with code, playing
    def p_anim(s):
        s.cl=[Clip(f'{HERE}/../../output/{f}',268,560,ss,s.n+4) for f,ss in (('Koyta_Tupi.mp4',13),('Design_vs_Reality_OneTake3D.mp4',12.5),('Khichuri_Story_Animation.mp4',2))]; s.at=[max(.02,s.half(k)) for k in range(3)]; s.ev+=[(s.a+t,'pop',.7) for t in s.at]; s.cr=Text('আমার নিজের বানানো এনিমেশন',34,'white',True)
    def u_anim(s,P,u,e):
        for k,c in enumerate(s.cl):
            p=(u-s.at[k])/.28
            if p<=0: continue
            q=back(p,1.5); f=c.get(int(u*FPS)); y=int(18+(1-q)*(420 if k%2==0 else -420)-(8*e if k==int(beat(s.a+OFF+u)[0])%3 else 0)); paste(P,f,17+k*285,y,30)
        blit(P,s.cr.img,PW/2-s.cr.w/2-s.cr.pad,602-s.cr.pad)
    # --- code building an app on a phone
    def code(s,L,size,t0,dt):
        s.cd=[]; n=0
        for r,(ind,parts) in enumerate(L):
            xs=ind*size*1.1; sp=[]
            for t,c in parts: im=mono(t,size,c); sp.append((im,xs)); xs+=im.shape[1]-8+size*.0
            s.cd.append((sp,t0+r*dt,xs)); s.ev+=[(s.a+t0+r*dt+q*.055,'key%d'%((r*3+q*2)%5),.95 if q<3 else 1.25) for q in range(4)]
    def dcode(s,P,u,x,y,lh,num=True):
        for r,(sp,t,xe) in enumerate(s.cd):
            p=(u-t)/.12
            if p<=0: break
            for im,xs in sp: 
                w=int(im.shape[1]*clamp(p*xe/max(1,xe)-(xs/xe)*.4+.0 if p<1 else 1)); 
                if w>2: blit(P,im[:,:w],x+xs,y+r*lh)
            if p<1.6: cv2.rectangle(P,(int(x+xe*min(1,p)+6),int(y+r*lh+6)),(int(x+xe*min(1,p)+18),int(y+r*lh+36)),bgr(Y_),-1)
    def p_app(s):
        g1='#9DB4E8'; s.code([(0,[('app',Y_),(' = ','#FFFFFF'),('new',HI),(' App()','#FFFFFF')]),(0,[('app',Y_),('.header(','#FFFFFF'),('"Shop"',HI),(')','#FFFFFF')]),(0,[('app',Y_),('.grid(','#FFFFFF'),('4',HI),(')','#FFFFFF')]),(0,[('app',Y_),('.chart()','#FFFFFF')]),(0,[('app',Y_),('.button(','#FFFFFF'),('"Buy"',HI),(')','#FFFFFF')]),(0,[('app',Y_),('.run()','#FFFFFF')]),(0,[('// live',g1)])],31,.12,.2)
        s.dev,s.hl,_=G.phone(252,540); s.at=[t+.1 for _,t,_ in s.cd[1:6]]; s.bl=[(0,40,252,62,Y_),(16,118,104,104,'#FFFFFF'),(132,118,104,104,'#FFFFFF'),(16,234,104,104,'#FFFFFF'),(132,234,104,104,'#FFFFFF'),(16,354,220,78,'#1B367C'),(16,448,220,58,Y_)]; s.bk=[0,1,1,1,1,2,3]; s.im=[box(w,h,16,c) for _,_,w,h,c in s.bl]; s.ics=[G.icon(n,60) for n in ('cart','gift','heart','star')]; s.ev+=[(s.a+t,'pop',.55) for t in s.at[:4]]; s.sm=G.round_mask(252,540,38)
    def u_app(s,P,u,e):
        s.dcode(P,u,30,70,70); hx,hy,hw,hh=s.hl; S=np.full((540,252,3),bgr('#EAF3FF'),np.uint8)
        for (x,y,w,h,c),k,im in zip(s.bl,s.bk,s.im):
            p=(u-s.at[k])/.25
            if p>0: blit_c(S,im,x+w/2,y+h/2,.5+.5*back(p,2.),clamp(p*3))
        for j,i_ in enumerate(s.ics):
            p=(u-s.at[1]-.06*j)/.25
            if p>0: cx,cy=68+116*(j%2),170+116*(j//2); cv2.circle(S,(cx,cy),42,bgr(DK),-1,cv2.LINE_AA); blit_c(S,i_,cx,cy,back(p,2.)*.95,clamp(p*3))
        q=(u-s.at[2])/.5
        if q>0:
            pts=np.int32([[30+j*32,414-int(ease(q)*v)] for j,v in enumerate((4,16,12,30,24,42,48))]); cv2.polylines(S,[pts],False,bgr(Y_),6,cv2.LINE_AA)
        x0,y0=PW-252-46,52; blit(P,s.dev,x0-hx,y0-hy); blit(P,np.dstack([cv2.multiply(S,cv2.merge([s.sm]*3),scale=1/255),s.sm]),x0,y0)
    # --- code on code
    def p_code(s):
        w='#FFFFFF'; s.code([(0,[('def ',Y_),('fix',HI),('(code):',w)]),(1,[('for ',Y_),('bug ',w),('in ',Y_),('code.bugs:',w)]),(2,[('code',w),('.patch(',HI),('bug)',w)]),(1,[('code',w),('.test()',HI)]),(1,[('return ',Y_),('code',w)]),(0,[('fix',HI),('(my_app)',w)])],42,.16,max(.2,(s.b-s.a-.9)/6.2)); s.tt=s.cd[-1][1]+.28; s.ok=[mono('> 12 passed',42,Y_),G.badge('check',64)]; s.ev.append((s.a+s.tt,'ding',1.4)); s.nm=[mono(str(k+1),30,'#5B79BF') for k in range(7)]
    def u_code(s,P,u,e):
        cv2.rectangle(P,(0,0),(PW,62),bgr('#14275E'),-1); [cv2.circle(P,(36+34*k,31),10,bgr((Y_,HI,'#5B79BF')[k]),-1,cv2.LINE_AA) for k in range(3)]; [blit(P,n,26,96+k*74) for k,n in enumerate(s.nm)]; s.dcode(P,u,86,88,74); p=(u-s.tt)/.2
        if p>0: blit(P,s.ok[0],86,88+6*74,clamp(p*2)); blit_c(P,s.ok[1],86+s.ok[0].shape[1]+52,88+6*74+32,back(p,2.4))
    # --- video player
    def p_video(s):
        s.cl=Clip(f'{HERE}/stock/neon.mp4',PW,PH,1.21,s.n+4,.34); s.cr=Text('স্টক ফুটেজ: Pexels',24,'white',True); s.pb=shape(150,150,lambda c:(c.arc(75,75,70,0,7),c.set_source_rgb(*G.f3(Y_)),c.fill(),c.move_to(58,44),c.line_to(108,75),c.line_to(58,106),c.close_path(),c.set_source_rgb(*G.f3(DK)),c.fill())); s.at=[s.half(k) for k in range(int((s.b-s.a)/.25))]; g_=np.linspace(0,1,190)[:,None]; s.gr=(255*(1-.75*g_)).astype(np.uint8).repeat(PW,1); s.ev.append((s.a+.36,'click',.9))
    def u_video(s,P,u,e):
        f=s.cl.get(int(u*FPS)); z=1.03+.05*e; f=cv2.warpAffine(f,np.float32([[z,0,PW/2*(1-z)],[0,z,PH/2*(1-z)]]),(PW,PH)); P[:]=f; P[PH-190:]=cv2.multiply(P[PH-190:],cv2.merge([s.gr]*3),scale=1/255)
        if u<.62: blit_c(P,s.pb,PW/2,PH/2,1 if u<.36 else 1+(u-.36)*3,1 if u<.36 else 1-(u-.36)/.26)
        x1=int(40+(PW-80)*clamp(u/(s.b-s.a))); cv2.line(P,(40,PH-60),(PW-40,PH-60),(150,120,100),10,cv2.LINE_AA); cv2.line(P,(40,PH-60),(x1,PH-60),bgr(Y_),10,cv2.LINE_AA); cv2.circle(P,(x1,PH-60),17,(255,255,255),-1,cv2.LINE_AA); blit(P,s.cr.img,40-s.cr.pad,28-s.cr.pad,.75)
        for a,b,c,d in ((30,80,1,1),(PW-30,80,-1,1),(30,PH-110,1,-1),(PW-30,PH-110,-1,-1)): cv2.line(P,(a,b),(a+56*c,b),(255,255,255),5,cv2.LINE_AA); cv2.line(P,(a,b),(a,b+56*d),(255,255,255),5,cv2.LINE_AA)
    # --- what it cannot do yet
    def p_cross(s):
        s.cl=Clip(f'{HERE}/stock/dhaka.mp4',PW,PH,.5,s.n+4,.6); s.cr=Text('স্টক ফুটেজ: Pexels',24,'white',True); s.bd=shape(330,330,lambda c:(c.arc(165,165,150,0,7),c.set_source_rgb(1,.25,.35),c.fill_preserve(),c.set_source_rgb(1,1,1),c.set_line_width(12),c.stroke(),c.set_line_cap(1),c.set_line_width(34),c.move_to(112,112),c.line_to(218,218),c.move_to(218,112),c.line_to(112,218),c.stroke())); s.tc=s.d['cross_t']-s.a; s.ev+=[(s.d['cross_t'],'buzz',1.),(s.d['cross_t'],'impact',.6)]
    def u_cross(s,P,u,e):
        f=s.cl.get(int(u*FPS)); q=u-s.tc; k=clamp(q/.12)
        if k>0: g_=cv2.merge([cv2.convertScaleAbs(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),alpha=.6)]*3); f=cv2.addWeighted(f,1-k,g_,k,0)
        sh=int(14*np.sin(q*70)*np.exp(-q*12)) if q>0 else 0; z=1.04+.04*e; P[:]=cv2.warpAffine(f,np.float32([[z,0,PW/2*(1-z)+sh],[0,z,PH/2*(1-z)]]),(PW,PH),borderMode=cv2.BORDER_REFLECT_101); blit(P,s.cr.img,40-s.cr.pad,28-s.cr.pad,.75)
        if q>0: blit_c(P,s.bd,PW/2+sh,PH/2,1.7-.7*ease(q/.16),clamp(q*14))
    # --- the honest part: no video model is unlimited. A usage meter runs out.
    def p_limit(s):
        s.tc=s.d['cross_t']-s.a; s.inf=Text('∞',10,shadow=0); s.th=[Clip(f'{HERE}/stock/{f}',250,330,ss,s.n+4,.4) for f,ss in (('neon.mp4',1.),('aiart.mp4',2.),('dhaka2.mp4',1.))]; s.lk=shape(96,110,lambda c:(G.rr(c,12,46,72,56,12),c.set_source_rgb(1,1,1),c.fill(),c.arc(48,46,24,np.pi,0),c.set_line_width(11),c.set_source_rgb(1,1,1),c.stroke())); s.tl=[s.tc*.35,s.tc*.65,s.tc]; s.ev+=[(s.a+q,'buzz' if q==s.tc else 'pop',1.) for q in s.tl]+[(s.a+s.tc,'impact',.6)]; s.cr=Text('স্টক ফুটেজ: Pexels',24,'white',True); s.lb=Text('ফ্রি লিমিট',52,'white',True,shadow=0)
    def u_limit(s,P,u,e):
        for k,c in enumerate(s.th):
            f=c.get(int(u*FPS)); q=clamp((u-s.tl[k])/.15); x=31+k*280
            if q>0: f=cv2.addWeighted(f,1-q,cv2.merge([cv2.convertScaleAbs(cv2.cvtColor(cv2.GaussianBlur(f,(0,0),6),cv2.COLOR_BGR2GRAY),alpha=.45)]*3),q,0)
            z=q*(1-q)*30; paste(P,f,x+z,30,26)
            if q>0: blit_c(P,s.lk,x+125,195,back((u-s.tl[k])/.3,2.4),clamp(q*2))
        blit(P,s.cr.img,44-s.cr.pad,324-s.cr.pad,.75); blit(P,s.lb.img,44-s.lb.pad,410-s.lb.pad); p=1-clamp(u/s.tc); col=bgr(Y_) if p>.33 else (90,64,255); cv2.line(P,(60,540),(PW-60,540),(110,60,30),46,cv2.LINE_AA)
        if p>.01: cv2.line(P,(60,540),(int(60+(PW-120)*p),540),col,46,cv2.LINE_AA)
        elif int(u*8)%2: cv2.line(P,(60,540),(PW-60,540),(60,40,170),46,cv2.LINE_AA)
    # --- editing timeline
    def p_cut(s):
        s.rw=[(330,[(0,250,Y_),(258,190,'#FFFFFF'),(456,300,HI),(764,220,Y_),(992,260,'#FFFFFF')]),(430,[(60,330,'#2A63C9'),(398,420,'#2A63C9'),(826,380,'#2A63C9')]),(530,[(0,1300,'#1B367C')])]; s.im=[[(x,box(w,84,16,c)) for x,w,c in r] for _,r in s.rw]; r=np.random.default_rng(5); s.wv=np.abs(r.normal(size=140))*.6+.4; s.at=[s.half(k) for k in range(9)]; s.ev+=[(s.a+t,'click',.7) for t in s.at if 0<t<s.b-s.a-.05][::1]
        fx,fy,fw,fh=s.fb; w=min(W,fw*3.0); h=w*290/516; s.pc=(int(clamp(fx+fw/2-w/2,0,W-w)),int(clamp(fy+fh*.45-h/2,0,H-h)),int(w),int(h))
    def u_cut(s,P,u,e,i):
        X,Y,w,h=s.pc; v=GOLD(cv2.resize(s.x.rd.get(i)[Y:Y+h,X:X+w],(516,290),interpolation=cv2.INTER_AREA)); k=int(beat(s.a+OFF+u)[0]*2)%3
        if k==1: v=v[:,::-1].copy()
        if k==2: v=cv2.resize(v[40:250,90:464],(516,290))
        paste(P,v,(PW-516)//2,18,22); off=-int(u*300)
        for (y,_),r in zip(s.rw,s.im):
            for x,im in r: blit(P,im,x+off+30,y)
        for j,a in enumerate(s.wv): x=30+off+j*10; cv2.line(P,(x,int(572-28*a)),(x,int(572+28*a)),bgr(Y_),4)
        cx=PW//2-60; cv2.line(P,(cx,318),(cx,626),(255,255,255),6,cv2.LINE_AA); cv2.fillConvexPoly(P,np.int32([[cx-18,308],[cx+18,308],[cx,334]]),(255,255,255),cv2.LINE_AA)
        if e>.5: cv2.line(P,(cx,318),(cx,626),bgr(HI),14,cv2.LINE_AA)
    def draw(s,i,t):
        x=s.x; u=t-s.a; f=np.ascontiguousarray(x.cream[int(30+u*7)%110:,int(20+u*14)%110:][:H,:W]).copy(); b,p=beat(t+OFF); e=float(np.exp(-p*6)); P=np.full((PH,PW,3),bgr('#0B1842'),np.uint8); fn=getattr(s,'u_'+s.d['ui']); fn(P,u,e,i) if s.d['ui']=='cut' else fn(P,u,e)
        L=np.zeros((H,W,4),np.uint8); over(L,s.sh,s.X-s.mm,s.Y-s.mm); over(L,s.ic,s.X+56,s.Y+62); over(L,s.chip.img,s.X+140-s.chip.pad,s.Y+62+31-s.chip.h/2-s.chip.pad); over(L,np.dstack([cv2.multiply(P,cv2.merge([s.pm]*3),scale=1/255),s.pm]),s.X+50,s.Y+166)
        if s.lg is not None:
            q=(t-s.a-.12)/.32
            if q>0: k=back(q,2.2)*(1+.05*e); lx=s.big[1]-s.big[0].w/2-206+88 if not s.small else s.X+60+88; im=scaled4(s.lg,k); over(L,im,lx-im.shape[1]/2,(s.Y+166+PH+s.Y+s.h)/2-im.shape[0]/2,clamp(q*3))
        if s.small:
            T,X,y,tt=s.small; X+=206 if s.lg is not None else 0; q=(t-tt)/.2
            if q>0: over(L,T.blur(round((1-ease(q))*14)),X-T.pad,y-T.pad+(1-ease(q))*50,clamp(q*2.2))
        blit(f,G.tilt(L,u/.34) if u<.34 else L,0,0); T,cx,cy,tt=s.big; q=(t-tt)/.16
        if q>0: ee=ease(q); blit_c(f,T.blur(round((1-ee)*10)),cx,cy,1.5-.5*ee+(.03*e if q>1.5 else 0),clamp(q*3))
        if u>.15: q=back((u-.15)/.3); X,Y,c=s.crop; v=GOLD(cv2.resize(x.rd.get(i)[Y:Y+c,X:X+c],(190,190),interpolation=cv2.INTER_AREA)); v=np.dstack([cv2.multiply(v,cv2.merge([s.cm]*3),scale=1/255),s.cm]); o=clamp((u-.15)*8); blit_c(f,v,s.X+s.w-118,s.Y+76,.6+.4*q,o); blit_c(f,s.ring,s.X+s.w-118,s.Y+76,(.6+.4*q)*(1+.05*e),o)
        g_=1+.012*e; return cv2.warpAffine(f,np.float32([[g_,0,W/2*(1-g_)],[0,g_,H*.45*(1-g_)]]),(W,H),borderMode=cv2.BORDER_REPLICATE)
class Board(Scene):
    """the whole film on one card: job -> tool, one row per half beat"""
    need=False
    def prep(s):
        d=s.d; s.w,s.h=984,1420; s.X,s.Y=48,150; s.im,s.m=G.card(s.w,s.h,60,60); s.T=Text(d['title'],fit(d['title'],s.w-130,150)); s.r=[]; rh=126; y=s.Y+60+s.T.h+40; t0=np.ceil((s.a+OFF)*4-1e-3)/4-OFF+.25
        for k,(ic,a,b) in enumerate(d['rows']): s.r.append((box(s.w-80,rh-14,26,'#14275E',1),tile(ic,92),Text(a,50,'white',True,shadow=0),Text(b,min(66,fit(b,420,66)),shadow=0),y+k*rh,t0+k*.25)); s.ev.append((t0+k*.25,'pop',.8)); s.ev.append((t0+k*.25,'tick',1.))
        s.rh=rh; s.F=Text('স্ক্রিনশট নিয়ে রাখুন',58,'white',True); s.tf=t0+len(s.r)*.25; s.ev+=[(s.tf,'shutter',1.6),(s.a,'whoosh',.8)]; x=s.x; x.boxes.append((s.a,'board',s.X,s.Y,s.X+s.w,s.Y+s.h)); s.fy=s.Y+s.h+34
    def draw(s,i,t):
        x=s.x; u=t-s.a; f=np.ascontiguousarray(x.cream[int(30+u*7)%110:,int(20+u*14)%110:][:H,:W]).copy(); _,p=beat(t+OFF); e=float(np.exp(-p*6)); L=np.zeros((H,W,4),np.uint8); over(L,s.im,s.X-s.m,s.Y-s.m); over(L,s.T.img,W/2-s.T.w/2-s.T.pad,s.Y+66-s.T.pad)
        for k,(bx,ic,A_,B_,y,tt) in enumerate(s.r):
            q=(t-tt)/.2
            if q<=0: continue
            z=(1-back(q,1.6))*(-1 if k%2 else 1)*560; o=clamp(q*3); M=np.zeros((s.rh,s.w-40,4),np.uint8); over(M,bx,20,0); over(M,ic,34,(s.rh-14-92)//2); over(M,A_.img,150-A_.pad,(s.rh-14-A_.h)/2-A_.pad); over(M,B_.img,s.w-40-48-B_.w-B_.pad,(s.rh-14-B_.h)/2-B_.pad)
            if q<1.6: M=cv2.convertScaleAbs(M,alpha=1+.5*(1-clamp(q-.6))); M[:,:,:3]=np.minimum(M[:,:,:3],M[:,:,3:])
            over(L,M,s.X+20+z,y,o)
        blit(f,G.tilt(L,u/.34) if u<.34 else L,0,0)
        if t>s.tf: s.F.rise(f,W/2-s.F.w/2,s.fy,(t-s.tf)/.2); w=t-s.tf; f=cv2.addWeighted(f,1-max(0,.5-w*4),np.full_like(f,255),max(0,.5-w*4),0) if w<.12 else f
        g_=1+.012*e; return cv2.warpAffine(f,np.float32([[g_,0,W/2*(1-g_)],[0,g_,H*.45*(1-g_)]]),(W,H),borderMode=cv2.BORDER_REPLICATE)
class Subs:
    """subtitle strip: up to five words, the word being spoken turns yellow"""
    Y=1585
    def __init__(s,ws):
        s.g=[]; ph=[]; cur=[]; ln=lambda q:len(' '.join(v['w'] for v in q))
        for w in ws:                                 # phrases end at punctuation or at a cut
            cur.append(w)
            if w['last'] or w['w'][-1]=='।' or (w['w'][-1]==',' and ln(cur)>9): ph.append(cur); cur=[]
        for p in ph:                                 # long phrases split evenly, so no word is left alone
            n=max(1,-(-ln(p)//27),-(-len(p)//5)); best=None
            for c in __import__('itertools').combinations(range(1,len(p)),n-1):
                e=[0,*c,len(p)]; m=max(ln(p[i:j]) for i,j in zip(e,e[1:])); best=min(best or (99,0),(m,e))
            e=best[1]; s.g+=[p[i:j] for i,j in zip(e,e[1:])]
        s.c={}
    def spr(s,k,on):
        if (k,on) in s.c: return s.c[k,on]
        g=s.g[k]; size=min(62,fit(' '.join(q['w'] for q in g),860,62)); f=G.font(size); sp=int(size*.27); xs=[]; x=0
        for q in g: xs.append(x); x+=f.getlength(q['w'])+sp
        w=int(x-sp); px,h=38,int(size*1.62); im=np.zeros((h,w+2*px,4),np.uint8); v=G.Cv(w+2*px,h); G.rr(v.c,0,0,w+2*px,h,h*.32); v.c.set_source_rgba(*G.f3(G.THEME['card']),.80); v.c.fill(); im=v.arr()
        asc=int(size*1.02); m0=np.zeros((h,w+2*px),np.uint8)
        for col,sel in (('#FFFFFF',False),(G.THEME['yellow'],True)):
            pm=G.Image.new('L',(w+2*px,h),0); dr=G.ImageDraw.Draw(pm)
            for j,q in enumerate(g):
                if (j==on)==sel: dr.text((px+xs[j],h*.5+size*.36),q['w'],font=f,fill=255,anchor='ls')
            m=np.asarray(pm); c=np.full(m.shape+(3,),G.rgb(col)[::-1],np.uint8); over(im,np.dstack([cv2.multiply(c,cv2.merge([m]*3),scale=1/255),m]),0,0)
        if len(s.c)>60: s.c.clear()
        s.c[k,on]=im; return im
    def draw(s,f,t,up,hook):
        for k,g in enumerate(s.g):
            if hook and not HKR[0]/30-.1<g[0]['t']<HKR[1]/30-.02: continue
            e=min(g[-1]['e']+.18,s.g[k+1][0]['t']-.02 if k+1<len(s.g) else 1e9)
            if g[0]['t']-.05<=t<e:
                on=max([j for j,q in enumerate(g) if q['t']-.03<=t] or [0]); im=s.spr(k,on); p=ease((t-g[0]['t']+.05)/.14); blit(f,im,(W-im.shape[1])/2,s.Y-im.shape[0]/2+(1-p)*22,clamp(p*1.4)); return
class Outro(Scene):
    """closing card: the last chord of the music lands on its first frame"""
    need=False
    def prep(s):
        x,d=s.x,s.d; s.w,s.h=972,1080; s.X,s.Y=(W-s.w)//2,230; s.im,s.m=G.card(s.w,s.h,60,60,True); s.fb=box_med(track(x,s.ts(5))); fx,fy,fw,fh=s.fb; q=min(fh*2.3,W); s.crop=(int(clamp(fx+fw/2-q/2,0,W-q)),int(clamp(fy-fh*.65,0,H-q)),int(q)); R_=560; s.R=R_; s.q=q; s.tk=[(i,face(x.rd.get(i))) for i in range(s.src(s.a),s.src(s.b)+8,6)]; s.tk=[(i,f_[0]+f_[2]/2,f_[1]+f_[3]/2) for i,f_ in s.tk if f_]; k_=np.hanning(9)[1:-1]; k_/=k_.sum(); s.tk=[np.array([v[0] for v in s.tk])]+[np.convolve(np.pad([v[c_] for v in s.tk],3,mode='edge'),k_,'valid') for c_ in (1,2)]; s.pm=G.round_mask(R_,R_,R_//2)
        v=G.Cv(R_+120,R_+120); c=R_/2+60
        for k in range(4): v.c.new_sub_path(); v.c.arc(c,c,R_/2+12+k*14,0,7); v.c.set_line_width(2.4); v.c.set_source_rgba(*G.f3(G.THEME['yellow']),.6-.14*k); v.c.stroke()
        v.c.arc(c,c,R_/2+3,0,7); v.c.set_line_width(9); v.c.set_source_rgb(*G.f3(G.THEME['yellow'])); v.c.stroke(); s.ring=v.arr()
        s.A=Text(d['small'],84,'white',True,shadow=0); s.B=Text(d['big'],fit(d['big'],s.w-150,230),shadow=0); s.btn=G.button(d['button'],int(W*.82),88); s.t=[s.a+.25,s.a+.5,s.a+1.0,s.a+2.0]; s.ev=[(s.a,'whoosh',1.),(s.t[1],'pop',1.2),(s.t[2],'pop',.8),(s.t[3],'click',1.)]
        yb=s.Y+s.h-90-s.B.h; s.p=[(W/2-s.A.w/2,yb-40-s.A.h),(W/2-s.B.w/2,yb)]; x.boxes.append((s.a,d['big'],s.p[1][0],yb,s.p[1][0]+s.B.w,yb+s.B.h)); g=np.random.default_rng(7); s.cf=[(g.uniform(0,W),g.uniform(-900,-20),g.uniform(260,520),g.uniform(0,6),g.integers(3),g.uniform(9,17)) for _ in range(70)]
    def port(s,u):
        """the supplied cap portrait on a blue studio wall, slowly pushing in"""
        if not hasattr(s,'pp'):
            q=cv2.imread(f'{HERE}/work/cap2.png',-1)[0:1449,563:2012]; h=q.shape[0]; yy,xx=np.mgrid[0:h,0:h].astype(np.float32); k=np.exp(-(((xx-h/2)/(h*.5))**2+((yy-h*.42)/(h*.5))**2)*1.3)[...,None]; w_=np.array([70,24,10],np.float32)*(1-k)+np.array([255,150,60],np.float32)*k; a=q[:,:,3:]/255.; s.pp=cv2.resize((q[:,:,:3]*a+w_*(1-a)).clip(0,255).astype(np.uint8),(1000,1000),interpolation=cv2.INTER_AREA)
        z=int(1000-90*clamp(u/4.5)); o=(1000-z)//2; return cv2.resize(s.pp[o:o+z,o:o+z],(s.R,s.R),interpolation=cv2.INTER_AREA)
    def src(s,t): return int((_piece(_RECAP)[0]+.8+(t-s.a)*.72)*FPS)      # portrait: a calm moment, slightly slowed
    def draw(s,i,t):
        i=s.src(t); x=s.x; u=t-s.a; f=np.ascontiguousarray(x.cream[int(30+u*7):,int(20+u*14):][:H,:W]).copy(); L=np.zeros((H,W,4),np.uint8); over(L,s.im,s.X-s.m,s.Y-s.m)
        p=(t-s.t[0])/.25
        if p>0: e=ease(p); over(L,s.A.blur(round((1-e)*14)),s.p[0][0]-s.A.pad,s.p[0][1]-s.A.pad+(1-e)*60,clamp(p*2.2))
        blit(f,G.tilt(L,u/.45) if u<.45 else L,0,0); q=back((u-.1)/.4)
        if u>.1: v=s.port(u); v=np.dstack([cv2.multiply(v,cv2.merge([s.pm]*3),scale=1/255),s.pm]); o=clamp((u-.1)*8); blit_c(f,v,W/2,s.Y+360,.6+.4*q,o); blit_c(f,s.ring,W/2,s.Y+360,.6+.4*q,o)
        for a,b,sp_,ph,k,z in s.cf:                     # confetti in the three brand colours
            y=b+sp_*max(0,u-.45)*1.35
            if -20<y<H and np.hypot(a-W/2,y-s.Y-360)>s.R/2+30 and not (s.X-20<a+np.sin(u*2+ph)*26<s.X+s.w+20 and s.p[0][1]-30<y<s.Y+s.h+20): w=abs(np.cos(u*5+ph))*z+2; px=a+np.sin(u*2+ph)*26; cv2.fillConvexPoly(f,np.int32([[px-w,y-z*.6],[px+w,y-z*.3],[px+w,y+z*.6],[px-w,y+z*.3]]),(G.rgb((G.THEME['yellow'],G.THEME['card'],G.THEME['hi'])[k])[::-1]),cv2.LINE_AA)
        s.B.slam(f,W/2,s.p[1][1]+s.B.h/2,(t-s.t[1])/.18); pressbtn(f,s.btn,W/2,1480,t,s.t[2],s.t[3],x); return f
# music: starts on a bar line so that its last chord falls on the closing card; dips under the voice, lifts in the gaps
_build=A.build
def hookvoice(seg):
    """the hook hears only its own sentence: a copy of it followed by silence, stored behind the voice track"""
    v=_rd(f'{HERE}/work/voice.wav'); k=int(HKR[0]*1600); n=int((HKR[1]-HKR[0])*1600); at=(len(v)//1600+30)*1600; o=np.zeros((at+int(seg[1]*A.SR)+1600,2),np.float32); o[:len(v)]=v; o[at:at+n]=v[k:k+n]
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(A.SR),'-ac','2','-i','-','-c:a','pcm_f32le',f'{HERE}/work/voice_hook.wav'],input=o.tobytes(),check=True); return (at/A.SR,seg[1])
def build(src,has,segs,ev,total,out,sfx=1.,music=None,target=-14.):
    segs=[hookvoice(segs[0])]+list(segs[1:])
    r=_build(src,has,segs,ev,total,out,sfx,None,target); M=P.get('score')
    if not M: return r
    v=A._r(out).astype(np.float64); n=len(v); m=_rd(f"{HERE}/{M['file']}",M['from'],total+.05).astype(np.float64); m=np.vstack([m,np.zeros((max(0,n-len(m)),2))])[:n]
    F=np.fft.rfftfreq(n,1/A.SR); dip=1-.42*np.exp(-(np.log2(np.maximum(F,1)/2000)/1.25)**2); md=np.fft.irfft(np.fft.rfft(m,axis=0)*dip[:,None],n,axis=0)     # room for consonants
    vo=np.zeros(n); p=0; full=_r0=A._r('cut.mov')
    for a,d in segs: k=int(round(d*A.SR)); y=full[int(a*A.SR):int(a*A.SR)+k,0]; q=min(len(y),n-p); vo[p:p+q]=y[:q]; p+=k
    e=np.sqrt(np.convolve(vo**2,np.ones(4800)/4800,'same')); on=(e>.012).astype(float); w=int(.22*A.SR); c=np.cumsum(np.concatenate([[0],on])); hold=(c[np.minimum(np.arange(n)+w,n)]-c[np.maximum(np.arange(n)-w,0)])>0; h=int(.18*A.SR); k=np.hanning(h); g=np.convolve(hold.astype(float),k/k.sum(),'same')
    lv=np.sqrt((m[:int(100*A.SR)]**2).mean()); under,free=[10**(z/20)/lv for z in (M.get('under',-31),M.get('free',-20.5))]; mix=v+(md*under)*g[:,None]+(m*free)*(1-g)[:,None]; lim=.82; a_=np.abs(mix); mix=np.where(a_>.66,np.sign(mix)*(.66+(lim-.66)*np.tanh((a_-.66)/(lim-.66))),mix)
    A.save(out.replace('mix.wav','music_only.wav'),(md*under)*g[:,None]+(m*free)*(1-g)[:,None]); A.save(out,mix); return A.lufs(out)
A.build=build
from script import piece as _piece, RECAP as _RECAP
KIND.update(tool=Tool,board=Board,outro=Outro)
from script import segs as _segs
CUTS=[(g_[2]+60)/30 for g_ in _segs()[0]]; HKR=next((g_[2],g_[2]+g_[1]-g_[0]) for g_ in _segs()[0] if abs(g_[0]/30-139.36)<.05)
P=json.load(open(f'{HERE}/plan.json',encoding='utf-8')); PROG=[v+OFF for v in P['progress']]; OUTP=f"{HERE}/{P['out']}"; SUBS=Subs(json.load(open(os.path.join(HERE,P['words']),encoding='utf-8')))
sys.argv=[sys.argv[0],f'{HERE}/plan.json']+sys.argv[1:]; main()
