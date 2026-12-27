from PIL import Image, ImageDraw, ImageFont
import numpy as np, json
F=ImageFont.truetype('arial.ttf',22); mal=0
yy,xx=None,None
for z in ['lejos','cerca']:
  for q in ['val','yesos','soto']:
    for a in ['normal-dia','normal-noche','ceniza-dia','ceniza-noche']:
      A=np.asarray(Image.open(f'{z}/{q}-{a}.png').convert('RGB')); B=np.asarray(Image.open(f'v/{z}-{q}-{a}-0.png').convert('RGB')); d=int((A!=B).any(2).sum()); mal+=d
      if d: print('CAMBIA',z,q,a,d)
    v=json.loads(open(f'{z}-{q}.txt').read().split('escena ')[1].split('\n')[0])[0]
    for a in ['dia','noche']:
      im=[('Ahora',Image.open(f'{z}/{q}-oxido-{a}.png'))]+[(('D' if a=='dia' else 'N')+str(k),Image.open(f'v/{z}-{q}-oxido-{a}-{k}.png')) for k in (1,2,3)]
      w,h=im[0][1].size; o=Image.new('RGB',(w*2,h*2))
      for i,(n,m) in enumerate(im):
        m=m.convert('RGB'); X,Y=(i%2)*w,(i//2)*h; o.paste(m,(X,Y)); d=ImageDraw.Draw(o); d.rectangle((X+8,Y+8,X+90,Y+40),fill='black'); d.text((X+14,Y+11),n,font=F,fill='white')
        if z=='lejos':
          P=np.asarray(m).astype(float); yy,xx=np.mgrid[:h,:w]; r=[]
          for N,x,y in v[1:]:
            D=np.hypot(xx-x,yy-y); r.append('%s %.0f'%(N,np.linalg.norm(P[D<16].mean(0)-P[(D>36)&(D<66)].mean(0))))
          print(q,a,n,r,'luz %.0f'%(P@[.3,.59,.11]).mean())
      o.resize((int(w*1.5),int(h*1.5)),Image.LANCZOS).save(f'v/hoja-{z}-{q}-{a}.png')
print('pixeles distintos en Normal y Ceniza:',mal)
