import numpy as np, subprocess, librosa, onnxruntime as o
x=np.frombuffer(subprocess.run('ffmpeg -v error -i work/song.mp3 -ar 16000 -ac 2 -f f32le -',shell=True,capture_output=True).stdout,np.float32).reshape(-1,2).T
L,R=[librosa.stft(c,n_fft=1024,hop_length=256) for c in x]; M=(L+R)/2;S=np.abs(L-R)/2
m=np.clip((np.abs(M)-1.3*S)/(np.abs(M)+1e-6),.05,1); H,P=librosa.decompose.hpss(M*m,margin=1.0)
f=np.fft.rfftfreq(1024,1/16000); H=H*((f>110)&(f<7000))[:,None]; v=librosa.istft(H,hop_length=256,length=x.shape[1]).astype(np.float32)
np.save('work/voc.npy',v)
so=o.SessionOptions();so.intra_op_num_threads=4
s=o.InferenceSession('/root/.bangla-reel/asr/model.int8.onnx',so); T=len(v); C=20*16000;P_=2*16000;out=[]
for a in range(0,T,C):
    b=min(T,a+C);p=max(0,a-P_);q=min(T,b+P_);y=v[p:q];y=(y-y.mean())/(y.std()+1e-6)
    l=s.run(None,{'x':y[None]})[0][0]; i=(a-p)//320; n=(b-a)//320; l=l[i:i+n]
    if len(l)<n: l=np.pad(l,((0,n-len(l)),(0,0)),mode='edge')
    l=l-np.log(np.exp(l-l.max(1,keepdims=True)).sum(1,keepdims=True))-l.max(1,keepdims=True); out.append(l.astype(np.float16)); print(a//16000,flush=True)
np.save('work/lp.npy',np.concatenate(out))
