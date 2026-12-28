import sys,os,wave,numpy as np,sherpa_onnx
H=os.path.expanduser('~/.bangla-reel'); r=sherpa_onnx.OfflineRecognizer.from_omnilingual_asr_ctc(model=f'{H}/asr/model.int8.onnx',tokens=f'{H}/asr/tokens.txt',num_threads=4)
A={f:np.frombuffer(wave.open(f'work/{f}.wav').readframes(10**9),np.int16).astype(np.float32)/32768 for f in ('a16','c16')}
fix=lambda t:''.join(chr(ord(c)+0x80) if 0x900<=ord(c)<=0x97f and c not in '।॥' else c for c in t)
for a in sys.argv[1:]:
    t0,t1=map(float,a.split('-'))
    for f in ('a16','c16'):
        x=A[f][int(t0*16000):int(t1*16000)]; x=x/max(.05,np.abs(x).max())*.7; s=r.create_stream(); s.accept_waveform(16000,x); r.decode_stream(s); o=[];cur='';st=0
        for k,t in zip(s.result.tokens,s.result.timestamps):
            if k.strip()=='' or k in('▁','|'):
                if cur: o.append(f'{cur}@{st+t0:.1f}'); cur=''
                continue
            if k.startswith('▁'):
                if cur: o.append(f'{cur}@{st+t0:.1f}'); cur=''
                k=k[1:]
            if not cur: st=t
            cur+=fix(k)
        if cur: o.append(f'{cur}@{st+t0:.1f}')
        print(a,f,' '.join(o),flush=True)
