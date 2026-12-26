# frame count, size, black/flat frames, longest static run, first/last match
import glob,sys,numpy as np; from PIL import Image; from multiprocessing import Pool
fs=sorted(glob.glob(f'output/{sys.argv[1] if len(sys.argv)>1 else "frames"}/*.png'))
def f(p): a=np.array(Image.open(p).convert('RGB')).astype(np.int16); return a.shape,a.mean(),a.std(),a[::3,::3].copy()
if __name__=='__main__':
    r=Pool(4).map(f,fs,64); print(len(r),set(x[0] for x in r)); print('mean min',min((x[1],i/30) for i,x in enumerate(r))); print('flat (std<6):',[round(i/30,2) for i,x in enumerate(r) if x[2]<6])
    d=[np.abs(r[i][3]-r[i-1][3]).mean() for i in range(1,len(r))]; run=b=0; at=0
    for i,v in enumerate(d):
        run=run+1 if v<.02 else 0
        if run>b: b,at=run,i
    print('longest static run',b,'frames, ends',at/30); print('first-last diff',np.abs(r[0][3]-r[-1][3]).mean()); j=sorted(((v,(i+1)/30) for i,v in enumerate(d)),reverse=True)[:14]; print('biggest cuts',[(round(v),round(t,2)) for v,t in j])
