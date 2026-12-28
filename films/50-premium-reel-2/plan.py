import json; from script import out as T,words,segs,FPS,piece,RECAP,CLOSE
json.dump(words(),open('work/words_cut.json','w'),ensure_ascii=False,indent=0)
def sp(a,b,*l,z=(1.0,1.05),**k): return dict(type='speaker',start=a,end=b,zoom=list(z),lines=list(l),**k)
def tool(a,b,ui,icon,chip,name,t,small=None,st=None,**k): return dict(type='tool',start=a,end=b,ui=ui,icon=icon,chip=chip,name=name,name_t=t,**({'small':small,'small_t':st} if small else {}),**k)
E=segs()[1]/FPS; R0,R1=piece(RECAP); C0,_=piece(CLOSE)
P=dict(video='work/cut.mov',out='output/Rubel_Kon_Kaje_Kon_AI_Blue.mp4',words='work/words_cut.json',grade='none',dim=.42,edge_soft=0,sfx=1.0,
 hook=dict(**{'from':T(139.36)+.004},small='কোন কাজে',big='কোন AI?',dur=2.0),
 score=dict(file='work/score.wav',**{'from':0}),
 progress=[0,T(52.46),T(70.92),T(178.60),T(195.04),T(302.84),T(327.98),T(520.80),T(572.90),R0],
 scenes=[
 sp(0,T(24.28),dict(before='সবাই মনে করে',big='প্রিমিয়াম',after='এআই টুল চালাই'),z=(1.05,1.0),tag=['র‍্যাপার রুবেল','AI · ডিজাইন · ভিডিও',.35,2.75]),
 dict(type='icons',start=T(24.28),end=T(26.58),title='আমি প্রিমিয়াম চালাই?',title_t=T(24.30),portrait=False,items=[dict(icon='ai',label='এআই টুল',label_t=T(24.32)),dict(icon='laptop',label='সফটওয়্যার',label_t=T(24.82))]),
 sp(T(31.00),T(33.40),dict(before='এই ব্যাপারটা নিয়ে',big='ডিসক্লোজ',after='করতে চাই')),
 dict(type='icons',start=T(139.36),end=T(141.12),title='কোনটা দিয়ে?',title_t=T(139.40),portrait=False,items=[dict(icon='camera',label='ছবি',label_t=T(139.42)),dict(icon='play',label='ভিডিও',label_t=T(139.67)),dict(icon='laptop',label='কোড',label_t=T(139.92)),dict(icon='phone',label='অ্যাপ',label_t=T(140.17))]),
 sp(T(52.46),T(55.10),dict(before='আমি আমার',big='ছবি',width=.5),dict(before='কিংবা',big='ব্যানার',after='যেগুলো',width=.74)),
 tool(T(55.10),T(57.34),'image','camera','ছবি ও ব্যানার','ChatGPT',T(56.30),logo='chatgpt'),
 sp(T(60.38),T(64.42),dict(before='ইমেজ মডেল',big='অনেক ভালো',after='করতেছে',width=.84),z=(1.0,1.07),logos=[['chatgpt',T(60.74),170,1180]]),
 sp(T(70.92),T(73.10),dict(before='আপনি যদি',big='Google Flow',big_t=T(72.0),after='ইউজ করেন',width=.84),z=(1.05,1.0),logos=[['flow',T(72.05),170,1180]]),
 tool(T(73.10),T(77.20),'edit','camera','Google Flow','Nano Banana',T(73.92),logo='nanobanana'),
 sp(T(400.92),T(403.92),z=(1.0,1.06),logos=[['flow',T(402.82),170,1180]]),
 tool(T(406.76),T(409.42),'count','star','Google Flow','ক্রেডিট',T(408.82),'প্রতিদিন',T(407.60),value=50,value_t=T(408.50),logo='flow'),
 tool(T(178.60),T(180.98),'anim','play','ভিডিও এনিমেশন','Claude',T(179.82),logo='claude'),
 sp(T(180.98),T(183.10),dict(before='আর',big='ফ্রিতে',width=.66),dict(big='Antigravity',big_t=T(182.32),after='ভালো',width=.84),logos=[['antigravity',T(182.36),170,1180]]),
 sp(T(195.04),T(197.14),dict(big='অ্যাপ',after='রেডি করতে হয়',width=.6),z=(1.05,1.0)),
 sp(T(198.72),T(200.40),dict(before='যদি আপনার',big='পেইড',after='সাবস্ক্রিপশন হয়',width=.6)),
 tool(T(200.40),T(202.20),'app','phone','অ্যাপ বানানো','Codex',T(201.02),logo='codex'),
 sp(T(205.36),T(208.02),dict(before='সেই স্পেসও দেয়',big='ডিপ্লয়',after='করার জন্য',width=.66),z=(1.0,1.06),logos=[['codex',T(205.92),170,1180]]),
 sp(T(302.84),T(304.56),dict(big='Grok',big_t=T(302.88),after='অনেক ভালো',width=.66),z=(1.05,1.0),logos=[['grok',T(302.92),170,1180]]),
 tool(T(304.96),T(307.68),'code','laptop','কোডের উপর কোড','Grok',T(306.02),logo='grok'),
 sp(T(315.38),T(319.16),dict(before='কোড-টোড বুঝেন',before_t=T(315.62),big='Cursor',big_t=T(316.55),width=.74),z=(1.0,1.06),logos=[['cursor',T(316.60),170,1180],['grok',T(318.12),920,1180]]),
 sp(T(327.98),T(330.60),dict(before='ভিডিও কোনো মডেলই',big='ফ্রি না',after='',big_t=T(329.92),width=.74),z=(1.0,1.04)),
 tool(T(330.60),T(333.94),'limit','play','ভিডিও মডেল','আনলিমিটেড না',T(332.95),cross_t=T(333.74)),
 sp(T(341.74),T(344.50),dict(before='ভিডিও মডেল',big='ওয়ার্ল্ডওয়াইড',width=.84)),
 tool(T(344.50),T(347.42),'video','play','ভিডিও মডেল','Seedance 2',T(345.22),logo='seedance'),
 sp(T(363.10),T(364.80),dict(big='বাংলাদেশি',after='কনটেক্সটে')),
 tool(T(364.80),T(367.10),'cross','pin','বাংলাদেশি সিনারিও','ভালো পারে না',T(366.50),cross_t=T(366.72)),
 sp(T(520.80),T(521.50),z=(1.0,1.03)),
 tool(T(521.50),T(523.30),'cut','play','ভিডিও এডিটিং','CapCut',T(522.02),logo='capcut'),
 sp(T(572.90),T(574.60),dict(before='গুগল',big='AI Studio',big_t=T(573.32),after='ইউজ করতে চান',width=.8),logos=[['aistudio',T(573.36),170,1180]]),
 tool(T(574.60),T(576.48),'count','gift','Google AI Studio','ফ্রিতে',T(575.42),value=300,value_t=T(574.92),pre='$',logo='aistudio'),
 dict(type='board',start=R0,end=R1,title='কোন কাজে কোন AI',rows=[['chatgpt','ছবি, ব্যানার','ChatGPT'],['nanobanana','ইমেজ মডেল','Nano Banana'],['claude','এনিমেশন','Claude'],['antigravity','ফ্রি অপশন','Antigravity'],['codex','অ্যাপ','Codex'],['grok','কোড','Grok'],['cursor','কোড','Cursor'],['seedance','ভিডিও মডেল','Seedance 2'],['capcut','এডিটিং','CapCut']]),
 sp(T(588.74),T(592.92),dict(before='কোশ্চেন থাকলে',big='কমেন্ট',after='করে জানাবেন'),z=(1.0,1.06),poll=dict(logos=['chatgpt','claude','grok','antigravity','capcut'],t=T(589.72),tap=T(592.0),pick=1)),
 sp(T(610.46),T(612.60),z=(1.05,1.0)),
 dict(type='outro',start=C0,end=E,small='ধন্যবাদ সবাইকে',big='র‍্যাপার রুবেল',button='কমেন্ট করে জানান'),
 ])
s=P['scenes']; assert all(abs(a['end']-b['start'])<.02 for a,b in zip(s,s[1:])),[(a['end'],b['start']) for a,b in zip(s,s[1:]) if abs(a['end']-b['start'])>=.02]
json.dump(P,open('plan.json','w'),ensure_ascii=False,indent=1); print(E,'speaker share',round(sum(q['end']-q['start'] for q in s if q['type']=='speaker')/E,2))
