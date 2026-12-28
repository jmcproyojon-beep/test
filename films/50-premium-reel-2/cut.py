"""raw clip -> work/cut.mov: chosen pieces, head-room added on the white sky, even exposure, Vivid look, mastered voice."""
import sys,os,subprocess,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,'work/skill/scripts'); import media as M; from script import segs,FPS,S
import vivid; vivid.cube('work/vivid.cube')
run=lambda *a:subprocess.run(a,check=True)
G,N=segs(); os.makedirs('work/p',exist_ok=True); FACE_Y=905      # face centre lands here, so the big word fits above the hair
def look(k):
    a,b=S[k][:2]; c=[]; l=[]
    for t in np.linspace(a+.1,b-.1,5):
        r=subprocess.run(['ffmpeg','-v','error','-ss',f'{t:.2f}','-i','src/in.bin','-frames:v','1','-vf','scale=540:-2','-f','image2pipe','-c:v','bmp','-'],capture_output=True).stdout
        c.append(cv2.imdecode(np.frombuffer(r,np.uint8),1))
    return c
with ThreadPoolExecutor(4) as e: fr=list(e.map(look,range(len(G))))
P=[]
for k,c in enumerate(fr):
    f=[(M.face(i),i) for i in c]; f=[(x,i) for x,i in f if x]; y=np.median([x[1]+x[3]/2 for x,_ in f])*2; L=np.median([np.median(cv2.cvtColor(i[int(x[1]+x[3]*.2):int(x[1]+x[3]*.75),int(x[0]+x[2]*.25):int(x[0]+x[2]*.75)],cv2.COLOR_BGR2GRAY)) for x,i in f])
    pad=int(np.clip(FACE_Y-y,0,320))//2*2; g=float(np.clip(np.log(L/255)/np.log(104/255),.8,1.32)); P.append((pad,g)); print(k,S[k][0],'face y',round(y),'luma',round(L),'pad',pad,'gamma',round(g,2),flush=True)
def piece(k):
    f0,f1=G[k][:2]; pad,g=P[k]
    run('ffmpeg','-v','error','-y','-ss',f'{f0/FPS:.4f}','-i','src/in.bin','-frames:v',str(f1-f0),'-an','-vf',f"fps={FPS},hqdn3d=1.2:1.2:4:4,eq=gamma={g:.3f},pad=1080:{1920+pad}:0:{pad}:white,crop=1080:1920:0:0,format=gbrp,lut3d=work/vivid.cube:interp=tetrahedral,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,unsharp=5:5:0.4:5:5:0,setsar=1",'-c:v','libx264','-preset','veryfast','-crf','12','-g','15','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',f'work/p/{k:02d}.mp4')
with ThreadPoolExecutor(3) as e: list(e.map(piece,range(len(G))))
open('work/p/l.txt','w').write(''.join(f"file '{k:02d}.mp4'\n" for k in range(len(G))))
import voice
run('ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','work/p/l.txt','-i','work/voice.wav','-c:v','copy','-c:a','pcm_s16le','work/cut.mov')
print(N/FPS,M.probe('work/cut.mov'))
