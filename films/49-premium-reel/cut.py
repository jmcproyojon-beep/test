"""raw clip -> work/cut.mp4: chosen pieces, reframed on the face, Vivid look, mastered voice."""
import sys,os,subprocess,json,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,'work/skill/scripts'); import media as M; from script import segs,FPS,S
import vivid; vivid.cube('work/vivid.cube')
run=lambda *a:subprocess.run(a,check=True)
G,N=segs(); CW,CH=900,1600; os.makedirs('work/p',exist_ok=True); crop=[]
for (a,b,_) in S:
    c=[]
    for t in np.linspace(a+.1,b-.1,5):
        r=subprocess.run(['ffmpeg','-v','error','-ss',f'{t:.2f}','-i','src/in.bin','-frames:v','1','-f','image2pipe','-c:v','bmp','-'],capture_output=True).stdout
        f=M.face(cv2.imdecode(np.frombuffer(r,np.uint8),1))
        if f: c.append((f[0]+f[2]/2,f[1]+f[3]/2))
    x,y=np.median(c,0) if c else (540,930); crop.append((int(np.clip(x-CW/2,0,1080-CW))//2*2,int(np.clip(y-CH*.50,60,1920-CH))//2*2)); print(a,round(x),round(y),crop[-1],flush=True)
def piece(k):
    f0,f1=G[k][:2]; x,y=crop[k]; o=f'work/p/{k:02d}.mp4'
    run('ffmpeg','-v','error','-y','-ss',f'{f0/FPS:.4f}','-i','src/in.bin','-frames:v',str(f1-f0),'-an','-vf',f"fps={FPS},hqdn3d=1.2:1.2:4:4,crop={CW}:{CH}:{x}:{y},scale=1080:1920:flags=lanczos,format=gbrp,lut3d=work/vivid.cube:interp=tetrahedral,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,unsharp=5:5:0.45:5:5:0,setsar=1",'-c:v','libx264','-preset','veryfast','-crf','12','-g','15','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',o)
with ThreadPoolExecutor(2) as e: list(e.map(piece,range(len(G))))
open('work/p/l.txt','w').write(''.join(f"file '{k:02d}.mp4'\n" for k in range(len(G))))
# voice: rumble out, gentle noise reduction, less mud, more presence, de-ess, even level. Pitch and timing untouched.
CH_="highpass=f=75,afftdn=nr=10:nf=-58:tn=1,equalizer=f=260:t=q:w=1.1:g=-2.5,equalizer=f=110:t=q:w=.9:g=1.5,equalizer=f=3400:t=q:w=1.0:g=3,equalizer=f=10500:t=q:w=.8:g=2.5,deesser=i=0.35:m=0.5:f=0.5,acompressor=threshold=-27dB:ratio=3:attack=8:release=140:makeup=6dB:knee=5,acompressor=threshold=-16dB:ratio=4:attack=2:release=60:knee=3,alimiter=limit=0.8:level=false"
run('ffmpeg','-v','error','-y','-i','work/a48.wav','-af',CH_,'-ar','48000','-c:a','pcm_f32le','work/master.wav')
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','work/master.wav','-f','f32le','-'],capture_output=True).stdout,np.float32); o=np.zeros(N*1600,np.float32); r=np.linspace(0,1,480,dtype=np.float32)
for (f0,_,n,f1),(_a,_b,s_) in zip(G,S):
    if not s_: continue
    x=a[f0*1600:f1*1600].copy(); x[:480]*=r; x[-480:]*=r[::-1]; o[n*1600:n*1600+len(x)]=x
o.tofile('work/v.f32'); run('ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','work/p/l.txt','-f','f32le','-ar','48000','-ac','1','-i','work/v.f32','-c:v','copy','-c:a','pcm_s16le','work/cut.mov')
print(N/FPS, M.probe('work/cut.mov'))
