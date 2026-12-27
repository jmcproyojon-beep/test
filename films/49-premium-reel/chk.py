import numpy as np,wave,sys
from faster_whisper import WhisperModel
w=wave.open('work/a16.wav'); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
m=WhisperModel('large-v3-turbo',compute_type='int8',cpu_threads=4)
for t0,t1,p in [(32.6,39.8,'এই বছরটা আমাকে কীভাবে বদলে দিয়েছে'),(40,43.7,'আমি রুবেল মিয়া, র‍্যাপার রুবেল'),(44,52,'২০২৬ সালটা নতুন কিছু তৈরি করা, শেখা, আবিষ্কার'),(57,64.4,'আর্টিফিশিয়াল ইন্টেলিজেন্স, টেকনোলজি'),(68.4,81,'এআই দিয়ে ছবি ভিডিও বানানো, সীমাবদ্ধ, বাস্তব সমস্যা, সমাধান'),(85.8,97.1,'ওয়েবসাইট ডিজাইন, প্রোডাক্ট ডিজাইন, সফটওয়্যার প্রোটোটাইপ, এআই এজেন্ট, অটোমেশন'),(180.8,193,'আইডিয়া সফল হয়নি, চলমান'),(193.8,208,'পরিচয়, আটকে রাখার প্রয়োজন নেই, সৃজনশীল, প্রযুক্তি'),(359,369.2,'কার্যকর প্রোডাক্ট, জ্ঞান, বাস্তব পরিবর্তন')]:
    s,_=m.transcribe(a[int(t0*16000):int(t1*16000)],language='bn',beam_size=3,initial_prompt=p,condition_on_previous_text=False); print(t0,''.join(x.text for x in s)[:260],flush=True)
