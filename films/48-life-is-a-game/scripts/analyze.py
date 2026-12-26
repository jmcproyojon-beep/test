# Beat grid and accents of the original recording → src/data/beats.json
import librosa, numpy as np, json
y,sr=librosa.load('assets/audio/song.wav',sr=22050); h=256
oe=librosa.onset.onset_strength(y=y,sr=sr,hop_length=h); tempo,bt=librosa.beat.beat_track(onset_envelope=oe,sr=sr,hop_length=h,start_bpm=95); bt=librosa.frames_to_time(bt,sr=sr,hop_length=h)
print('tempo',tempo,len(bt),'ibi',np.median(np.diff(bt)),np.round(bt[:12],3))
S=np.abs(librosa.stft(y,n_fft=1024,hop_length=h)); f=librosa.fft_frequencies(sr=sr,n_fft=1024)
def band(a,b): e=np.log1p(S[(f>=a)&(f<b)].mean(0)*8); d=np.maximum(0,np.diff(e,prepend=e[0])); return e,d
def peaks(d,w,dl): p=librosa.util.peak_pick(d,pre_max=w,post_max=w,pre_avg=20,post_avg=20,delta=dl,wait=w); return librosa.frames_to_time(p,sr=sr,hop_length=h)
lo,dlo=band(35,130); mi,dm=band(1500,6000); hi,dh=band(7000,11000); K=peaks(dlo,8,.18); N=peaks(dm,8,.16)
print('kicks',len(K),np.round(K[:20],2)); print('snares',len(N),np.round(N[:20],2))
# best constant grid
best=max(((np.interp(np.arange(o,y.size/sr,60/b),librosa.times_like(oe,sr=sr,hop_length=h),oe).mean(),b,o) for b in np.arange(80,130,.05) for o in np.arange(0,60/b,.02))); print('grid',best)
rms=librosa.feature.rms(y=y,hop_length=735)[0]; bass=np.interp(np.arange(3673)/30,librosa.times_like(lo,sr=sr,hop_length=h),lo); loud=np.interp(np.arange(3673)/30,np.arange(len(rms))*735/sr,rms)
print('energy/2s',np.round([loud[i:i+60].mean() for i in range(0,3672,60)],2)); np.savez('output/b.npz',bt=bt,K=K,N=N,bass=bass,loud=loud)
