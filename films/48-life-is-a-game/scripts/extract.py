# Cuts every pose out of the client's two character sheets and reduces it to the film's true pixel grid (hero = 88 px tall).
from PIL import Image; import numpy as np, cv2, os
PAL = [(0x10,0x10,0x1E),(0x18,0x18,0x2F),(0x2a,0x25,0x3d),(0x3a,0x33,0x46),(0x4d,0x45,0x55),(0x66,0x5c,0x6a),(0x70,0x48,0xC8),(0x58,0x36,0xa4),(0x42,0x28,0x80),(0x8c,0x66,0xdc),
 (0xFF,0xF0,0xD5),(0xe8,0xd3,0xb0),(0xc2,0xa6,0x88),(0xff,0xff,0xff),(0xd9,0xd6,0xdc),(0xe0,0x92,0x50),(0xc4,0x74,0x3a),(0x9c,0x55,0x2c),(0xf0,0xae,0x6c),(0x6e,0x3a,0x26),
 (0x8a,0x73,0x66),(0x6e,0x58,0x50),(0xa8,0x8f,0x80),(0x9a,0x4f,0x34),(0x35,0xC5,0xB5),(0x1f,0x86,0x84),(0xFF,0xD4,0x47),(0xd9,0x9e,0x2a),(0xa8,0x70,0x1e),(0xFF,0x72,0x5E),(0xcf,0x4a,0x42),(0x93,0x30,0x38),(0x9a,0x98,0xa6)]
P = np.array(PAL, float); LP = cv2.cvtColor((P[None]/255).astype('float32'), cv2.COLOR_RGB2LAB)[0]
def quant(rgb): L = cv2.cvtColor((rgb.astype('float32')/255), cv2.COLOR_RGB2LAB); return ((L[:,:,None]-LP[None,None])**2).sum(-1).argmin(-1)
def key(im, tol=26):
    a = np.asarray(im.convert('RGB')).copy(); h,w = a.shape[:2]; bg = np.median(a[:4].reshape(-1,3),0); near = (np.abs(a.astype(int)-bg).max(-1) < tol).astype('uint8'); pad = np.pad(near,1,constant_values=1); m = np.zeros((h+4,w+4),'uint8'); f = pad.copy(); cv2.floodFill(f,m,(0,0),2); return a, f[1:-1,1:-1] != 2
def largest(m, k=1):
    n,l,s,_ = cv2.connectedComponentsWithStats(m.astype('uint8'), connectivity=8); o = np.argsort(-s[1:,4])[:k]+1; return np.isin(l,o)
def reduce(a, m, f):
    q = quant(a); h,w = m.shape; H,W = round(h/f), round(w/f); out = np.zeros((H,W,4),'uint8')
    for y in range(H):
        y0,y1 = int(y*f), max(int(y*f)+1,int((y+1)*f))
        for x in range(W):
            x0,x1 = int(x*f), max(int(x*f)+1,int((x+1)*f)); mm = m[y0:y1,x0:x1]
            if mm.mean() < .5: continue
            c = np.bincount(q[y0:y1,x0:x1][mm], minlength=len(PAL)).astype(float); d = c[0]+c[1]+c[2]
            i = c.argmax() if d < .42*c.sum() else [0,1,2][c[:3].argmax()]; out[y,x] = (*PAL[i],255)
    return out
def cut(src, box, f, k=1, tol=26): a,m = key(src.crop(box),tol); m = largest(m,k); ys,xs = np.where(m); a = a[ys.min():ys.max()+1,xs.min():xs.max()+1]; m = m[ys.min():ys.max()+1,xs.min():xs.max()+1]; return reduce(a,m,f)
if __name__ == '__main__':
    H = Image.open('assets/ref/Rapar_Rubel_Hero_Character_Sheet.png'); N = Image.open('assets/ref/Supporting_NPC_Character_Sheet.png'); os.makedirs('assets/characters/cut',exist_ok=True)
    B = {'hero_front':(440,5,640,380),'hero_34':(710,5,890,380),'hero_side':(985,5,1125,380),'hero_back':(1200,5,1400,380)}
    A = {'hero_walk':(95,720,270,969),'hero_run':(325,730,530,972),'hero_jump':(575,708,775,925),'hero_shrug':(810,718,1012,969),'hero_wave':(1085,714,1240,969),'hero_vic':(1325,714,1500,972)}
    F = {f'face_{n}':(x,460,x+170,650) for n,x in zip(['neutral','smile','laugh','skeptic','surprise','confident'],[467,647,822,997,1176,1356])}
    npc = {}
    for i,(n,x) in enumerate(zip(['uncle','friend','tea','social'],[40,425,790,1170])): npc[f'{n}_front'] = (x,70,x+165,356)
    npc.update({'uncle_side':(235,70,350,356),'friend_side':(615,70,730,356),'tea_side':(985,70,1115,356),'social_side':(1370,70,1490,356),'uncle_act':(85,735,285,972),'friend_act':(495,730,640,972),'tea_act':(830,730,1062,972),'social_act':(1230,730,1412,972)})
    out = {}
    for n,b in B.items(): out[n] = cut(H,b,370/88)
    for n,b in A.items(): out[n] = cut(H,b,250/88)
    for n,b in F.items(): out[n] = cut(H,b,3.6)
    for n,b in npc.items(): out[n] = cut(N,b,(278 if 'act' not in n else 300)/84, 1)
    for n,seeds in {'hero_front':[(19,75)],'hero_34':[(20,78)],'hero_back':[(20,75)],'hero_walk':[(27,75)],'hero_shrug':[(32,75)],'hero_wave':[(26,75)],'hero_vic':[(25,68)],'uncle_front':[(19,75)],'tea_front':[(28,76)],'social_front':[(19,75)]}.items():
        v = out[n]; key2 = ((v[...,0]>225)&(v[...,1]>220)&(v[...,3]>0)).astype('uint8')
        for x,y in seeds:
            q = key2.copy(); mk = np.zeros((q.shape[0]+2,q.shape[1]+2),'uint8')
            if q[y,x]: cv2.floodFill(q,mk,(x,y),2); v[(q==2)&(np.abs(np.arange(q.shape[1])[None]-x)<16)] = 0
    for n,v in out.items(): Image.fromarray(v).save(f'assets/characters/cut/{n}.png')
    x=y=4; rh=0; S = Image.new('RGB',(560,560),(120,150,170))
    for n,v in out.items():
        i = Image.fromarray(v)
        if x+i.width>556: x=4; y+=rh+4; rh=0
        S.paste(i,(x,y),i); x+=i.width+4; rh=max(rh,i.height)
    S.crop((0,0,560,y+rh+4)).resize((1680,(y+rh+4)*3),0).save('/tmp/claude-0/s/686796573346/scratchpad/cuts.png'); print({n:v.shape[:2] for n,v in out.items()})
