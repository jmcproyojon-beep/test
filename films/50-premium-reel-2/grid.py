import sys,glob,subprocess,numpy as np,librosa
from concurrent.futures import ProcessPoolExecutor
def an(f):
    y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','22050','-f','f32le','-'],capture_output=True).stdout,np.float32); sr=22050; H=256
    if len(y)<sr*20: return f+' bad'
    o=librosa.onset.onset_strength(y=y,sr=sr,hop_length=H); fps=sr/H; best=(0,)
    for bpm in np.arange(80,176,.05):
        P=60/bpm*fps; n=int(min(len(o),fps*75)/P)-1; ph=np.arange(0,P,1.); s=o[(np.arange(n)[:,None]*P+ph[None]).astype(int)].mean(0); k=s.argmax()
        if s[k]>best[0]: best=(s[k],bpm,ph[k]/fps)
    r=[float(np.sqrt((y[i:i+sr*8]**2).mean())) for i in range(0,len(y)-sr*8,sr*8)]; c=librosa.feature.spectral_centroid(y=y[:sr*60],sr=sr).mean(); lo=np.abs(librosa.stft(y[:sr*60]))[:10].mean()/np.abs(librosa.stft(y[:sr*60])).mean()
    return f"{f.split('/')[-1]:26s} bpm {best[1]:.2f} ph {best[2]:.3f} lock {best[0]/o.mean():.2f} len {len(y)/sr:.0f} bright {c:.0f} bass {lo:.1f} env {np.round(np.array(r)/max(r),1).tolist()}"
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e: [print(x) for x in e.map(an,sorted(glob.glob('work/mus/*.mp3')))]
