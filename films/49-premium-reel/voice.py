"""Voice master: same voice, same pitch and pace. Rumble and room noise down, clearer consonants, gentle levelling."""
import subprocess,numpy as np
from script import segs,S
C="highpass=f=75,afftdn=nr=9:nf=-58:tn=1,equalizer=f=120:t=q:w=.9:g=2,equalizer=f=330:t=q:w=1.0:g=-2.5,equalizer=f=3200:t=q:w=.9:g=3,equalizer=f=9500:t=q:w=.8:g=3,deesser=i=0.3:m=0.5:f=0.5,acompressor=threshold=-24dB:ratio=2.2:attack=14:release=190:makeup=2:knee=6"
subprocess.run(['ffmpeg','-v','error','-y','-i','work/a48.wav','-af',C,'-ar','48000','-c:a','pcm_f32le','work/master.wav'],check=True)
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','work/master.wav','-f','f32le','-'],capture_output=True).stdout,np.float32); G,N=segs(); o=np.zeros(N*1600,np.float32); r=np.linspace(0,1,480,dtype=np.float32)
for (f0,_,n,f1),(_a,_b,s_) in zip(G,S):
    if not s_: continue
    x=a[f0*1600:f1*1600].copy(); x[:480]*=r; x[-480:]*=r[::-1]; o[n*1600:n*1600+len(x)]=x
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','1','-i','-','-c:a','pcm_f32le','work/voice.wav'],input=o.tobytes(),check=True)
