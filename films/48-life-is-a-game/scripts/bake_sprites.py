# PixelCharacter baker: head, torso, hands and shoes are the client's own sheet art; sleeves and trousers are drawn pixel by
# pixel by a two-bone rig in the same palette and outline, so every pose keeps the same face and costume.
# Output: assets/characters/<name>.png (frame strip rows) + src/data/sprites.json. Cell 128x116, anchor (64,110) = floor.
import numpy as np, json, math, cv2
from PIL import Image
CW,CH,AX,AY = 128,116,64,110
OUT=(0x10,0x10,0x1E)
def load(n): return np.asarray(Image.open(f'assets/characters/cut/{n}.png')).copy()
def crop(a,x0,y0,x1,y1):
    q=a[max(0,y0):y1,max(0,x0):x1].copy(); m=(q[...,3]>0).astype('uint8'); n,l,st,_=cv2.connectedComponentsWithStats(m,connectivity=8)
    for i in range(1,n):
        if st[i,4]<max(6,.06*st[1:,4].max()): q[l==i]=0
    return q
class Fr:
    def __init__(s): s.a=np.zeros((CH,CW,4),'uint8')
    def blit(s,im,x,y):
        x,y=int(round(x)),int(round(y)); h,w=im.shape[:2]; x0,y0=max(0,x),max(0,y); x1,y1=min(CW,x+w),min(CH,y+h)
        if x1<=x0 or y1<=y0: return
        p=im[y0-y:y1-y,x0-x:x1-x]; m=p[...,3]>0; s.a[y0:y1,x0:x1][m]=p[m]
    def px(s,x,y,c):
        if 0<=x<CW and 0<=y<CH: s.a[int(y),int(x)]=(*c,255)
def rot(im,deg):
    if abs(deg)<3: return im
    h,w=im.shape[:2]; D=int(math.ceil(math.hypot(h,w)))+2; big=np.zeros((D,D,4),'uint8'); oy,ox=(D-h)//2,(D-w)//2; big[oy:oy+h,ox:ox+w]=im
    M=cv2.getRotationMatrix2D((D/2-.5,D/2-.5),deg,1); return cv2.warpAffine(big,M,(D,D),flags=cv2.INTER_NEAREST)
YY,XX=np.mgrid[0:CH,0:CW]
def seg_d(ax,ay,bx,by):
    dx,dy=bx-ax,by-ay; L=dx*dx+dy*dy+1e-6; t=np.clip(((XX-ax)*dx+(YY-ay)*dy)/L,0,1); px,py=ax+t*dx,ay+t*dy; d=np.hypot(XX-px,YY-py); side=((XX-ax)*dy-(YY-ay)*dx)/math.sqrt(L); return d,t,side
def limb(f,p0,p1,p2,r0,r1,r2,cols,pocket=False,cuff=None):   # cols = base, shade, light
    d1,t1,s1=seg_d(*p0,*p1); d2,t2,s2=seg_d(*p1,*p2); R1=r0+(r1-r0)*t1; R2=r1+(r2-r1)*t2; e1,e2=d1-R1,d2-R2; e=np.minimum(e1,e2); first=e1<=e2
    f.a[e<=1.15]=(*OUT,255); inn=e<=0; f.a[inn]=(*cols[0],255)
    # light always from the upper left, whatever the limb direction
    for q,(a,b) in enumerate(((p0,p1),(p1,p2))):
        s=(s1,s2)[q]; R=(R1,R2)[q]; m=inn&(first if q==0 else ~first); dx,dy=b[0]-a[0],b[1]-a[1]; n=1 if (dy*-1+dx*1)<=0 else -1   # which side faces up-left
        lit=s*n; f.a[m&(lit>R*.38)]=(*cols[2],255) if False else (*cols[0],255); f.a[m&(lit<-R*.35)]=(*cols[1],255); f.a[m&(lit>R*.55)&(((XX+2*YY)%7)<5)]=(*cols[2],255)
    # a fold at the joint
    ex,ey=p1; f.a[inn&(np.hypot(XX-ex-1,YY-ey-1)<1.6)]=(*cols[1],255)
    if pocket:
        k=.78; cx,cy=p0[0]+(p1[0]-p0[0])*k,p0[1]+(p1[1]-p0[1])*k; ang=math.atan2(p1[1]-p0[1],p1[0]-p0[0])-math.pi/2; u=(XX-cx)*math.cos(ang)+(YY-cy)*math.sin(ang); v=-(XX-cx)*math.sin(ang)+(YY-cy)*math.cos(ang); u=u-pocket*2.2
        bo=(np.abs(u)<=3.2)&(np.abs(v)<=4); inb=(np.abs(u)<=2.3)&(np.abs(v)<=3.1); f.a[inn&bo]=(*cols[3],255); f.a[inn&inb]=(*cols[2],255); f.a[inn&bo&(np.abs(v+1.6)<.6)]=(*cols[3],255)
    if cuff: f.a[inn&~first&(t2>.86)]=(*cuff,255)
def ik(a,b,l1,l2,bend):
    dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy); m=l1+l2-.3
    if L>m: b=(a[0]+dx/L*m,a[1]+dy/L*m); dx,dy=b[0]-a[0],b[1]-a[1]; L=m
    L=max(L,abs(l1-l2)+.5); x=(l1*l1-l2*l2+L*L)/(2*L); h=math.sqrt(max(0,l1*l1-x*x)); ux,uy=dx/L,dy/L; c1=(a[0]+ux*x-uy*h,a[1]+uy*x+ux*h); c2=(a[0]+ux*x+uy*h,a[1]+uy*x-ux*h)
    return (c1 if (c1[0]-c2[0])*bend[0]+(c1[1]-c2[1])*bend[1]>0 else c2), b
H={n:load('hero_'+n) for n in ['front','34','side','back','walk','run','jump','shrug','wave','vic']}
SK=(0xe0,0x92,0x50); SK2=(0xc4,0x74,0x3a); W=(255,255,255); D=(0x18,0x18,0x2F); MR=(0x93,0x30,0x38)
def erase(a,cond): a[cond]=0; return a
def outline(im):   # dark contour around a cut part
    p=np.zeros((im.shape[0]+2,im.shape[1]+2,4),'uint8'); p[1:-1,1:-1]=im; m=(p[...,3]>0).astype('uint8'); k=cv2.dilate(m,np.array([[0,1,0],[1,1,1],[0,1,0]],'uint8')); p[(k>0)&(m==0)]=(*OUT,255); return p
FIST=crop(H['front'],2,49,10,58); OPEN=crop(H['shrug'],0,25,15,35); PALM=crop(H['wave'],2,14,13,29); FISTUP=crop(H['vic'],8,1,19,11)
SHOE_F=crop(H['front'],3,79,16,87); SHOE_S=crop(H['wave'],30,79,46,87); 
WHITEBG=(0xFF,0xF0,0xD5)
# ---- hero parts
def hero_head_front():
    h=crop(H['front'],8,0,32,22); return h     # 24x22, neck centre x=11.5
def face(h,kind,ox=8):
    h=h.copy()
    def p(x,y,c): h[y,x-ox]=(*c,255)
    for y in range(9,18):
        for x in range(14,26):
            if y==9 and (x<15 or x>24): continue
            p(x,y,SK)
    for y in range(11,18): p(25,y,SK2)
    for x in (19,20): p(x,14,SK2)
    p(20,13,SK2)
    bro={'neutral':0,'smile':0,'blink':0,'talk':0,'talk2':0,'laugh':-1,'wide':-1,'skeptic':0,'wow':-1}[kind]
    for x in (14,15,16,17): p(x,10+(bro if kind!='skeptic' else (0 if x<16 else 1)),D)
    for x in (22,23,24,25): p(x,10+(bro if kind!='skeptic' else -1),D)
    if kind in('blink','laugh'):
        for x in (14,15,16): p(x,12,D)
        for x in (23,24,25): p(x,12,D)
        if kind=='laugh': p(14,13,D); p(25,13,D)
    else:
        for x0,s in((14,1),(23,0)):
            for y in ((11,12,13) if kind in('wide','wow') else (12,)): 
                for x in range(x0,x0+3): p(x,y,W)
            p(x0+1,12,D); 
            if kind in('neutral','smile','talk','talk2','skeptic'): p(x0+1,11,D); p(x0+1,12,D)
    for x in range(17,23): p(x,15,D)
    for x in (16,17,22,23): p(x,16,D)
    if kind in('smile',): 
        for x in range(18,22): p(x,17,W)
    elif kind=='laugh':
        for x in range(17,23): p(x,17,W)
        for x in range(18,22): p(x,18,MR)
    elif kind in('talk',):
        for x in range(18,22): p(x,17,MR)
    elif kind in('talk2','wide','wow'):
        for x in range(18,22): p(x,17,MR); p(x,18,MR)
    else:
        for x in range(18,22): p(x,17,SK2)
    return h
def hero_torso_front():
    t=crop(H['front'],8,20,32,52); m=np.zeros(t.shape[:2],bool)      # keep jacket body, drop the sleeves
    for y in range(t.shape[0]):
        Y=y+20; lo,hi=(8,31) if Y>=29 else (int(14-(Y-20)*.75),int(25+(Y-20)*.75)); m[y,max(0,lo-8):hi-8]=1
    t[~m]=0; return t
def side_parts():
    w=H['walk']; h=crop(w,20,0,45,21); t=crop(w,18,20,40,51); erase(t,np.zeros(t.shape[:2],bool)); m=np.zeros(t.shape[:2],bool); YYt,XXt=np.mgrid[0:t.shape[0],0:t.shape[1]]; m=(XXt>=2)&(XXt<=18); m&=~((YYt<8)&(XXt<8-YYt)); t[~m]=0
    # paint over the sleeve that crosses the body
    J=(0x58,0x36,0xa4); J2=(0x42,0x28,0x80); J3=(0x70,0x48,0xC8)
    for y in range(6,29):
        for x in range(3,13): t[y,x]=(*(J2 if x<5 or y>26 else J3 if (x+y)%9==0 else J),255)
        t[y,2]=(*OUT,255)
    t[29:31,2:19]=(*OUT,255); return h,t
SIDE_H,SIDE_T=side_parts()
def side_face(kind):
    h=SIDE_H.copy()        # x offset 20; face spans 30..40
    def p(x,y,c): h[y,x-20]=(*c,255)
    for x in (33,34,38,39): p(x,10,D)
    if kind=='blink': [p(x,12,D) for x in(34,35,38,39)]
    else: p(34,12,W); p(35,12,D); p(38,12,W); p(39,12,D)
    if kind in('talk','smile','laugh','wow'): [p(x,17,W if kind!='talk' else MR) for x in(35,36,37,38)]
    return h
def simple_head(n,x0,x1,y1,ox): return crop(load(n),x0,0,x1,y1),ox
class Spec: pass
def mk_hero():
    s=Spec(); s.name='hero'; s.head=lambda k,v:(side_face(k) if v=='side' else H34 if v=='34' else HL if v=='lol' else HB if v=='back' else face(hero_head_front(),k)); s.hoff={'front':(-11.5,-88),'side':(-13,-88),'34':(-16,-88),'lol':(-13,-86),'back':(-11.5,-88)}
    s.torso=hero_torso_front(); s.toff=(-11.5,-68); s.tside=SIDE_T; s.tsoff=(-12,-68); s.tback=TB
    s.arm=[(0x58,0x36,0xa4),(0x42,0x28,0x80),(0x70,0x48,0xC8)]; s.cuff=(0x42,0x28,0x80); s.leg=[(0x4d,0x45,0x55),(0x3a,0x33,0x46),(0x66,0x5c,0x6a),(0x2a,0x25,0x3d)]; s.pocket=True; s.sh=(10.5,-59); s.fore=None; s.skin=SK; return s
H34=crop(H['wave'],9,0,37,21); HL=crop(H['vic'],17,5,42,27); HB=crop(H['back'],8,0,32,22)
TB=crop(H['back'],8,20,32,52); TB[:, :1]=0
def npc(name,cx,tx0,tx1,arm,leg,fore,facefn=None,pocket=False,hy=22,H0=None):
    f=load(name+'_front'); h=f.shape[0]; s=Spec(); s.name=name; k=88-h; hd=crop(f,tx0-2 if name!='tea' else 15,0,tx1+3 if name!='tea' else 41,hy); hx0=(tx0-2 if name!='tea' else 15)
    t=crop(f,tx0,hy-2,tx1,52 if name!='tea' else 66); m=np.ones(t.shape[:2],bool)
    for y in range(t.shape[0]):
        if y<8: m[y,:max(0,6-y)]=0; m[y,t.shape[1]-max(0,6-y):]=0
    t[~m]=0; s.torso=t; s.toff=(tx0-cx,-h+hy-2); s.hoff={v:(hx0-cx,-h) for v in('front','34','lol','back')}; s.hoff['side']=None
    sd=load(name+'_side'); sd=sd[:,::-1]; sh=crop(sd,0,0,sd.shape[1],hy); s.sideh=sh; s.h=h; s.sided=sd
    act={'uncle':(12,0,36,21),'friend':(0,0,24,20),'tea':(18,0,44,23),'social':(5,0,30,24)}[name]; af=crop(load(name+'_act'),*act); s.acth=af
    def head(k,v):
        if v=='side': return sh
        if k in('laugh','talk2','wow') : return af
        q=hd.copy(); ey={'uncle':10,'friend':12,'tea':11,'social':12}[name]
        if k=='blink' and name!='friend':
            for x in range(q.shape[1]):
                pass
        return q
    s.head=head; s.hoff['side']=(-sh.shape[1]/2,-h); s.acto=(-af.shape[1]/2+1,-h+1); s.arm=arm; s.cuff=arm[1]; s.leg=leg; s.pocket=pocket; s.sh=(9.5 if name!='tea' else 11.5,-h+28); s.fore=fore; s.skin=SK if name!='uncle' else (0xf0,0xae,0x6c)
    y0=hy-1; tt=crop(sd,2,y0,sd.shape[1]-2,50); s.tside=tt; s.tsoff=(-tt.shape[1]/2,-h+y0); s.tback=None; return s
CR=[(0xFF,0xF0,0xD5),(0xe8,0xd3,0xb0),(255,255,255)]; CH_=[(0x4d,0x45,0x55),(0x3a,0x33,0x46),(0x66,0x5c,0x6a),(0x2a,0x25,0x3d)]; PU=[(0x58,0x36,0xa4),(0x42,0x28,0x80),(0x70,0x48,0xC8),(0x2a,0x25,0x3d)]; YE=[(0xFF,0xD4,0x47),(0xd9,0x9e,0x2a),(0xFF,0xe8,0x90)]; BR=[(0x6e,0x58,0x50),(0x4d,0x45,0x55),(0x8a,0x73,0x66),(0x2a,0x25,0x3d)]
CHARS=[mk_hero(),npc('uncle',19.5,10,30,CR,PU,True),npc('friend',18,9,28,CH_[:3],CH_,True,hy=23),npc('tea',28.5,16,42,CR,BR,True,hy=23),npc('social',19,9,30,YE,CH_,None,pocket=True,hy=23)]
def draw(s,P):
    if P.get('art'):   # key drawings straight from the sheet
        im,ox,oy=P['art']; f=Fr(); f.blit(im,AX+ox,AY+oy); return f.a
    f=Fr(); v=P.get('view','front'); fc=P.get('face','neutral'); dx,dy=P.get('hip',(0,0)); lx,ly=P.get('chest',(0,0)); hx,hy=P.get('head',(0,0)); top=(AX+dx+lx,AY+dy+ly)
    side=v=='side'; hipw=2.2 if side else 5; hy0=-36 if s.name!='tea' else -34
    def leg(i):
        k=-1 if i==0 else 1; F=P['feet'][i]; hipj=(AX+dx+k*hipw,AY+dy+hy0); an=(AX+F[0],AY+F[1]-7); bend=(1,0) if side else (k*(F[3] if len(F)>3 else 1),-.15); kn,an2=ik(hipj,an,15.2,15.2,bend); far=side and i==0; c=s.leg if not far else [s.leg[1],s.leg[3],s.leg[0],s.leg[3]]
        limb(f,hipj,kn,an2,5.6,5.3,4.6,c,pocket=(1 if side else k) if s.pocket else False)
        sh=(SHOE_S if side or F[0]*k>14 else SHOE_F).copy(); 
        if not side and k<0 and sh.shape[1]==SHOE_S.shape[1]: sh=sh[:,::-1]
        elif not side and k>0 and sh.shape[1]==SHOE_F.shape[1]: sh=sh[:,::-1]
        ang=F[2] if len(F)>2 else 0; r=rot(sh,ang); ox=(2.5 if side else k*1.0); f.blit(r,an2[0]+ox-r.shape[1]/2,an2[1]+3.2-r.shape[0]/2)
    def arm(i):
        k=-1 if i==0 else 1; hd=P['hands'][i]; sw=s.sh[0] if not side else 1.5; S=(top[0]+k*sw+(0 if side else 0),AY+dy+ly+s.sh[1]+(1 if side else 0)); T=(AX+dx+lx+hd[0],AY+dy+ly+hd[1]); bd=P.get('elbow',[None,None])[i] or ((-1,.5) if side and hd[1]>-52 else (-.4,1) if side else (k*.45,1)); el,w=ik(S,T,13.2,12.6,bd); far=side and i==0; c=s.arm if not far else [s.arm[1],s.arm[1],s.arm[0]]
        if s.fore:
            limb(f,S,el,w,5.2,4.6,3.2,[s.skin,SK2,(0xf0,0xae,0x6c)]); m=(el[0]+(w[0]-el[0])*.22,el[1]+(w[1]-el[1])*.22); limb(f,S,el,m,5.0,4.8,4.5,c)
        else: limb(f,S,el,w,4.9,4.6,4.0,c,cuff=s.cuff)
        ht=(P.get('grip') or ['fist','fist'])[i]; a=math.degrees(math.atan2(w[0]-el[0],w[1]-el[1])); ux,uy=(w[0]-el[0]),(w[1]-el[1]); n=math.hypot(ux,uy)+1e-6; cx,cy=w[0]+ux/n*3.4,w[1]+uy/n*3.4
        im={'fist':FIST,'open':OPEN,'palm':PALM,'up':FISTUP,'point':FIST}[ht]
        if ht=='open': im=im if k<0 else im[:,::-1]; cx=w[0]+k*6; cy=w[1]-1
        elif ht=='palm': im=im if k<0 else im[:,::-1]; cy=w[1]-6; cx=w[0]+k*1; im=rot(im,P.get('palmrot',0))
        elif ht=='fist': im=rot(im if k<0 else im[:,::-1],a)
        f.blit(im,cx-im.shape[1]/2+.5,cy-im.shape[0]/2+.5)
        if ht=='point':
            for q in range(3,9):
                X,Y=cx+ux/n*q,cy+uy/n*q
                for o in(-1,0,1): f.px(X-uy/n*o,Y+ux/n*o,OUT if o or q==8 else s.skin)
    back=P.get('armback',[side,False]); order=P.get('legorder',[0,1])
    if side: arm(0)
    for i in order: leg(i)
    if not side:
        for i in(0,1):
            if back[i]: arm(i)
    if side: t=s.tside; o=s.tsoff
    elif v=='back' and s.tback is not None: t=s.tback; o=(-11.5,-68)
    else: t=s.torso; o=s.toff
    # pelvis block hides the gap between trouser legs and jacket
    px,py=AX+dx,AY+dy+hy0; w=7 if side else 10
    if s.name!='tea': f.a[int(py-6):int(py+3),int(px-w):int(px+w)]=(*s.leg[0],255); f.a[int(py-6):int(py+3),int(px-w)]=(*OUT,255); f.a[int(py-6):int(py+3),int(px+w)]=(*OUT,255)
    if lx or P.get('lean'):   # lean = shear rows so the shoulders lead
        h=t.shape[0]; q=np.zeros((h,t.shape[1]+24,4),'uint8')
        for y in range(h): sft=int(round(lx*(1-y/h)))+12; q[y,sft:sft+t.shape[1]]=t[y]
        f.blit(q,AX+dx+o[0]-12,AY+dy+ly*.5+o[1])
    else: f.blit(t,AX+dx+o[0],AY+dy+ly+o[1])
    if not side and v!='back':
        ny=AY+dy+ly-(68 if s.name=='hero' else s.h-19); nx=top[0]
        f.a[int(ny-3):int(ny+4),int(nx-3):int(nx+4)]=(*SK2,255)
    hv=v
    him=s.head(fc,P.get('hv',v)); ho=s.hoff[P.get('hv',v)] if not(s.name!='hero' and fc in('laugh','talk2','wow') and v!='side') else s.acto
    him=rot(him,P.get('hrot',0)); base=s.head(fc,P.get('hv',v)); f.blit(him,top[0]+ho[0]+hx-(him.shape[1]-base.shape[1])/2,AY+dy+ly+ho[1]+hy-(him.shape[0]-base.shape[0])/2)
    if not side:
        for i in(0,1):
            if not back[i]: arm(i)
    else: arm(1)
    return f.a
# ================================================================ animations: phase u in [0,1) → pose
S_=lambda x:math.sin(x*2*math.pi); C_=lambda x:math.cos(x*2*math.pi); L_=lambda a,b,u:a+(b-a)*u; E_=lambda u:u*u*(3-2*u)
F0=[(-9.5,0,0),(9.5,0,0)]; A0=[(-14.5,-33),(14.5,-33)]
def mixp(a,b,u): return tuple(L_(x,y,u) for x,y in zip(a,b))
def idle(u): b=round((S_(u)+1)*.5); return dict(feet=F0,hands=[(-14.5,-33+b),(14.5,-33+b)],chest=(0,b),face='blink' if .8<u else 'neutral')
def front34(u): return dict(feet=[(-8,0,0),(10,0,0)],hands=A0,hv='34')
def back(u): return dict(feet=F0,hands=A0,view='back',armback=[True,True])
def gait(u,step,lift,h0,arm,armh,lean,run=False):
    P={}; ft=[]
    for i in(0,1):
        p=(u+(0 if i else .5))%1; st=.42 if run else .55
        if p<st: q=p/st; x=L_(step,-step,q); y=0; a=0 if q<.75 else -25*(q-.75)/.25
        else: q=(p-st)/(1-st); x=L_(-step,step,E_(q)); y=-lift*math.sin(q*math.pi); a=L_(-45 if run else -30,16,q)
        ft.append((x-1,y,a))
    bob=-abs(S_(u))*(3 if run else 1.6)+(2 if run else 1); sw=C_(u)
    return dict(view='side',feet=ft,hip=(lean*.4,round(bob+h0)),chest=(lean,0),hands=[(sw*arm+2,armh-abs(sw)*3),(-sw*arm+2,armh-abs(sw)*3)],face='neutral',legorder=[0,1])
def walk(u): return gait(u,13,6,0,11,-37,1)
def run(u): P=gait(u,17,13,1,15,-45,6,True); P['face']='smile'; return P
def jump(u):
    k=int(u*6)
    if k in(2,3): return dict(art=(H['jump'],-30,-92))
    T0=0; T=[dict(hip=(0,7),h=[(-12,-36),(-10,-36)],f=[(-7,0,0),(6,0,0)],c=3),dict(hip=(1,-3),h=[(8,-62),(14,-66)],f=[(-9,0,-35),(6,0,-30)],c=3),dict(hip=(2,-2),h=[(-14,-52),(16,-70)],f=[(-16,-6,-45),(12,-16,0)],c=5),dict(hip=(2,-2),h=[(-15,-58),(18,-66)],f=[(-14,-12,-35),(13,-17,8)],c=4),dict(hip=(1,-1),h=[(-15,-62),(17,-62)],f=[(-9,-8,-10),(12,-9,12)],c=2),dict(hip=(0,0),h=[(-13,-56),(15,-56)],f=[(-6,-2,0),(9,-3,12)],c=1)][k]
    return dict(view='side',hip=T['hip'],hands=T['h'],feet=T['f'],chest=(T['c'],0),face='laugh' if k in(2,3) else 'smile')
def land(u): k=int(u*4); d=[8,10,5,1][k]; return dict(view='side',hip=(0,d),chest=(3-k,0),hands=[(-12,-40+k),(14,-40+k)],feet=[(-8,0,0),(9,0,0)],face='smile')
def shrugP(k,face_='skeptic'): return dict(feet=F0,hands=[mixp(A0[0],(-23,-50),k),mixp(A0[1],(23,-50),k)],chest=(0,-round(2*k)),head=(0,round(3*k)),grip=['open','open'] if k>.45 else None,face=face_ if k>.4 else 'neutral',hrot=6*k)
def shrug(u): return shrugP([0,.35,.8,1,1,.5][int(u*6)])
def waveP(k,q,face_='smile'): w=S_(q); return dict(feet=[(-11,0,0),(9.5,0,0)],hip=(1.5*k,0),chest=(1.5*k,0),hands=[mixp(A0[0],(-21+w*3,-60),k),mixp(A0[1],(9,-38),k)],grip=['palm','fist'] if k>.45 else None,palmrot=w*16,hv='34' if k>.6 else 'front',face=face_)
def wave(u): return waveP([.3,1,1,1,1,1][int(u*6)],[0,0,.25,.5,.75,1][int(u*6)])
def laugh(u): b=round(abs(S_(u))*2); return dict(feet=F0,hands=[(-9,-42+b),(9,-42+b)],chest=(0,b),head=(0,-b),hv='lol' if u<2 else 'front',face='laugh')
def selfpoint(k,d): return dict(feet=[(-14,0,0),(13,0,0)],hip=(d*5*k,3*k),chest=(d*2*k,0),hands=[mixp(A0[0],(-4,-47),k),mixp(A0[1],(20,-40),k)],face='smile')
def dance(u):   # two beats: bounce-step with crossing arms
    b=abs(S_(u)); s=S_(u); return dict(feet=[(-14+(-3 if s<0 else 0),-6*max(0,-s) if s<0 else 0,0),(14+(3 if s>0 else 0),-6*max(0,s),0)],hip=(round(s*5),round(5-b*5)),chest=(round(s*3),0),hands=[(-19+s*7,-48-s*13),(19+s*7,-48+s*13)],grip=['up' if s>.2 else 'fist','up' if s<-.2 else 'fist'],head=(round(s*2),0),face='smile',hrot=-s*7)
def signature(u):   # four beats: shrug · dismissive wave · side-step to self-point · side-step to fist up (used at every hook)
    b=int(u*4)%4; q=u*4-int(u*4); hit=min(1,q*3.2); hit=hit*hit*(3-2*hit); bounce=round(3*max(0,1-q*3)); 
    if b==0: P=shrugP(hit if q<.8 else .6,'skeptic'); P['hip']=(0,bounce)
    elif b==1: P=waveP(1,q*1.5); P['hip']=(3,bounce)
    elif b==2: P=dict(feet=[(-17,0,0),(9,0,0) if q<.5 else (6,-4,0)],hip=(round(-7*hit),3+bounce),chest=(-2,0),hands=[(-22,-42),mixp((16,-40),(3,-47),hit)],face='smile',hrot=6)
    else: P=dict(feet=[(-9,0,0) if q<.5 else (-6,-4,0),(17,0,0)],hip=(round(7*hit),3+bounce),chest=(2,0),hands=[mixp((-16,-40),(-9,-40),hit),mixp((14,-50),(17,-82),hit)],grip=['fist','up' if hit>.5 else 'fist'],face='laugh',hrot=-6)
    return P
def surprise(u): k=[.4,1,1,.8][int(u*4)]; return dict(feet=[(-11,0,0),(11,0,0)],hip=(0,round(-2*k)),chest=(0,-1),head=(0,-round(2*k)),hands=[mixp(A0[0],(-20,-58),k),mixp(A0[1],(20,-58),k)],grip=['palm','palm'],face='wow')
def victory(u): s=S_(u); b=abs(s); return dict(feet=[(-17,-3 if s<-.6 else 0,0),(17,-3 if s>.6 else 0,0)],hip=(round(s*3),round(9-b*7)),hands=[(-20,-76-s*7),(20,-76+s*7)],grip=['up','up'],hv='lol',face='laugh',head=(round(s*2),0))
def retry(u): k=int(u*6); s=[0,1,1,0,-1,0][k]; return dict(feet=[(-10,0,0),(12,-14 if k in(1,2) else 0,0)],hip=(s*2,[6,1,0,3,5,0][k]),hands=[(-20,-60 if k in(1,2) else -40),(19,-66 if k in(1,2) else -40)],grip=['up' if k in(1,2) else 'fist']*2,face='laugh' if k else 'smile',hv='lol' if k in(1,2) else 'front')
def slip(u): k=int(u*4); return [dict(feet=[(-14,0,0),(20,-6,25)],hip=(-3,2),chest=(-4,0),hands=[(-24,-52),(22,-62)],grip=['palm','palm'],face='wow',hrot=10),dict(feet=[(-4,-8,20),(22,-14,35)],hip=(-8,8),chest=(-7,0),hands=[(-25,-60),(18,-74)],grip=['palm','palm'],face='wow',hrot=18),dict(feet=[(8,-2,0),(24,-10,30)],hip=(-9,24),chest=(-6,0),hands=[(-22,-24),(16,-60)],grip=['fist','palm'],face='wide',hrot=16),dict(feet=[(14,0,0),(26,-2,20)],hip=(-9,27),chest=(-3,0),hands=[(-20,-22),(12,-44)],face='blink',hrot=8)][k]
def slide(u): return dict(view='side',feet=[(4,0,0),(26,-3,18)],hip=(-7,20),chest=(-7,0),hands=[(-17,-34),(16,-54)],face='smile')
def duck(u): b=int(u*4)%2; return dict(feet=[(-13,0,0),(13,0,0)],hip=(b*2-1,17),hands=[(-10,-68),(10,-68)],face='wide' if u<.5 else 'skeptic')
def pockets(u): k=min(1,u*2.5); w=0 if u<.5 else round(S_(u*2)); return dict(feet=F0,hands=[mixp(A0[0],(-15,-28),k),mixp(A0[1],(15,-28),k)],grip=['open','open'] if k>.8 else None,face='skeptic' if u>.3 else 'neutral',head=(w,1))
def press(u): k=[0,.6,1,1][int(u*4)]; return dict(view='side',feet=[(-14,0,-15),(9,0,0)],hip=(4*k,3+4*k),chest=(8*k,0),hands=[(-10,-40),mixp((12,-62),(26,-42),k)],face='smile')
def selfie(u): b=round(S_(u)); return dict(feet=[(-9,0,0),(12,0,0)],hip=(-2,0),chest=(-1,0),hands=[(-13,-52),(24,-68+b)],grip=['palm','fist'],face='smile',hrot=8)
def drink(u): k=[.2,.7,1,1,1,.6][int(u*6)]; return dict(feet=F0,hands=[A0[0],mixp((14,-42),(8,-58),k)],hv='34' if k>.8 else 'front',face='smile')
def drawp(u): b=round(S_(u)*2); return dict(view='side',feet=[(-13,0,-20),(12,0,0)],hip=(2,9),chest=(9,0),hands=[(16,-34+b),(20,-30+b)],face='smile')
def point(u): b=int(u*6)%2; return dict(feet=[(-9,0,0),(11,0,0)],hip=(2,0),chest=(3,0),hands=[(-20,-48),(26,-62-b*4)],grip=['open','point'],face='talk2' if b else 'neutral')
def clap(u): k=[1,.4,0,0,.4,1][int(u*6)]; return dict(feet=F0,hip=(0,round(k)),hands=[(-3-9*k,-50),(3+9*k,-50)],grip=['fist','fist'],face='laugh')
def shock(u): P=surprise(u); P['face']='wow'; return P
def phoneP(u): b=int(u*6)%2; return dict(feet=F0,hands=[(-6,-47+b),(7,-47)],face='neutral')
def think(u): b=int(u*6)//3; return dict(feet=F0,hands=[(-3,-40),(5,-58+b)],face='neutral')
def pour(u): b=round(S_(u)); return dict(feet=F0,hands=[(-19,-58+b),(17,-46)],face='laugh')
def sad(u): return dict(feet=F0,hands=[(-12,-32),(12,-32)],chest=(0,2),head=(0,2),face='blink')
AH=dict(front34=(front34,1),back=(back,1),idle=(idle,6),walk=(walk,8),run=(run,8),jump=(jump,6),land=(land,4),shrug=(shrug,6),wave=(wave,6),laugh=(laugh,6),dance=(dance,12),signature=(signature,24),surprise=(surprise,4),victory=(victory,12),retry=(retry,6),slip=(slip,4),slide=(slide,1),duck=(duck,4),pockets=(pockets,8),press=(press,4),selfie=(selfie,4),drink=(drink,6),draw=(drawp,4),sad=(sad,1))
AN=dict(idle=(idle,6),walk=(walk,8),dance=(dance,12),signature=(signature,24),shock=(shock,4),victory=(victory,12),point=(point,6),clap=(clap,6),phone=(phoneP,6),think=(think,6),pour=(pour,4),laugh=(laugh,6),sad=(sad,1),shrug=(shrug,6))
def talkset(): return
meta={'cell':[CW,CH],'anchor':[AX,AY],'chars':{}}
for s in CHARS:
    anims=dict(AH if s.name=='hero' else AN); rows=[]
    if s.name=='hero':    # mouth variants for the lip-sync on the poses that face us
        for nm in('idle','signature','shrug','wave','dance'):
            fn,n=anims[nm]; anims[nm+'_t']=((lambda fn:lambda u:{**fn(u),'face':'talk2'})(fn),n)
    m=max(n for _,n in anims.values()); sheet=np.zeros((CH*len(anims),CW*m,4),'uint8'); info={}
    for r,(nm,(fn,n)) in enumerate(anims.items()):
        for i in range(n):
            P=fn(i/n if n>1 else 0)
            if s.name!='hero' and P.get('hv') in('34','lol'): P['hv']='front'
            sheet[r*CH:(r+1)*CH,i*CW:(i+1)*CW]=draw(s,P)
        info[nm]=[r,n]
    Image.fromarray(sheet).save(f'assets/characters/{s.name}.png',optimize=True); meta['chars'][s.name]=info
json.dump(meta,open('src/data/sprites.json','w'))
