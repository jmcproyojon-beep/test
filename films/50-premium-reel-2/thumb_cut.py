"""Sharpest frame near a chosen second -> clean cut-out PNG for the thumbnail (studio-style grade, face itself untouched)."""
import subprocess,sys,os,numpy as np,cv2,onnxruntime as ort
sys.path.insert(0,'work/skill/scripts'); import media as M, vivid
se=ort.InferenceSession(os.path.expanduser('~/.bangla-reel/rvm.onnx'),providers=['CPUExecutionProvider']); vivid.cube('work/vivid.cube')
for T in map(float,sys.argv[1:]):
    p=subprocess.run(['ffmpeg','-v','error','-ss',str(T-.4),'-t','0.8','-i','src/in.bin','-vf','fps=30,hqdn3d=1:1:3:3,format=gbrp,lut3d=work/vivid.cube:interp=tetrahedral','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True).stdout
    F=np.frombuffer(p,np.uint8).reshape(-1,1920,1080,3); s=[]
    for f in F: x,y,w,h=[int(v) for v in M.face(f)]; s.append(cv2.Laplacian(cv2.cvtColor(f[y+int(h*.2):y+int(h*.5),x:x+w],cv2.COLOR_BGR2GRAY),cv2.CV_64F).var())
    f=F[int(np.argmax(s))]; x=cv2.cvtColor(f,cv2.COLOR_BGR2RGB).transpose(2,0,1)[None].astype(np.float32)/255; r=[np.zeros((1,1,1,1),np.float32)]*4
    for _ in range(8): fg,a,*r=se.run(None,dict(src=x,r1i=r[0],r2i=r[1],r3i=r[2],r4i=r[3],downsample_ratio=np.array([.4],np.float32)))
    fg=(fg[0].transpose(1,2,0)[:,:,::-1]*255).clip(0,255).astype(np.uint8); a=(a[0,0]*255).astype(np.uint8)
    # tighten the edge; near it, replace sky-tinted colours by colours from inside the figure
    a=np.clip((cv2.GaussianBlur(cv2.erode(a,np.ones((3,3),np.uint8)),(0,0),.8).astype(float)-40)*255/190,0,255).astype(np.uint8)
    core=(cv2.erode(a,cv2.getStructuringElement(2,(13,13)))>250).astype(np.float32); num=cv2.GaussianBlur(fg.astype(np.float32)*core[...,None],(0,0),9); den=cv2.GaussianBlur(core,(0,0),9)[...,None]; inner=num/np.maximum(den,1e-3); k=np.clip((fg.astype(np.float32).min(2)-120)/90,0,1)[...,None]*(1-cv2.GaussianBlur(core,(0,0),2)[...,None]); o=fg*(1-k)+inner*k
    b=cv2.GaussianBlur(o,(0,0),1.4); o=np.clip(o+(o-b)*.55,0,255).astype(np.uint8)
    cv2.imwrite(f'work/th/cut_{T:g}.png',np.dstack([o,a])); print(T,max(s))
