"""Remove the bits of white sky showing through the hair (exact areas), calm the highlights, enlarge."""
import cv2,numpy as np
q=cv2.imread('work/th/cut_463.5.png',-1); f,a=q[:,:,:3].astype(np.float32),q[:,:,3].astype(np.float32); mn=f.min(2)
def area(*p,soft=1.): m=np.zeros(a.shape,np.float32); cv2.fillPoly(m,[np.int32(p)],1.); return cv2.GaussianBlur(m,(0,0),soft)
hair=area((296,788),(350,786),(355,798),(357,815),(364,840),(384,872),(387,884),(387,966),(312,968),(298,880)); spot=area((788,588),(800,572),(824,598),(820,630),(802,628),(796,608))
k=np.clip((mn-90)/45,0,1)*np.maximum(hair,spot); k=cv2.GaussianBlur(cv2.dilate(k,np.ones((3,3))),(0,0),.8); f=f*(1-k[...,None])+np.array([26,20,18],np.float32)*k[...,None]
hole=np.clip((mn-150)/50,0,1)*np.maximum(hair,spot); hole=cv2.morphologyEx(hole,cv2.MORPH_OPEN,np.ones((3,3))); a=a*(1-cv2.GaussianBlur(cv2.dilate(hole,np.ones((3,3))),(0,0),.8))
a=a*(1-area((640,340),(684,340),(684,364),(676,371),(660,372),(646,370)))
rim=area((676,366),(700,390),(722,425),(742,465),(757,520),(785,520),(760,440),(725,390),(695,355),soft=2.); f*=(1-.5*rim)[...,None]
x=f/255; x=x-.15*x**3; x=x*np.array([.955,1.,1.045]); g=x@np.array([.114,.587,.299]); x=g[...,None]+(x-g[...,None])*1.24
o=np.dstack([x*255,a]).clip(0,255).astype(np.uint8)[280:1700]; o[:,:,:3]=cv2.bilateralFilter(o[:,:,:3].copy(),5,22,3); o=cv2.resize(o,None,fx=1.3,fy=1.3,interpolation=cv2.INTER_CUBIC); cv2.imwrite('work/th/me.png',o)
