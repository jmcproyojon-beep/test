# Small derived pieces: half-size vegetables, the drawing hero from storyboard 10, level thumbnails for the world map.
import numpy as np, cv2, glob
from PIL import Image
pal=np.load('assets/environments/palette.npy').reshape(-1,3).astype(int)
def q(rgb): 
    f=rgb.reshape(-1,3).astype(int); d=((f[:,None]-pal[None])**2).sum(-1); return pal[d.argmin(1)].reshape(rgb.shape).astype(np.uint8)
def small(src,dst,w):
    im=Image.open(src).convert('RGBA'); a=np.array(im).astype(float); a[...,:3]*=a[...,3:]/255; h=round(im.height*w/im.width)
    r=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA); al=r[...,3]; rgb=r[...,:3]/np.maximum(al[...,None]/255,1e-3)
    Image.fromarray(np.dstack([q(np.clip(rgb,0,255)),np.where(al>120,255,0).astype(np.uint8)])).save(dst); print(dst,w,h)
small('assets/props/tomato.png','assets/props/tomato_s.png',58); small('assets/props/trophy.png','assets/props/trophy_s.png',24); small('assets/props/onion.png','assets/props/onion_s.png',56)
A=np.array(Image.open('assets/environments/10_Build_Your_Own_World.png').convert('RGB')).astype(int); B=np.array(Image.open('assets/environments/10b_Blank_Page.png').convert('RGB')).astype(int)
m=np.zeros((270,480),np.uint8); poly=np.array([[62,60],[88,46],[116,34],[150,34],[180,52],[176,82],[166,96],[186,150],[187,170],[172,168],[150,150],[132,148],[120,160],[96,146],[66,182],[56,190],[24,190],[24,176],[52,140],[62,110]]); cv2.fillPoly(m,[poly],1)
m=(m>0)&(np.abs(A-B).sum(-1)>40); m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3))); n,l,s,_=cv2.connectedComponentsWithStats(m); m=l==(1+s[1:,4].argmax())
Image.fromarray(np.dstack([A,np.where(m,255,0)]).astype(np.uint8)).crop((20,30,192,196)).save('assets/props/hero_draw.png')
for f in sorted(glob.glob('assets/environments/raw/*.png')):
    im=cv2.resize(np.array(Image.open(f).convert('RGB')),(96,54),interpolation=cv2.INTER_AREA); Image.fromarray(q(im)).save('assets/props/thumb_'+f.split('/')[-1].split('_')[0]+'.png')
S='/tmp/claude-0/s/686796573346/scratchpad/'; c=Image.new('RGB',(1000,420),(90,140,90)); x=0
for f in ['props/hero_draw','props/logo','props/portrait','props/trophy','props/receipt','props/flag','characters/cut/big_front','characters/cut/big_wave']:
    i=Image.open(f'assets/{f}.png').convert('RGBA'); c.paste(i,(x,0),i); x+=i.width+4
x=0
for f in ['big_shrug','big_vic','bust_uncle','bust_friend','bust_tea','bust_social','bigface_laugh','bigface_neutral','bigface_smile']:
    i=Image.open(f'assets/characters/cut/{f}.png').convert('RGBA'); c.paste(i,(x,210),i); x+=i.width+4
c.save(S+'d.png')
# peel the paper/wood fringe off the drawing hero: flood in from outside until the dark outline
im=np.array(Image.open('assets/props/hero_draw.png')); al=im[...,3]>0; dark=im[...,:3].astype(int).sum(-1)<190
dark=cv2.morphologyEx(np.pad((dark&al).astype(np.uint8),12),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))[12:-12,12:-12]>0; free=~dark; free=np.pad(free,1,constant_values=True).astype(np.uint8); n,l=cv2.connectedComponents(free,connectivity=4); out=l[1:-1,1:-1]==l[0,0]
al&=~out
pm=np.zeros(al.shape,np.uint8)
for P in ([(109,24),(110,18),(113,13),(120,8),(128,7),(136,9),(144,14),(150,21),(155,27),(157,33),(154,38),(130,34),(112,28)],[(9,149),(8,141),(12,134),(20,127),(30,130),(33,142),(33,150)],[(87,121),(88,111),(96,106),(113,108),(119,114),(118,119),(108,122)]): cv2.fillPoly(pm,[np.array(P)],1)
al|=pm>0; al[:57,:55]=0; al[151:,:]=0
r,g,b=[im[...,i].astype(int) for i in range(3)]; yy,xx=np.mgrid[:166,:172]; al&=~((r>150)&(g<115)&(xx<112)&(yy<62)); al&=~((r>200)&(g>170)&(b>140)&(xx>76)&(xx<150)&(yy>92)&(pm==0)&(xx+yy<250))
n,l,s,_=cv2.connectedComponentsWithStats(al.astype(np.uint8),connectivity=8); al=l==(1+s[1:,4].argmax()); im[...,3]=np.where(al,255,0); Image.fromarray(im).save('assets/props/hero_draw.png')
bg=Image.new('RGB',(172,166),(90,140,90)); i=Image.fromarray(im); bg.paste(i,(0,0),i); bg.resize((688,664),0).save(S+'d2.png')
# scan halo on the small head cut-outs: drop pale pixels that touch transparency
for f in glob.glob('assets/characters/cut/head_*.png'):
    a=np.array(Image.open(f))
    for _ in range(3):
        o=a[...,3]>0; e=o&~(cv2.erode(np.pad(o,1).astype(np.uint8),np.ones((3,3)))[1:-1,1:-1]>0); l=a[...,:3].astype(int); a[e&(l.min(-1)>105)]=0
        n,lb,st,_=cv2.connectedComponentsWithStats((a[...,3]>0).astype(np.uint8),connectivity=4); a[lb!=1+st[1:,4].argmax()]=0
    Image.fromarray(a).save(f)
