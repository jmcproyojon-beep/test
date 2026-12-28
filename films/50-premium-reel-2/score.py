"""Music bed from 'Favorite' (FreePD, CC0, exactly 120 BPM): quiet bar under the hook, the drop on 2.0 s, bars repeated at the
best-matching bar line, and bar 44, the strongest hit of the track, on the closing card."""
import subprocess,numpy as np
from script import segs,CLOSE,HOOK
SR=48000; PH=.151; BAR=2*SR; G,N=segs(); total=(N+HOOK)*1600; m_close=(G[CLOSE][2]+HOOK)//60
y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','stock/Favorite_FreePD_CC0.mp3','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
bar=lambda k:int((PH+2*k)*SR); need=44-12-m_close   # negative: that many bars must be heard twice
m=y.mean(1)
def spec(k,off): x=m[bar(k)+off:bar(k)+off+BAR//2]*np.hanning(BAR//2); f=np.abs(np.fft.rfft(x)); e=np.add.reduceat(f**2,np.unique(np.geomspace(20,20000,90).astype(int))); return np.log(e+1e-3)
best=None
for j in range(20,41):                     # jump back from bar j to bar i
    i=j+need
    if i<13: continue
    d=np.abs(spec(j,0)-spec(i,0)).mean()+np.abs(spec(j,-BAR//2)-spec(i,-BAR//2)).mean(); best=min(best or (9e9,),(d,j,i))
d,j,i=best; print('close at bar',m_close,'repeat',-need,'bars: jump',j,'->',i,'difference',round(d,2))
o=np.zeros((total,2)); w=int(.012*SR); lead=int(.004*SR)
a=y[bar(12):bar(j)+w]; o[:len(a)]=a; at=(j-12)*BAR; b=y[bar(i)-lead:bar(i)-lead+total-at+lead].astype(float); r=np.linspace(0,1,w)[:,None]
o[at-lead+w:at+w]=0; o[at-lead:at-lead+w]=o[at-lead:at-lead+w]*(1-r)+b[:w]*r; o[at-lead+w:]=b[w:w+total-(at-lead+w)]
last=(total//BAR)*BAR+int(.10*SR); t=np.arange(total-last)/SR; o[last:]*=np.exp(-t*9)[:,None]   # end on the last downbeat and ring out
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','work/score.wav'],input=o.astype(np.float32).tobytes(),check=True)
