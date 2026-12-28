import sys,re; sys.argv,args=[sys.argv[0]],sys.argv[1:]; exec(open('asr3.py').read().split('for a in sys.argv')[0])
def go(x,t0):
    x=x/max(.05,np.abs(x).max())*.7; s=r.create_stream(); s.accept_waveform(16000,x); r.decode_stream(s); o=[];cur='';st=0
    for k,t in list(zip(s.result.tokens,s.result.timestamps))+[('▁',0)]:
        if k.strip()=='' or k[0] in '▁|':
            if cur: o.append(f'{cur}@{st+t0:.1f}'); cur=''
            k=k[1:] if len(k)>1 else ''
            if not k.strip(): continue
        if not cur: st=t
        cur+=fix(k)
    return ' '.join(o)
for a in args:
    t0,t1=map(float,a.split('-')); R=[]
    for d0,d1 in ((0,0),(-.7,0),(.5,.6),(-.3,1.2),(1.0,1.5),(0,-1.2),(1.6,0),(-1.4,.4)):
        q=go(A['c16'][int((t0+d0)*16000):int((t1+d1)*16000)],t0+d0); R.append((len(re.sub(r'@[\d.]+| ','',q)),q))
    R.sort(reverse=True); print('##',a); [print('  ',q) for _,q in R[:2]]; sys.stdout.flush()
