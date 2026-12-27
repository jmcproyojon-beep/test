import json; from script import out as T,words,segs,FPS
json.dump(words(),open('work/words_cut.json','w'),ensure_ascii=False,indent=0)
sp=lambda a,b,*l,z=(1.0,1.07):dict(type='speaker',start=a,end=b,zoom=list(z),lines=list(l))
E=segs()[1]/FPS; e=lambda src:T(src)   # e(end of a piece)
P=dict(video='work/cut.mov',out='output/Rubel_2026_Premium_Reel.mp4',words='work/words_cut.json',grade='none',dim=.56,edge_soft=0,sfx=1.0,
 hook=dict(**{'from':T(49.82)},small='২০২৬ সাল, নতুন কিছু',big='আবিষ্কার',dur=2.1),
 cta=dict(text='আমার টিমে আসেন',dur=2.6),
 scenes=[
 sp(0,T(35.30),z=(1.04,1.0)),
 sp(T(35.30),T(39.30),dict(before='সেই',big='গল্পটা',after='আজকে')),
 sp(T(40.36),T(43.40),dict(before='অনলাইনে সবাই',big='র‍্যাপার রুবেল',after='নামে চিনে',big_t=T(41.84),after_t=T(42.40),width=.86,select=True),z=(1.05,1.0)),
 dict(type='broll',start=T(44.28),end=T(48.12),media=dict(src='stock/sketch.mp4',ss=2,pos=1.0),small='২০২৬ সালটা ছিল',small_t=T(44.6),big=dict(big='নতুন কিছু')),
 sp(T(49.82),T(51.92),z=(1.0,1.05)),
 dict(type='icons',start=T(52.36),end=T(56.16),title='এ বছরের কাজ',title_t=T(52.40),portrait=False,items=[dict(icon='star',label='ব্র্যান্ড ডিজাইন',label_t=T(52.46)),dict(icon='chart',label='মার্কেটিং'),dict(icon='bulb',label='বিজনেস স্ট্র্যাটেজি'),dict(icon='briefcase',label='অপারেশন')]),
 sp(T(57.16),T(61.10),z=(1.0,1.07)),
 dict(type='broll',start=T(61.10),end=T(64.24),media=dict(src='stock/ai.mp4',ss=1),big=[dict(big='আর্টিফিশিয়াল'),dict(big='ইন্টেলিজেন্স')]),
 dict(type='card',start=T(68.80),end=T(71.50),device='laptop',media=dict(src='stock/edit.mp4',ss=2,vf='crop=iw*.40:ih*.45:iw*.30:ih*.27,'),small='এআই দিয়ে শুধু',big=['ছবি বা ভিডিও']),
 sp(T(71.50),T(73.45),z=(1.0,1.04)),
 sp(T(73.45),T(78.72),dict(before='চেষ্টা করছি',big='বাস্তব সমস্যা',after='বুঝতে',big_t=T(74.12),after_t=T(76.46),width=.84),dict(before='সেগুলোর',big='সমাধান',after='খুঁজতে')),
 dict(type='icons',start=T(88.96),end=T(96.82),title='যা নিয়ে কাজ করছি',title_t=T(89.0),portrait=False,items=[dict(icon='laptop',label='প্রোডাক্ট ডিজাইন',label_t=T(89.2)),dict(icon='phone',label='প্রোটোটাইপ'),dict(icon='ai',label='এআই এজেন্ট'),dict(icon='clock',label='অটোমেশন'),dict(icon='chart',label='ওয়ার্কফ্লো')]),
 sp(T(151.06),T(154.24),dict(before='একটা',big='স্কিল',after='শেখার মূল্য',width=.62)),
 dict(type='broll',start=T(154.24),end=T(156.72),media=dict(src='stock/help.mp4',ss=2),small='আরও বেড়ে যায়, যখন',small_t=T(154.3),big=dict(big='কাজে লাগে')),
 dict(type='card',start=T(165.64),end=T(169.96),device='phone',media=dict(src='../48-life-is-a-game/output/promo/%05d.png',ss=2.25,vf='pad=iw:ih+30:0:30:0x42286F,'),small='আমার নিজের',small_t=T(165.9),big=['গান']),
 sp(T(180.84),T(182.52),dict(before='আমার সব',big='আইডিয়া',after='সফল হয়নি',width=.74),z=(1.0,1.04)),
 dict(type='icons',start=T(182.52),end=T(185.30),portrait=False,items=[dict(icon='star',label='শেষ হয়েছে',label_t=T(182.62),badge='check'),dict(icon='clock',label='এখনো চলমান',label_t=T(184.05))]),
 sp(T(189.14),T(191.12),z=(1.06,1.0)),
 sp(T(197.44),T(201.80),dict(before='কোনো একটা',big='পরিচয়ের',after='মধ্যে আটকে রাখার',after_t=T(198.64))),
 dict(type='broll',start=T(202.08),end=T(205.66),media=dict(src='stock/learn.mp4',ss=3),big=dict(big='শেখার আগ্রহ')),
 sp(T(205.98),T(207.86),z=(1.0,1.05)),
 sp(T(358.90),T(362.56),dict(before='২০২৭ সালে আরও কার্যকর',before_t=T(359.12),big='প্রোডাক্ট',after='তৈরি করতে চাই')),
 dict(type='broll',start=T(362.80),end=T(364.62),media=dict(src='stock/team.mp4',ss=3),big=dict(big='আরও মানুষের'),pip=False),
 sp(T(364.62),T(368.90),dict(before='শেখা জ্ঞানকে বাস্তবে',big='পরিবর্তনের',after='রূপ দিতে চাই',width=.84)),
 sp(T(369.46),T(371.10),z=(1.0,1.04)),
 sp(T(548.76),T(552.04),dict(before='আমার',big='টিমে',after='ওয়েলকাম',width=.6)),
 sp(T(552.14),E,z=(1.04,1.0)),
 ])
json.dump(P,open('plan.json','w'),ensure_ascii=False,indent=1); print(E)
