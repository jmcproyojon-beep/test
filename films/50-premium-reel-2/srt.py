"""Subtitles of the finished film (hook + cut) as SRT."""
import json; from itertools import combinations
W=json.load(open('work/words_cut.json')); OFF=2.0; h=next(i for i,w in enumerate(W) if w['w']=='কোনটা'); H=W[h:h+5]; assert H[-1]['w']=='উচিত।'; t0=H[0]['t']-.04
ws=[dict(w,t=w['t']-t0,e=w['e']-t0) for w in H]+[dict(w,t=w['t']+OFF,e=w['e']+OFF) for w in W]
ln=lambda q:len(' '.join(v['w'] for v in q)); ph=[];cur=[];G=[]
for w in ws:
    cur.append(w)
    if w['last'] or w['w'][-1]=='।' or (w['w'][-1]==',' and ln(cur)>14): ph.append(cur);cur=[]
for p in ph:
    n=max(1,-(-ln(p)//38)); e=min(((max(ln(p[i:j]) for i,j in zip((0,*c),(*c,len(p)))),(0,*c,len(p))) for c in combinations(range(1,len(p)),n-1)))[1]; G+=[p[i:j] for i,j in zip(e,e[1:])]
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000); o=[]
for k,g in enumerate(G):
    a=max(0,g[0]['t']-.03); b=max(g[-1]['e']+.15,a+.7); b=min(b,G[k+1][0]['t']-.05) if k+1<len(G) else b; assert b>a+.25,(k,a,b)
    o.append(f"{k+1}\n{f(a)} --> {f(b)}\n{' '.join(v['w'] for v in g)}\n")
open('output/Rubel_Kon_Kaje_Kon_AI_Blue_bn.srt','w',encoding='utf-8-sig').write('\n'.join(o))
