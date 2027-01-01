# Forced alignment of lyrics.txt to the song. The sung Bangla comes out of the CTC model in several scripts, so every
# token is folded to a sound class (k t p m n r l s h j b d g, vowel) and the lyrics are aligned on those classes.
import numpy as np, json, re, unicodedata, sys
hop=.02; L=[np.load(f'work/{n}.npy').astype(np.float32) for n in ('lp','lp2')]; n=min(map(len,L)); P=sum(np.exp(l[:n]) for l in L)/2
IND={'k':'কখ','g':'গঘঙ','c':'চছ','j':'জঝযয','t':'টঠতথৎ','d':'ডঢদধড়ঢ়','n':'ণনঞং','p':'পফ','b':'বভ','m':'ম','r':'র','l':'ল','s':'শষস','h':'হঃ','a':'অআাএেঐৈওোঔৌইিঈীউুঊূঋৃ'}
LAT={'k':'kqx','g':'g','c':'c','j':'jzy','t':'t','d':'d','n':'nñ','p':'pf','b':'bvw','m':'m','r':'r','l':'l','s':'sš','h':'h','a':'aeiouáéíóúāīūəɛɔ'}
ARA={'k':'کكقخ','g':'گغ','c':'چ','j':'جزذيی','t':'تٹط','d':'دڈ','n':'نں','p':'پف','b':'ب','m':'م','r':'رڑ','l':'ل','s':'سشص','h':'حہهھ','a':'اآےو'}
cl={};names=list(IND)
for k in names:
    for ch in unicodedata.normalize('NFD',IND[k]):
        if 0x980<=ord(ch)<0xA00 and ch!='\u09bc':
            for off in (0,-0x80,0x80,0x100,0x180,0x200,0x280,0x300): cl[chr(ord(ch)+off)]=k
    for ch in LAT[k]+ARA[k]: cl.setdefault(ch,k)
for c,k in (('য়','a'),('ড়','r'),('\u09df','a'),('\u09dc','r')): cl[c]=k
tok={}
for l in open('/root/.bangla-reel/asr/tokens.txt',encoding='utf-8'):
    a,b=l.rstrip('\n').rsplit(' ',1); tok.setdefault(a or ' ',int(b))
K=len(names); Q=np.zeros((n,K+2),np.float32); Q[:,K]=P[:,0]; Q[:,K+1]=P[:,tok[' ']]
for a,i in tok.items():
    k=cl.get(a.lower()[:1])
    if k and i>4: Q[:,names.index(k)]+=P[:,i]
E=np.log(Q+3e-5); bl=K; E[:,bl]-=float(sys.argv[1]) if len(sys.argv)>1 else 0
lines=[];nm=[];cur=''
for l in open('lyrics.txt',encoding='utf-8'):
    l=l.strip()
    if l.startswith('#'): cur=l[1:]
    elif l: lines.append(l);nm.append(cur)
seq=[];own=[]
for i,l in enumerate(lines):
    for j,w in enumerate(l.split()):
        w2=w.replace('য়','\u09df').replace('ড়','\u09dc')
        for ch in w2:
            k=cl.get(ch)
            if k and not(seq and own[-1]==(i,j) and k=='a' and seq[-1]==names.index('a')): seq.append(names.index(k));own.append((i,j))
S=[bl]
for s in seq: S+=[s,bl]
S=np.array(S);m=len(S);T=n;D=np.full(m,-1e9);D[0]=E[0,bl];D[1]=E[0,S[1]];bp=np.zeros((T,m),np.int8);sk=np.zeros(m,bool);sk[3::2]=S[3::2]!=S[1:-2:2]
loud=np.load('work/voc.npy');en=np.array([np.sqrt((loud[i*320:(i+1)*320]**2).mean()) for i in range(T)])
secS=np.repeat([nm[o[0]] for o in own],2);secS=np.r_[secS,secS[-1:]]
lo=np.zeros(m);hi=np.full(m,T)
for q,a,b in (('c3',250.2,277.5),('out',276,303)):
    lo[secS==q]=a/hop;hi[secS==q]=b/hop
for t in range(1,T):
    c=np.stack([D,np.r_[-1e9,D[:-1]],np.where(sk,np.r_[-1e9,-1e9,D[:-2]],-1e9)]);k=c.argmax(0);bp[t]=k;D=c[k,np.arange(m)]+E[t,S]-50.*((t<lo)|(t>hi))
j=m-1;st=np.zeros(T,int)
for t in range(T-1,-1,-1): st[t]=j;j-=int(bp[t,j])
W={}
for t,s in enumerate(st):
    if s%2: o=own[s//2];W.setdefault(o,[t,t,[]]);W[o][1]=t;W[o][2].append(E[t,S[s]])
out=[]
for i,(l,a) in enumerate(zip(lines,nm)):
    ws=[(w,round(W[(i,j)][0]*hop,2),round((W[(i,j)][1]+1)*hop,2)) for j,w in enumerate(l.split())];sc=np.mean([np.mean(W[(i,j)][2]) for j in range(len(ws))])
    out.append(dict(s=a,x=l,t=ws[0][1],e=round(min(ws[-1][2],ws[-1][1]+1.7),2),w=[[w,t] for w,t,_ in ws]));print(a,ws[0][1],ws[-1][2],round(float(sc),1),l[:34])
h=16000//24;env=[float(np.sqrt((loud[i*h:(i+1)*h]**2).mean())) for i in range(len(loud)//h)];p=np.percentile(env,92);env=[round(min(1,e/p),2) for e in env]
open('cues.js','w',encoding='utf-8').write('window.LY='+json.dumps(out,ensure_ascii=False)+';\nwindow.ENV='+json.dumps(env)+';\n')
