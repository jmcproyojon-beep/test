"""Where each phrase really is in the recording -> tightened pauses -> voice cut, word times, cues.js, SRT."""
import json,subprocess,numpy as np
R=[ # raw start, raw end, text, pause after it in the film (None = as recorded, at most .42)
(.02,1.74,'বিজ্ঞাপনটা বেশি AI-AI লাগছে?',.55),(2.40,4.52,'১০০ জনে ৭৪ জন আগ্রহ হারিয়ে ফেলে।',.75),
(5.48,6.40,'কথাটা আমার না,',None),(6.54,7.40,'Canva-র গবেষণার।',.6),(8.26,9.92,'কিন্তু আসল সমস্যা AI না।',None),(10.46,11.34,'সমস্যা অন্য জায়গায়,',None),(11.86,12.38,'শেষে বলছি।',.7),
(13.30,16.42,'আমেরিকায় আরেক জরিপে ৮৫% মানুষ বলেছে,',0),(16.42,19.00,'এক বছরে AI ডিজাইন অনেক বেশি চোখে পড়ছে।',.45),(19.74,20.44,'আর আমাদের ফিড?',None),(21.04,22.18,'একবার স্ক্রল করলেই বুঝবেন।',None),(22.50,24.10,'একই চকচকে চামড়া,',0),(24.10,25.02,'একই হাসি,',0),(25.02,25.80,'একই আলো।',.6),
(26.70,28.10,'তবু ব্র্যান্ডগুলো কেন করছে?',None),(28.88,29.46,'হিসাবটা দেখুন।',None),(30.10,32.78,'২০২৪ সালে জার্মানির TUM-এর হিসাব,',None),(33.04,35.10,'একজন ফ্রিল্যান্সারের একটা ছবি ১০০ ডলার।',.5),(35.90,37.04,'আর AI-এর একটা ছবি?',None),(37.52,38.92,'মাত্র ৪ সেন্ট।',.55),(39.74,41.72,'লোভ লাগাটাই স্বাভাবিক।',.45),
(42.08,44.30,'কিন্তু সস্তার কাজ কেমন হতে পারে, শুনুন।',None),(44.72,46.54,'একটা ফুড ডেলিভারি অ্যাপ',0),(46.54,48.54,'মেনুর ছবি বানাচ্ছিল AI দিয়ে।',None),(49.12,50.80,'খাবারের নাম ব্রেকফাস্ট সোডা।',None),(51.36,53.18,'আসলে ওটা একটা স্যান্ডউইচ।',None),(53.46,54.40,'AI বানালো,',None),(54.60,57.22,'কোমল পানীয়ের গ্লাসে ডিম আর সসেজ!',.95),
(58.42,59.32,'এবার আসল সমস্যাটা।',None),(59.84,62.12,'সবাই একই টুল ব্যবহার করছে,',None),(62.58,64.52,'তাই সবার বিজ্ঞাপন দেখতেও একই রকম।',.55),(65.46,68.42,'Canva-র সহপ্রতিষ্ঠাতা Cameron Adams এটাকে বলেছেন,',None),(68.78,69.72,'গড়েরও গড়।',.6),(70.34,71.30,'লোগোটা ঢেকে দিন।',None),(71.88,73.66,'বলতে পারবেন, কোনটা কোন ব্র্যান্ড?',.95),
(76.64,77.88,'তাহলে কি AI বাদ?',.6),(78.54,78.88,'না।',.6),(79.62,82.00,'ক্রিয়েটিভ ডিরেক্টর Eloise Smith-এর পরামর্শ,',None),(82.40,83.88,'পণ্যের ছবি থাকুক আসল।',None),(84.36,86.42,'AI করুক ব্যাকগ্রাউন্ড আর লেআউট।',.55),(87.02,88.64,'আর গল্পটা হবে আমাদের।',.5),(89.26,90.14,'আমাদের রাস্তা,',None),(90.34,91.16,'আমাদের ভাষা,',None),(91.46,92.40,'আমাদের মানুষ।',.6),
(92.80,94.28,'৪ সেন্টে ছবি পাওয়া যায়,',.45),(94.84,95.88,'বিশ্বাস পাওয়া যায় না।',.7),(96.88,98.78,'শেষ কোন বিজ্ঞাপনটা দেখে মনে হয়েছে,',None),(99.18,100.00,'এটা তো AI?',.5),(100.84,101.54,'কমেন্টে লিখুন।',.6),(102.42,104.28,'আর পরের বিজ্ঞাপনটা বানানোর আগে,',None),(104.58,105.82,'নিজেকে একবার জিজ্ঞেস করুন...',0)]
END=8.6; SR=48000
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','work/a48.wav','-af','highpass=f=70,equalizer=f=280:t=q:w=1:g=-1.5,equalizer=f=3500:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=2:attack=12:release=180:makeup=2','-f','f32le','-'],capture_output=True).stdout,np.float32)
P=[];t=0.;out=[]
for k,(s,e,x,g) in enumerate(R):
    nx=R[k+1][0] if k+1<len(R) else e; g=min(.42,max(0,nx-e)) if g is None else g; seg=a[int(s*SR):int(e*SR)].copy(); f=int(.012*SR)
    if k and R[k-1][1]!=s: seg[:f]*=np.linspace(0,1,f)
    if nx!=e: seg[-f:]*=np.linspace(1,0,f)
    P.append(dict(t=round(t,3),e=round(t+e-s,3),x=x)); out+=[seg,np.zeros(int(round(g*SR)),np.float32)]; t+=e-s+g
v=np.concatenate(out); D=round(np.ceil((t+END)*30)/30,3); v=np.concatenate([v,np.zeros(int(D*SR)+10-len(v),np.float32)])[:int(D*SR)]
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','pcm_f32le','work/voice.wav'],input=v.tobytes(),check=True)
W=[]
for p in P:
    ws=p['x'].split(); L=[len(w)+1.2 for w in ws]; q=p['t']; p['w']=[]
    for w,l in zip(ws,L): d=(p['e']-p['t'])*l/sum(L); p['w'].append([w,round(q,3)]); q+=d
open('cues.js','w').write('window.P='+json.dumps(P,ensure_ascii=False)+f';\nwindow.FILM_DUR={D};window.VOICE_END={t:.3f};\n')
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000)
open('assets/film.srt','w',encoding='utf-8').write('\n'.join(f"{k+1}\n{f(p['t'])} --> {f(max(p['e'],p['t']+.5))}\n{p['x']}\n" for k,p in enumerate(P)))
if __name__=='__main__':
    print('film',D,'voice end',round(t,2)); print(' '.join(f"{k}:{p['t']:.2f}" for k,p in enumerate(P)))
