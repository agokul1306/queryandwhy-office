# wood, carpet and plaster, made here so there is nothing to license
import numpy as np
from PIL import Image
rng=np.random.default_rng(7)
def noise(h,w,sy,sx,seed,beta=1.0):
    r=np.random.default_rng(seed); f=np.fft.fft2(r.standard_normal((h,w)))
    ky=np.fft.fftfreq(h)[:,None]*sy; kx=np.fft.fftfreq(w)[None]*sx
    a=1/(1+(ky**2+kx**2))**(beta+.5); n=np.real(np.fft.ifft2(f*a)); return (n-n.mean())/n.std()
def grain(h,w,seed,k=1):
    # lines run along x
    base=noise(h,w,40*k,900,seed,.8); warp=noise(h,w,300,700,seed+1,1.2)*9
    yy=(np.arange(h)[:,None]+warp*3)/h
    rings=np.sin(yy*2*np.pi*26*k+noise(h,w,200,900,seed+2,1.2)*2.2)
    pores=noise(h,w,2.5,70,seed+3,.7)
    return .5*base+.38*rings+.42*pores
def tone(g,a,b):
    t=np.clip(.5+g*.2,0,1)[...,None]; return a*(1-t)+b*t
S=2048; out=np.zeros((S,S,3)); rough=np.zeros((S,S)); gs=[grain(S,S,s) for s in (11,31,51)]
rows=24; ph=S/rows;
for r in range(rows):
    y0,y1=int(r*ph),int((r+1)*ph); off=int(rng.integers(0,S)); n=3; cuts=[(off+int(S/n*i)+int(rng.integers(-90,90)))%S for i in range(n)]
    cuts=sorted(cuts); x=np.arange(S); idx=np.searchsorted(cuts,x,side='right')%n
    for p in range(n):
        m=idx==p; g=gs[rng.integers(0,3)]; yo=int(rng.integers(0,S-200)); xo=int(rng.integers(0,S))
        seg=np.roll(g,-xo,1)[yo:yo+(y1-y0)][:,m]
        d=rng.normal(0,.030); w=rng.normal(0,.012)
        c=tone(seg,np.array([.615,.515,.405]),np.array([.745,.655,.545]))+d+np.array([w,0,-w])
        out[y0:y1][:,m]=c; rough[y0:y1][:,m]=.46-seg*.03
    out[y0:y0+2]*=.55;
    for c in cuts: out[y0:y1,c:c+2]*=.6
def save(a,f): Image.fromarray((np.clip(a,0,1)**(1/1.0)*255).astype('uint8')).save(f)
# colours above are display values
save(out*1.08+.035,'out/floor.png')
g=grain(1024,1024,77,.6); save(tone(g*.8,np.array([.69,.575,.45]),np.array([.83,.73,.60])),'out/oak.png')
n=noise(512,512,1.2,1.2,5,.3)*.5+noise(512,512,6,6,6,.8)*.6; save(np.repeat((.86+n*.07)[...,None],3,2),'out/rug.png')
