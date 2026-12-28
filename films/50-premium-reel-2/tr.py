import sys,json,numpy as np,wave
from faster_whisper import WhisperModel
w=wave.open('work/c16.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
i,n=int(sys.argv[1]),int(sys.argv[2]); m=WhisperModel('large-v3-turbo',compute_type='int8',cpu_threads=2); D=len(a)/16000; h=320; e=(a[:len(a)//h*h].reshape(-1,h)**2).mean(1); e=np.convolve(e,np.ones(9)/9,'same')
cuts=[0.]
while cuts[-1]<D-2: p=cuts[-1]; lo,hi=int((p+5)*50),int(min(p+11,D)*50); cuts.append(D if hi-lo<20 or p+11>=D else (lo+int(e[lo:hi].argmin()))/50)
P='এআই মডেল: ক্লড কোড, কোডেক্স, অ্যান্টিগ্র্যাভিটি, কার্সর, গ্রক, জিপিটি, জেমিনি, সিড্যান্স, গুগল এআই স্টুডিও। ছবি, ভিডিও, ওয়েবসাইট।'
for a0,a1 in list(zip(cuts,cuts[1:]))[i::n]:
    s,_=m.transcribe(a[int(a0*16000):int(a1*16000)],language='bn',beam_size=2,initial_prompt=P,condition_on_previous_text=False,no_speech_threshold=.9); print(f'{a0:6.1f}-{a1:6.1f} '+''.join(x.text for x in s)[:230],flush=True)
