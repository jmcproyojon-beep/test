# Hand-masked props and large (hero-shot) sprites from the client's sheets.
import numpy as np, cv2, sys
from PIL import Image, ImageDraw
sys.path.insert(0,'scripts'); import extract as X
R='assets/environments/raw/'; P='assets/props/'
def poly(n,src,shapes,box):
    a=Image.open(R+src+'.png').convert('RGBA'); m=Image.new('1',a.size); d=ImageDraw.Draw(m)
    for k,p in shapes: (d.ellipse if k=='e' else d.polygon)(p,fill=1)
    q=np.asarray(a).copy(); q[~np.asarray(m)]=0; Image.fromarray(q[box[1]:box[3],box[0]:box[2]]).save(P+n+'.png')
poly('tomato','04_Grocery_Mission',[('e',(92,156,207,237)),('p',[(122,170),(140,158),(146,141),(154,141),(158,158),(178,164),(168,180),(130,180)])],(91,140,208,238))
poly('trophy','11_Fail_Smile_Retry',[('p',[(243,41),(283,41),(283,50),(277,58),(270,63),(266,69),(271,74),(271,79),(256,79),(256,74),(260,69),(256,63),(249,58),(243,50)])],(243,40,284,80))
poly('bulb','02_Unlimited_Ideas',[('e',(341,88,366,112)),('p',[(346,106),(361,106),(360,121),(347,121)])],(341,88,367,122))
poly('receipt','04_Grocery_Mission',[('p',[(392,90),(431,97),(416,148),(379,140)])],(379,90,432,149))
poly('flag','01B_Street_Checkpoint',[('p',[(361,128),(368,127),(385,133),(401,131),(401,170),(384,166),(368,169),(368,222),(361,222)])],(361,127,402,223))
poly('onion','04_Grocery_Mission',[('e',(210,168,307,238)),('p',[(236,146),(262,146),(258,162),(284,176),(226,178),(248,162)])],(208,146,308,239))
H=Image.open('assets/ref/Rapar_Rubel_Hero_Character_Sheet.png'); N=Image.open('assets/ref/Supporting_NPC_Character_Sheet.png'); out={}
def clear(v,pts):
    k=((v[...,0]>225)&(v[...,1]>220)&(v[...,3]>0)).astype('uint8')
    for x,y in pts:
        q=k.copy(); cv2.floodFill(q,np.zeros((q.shape[0]+2,q.shape[1]+2),'uint8'),(x,y),2); v[q==2]=0
    return v
for n,b,f,pts in [('front',(440,5,640,380),370/172,[(37,146)]),('shrug',(810,718,1012,969),250/172,[(63,148)]),('wave',(1085,714,1240,969),250/172,[(50,148)]),('vic',(1325,714,1500,972),250/172,[(48,130)])]:
    v=X.cut(H,b,f); print(n,v.shape,[tuple(v[y,x]) for x,y in pts]); out['big_'+n]=clear(v,pts)
for n,x in zip(['neutral','smile','laugh','skeptic','surprise','confident'],[467,647,822,997,1176,1356]): out['bigface_'+n]=X.cut(H,(x,460,x+170,650),1.85)
for n,b in {'uncle':(85,735,285,972),'friend':(495,730,640,972),'tea':(830,730,1062,972),'social':(1230,730,1412,972)}.items(): out['bust_'+n]=X.cut(N,b,1.85)
for n,b in {'uncle':(80,70,170,150),'friend':(455,68,550,152),'tea':(840,70,930,154),'social':(1205,70,1300,152)}.items(): out['head_'+n]=X.cut(N,b,2.2)
x=y=2; rh=0; S=Image.new('RGB',(960,900),(120,150,170))
for n,v in out.items():
    i=Image.fromarray(v); i.save(f'assets/characters/cut/{n}.png')
    if x+i.width>958: x=2;y+=rh+2;rh=0
    S.paste(i,(x,y),i); x+=i.width+2; rh=max(rh,i.height)
for n in ['tomato','trophy','bulb','receipt','flag','onion','rickshaw']:
    i=Image.open(P+n+'.png')
    if x+i.width>958: x=2;y+=rh+2;rh=0
    S.paste(i,(x,y),i); x+=i.width+2; rh=max(rh,i.height)
S.crop((0,0,960,y+rh)).resize((1920,(y+rh)*2),0).save('/tmp/claude-0/s/686796573346/scratchpad/big.png')
