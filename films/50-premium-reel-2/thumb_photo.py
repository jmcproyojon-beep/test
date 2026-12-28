"""Cut the person out of the two supplied photos (p1 cap portrait, p2 front and 3/4 views of the reference sheet)."""
import sys,os,numpy as np,cv2,onnxruntime as ort
se=ort.InferenceSession(os.path.expanduser('~/.bangla-reel/rvm.onnx'),providers=['CPUExecutionProvider'])
def cut(im,name,tint=.0):
    x=cv2.cvtColor(im,cv2.COLOR_BGR2RGB).transpose(2,0,1)[None].astype(np.float32)/255; r=[np.zeros((1,1,1,1),np.float32)]*4; k=512/max(im.shape[:2])
    for _ in range(8): fg,a,*r=se.run(None,dict(src=x,r1i=r[0],r2i=r[1],r3i=r[2],r4i=r[3],downsample_ratio=np.array([k],np.float32)))
    a=(a[0,0]*255).clip(0,255); fg=(fg[0].transpose(1,2,0)[:,:,::-1]*255).clip(0,255); a=np.clip((a-18)*255/222,0,255); cv2.imwrite(f'work/th/{name}.png',np.dstack([fg,a]).astype(np.uint8)); print(name,im.shape)
a=cv2.imread('work/th/p1.jpg'); cut(a,'cap'); b=cv2.imread('work/th/p2.jpg'); k=b.shape[1]/1500
crop=lambda x0,y0,x1,y1:cv2.resize(b[int(y0*k):int(y1*k),int(x0*k):int(x1*k)],None,fx=1.8,fy=1.8,interpolation=cv2.INTER_CUBIC)
cut(crop(66,213,717,997),'front'); cut(crop(784,213,1434,997),'q34')
