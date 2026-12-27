"""Premium reel = the bangla-premium-reel engine + three things it does not have: stock-video cards, video on the
device screens, and a word-timed subtitle strip.   python3 build.py [--stills] [--at 3.2,5]"""
import sys,os,json,subprocess,re
K=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work/skill/scripts'); sys.path.insert(0,K)
src=open(f'{K}/reel.py',encoding='utf-8').read(); assert src.rstrip().endswith('\nmain()')
src=src.rstrip()[:-len('main()')]
q='cols=n if n<=3 else 2 if n==4 else 3;'; assert q in src; src=src.replace(q,'cols=n if n<=2 or (n==3 and s.port) else 2;').replace('w=int(min(440,','w=int(min(440 if 1<n<5 else 325,')   # five icons: two columns, so the labels stay readable
# subtitles go on last, after every other layer
a="        if cta: pressbtn(f,cta['b'],W/2,1490,n/FPS,cta['t0'],total-.75,x)\n        return f"
assert a in src; src=src.replace(a,a.replace('1490','1400').replace('return f',"SUBS.draw(f,(n-off)/FPS if n>=off else n/FPS+H0.f0/FPS,n/FPS>=(cta['t0'] if cta else 1e9),n<off); return f"))
g=globals(); g['__file__']=f'{K}/reel.py'; exec(compile(src,'reel.py','exec'),g)
HERE=os.path.dirname(os.path.abspath(sys.argv[0]))
_rd=A._r; A._r=lambda p,ss=None,d=None:_rd(f'{HERE}/work/voice.wav' if p.endswith('cut.mov') else p,ss,d)   # mastered voice (voice.py)
# last touch of the Vivid look (a little more colour, hardly any on the grey wall) and a tighter cut-out edge without the bright rim
_l=np.array([.114,.587,.299]); _s=1.16; VIV=(np.eye(3)*_s+(1-_s)*np.tile(_l,(3,1)))*np.array([[.985],[1.],[1.02]]); VIV=VIV.astype(np.float32)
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
    if getattr(s,'_i',None)!=i: s._a=cv2.GaussianBlur(cv2.erode(a,_k),(0,0),1.1); s._i=i
    return s._a,f
Matte.get=_get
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
class Card2(Card):
    """laptop / phone card; with `media` the screen plays that clip instead of the speaker"""
    def prep(s):
        super().prep()
        if 'media' in s.d: s.clip=media(s,s.hole[2],s.hole[3])
    def draw(s,i,t):
        if 'media' not in s.d: return super().draw(i,t)
        rd,crop,lut=s.x.rd,s.crop,s.x.lut; fr=s.clip.get(int((t-s.a)*FPS))
        class R: get=staticmethod(lambda _:fr)
        s.x.rd=R; s.crop=(0,0,s.hole[2],s.hole[3]); s.x.lut=np.arange(256,dtype=np.uint8)
        try: return super().draw(i,t)
        finally: s.x.rd,s.crop,s.x.lut=rd,crop,lut
class Broll(Scene):
    """stock video in a big rounded card: small white line, big yellow line, speaker in a round window"""
    need=False
    def prep(s):
        x,d=s.x,s.d; s.w,s.h=972,1190; s.X,s.Y=(W-s.w)//2,190; s.clip=media(s,1040,1273); s.mask=G.round_mask(s.w,s.h,60); im,m=G.card(s.w,s.h,60,60); s.sh=im; s.mm=m
        g=np.clip((np.arange(s.h)-s.h*.42)/(s.h*.5),0,1)**1.1*.88; s.gr=((1-g)*255).astype(np.uint8)[:,None].repeat(s.w,1); s.gr=cv2.merge([s.gr]*3); s.t=[]; bigs=d.get('big',[]); bigs=[bigs] if isinstance(bigs,(str,dict)) else bigs; bigs=[dict(big=b) if isinstance(b,str) else b for b in bigs]
        pip=d.get('pip',True); L=[]
        if d.get('small'): L.append((Text(d['small'],min(74,fit(d['small'],s.w-140,74,True)),'white',True),spoken(x,d,'small',s.a,s.b,s.a+.2)))
        for b in bigs: L.append((Text(b['big'],min(210,fit(b['big'],s.w-120,210))),spoken(x,b,'big',s.a,s.b,s.a+.45)))
        y=s.Y+s.h-70-(sum(T.h+30 for T,_ in L)-30)
        for n,(T,t) in enumerate(L): s.t.append((T,s.X+60,y,t)); x.boxes.append((s.a,T.text,s.X+60,y,s.X+60+T.w,y+T.h)); y+=T.h+30; s.ev.append((t,'pop',.6)) if n or not d.get('small') else None; x.info.append(dict(scene=s.a,word=T.text,width_pct=round(T.w/W*100),t=round(t,2)))
        s.ev.append((s.a,'whoosh',1.)); s.pip=pip
        if pip: s.fb=box_med(track(x,s.ts(5))); fx,fy,fw,fh=s.fb; q=min(fh*2.0,W); s.crop=(int(clamp(fx+fw/2-q/2,0,W-q)),int(clamp(fy-fh*.55,0,H-q)),int(q)); s.pm=G.round_mask(236,236,118); v=G.Cv(280,280); v.c.arc(140,140,121,0,7); v.c.set_line_width(8); v.c.set_source_rgb(*G.f3(G.THEME['yellow'])); v.c.stroke(); s.ring=v.arr()
    def draw(s,i,t):
        x=s.x; u=t-s.a; k=u*14; f=np.ascontiguousarray(x.cream[int(30+k*.5)%110:,int(20+k)%110:][:H,:W]); f=f.copy(); fr=s.clip.get(int(u*FPS)); z=clamp(u/max(.1,s.b-s.a)); cw=int(1040-60*z); ch=int(cw*s.h/s.w); cx,cy=(1040-cw)//2,(1273-ch)//2
        v=cv2.resize(fr[cy:cy+ch,cx:cx+cw],(s.w,s.h),interpolation=cv2.INTER_LINEAR); v=cv2.multiply(v,s.gr,scale=1/255); v=np.dstack([cv2.multiply(v,cv2.merge([s.mask]*3),scale=1/255),s.mask])
        L=np.zeros((H,W,4),np.uint8); over(L,s.sh,s.X-s.mm,s.Y-s.mm); over(L,v,s.X,s.Y)
        for T,X,y,tt in s.t:
            p=(t-tt)/.25
            if p>0: e=ease(p); over(L,T.blur(round((1-e)*14)),X-T.pad,y-T.pad+(1-e)*60,clamp(p*2.2))
        blit(f,G.tilt(L,u/.5) if u<.5 else L,0,0)
        if s.pip and u>.25: p=back((u-.25)/.4); X,Y,q=s.crop; c=cv2.resize(x.rd.get(i)[Y:Y+q,X:X+q],(236,236),interpolation=cv2.INTER_AREA); c=np.dstack([cv2.multiply(c,cv2.merge([s.pm]*3),scale=1/255),s.pm]); blit_c(f,c,s.X+s.w-150,s.Y+150,.6+.4*p,clamp((u-.25)*6)); blit_c(f,s.ring,s.X+s.w-150,s.Y+150,.6+.4*p,clamp((u-.25)*6))
        return f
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
            e=min(g[-1]['e']+.18,s.g[k+1][0]['t']-.02 if k+1<len(s.g) else 1e9)
            if g[0]['t']-.05<=t<e:
                on=max([j for j,q in enumerate(g) if q['t']-.03<=t] or [0]); im=s.spr(k,on); p=ease((t-g[0]['t']+.05)/.14); blit(f,im,(W-im.shape[1])/2,s.Y-im.shape[0]/2+(1-p)*22,clamp(p*1.4)); return
class Outro(Scene):
    """closing card: the last chord of the music lands on its first frame"""
    need=False
    def prep(s):
        x,d=s.x,s.d; s.w,s.h=972,1080; s.X,s.Y=(W-s.w)//2,230; s.im,s.m=G.card(s.w,s.h,60,60,True); s.fb=box_med(track(x,s.ts(5))); fx,fy,fw,fh=s.fb; q=min(fh*2.3,W); s.crop=(int(clamp(fx+fw/2-q/2,0,W-q)),int(clamp(fy-fh*.65,0,H-q)),int(q)); R_=560; s.R=R_; s.pm=G.round_mask(R_,R_,R_//2)
        v=G.Cv(R_+120,R_+120); c=R_/2+60
        for k in range(4): v.c.new_sub_path(); v.c.arc(c,c,R_/2+12+k*14,0,7); v.c.set_line_width(2.4); v.c.set_source_rgba(*G.f3(G.THEME['yellow']),.6-.14*k); v.c.stroke()
        v.c.arc(c,c,R_/2+3,0,7); v.c.set_line_width(9); v.c.set_source_rgb(*G.f3(G.THEME['yellow'])); v.c.stroke(); s.ring=v.arr()
        s.A=Text(d['small'],84,'white',True,shadow=0); s.B=Text(d['big'],fit(d['big'],s.w-150,230),shadow=0); s.btn=G.button(d['button'],int(W*.82),88); s.t=[s.a+.25,s.a+.5,s.a+1.0,s.a+2.0]; s.ev=[(s.a,'whoosh',1.),(s.t[1],'pop',1.2),(s.t[2],'pop',.8),(s.t[3],'click',1.)]
        yb=s.Y+s.h-90-s.B.h; s.p=[(W/2-s.A.w/2,yb-40-s.A.h),(W/2-s.B.w/2,yb)]; x.boxes.append((s.a,d['big'],s.p[1][0],yb,s.p[1][0]+s.B.w,yb+s.B.h)); g=np.random.default_rng(7); s.cf=[(g.uniform(0,W),g.uniform(-900,-20),g.uniform(260,520),g.uniform(0,6),g.integers(3),g.uniform(9,17)) for _ in range(70)]
    def draw(s,i,t):
        x=s.x; u=t-s.a; f=np.ascontiguousarray(x.cream[int(30+u*7):,int(20+u*14):][:H,:W]).copy(); L=np.zeros((H,W,4),np.uint8); over(L,s.im,s.X-s.m,s.Y-s.m)
        p=(t-s.t[0])/.25
        if p>0: e=ease(p); over(L,s.A.blur(round((1-e)*14)),s.p[0][0]-s.A.pad,s.p[0][1]-s.A.pad+(1-e)*60,clamp(p*2.2))
        blit(f,G.tilt(L,u/.45) if u<.45 else L,0,0); q=back((u-.1)/.4)
        if u>.1: X,Y,c=s.crop; v=cv2.resize(x.rd.get(i)[Y:Y+c,X:X+c],(s.R,s.R),interpolation=cv2.INTER_AREA if c>s.R else cv2.INTER_LINEAR); v=np.dstack([cv2.multiply(v,cv2.merge([s.pm]*3),scale=1/255),s.pm]); o=clamp((u-.1)*8); blit_c(f,v,W/2,s.Y+360,.6+.4*q,o); blit_c(f,s.ring,W/2,s.Y+360,.6+.4*q,o)
        for a,b,sp_,ph,k,z in s.cf:                     # confetti in the three brand colours
            y=b+sp_*max(0,u-.45)*1.35
            if -20<y<H and not (s.X-20<a+np.sin(u*2+ph)*26<s.X+s.w+20 and s.p[0][1]-30<y<s.Y+s.h+20): w=abs(np.cos(u*5+ph))*z+2; px=a+np.sin(u*2+ph)*26; cv2.fillConvexPoly(f,np.int32([[px-w,y-z*.6],[px+w,y-z*.3],[px+w,y+z*.6],[px-w,y+z*.3]]),(G.rgb((G.THEME['yellow'],G.THEME['card'],G.THEME['hi'])[k])[::-1]),cv2.LINE_AA)
        s.B.slam(f,W/2,s.p[1][1]+s.B.h/2,(t-s.t[1])/.18); pressbtn(f,s.btn,W/2,1480,t,s.t[2],s.t[3],x); return f
KIND.update(card=Card2,broll=Broll,outro=Outro)
# music: starts on a bar line so that its last chord falls on the closing card; dips under the voice, lifts in the gaps
_build=A.build
def build(src,has,segs,ev,total,out,sfx=1.,music=None,target=-14.):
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
P=json.load(open(f'{HERE}/plan.json',encoding='utf-8')); SUBS=Subs(json.load(open(os.path.join(HERE,P['words']),encoding='utf-8')))
sys.argv=[sys.argv[0],f'{HERE}/plan.json']+sys.argv[1:]; main()
