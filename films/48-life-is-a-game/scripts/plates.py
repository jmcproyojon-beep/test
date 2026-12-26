# Clean plates: removes painted characters/HUD/lettering with exemplar inpainting (copies real pixel patches, so no blur),
# cuts reusable props with GrabCut, and makes the sky transparent for parallax.
from PIL import Image; import numpy as np, cv2, sys, os
from concurrent.futures import ProcessPoolExecutor
R='assets/environments/raw/'; O='assets/environments/'; P='assets/props/'
HUD=[(0,0,134,46),(398,0,480,40)]
M={'01_Press_Start':[(196,36,286,230),(86,0,408,44),(100,226,376,270),(364,92,472,224)],
'01B_Street_Checkpoint':HUD+[(156,114,256,243),(318,122,410,240)],
'02_Unlimited_Ideas':HUD+[(118,82,224,208),(80,146,132,200),(234,138,278,186),(278,102,332,156),(334,70,388,126)],
'03_Tea_Stall_World_Champion':[(0,98,137,270),(158,66,296,270),(316,96,414,216),(392,102,480,270),(286,168,350,232)],
'04_Grocery_Mission':HUD+[(182,28,290,150),(146,96,200,140),(358,74,450,160),(90,140,308,238)],
'05_Unwanted_Advice_Attack':[(0,0,128,40),(410,0,480,24),(0,128,218,270),(48,80,140,144),(160,84,250,148),(228,128,362,270),(318,82,408,142),(344,126,474,270)],
'06_Carefree_Bonus_Level':[(0,0,128,42),(334,0,480,42),(42,70,420,256)],
'07_Calculation_Overload':[(0,0,128,40),(410,0,480,28),(80,96,184,270),(150,46,254,152)],
'08_Social_Media_Madness':[(0,0,128,40),(414,0,480,28),(36,122,140,270),(140,44,184,88),(120,85,165,128),(108,120,148,160),(334,86,380,130),(300,126,350,172)],
'09_Comment_Factory':[(0,0,136,44),(328,0,480,34),(94,84,226,264),(322,116,480,212),(0,92,178,140),(238,108,310,150)],
'10_Build_Your_Own_World':[(0,0,136,42)],
'11B_Retry_Platform':[(0,0,136,42),(400,0,480,30),(188,40,298,228),(0,86,178,268),(338,102,480,262)],
'11_Fail_Smile_Retry':[(0,0,136,42),(170,0,350,36),(120,32,204,190),(202,38,290,170),(284,86,348,200),(0,130,114,231),(360,132,478,231)],
'12B_Freedom_Victory':[(100,0,370,78),(180,86,284,250),(0,0,100,80),(370,0,480,80)],
'12_Freedom_Mode_Unlocked':[(0,0,136,42),(18,74,176,256),(174,74,292,268),(290,112,452,256)],
'13_Play_Again':[(0,0,166,40),(398,0,480,28),(178,20,310,216),(138,130,340,172),(84,216,402,270)]}
def fill(name,rects,extra=None,ps=6,lam=2.2):
    a=np.asarray(Image.open(R+name+'.png').convert('RGB')).copy(); H,W=a.shape[:2]; m=np.zeros((H,W),bool)
    for x0,y0,x1,y1 in rects: m[y0:y1,x0:x1]=1
    img=cv2.copyMakeBorder(a,ps,ps,ps,ps,cv2.BORDER_REPLICATE).astype('float32'); hole=np.pad(m,ps); src=~hole; src[:ps]=0; src[-ps:]=0; src[:,:ps]=0; src[:,-ps:]=0
    K=2*ps+1; ok=cv2.erode(src.astype('uint8'),np.ones((K,K),'uint8'))[ps:-ps,ps:-ps]>0; conf=(~hole).astype('float32'); yy=np.arange(H)[:,None]; xx=np.arange(W)[None]; lab=cv2.cvtColor(img/255,cv2.COLOR_RGB2LAB); rng=np.random.default_rng(3)
    while hole.any():
        h8=hole.astype('uint8'); edge=(h8-cv2.erode(h8,np.ones((3,3),'uint8')))>0; edge[:ps]=0; edge[-ps:]=0; edge[:,:ps]=0; edge[:,-ps:]=0
        ys,xs=np.where(edge); C=cv2.boxFilter(conf,-1,(K,K)); g=cv2.magnitude(*[cv2.Sobel(np.where(hole,0,lab[...,0]),cv2.CV_32F,*d) for d in((1,0),(0,1))]); g[cv2.dilate(h8,np.ones((3,3),'uint8'))>0]=0; G=cv2.dilate(g,np.ones((5,5),'uint8'))
        i=(C[ys,xs]*(.15+G[ys,xs]/255*3)).argmax(); y,x=ys[i],xs[i]; T=lab[y-ps:y+ps+1,x-ps:x+ps+1].copy(); mk=(~hole[y-ps:y+ps+1,x-ps:x+ps+1]).astype('float32'); 
        d=cv2.matchTemplate(lab,T,cv2.TM_SQDIFF,mask=np.repeat(mk[...,None],3,2))/max(1,mk.sum()); d=d+lam*np.abs(yy-(y-ps))+.02*np.abs(xx-(x-ps)); d[~ok]=1e12
        j=d.argmin(); sy,sx=divmod(j,W); hp=hole[y-ps:y+ps+1,x-ps:x+ps+1]; img[y-ps:y+ps+1,x-ps:x+ps+1][hp]=img[sy:sy+K,sx:sx+K][hp]; lab[y-ps:y+ps+1,x-ps:x+ps+1][hp]=lab[sy:sy+K,sx:sx+K][hp]; conf[y-ps:y+ps+1,x-ps:x+ps+1][hp]=C[y,x]*.9; hole[y-ps:y+ps+1,x-ps:x+ps+1]=0
    return img[ps:-ps,ps:-ps].astype('uint8')
def job(n): o=fill(n,M[n]); Image.fromarray(o).save(O+n+'.png'); return n
PR={'rickshaw':('01_Press_Start',(364,92,472,224)),'flag':('01B_Street_Checkpoint',(320,124,408,238)),'tomato':('04_Grocery_Mission',(91,140,207,237)),'onion':('04_Grocery_Mission',(208,146,308,238)),'trophy':('11_Fail_Smile_Retry',(243,39,284,78)),'receipt':('04_Grocery_Mission',(378,88,432,148)),'bulb':('02_Unlimited_Ideas',(340,86,368,121)),'cart':('01B_Street_Checkpoint',(250,137,308,204)),'button':('11_Fail_Smile_Retry',(160,232,324,269)),'globe':('03_Tea_Stall_World_Champion',(292,166,346,232))}
def props():
    os.makedirs(P,exist_ok=True)
    for n,(s,(x0,y0,x1,y1)) in PR.items():
        a=cv2.cvtColor(np.asarray(Image.open(R+s+'.png').convert('RGB')),cv2.COLOR_RGB2BGR); k=4; big=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_NEAREST); m=np.zeros(big.shape[:2],'uint8'); cv2.grabCut(big,m,(x0*k,y0*k,(x1-x0)*k,(y1-y0)*k),np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_RECT)
        g=((m==1)|(m==3))[k//2::k,k//2::k][y0:y1,x0:x1].astype('uint8'); g=cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((3,3),'uint8')); c,l,st,_=cv2.connectedComponentsWithStats(g); g=l==(1+st[1:,4].argmax()) if c>1 else g>0
        q=cv2.floodFill(np.pad(g.astype('uint8'),1),None,(0,0),2)[1][1:-1,1:-1]!=2 if n not in('rickshaw','cart','flag') else g
        o=np.dstack([cv2.cvtColor(a,cv2.COLOR_BGR2RGB)[y0:y1,x0:x1],q.astype('uint8')*255]); o[~q.astype(bool)]=0; Image.fromarray(o).save(P+n+'.png')
if __name__=='__main__':
    names=sys.argv[1:] or list(M)
    with ProcessPoolExecutor(4) as e:
        for n in e.map(job,names): print(n,flush=True)
    props()
