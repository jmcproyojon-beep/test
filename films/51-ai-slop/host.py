"""The host puppet: plain t-shirt (printed logo removed), one PNG per pose."""
import cv2,numpy as np,glob,os
for p in ['work/pose/%s.png'%n for n in ('pre0','pre2','pre3','pre4','sit0','sit2')]:
    n=os.path.basename(p); q=cv2.imread(p,-1); H,W=q.shape[:2]; hsv=cv2.cvtColor(q[:,:,:3],cv2.COLOR_BGR2HSV).astype(int); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]; b,g,r=[q[...,i].astype(int) for i in range(3)]
    red=((h<9)|(h>172))&(s>165)&(v>190); blue=(h>98)&(h<128)&(s>110); yel=(h>17)&(h<32)&(s>105)&(v>200); green=(h>45)&(h<90)&(s>70); core=red|blue|yel|green
    z=np.zeros((H,W),bool); z[int(H*.12):int(H*.62)]=True; core&=z&(q[...,3]>200); n_,l,st,_=cv2.connectedComponentsWithStats(cv2.dilate(core.astype(np.uint8),np.ones((25,25)))); m=1+np.argmax(st[1:,4]); x,y,w,hh=st[m,:4]
    y1=min(H,y+int(hh*1.12)); box=np.zeros((H,W),np.uint8); box[y:y1,max(0,x-6):x+w+6]=1
    shirt=(r>205)&(g>180)&(b>150)&(s<70); skin=(h>4)&(h<17)&(s>75)&(s<175)&(v>90)&~red; hand=cv2.morphologyEx((skin&(box>0)).astype(np.uint8),cv2.MORPH_OPEN,np.ones((13,13)))
    k,lb,ss,_=cv2.connectedComponentsWithStats(hand); big=np.zeros((H,W),np.uint8)
    for i in range(1,k):
        if ss[i,4]>6000: big|=(lb==i).astype(np.uint8)
    pencil=np.zeros((H,W),np.uint8)
    keep=cv2.dilate(big,np.ones((21,21))); mask=((~shirt)&(box>0)&(keep==0)).astype(np.uint8); mask=cv2.dilate(mask,np.ones((37,37)))&cv2.dilate(box,np.ones((29,29)))&(1-cv2.dilate(big,np.ones((9,9))))
    ok=(shirt&(mask==0)).astype(np.float32); y0,ye,x0,xe=max(0,y-150),min(H,y1+150),max(0,x-190),min(W,x+w+150); f=q[y0:ye,x0:xe,:3].astype(np.float32); o=ok[y0:ye,x0:xe]; num=np.zeros_like(f); den=np.zeros(o.shape,np.float32)
    for sg,wt in ((26,1.),(60,.03),(110,.001)): num+=cv2.GaussianBlur(f*o[...,None],(0,0),sg)*wt; den+=cv2.GaussianBlur(o,(0,0),sg)*wt
    fill=num/np.maximum(den,1e-6)[...,None]; a=cv2.GaussianBlur(mask[y0:ye,x0:xe].astype(np.float32),(0,0),2.2)[...,None]; a=np.maximum(a,mask[y0:ye,x0:xe,None]*.98); q[y0:ye,x0:xe,:3]=np.clip(f*(1-a)+fill*a,0,255).astype(np.uint8); cv2.imwrite('assets/host/'+n,q)
