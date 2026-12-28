"""Bangla speech -> SRT + words.json (free, offline). usage: transcribe.py video outdir
ALWAYS proofread the SRT afterwards: spelling is a draft, timings are good."""
import sys,os,json,subprocess,numpy as np
H=os.environ.get('REEL_HOME',os.path.expanduser('~/.bangla-reel')); SR=16000
def ts(t): m=int(round(t*1000)); return f'{m//3600000:02}:{m//60000%60:02}:{m//1000%60:02},{m%1000:03}'
def main(v,out):
    import sherpa_onnx
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',v,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
    h=SR//50; n=len(x)//h; db=20*np.log10(np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))+1e-6)
    th=max(np.percentile(db,95)-30,-50); q=db<th
    # cut into chunks at pauses, never longer than 20 s
    cuts=[0];last=0;i=0
    while i<n:
        if q[i]:
            j=i
            while j<n and q[j]: j+=1
            mid=(i+j)//2
            if (j-i)*.02>=.18 and (mid-last)*.02>1.0: cuts.append(mid);last=mid
            i=j
        else:
            if (i-last)*.02>9: k=last+225+int(np.argmin(db[last+225:i])); cuts.append(k); last=k
            i+=1
    cuts.append(n)
    r=sherpa_onnx.OfflineRecognizer.from_omnilingual_asr_ctc(model=f'{H}/asr/model.int8.onnx',tokens=f'{H}/asr/tokens.txt',num_threads=os.cpu_count())
    words=[];srt=[]
    for a,b in zip(cuts,cuts[1:]):
        if (b-a)*.02<.25 or not (~q[a:b]).any(): continue
        s=r.create_stream(); s.accept_waveform(SR,x[a*h:b*h]); r.decode_stream(s)
        cur='';t0=None;tl=0;ln=[]
        for tok,t in zip(s.result.tokens,s.result.timestamps):
            if tok.strip()=='' or tok in('▁','|'):
                if cur: ln.append([cur,t0,tl]); cur=''
                continue
            if tok.startswith('▁'):
                if cur: ln.append([cur,t0,tl]); cur=''
                tok=tok[1:]
            tok=''.join(chr(ord(c)+0x80) if 0x900<=ord(c)<=0x97f and c not in '।॥' else c for c in tok) # Hindi letters -> Bangla
            if not cur: t0=t
            cur+=tok; tl=t
        if cur: ln.append([cur,t0,tl])
        off=a*h/SR
        ln=[{'w':w,'t':round(p+off,2),'e':round(e+off+.12,2)} for w,p,e in ln]
        if not ln: continue
        words+=ln
        for k in range(0,len(ln),7):
            c=ln[k:k+7]; srt.append((c[0]['t'],c[-1]['e'],' '.join(w['w'] for w in c)))
    os.makedirs(out,exist_ok=True)
    json.dump(words,open(f'{out}/words.json','w'),ensure_ascii=False,indent=0)
    open(f'{out}/draft.srt','w').write('\n'.join(f'{i+1}\n{ts(a)} --> {ts(b)}\n{t}\n' for i,(a,b,t) in enumerate(srt)))
    print(open(f'{out}/draft.srt').read())
main(*sys.argv[1:3])
