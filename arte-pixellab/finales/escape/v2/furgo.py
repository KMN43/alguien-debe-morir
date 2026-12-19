import numpy as np, sys
from PIL import Image
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from util import dilate,biggest
E=sys.argv[1]  # carpeta escape
raw=[np.array(Image.open(f'{E}/pixellab-crudo/{i}.png').convert('RGBA')) for i in range(9)]
a0=raw[0][:,:,3]>0
out=[]
for i in range(1,9):
    r=raw[i]
    a=r[22:56,32:88].astype(int)
    best=None
    for dx in range(-3,4):
        for dy in range(-3,4):
            b=raw[0][22-dy:56-dy,32-dx:88-dx].astype(int)
            d=(np.abs(b-a).sum(2)>0).sum()
            if best is None or d<best[0]: best=(d,dx,dy)
    _,dx,dy=best
    m=np.roll(np.roll(a0,dy,0),dx,1)
    m=dilate(m,2)
    keep=m&(r[:,:,3]>0)
    # quitar islas pequeñas sueltas
    keep=biggest(keep)
    m0=np.roll(np.roll(a0,dy,0),dx,1)
    humo={(154,147,137),(143,136,120),(95,90,80),(76,76,75),(70,69,67),(101,100,96),(114,112,109),(126,118,109)}
    for yy in range(64):
        for xx in range(96):
            if keep[yy,xx] and tuple(r[yy,xx,:3]) in humo and xx<44 and yy<47:
                keep[yy,xx]=False
            if keep[yy,xx] and not m0[yy,xx] and xx<44 and yy<47:
                keep[yy,xx]=False
    keep=biggest(keep)
    v=r.copy(); v[~keep]=0
    out.append(v)
    Image.fromarray(v).save(f'{sys.argv[2]}/van{i-1}.png')
sheet=Image.new('RGBA',(96*8,64),(255,0,255,255))
for i,v in enumerate(out): sheet.alpha_composite(Image.fromarray(v),(96*i,0))
sheet.resize((96*8*2,128),Image.NEAREST).save(f'{sys.argv[2]}/vans.png')
