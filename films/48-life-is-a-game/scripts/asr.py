import soundfile as sf, json
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
a,sr=sf.read('assets/audio/song.wav',dtype='float32'); a=resample_poly(a.mean(1),160,441).astype('float32')
m=WhisperModel('large-v3-turbo',device='cpu',compute_type='int8',cpu_threads=4); out=[]
P='হইলে হইব, না হইলে নাই, মানুষ কী কয়, তাতে কী ভাই? নিজের মতো চলতে চাই। পকেটে কম, আইডিয়া বেশি। আরে বাদ দে ভাই!'
for t in range(0,122,20):
    s,_=m.transcribe(a[t*16000:(t+22)*16000],language='bn',beam_size=3,word_timestamps=True,condition_on_previous_text=False,initial_prompt=P)
    for x in s:
        ws=[(round(w.start+t,2),w.word.strip()) for w in x.words]; out.append(ws); print(t,' | '.join(f'{a} {b}' for a,b in ws),flush=True)
