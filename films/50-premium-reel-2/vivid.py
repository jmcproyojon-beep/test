"""iPhone 'Vivid' style look: a 3D LUT built in code. More contrast and saturation, warm-neutral skin, clean white wall."""
import numpy as np, cv2
def build(n=33, k=1.0):
    g=np.linspace(0,1,n,dtype=np.float32); r,gg,b=np.meshgrid(g,g,g,indexing='ij'); rgb=np.stack([r,gg,b],-1)
    x=rgb**(1-.16*k)                                              # lift: the face is a little under-exposed
    x=x+k*.30*(x-.5)*4*x*(1-x)*.62*np.clip((1-x)/.35,0,1)                                # S-curve
    x=x*(1+(np.array([.018,0,-.015])*k)*np.clip((.93-x.max(-1,keepdims=True))/.25,0,1))                             # slight warmth
    hsv=cv2.cvtColor(np.clip(x,0,1).reshape(-1,1,3).astype(np.float32),cv2.COLOR_RGB2HSV).reshape(n,n,n,3); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    skin=np.exp(-(((h-24+180)%360-180)/22)**2)                    # orange hues = skin: gentler boost, no orange face
    gain=1+k*(.34*(1-skin)+.22*skin)*(1-s*.55)*np.clip((s-.05)/.12,0,1); s=np.clip(s*gain,0,1)
    v=np.clip(v*(1+.05*k*skin*(v<.9)),0,1)
    o=cv2.cvtColor(np.stack([h,s,v],-1).reshape(-1,1,3).astype(np.float32),cv2.COLOR_HSV2RGB).reshape(n,n,n,3); return np.clip(o,0,1)
def table(k=1.0):
    """full 64x64x64 lookup on 6-bit BGR + fast apply through a flat index"""
    n=64; lut=build(n,k); return (lut*255+.5).astype(np.uint8)
def cube(path,k=1.0,n=33):
    l=build(n,k)
    with open(path,'w') as f:
        f.write(f'LUT_3D_SIZE {n}\n')
        for b in range(n):
            for g in range(n):
                for r in range(n): f.write('%.5f %.5f %.5f\n'%tuple(l[r,g,b]))
if __name__=='__main__': cube('work/vivid.cube')
