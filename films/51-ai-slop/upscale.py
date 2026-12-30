"""Real-ESRGAN x4 anime (BSD-3) without torch: read the .pth, build the RRDB network as ONNX, run it on the CPU."""
import zipfile,pickle,numpy as np,sys,cv2,os
import onnxruntime as ort
try: import onnx
except ImportError: onnx=None
if onnx: from onnx import helper as h,numpy_helper as nh,TensorProto as TP
P='../50-premium-reel-2/work/sr/x4.pth'
def load(p):
    z=zipfile.ZipFile(p); root=z.namelist()[0].split('/')[0]
    class St: pass
    class U(pickle.Unpickler):
        def find_class(s,m,n):
            if n=='_rebuild_tensor_v2': return lambda st,off,size,stride,*a:np.frombuffer(z.read(f'{root}/data/{st[2]}'),{'FloatStorage':np.float32,'HalfStorage':np.float16}[st[1]])[off:off+int(np.prod(size))].reshape(size).astype(np.float32)
            if n=='OrderedDict': import collections; return collections.OrderedDict
            if m.startswith('torch') and n.endswith('Storage'): return n
            raise pickle.UnpicklingError(m+n)      # nothing else may load
        def persistent_load(s,pid): return ('s',pid[1],pid[2])
    d=U(z.open(f'{root}/data.pkl')).load(); return d.get('params_ema',d.get('params',d))
def build(w,out):
    N=[];I=[nh.from_array(np.array(.2,np.float32),'k'),nh.from_array(np.array([1,1,2,2],np.float32),'sc')]; c=[0]
    for k,v in w.items(): I.append(nh.from_array(v,k))
    def op(t,i,**a): c[0]+=1; o=f'v{c[0]}'; N.append(h.make_node(t,i,[o],**a)); return o
    conv=lambda x,n:op('Conv',[x,n+'.weight',n+'.bias'],pads=[1]*4); lr=lambda x:op('LeakyRelu',[x],alpha=.2); add=lambda a,b:op('Add',[a,b])
    f=conv('x','conv_first'); b=f; nb=1+max(int(k.split('.')[1]) for k in w if k.startswith('body.'))
    for q in range(nb):
        r0=b
        for r in (1,2,3):
            xs=[b]
            for j in range(1,5): xs.append(lr(conv(op('Concat',xs,axis=1) if len(xs)>1 else xs[0],f'body.{q}.rdb{r}.conv{j}')))
            b=add(op('Mul',[conv(op('Concat',xs,axis=1),f'body.{q}.rdb{r}.conv5'),'k']),b)
        b=add(op('Mul',[b,'k']),r0)
    f=add(f,conv(b,'conv_body'))
    for u in (1,2): f=lr(conv(op('Resize',[f,'','sc'],mode='nearest',nearest_mode='floor',coordinate_transformation_mode='asymmetric'),f'conv_up{u}'))
    y=conv(lr(conv(f,'conv_hr')),'conv_last'); g=h.make_graph(N,'sr',[h.make_tensor_value_info('x',TP.FLOAT,[1,3,None,None])],[h.make_tensor_value_info(y,TP.FLOAT,[1,3,None,None])],I); onnx.save(h.make_model(g,opset_imports=[h.make_opsetid('',13)],ir_version=8),out); 
M='work/sr.onnx'
if not os.path.exists(M): build(load(P),M)
S=ort.InferenceSession(M,providers=['CPUExecutionProvider'])
def up(im): x=im[:,:,::-1].transpose(2,0,1)[None].astype(np.float32)/255; return (S.run(None,{'x':x})[0][0].transpose(1,2,0)[:,:,::-1].clip(0,1)*255).astype(np.uint8)
if __name__=='__main__':
    U=sys.argv[1]; os.makedirs('work/pose',exist_ok=True)
    for tag,f in (('sit','2dd7b3b7-image.png'),('pre','ab8d97a2-image.png'),('walk','c84e5b9b-image.png')):
        q=cv2.imread(f'{U}/{f}',-1); H,W=q.shape[:2]
        for k in range(8):
            if (tag,k) not in {('pre',0),('pre',1),('pre',2),('pre',3),('pre',4),('pre',5),('sit',0),('sit',2),('walk',0),('walk',2),('walk',4),('walk',6)}: continue
            c=q[(k//4)*H//2:(k//4+1)*H//2,(k%4)*W//4:(k%4+1)*W//4]; a=c[:,:,3]; n,l,st,_=cv2.connectedComponentsWithStats((a>40).astype(np.uint8)); m=1+np.argmax(st[1:,4]); x,y,w,hh=st[m,:4]; x0,y0,x1,y1=max(0,x-6),max(0,y-6),min(c.shape[1],x+w+6),min(c.shape[0],y+hh+6); c=c[y0:y1,x0:x1].copy(); keep=(l[y0:y1,x0:x1]==m)|(c[:,:,3]<41); c[~keep]=0
            al=c[:,:,3:]/255.; rgb=(c[:,:,:3]*al+np.array([70,60,50])*(1-al)).astype(np.uint8); R=up(rgb); A=up(cv2.merge([c[:,:,3]]*3))[:,:,0]; cv2.imwrite(f'work/pose/{tag}{k}.png',np.dstack([R,A])); print(tag,k,R.shape,flush=True)
