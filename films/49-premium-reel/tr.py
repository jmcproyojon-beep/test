import sys,json,numpy as np,wave
from faster_whisper import WhisperModel
w=wave.open('work/a16.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
t0,t1=float(sys.argv[1]),float(sys.argv[2]); m=WhisperModel('large-v3-turbo',compute_type='int8',cpu_threads=2)
s,_=m.transcribe(a[int(t0*16000):int(t1*16000)],language='bn',word_timestamps=True,vad_filter=True,condition_on_previous_text=False,beam_size=5,initial_prompt='এআই ভিডিও, কনটেন্ট, ক্লায়েন্ট, ফ্রিল্যান্সিং।')
o=[]
for x in s: o.append(dict(t0=x.start+t0,t1=x.end+t0,text=x.text,words=[[round(q.start+t0,2),round(q.end+t0,2),q.word] for q in x.words])); print(f'{x.start+t0:7.2f} {x.end+t0:7.2f}{x.text}',flush=True)
json.dump(o,open(f'work/w_{int(t0):03d}.json','w'),ensure_ascii=False)
