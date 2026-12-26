# Storyboard frames → 480x270, block-median reduction, one shared 96-colour palette so every place belongs to one world.
from PIL import Image; import numpy as np, glob, os, cv2
D='/tmp/claude-0/s/686796573346/scratchpad/pack/Life_Is_A_Game_Visual_Pack/'; os.makedirs('assets/environments/raw',exist_ok=True)
fs=sorted(glob.glob(D+'03*/*.png'))+sorted(glob.glob(D+'04*/*.png')); small={}
for f in fs:
    a=np.asarray(Image.open(f).convert('RGB'))[::2,::2]; h,w=a.shape[:2]; a=a[3:h-3,3:w-3]; h,w=a.shape[:2]; o=np.zeros((270,480,3),'uint8'); ye=np.linspace(0,h,271); xe=np.linspace(0,w,481)
    for y in range(270):
        y0,y1=int(ye[y]),max(int(ye[y])+1,int(np.ceil(ye[y+1])))
        for x in range(480):
            b=a[y0:y1,int(xe[x]):max(int(xe[x])+1,int(np.ceil(xe[x+1])))].reshape(-1,3); s=b.astype(int).sum(1); k=np.argsort(s); d=s[k[0]]<190; o[y,x]=b[k[len(k)//2 if not d else len(k)//3]]
    small[os.path.basename(f)[:-4]]=o
allp=np.concatenate([v[::3,::3].reshape(-1,3) for v in small.values()]).astype('float32'); lab=cv2.cvtColor(allp[None]/255,cv2.COLOR_RGB2LAB)[0]
_,_,c=cv2.kmeans(lab,90,None,(3,40,.5),1,cv2.KMEANS_PP_CENTERS); core=np.array([[0x18,0x18,0x2F],[0x70,0x48,0xC8],[0x35,0xC5,0xB5],[0xFF,0xD4,0x47],[0xFF,0x72,0x5E],[0xFF,0xF0,0xD5],[0x10,0x10,0x1E]],'float32')
C=np.concatenate([c,cv2.cvtColor(core[None]/255,cv2.COLOR_RGB2LAB)[0]]); rgb=np.concatenate([np.clip(cv2.cvtColor(c[None].astype('float32'),cv2.COLOR_LAB2RGB)[0]*255,0,255),core]).round().astype('uint8'); np.save('assets/environments/palette.npy',rgb)
for n,v in small.items():
    L=cv2.cvtColor(v.astype('float32')/255,cv2.COLOR_RGB2LAB).reshape(-1,3); i=np.concatenate([((q[:,None]-C[None])**2).sum(-1).argmin(1) for q in np.array_split(L,20)]); Image.fromarray(rgb[i].reshape(270,480,3)).save(f'assets/environments/raw/{n}.png')
