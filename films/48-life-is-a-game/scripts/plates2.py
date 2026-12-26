# Second pass for the frames where people covered most of the set: paint floor/wall/stage in the same palette first, then
# inpaint only what is left, with the wrong texture sources (podiums, plants, platforms) forbidden.
import numpy as np, cv2, sys
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
import plates as B
R,O=B.R,B.O
def fillx(a,hole,ban=(),ps=6,lam=8,lx=.05):
    H,W=hole.shape; forb=hole.copy()
    for x0,y0,x1,y1 in ban: forb[y0:y1,x0:x1]=1
    img=cv2.copyMakeBorder(a,ps,ps,ps,ps,cv2.BORDER_REPLICATE).astype('float32'); h=np.pad(hole,ps); K=2*ps+1; ok=cv2.erode((~np.pad(forb,ps,constant_values=True)).astype('uint8'),np.ones((K,K),'uint8'))[ps:-ps,ps:-ps]>0; conf=(~h).astype('float32'); yy=np.arange(H)[:,None]; xx=np.arange(W)[None]; lab=cv2.cvtColor(img/255,cv2.COLOR_RGB2LAB)
    while h.any():
        h8=h.astype('uint8'); e=(h8-cv2.erode(h8,np.ones((3,3),'uint8')))>0; e[:ps]=0; e[-ps:]=0; e[:,:ps]=0; e[:,-ps:]=0; ys,xs=np.where(e); C=cv2.boxFilter(conf,-1,(K,K)); i=C[ys,xs].argmax(); y,x=ys[i],xs[i]; T=lab[y-ps:y+ps+1,x-ps:x+ps+1].copy(); mk=(~h[y-ps:y+ps+1,x-ps:x+ps+1]).astype('float32')
        d=cv2.matchTemplate(lab,T,cv2.TM_SQDIFF,mask=np.repeat(mk[...,None],3,2))/max(1,mk.sum())+lam*np.abs(yy-(y-ps))+lx*np.abs(xx-(x-ps)); d[~ok]=1e12; sy,sx=divmod(d.argmin(),W); hp=h[y-ps:y+ps+1,x-ps:x+ps+1]
        for q in(img,lab): q[y-ps:y+ps+1,x-ps:x+ps+1][hp]=q[sy:sy+K,sx:sx+K][hp]
        conf[y-ps:y+ps+1,x-ps:x+ps+1][hp]=C[y,x]*.9; h[y-ps:y+ps+1,x-ps:x+ps+1]=0
    return img[ps:-ps,ps:-ps].astype('uint8')
def raw(n): return np.asarray(Image.open(R+n+'.png').convert('RGB')).copy()
def mask(rs): 
    m=np.zeros((270,480),bool)
    for x0,y0,x1,y1 in rs: m[y0:y1,x0:x1]=1
    return m
c=lambda h:tuple(int(h[i:i+2],16) for i in(0,2,4)); rng=np.random.default_rng(1)
def paving(a,m,y0,cols,joint,rows=9,bw=26,persp=.05):
    for y in range(y0,270):
        k=(y-y0)/(270-y0); rh=6+int(k*6); 
    y=y0; r=0
    while y<270:
        rh=5+int((y-y0)/(270-y0)*8); w=bw+int((y-y0)/(270-y0)*22); off=(r%2)*w//2
        for x in range(-w,480+w,w):
            col=np.array(cols[rng.integers(len(cols))]); xs=slice(max(0,x+off),max(0,min(480,x+off+w))); ys=slice(y,min(270,y+rh)); mm=m[ys,xs]; a[ys,xs][mm]=col; j=x+off
            if 0<=j<480: q=m[ys,j]; a[ys,j][q]=joint
            for _ in range(3): 
                px,py=x+off+rng.integers(1,w),y+rng.integers(0,rh)
                if 0<=px<480 and py<270 and m[py,px]: a[py,px]=np.array(cols[rng.integers(len(cols))])
        q=m[y,:]; a[y][q]=joint; y+=rh; r+=1
    return a
def s05():
    a=raw('05_Unwanted_Advice_Attack'); h=mask(B.M['05_Unwanted_Advice_Attack']); g=h.copy(); g[176:]=1; g[:176]=0; a=paving(a,g,176,[c('e9c4a4'),c('dfb294'),c('f0d0b0'),c('d8a88c')],c('b98a78')); h[176:]=0
    b=h.copy(); b[:128]=0; # low wall + hedge strip behind people
    return fillx(a,h,ban=[(0,60,60,176),(420,100,480,180),(95,60,170,140)],lam=10)
def s06():
    a=raw('06_Carefree_Bonus_Level'); h=mask(B.M['06_Carefree_Bonus_Level']); T0,T1,T2=np.array(c('0f5d68')),np.array(c('16808a')),np.array(c('1d3f63'))
    for y in range(40,212):
        for x in range(42,420):
            if not h[y,x] and not(110<x<370 and y<112 and y>44): continue
            k=1-min(1,abs(x-240)/200)*.9-(max(0,y-150)/62)*.35; d=((x*3+y*5)%7)/7*.22; v=k+d; e=min(x-42,419-x,y-40)/46; v=v*min(1,.35+e*.9); a[y,x]=T1 if v>.72 else T0 if v>.46 else T2 if v>.26 else np.array(c('241c52'))
    yy,xx=np.mgrid[0:270,0:480]; top=((xx-240)/231)**2+((yy-228)/22)**2<=1; f=top&h; P=[c('7048C8'),c('5b36ae'),c('8a5fe0')]
    a[f]=P[0]; band=(np.abs(((xx-240)/(1+(yy-206)*.012)))%46<9); a[f&band]=P[2]; a[f&((yy%5)==0)]=P[1]; e=top&~cv2.erode(top.astype('uint8'),np.ones((3,3),'uint8')).astype(bool); a[e&h]=c('35C5B5'); r=h&(yy>=208)&~top&(yy<228); a[r]=c('2a1c58'); h2=h&(yy>=212)&~top&(yy>=228); h3=mask([(0,0,128,42),(334,0,480,42)])|h2
    r=h&(yy>=200)&(yy<212)&~top; a[r]=c('2a1c58'); return fillx(a,h3,ban=[(334,0,480,42)],lam=6)
def planks(a,m,cols,joint,w=11):
    for x in range(480):
        q=m[:,x]; col=c(cols[(x//w)%len(cols)]); a[:,x][q]=joint if x%w==0 else col
        if x%w and rng.random()<.35: s=rng.integers(0,250); qq=q.copy(); qq[:s]=0; qq[s+18:]=0; a[:,x][qq]=np.array(col)*.86
    return a
def s03():
    a=raw('03_Tea_Stall_World_Champion'); l=mask([(0,98,137,270)]); l[98:172,55:137]=0; a=planks(a,l,['3c2833','443040','38242f'],c('241a2a')); st=mask([(48,172,160,200)]); a[mask([(0,176,62,270)])]=c('55506a'); 
    for y in range(176,270):
        for x in range(0,62):
            if (y%14==0) or ((x+(y//14%2)*10)%20==0): a[y,x]=c('3a3550')
    a[mask([(0,172,64,177)])]=c('8b87a0'); h=mask([(48,100,62,172),(316,96,414,206),(392,104,480,232),(96,178,137,232)]); t=mask([(394,206,480,270)]); 
    a=planks(a,t,['a8683a','b87642','9c5e34'],c('7a4526'),14); a[mask([(394,206,480,209)])]=c('e0a060'); h[206:,394:]=0; k=mask([(0,232,140,270)]); a=planks(a,k&(np.arange(480)[None]>62),['5a3a34','644038'],c('3a2630'),16); return fillx(a,h,ban=[(158,66,316,270),(200,200,480,270),(100,0,300,60)],lam=5)
def s09():
    a=raw('09_Comment_Factory'); h=mask([(0,0,136,44),(328,0,480,34),(94,84,228,264),(228,96,250,170),(322,116,480,176),(0,92,100,140)]); f=h.copy(); f[:208]=0; a=paving(a,f,208,[c('5a3f8e'),c('63479a'),c('523885')],c('3c2a68')); h[208:]=0; a[mask([(250,149,272,162)])]=c('FFD447'); h|=mask([(240,146,252,170)])&(np.arange(480)[None]<246); 
    return fillx(a,h,ban=[(200,140,330,270),(330,0,480,34),(322,116,480,230)],lam=5)
def s11():
    a=raw('11_Fail_Smile_Retry'); rs=B.M['11_Fail_Smile_Retry']; h=mask(rs); a[mask([(120,188,200,190)])]=c('e8e4f0'); low=h&(np.arange(270)[:,None]>=190); 
    yy,xx=np.mgrid[0:270,0:480]
    for (x0,x1) in((0,120),(362,480)):
        q=low&(xx>=x0)&(xx<x1); a[q]=c('3a2a78'); a[q&(xx%18<2)]=c('4a3a90'); a[q&(yy%14==0)]=c('2c205c')
    h&=~low; h[165:,200:290]=0; h|=mask([(290,186,346,199)]); return fillx(a,h,ban=[(116,160,366,270),(60,30,140,100),(296,28,446,100),(0,0,45,270),(436,0,480,270)],lam=4,lx=.02)
def s11b():
    a=raw('11B_Retry_Platform'); h=mask(B.M['11B_Retry_Platform']); yy,xx=np.mgrid[0:270,0:480]; g=h&(yy>=232)&~((xx>158)&(xx<326)); a=paving(a,g,232,[c('8d6f8c'),c('9a7a92'),c('826682')],c('5e4868')); h&=~(yy>=232); w=h&(yy>=196)&(xx<160)|h&(yy>=196)&(xx>300)
    for y in range(196,232):
        for x in range(480):
            if w[y,x]: a[y,x]=c('7c3a4c') if y%8==0 or (x+(y//8%2)*8)%16==0 else c('c4645c') if (x//16+y//8)%3 else c('b0544f')
    a[196:199][w[196:199]]=c('e89a7c'); h&=~w; tb=raw('11B_Retry_Platform'); 
    # platform top where his shoes were
    return fillx(a,h,ban=[(150,196,330,270),(300,0,480,110),(30,30,180,160)],lam=5)
def s12():
    a=raw('12_Freedom_Mode_Unlocked'); yy,xx=np.mgrid[0:270,0:480]; h=mask([(0,0,136,42),(18,74,176,170),(174,74,292,170),(290,112,452,170)]); g=(yy>=212)&(xx>8)&(xx<470); keep=np.asarray(raw('12_Freedom_Mode_Unlocked')); rug=(yy>248)&(xx>330)|(yy>232)&(xx>395+ (248-yy)*3); g&=~((xx<62)&(yy>228)); g&=~((xx>455)&(yy<245)); g&=~((xx<22)&(yy<240))
    a=paving(a,g,212,[c('c2667c'),c('b45a76'),c('d07884'),c('a85272')],c('7c3c66')); w=(yy>=166)&(yy<212)&(xx>22)&(xx<456); a[w]=c('4d4470')
    for y in range(166,212):
        for x in range(22,456):
            if y%9==4 or (x+(y//9%2)*11)%22==0: a[y,x]=c('3c345c')
            elif (x*7+y*13)%23==0: a[y,x]=c('5d5284')
    a[166:169,22:456]=c('7a6ea0'); a[169,22:456]=c('2c2648'); a=np.where((rug&(yy>=232))[...,None],keep,a) if False else a
    return fillx(a,h,ban=[(0,140,480,270),(0,80,30,270),(440,70,480,270)],lam=7,lx=.01)
def s07b():
    a=np.asarray(Image.open(O+'07_Calculation_Overload.png')).copy(); h=mask([(236,14,440,214),(214,150,300,250),(290,170,440,270)]); g=h&(np.arange(270)[:,None]>=214); a=paving(a,g,214,[c('b98a78'),c('a87a72'),c('c49884')],c('7c5866')); h[214:]=0
    # a plain panelled wall with pipes
    yy,xx=np.mgrid[0:270,0:480]; a[h]=c('2b2358'); a[h&(xx%34==0)]=c('1c1740'); a[h&(xx%34==1)]=c('3b3074'); a[h&(yy%46==20)]=c('1c1740'); a[h&(yy>200)]=c('1c1740'); return a
def s10b():
    a=raw('10_Build_Your_Own_World'); h=mask([(18,30,190,184),(0,0,192,190)]); yy,xx=np.mgrid[0:270,0:480]; page=cv2.fillPoly(np.zeros((270,480),'uint8'),[np.array([(178,14),(428,28),(480,72),(480,130),(452,270),(424,270),(0,236),(0,186),(120,96)])],1)>0
    wood=(~page)&(h|mask([(0,0,136,42)])); a[wood]=c('8a4436'); a[wood&((yy*5+xx)%37<2)]=c('6e3230'); a[wood&((yy*3+xx)%61<1)]=c('a05a40'); book=raw('10_Build_Your_Own_World'); q=page&(yy>54); keep=mask([(192,24,342,66),(342,62,462,98)]); q&=~keep; a[q]=c('fbeacb')
    for k in range(-40,60): 
        p0=(k*16+(0),54); 
    u=(xx-yy*.10).astype(int); v=(yy+xx*.09).astype(int); a[q&(u%16==0)]=c('ecd6b4'); a[q&(v%13==0)]=c('ecd6b4'); return a
J={'03_Tea_Stall_World_Champion':s03,'05_Unwanted_Advice_Attack':s05,'06_Carefree_Bonus_Level':s06,'09_Comment_Factory':s09,'11_Fail_Smile_Retry':s11,'11B_Retry_Platform':s11b,'12_Freedom_Mode_Unlocked':s12,'07b_Lab_Empty':s07b,'10b_Blank_Page':s10b}
def go(n): Image.fromarray(J[n]()).save(O+n+'.png'); return n
if __name__=='__main__':
    ns=sys.argv[1:] or list(J)
    with ProcessPoolExecutor(4) as e: print(list(e.map(go,ns)))
