# Láminas de comparación con las imágenes de ref/. python lamina.py
from PIL import Image
def c(n,b,z=4): return Image.open(f'ref/{n}.png').convert('RGB').crop(b).resize(((b[2]-b[0])*z,(b[3]-b[1])*z),0)
if __name__ == '__main__':
    a=[c('godot-t90',(518,462,618,562)),c('godot-marcha-6',(500,340,800,540),2),c('godot-marcha-fin',(500,320,800,520),2)]
    W=Image.new('RGB',(1610,410)); x=0
    for i in a: W.paste(i,(x,0)); x+=i.width+5
    W.save('ref/_a.png')
    W=Image.new('RGB',(1515,1010))
    for k,n in enumerate(['0_1','0_5','1_5','4_0','10_0','30_0']): W.paste(c('godot-artilleria-'+n,(475,355,725,605),2),((k%3)*505,(k//3)*505))
    W.save('ref/_b.png')
    # web a la izquierda, Godot a la derecha
    from PIL import ImageChops, ImageStat
    casos=[('t90',(518,462,638,562),4),('marcha-fin',(500,320,820,520),2)]+[('artilleria-'+n,(475,355,725,605),2) for n in ['0_1','0_5','1_5','4_0','10_0','30_0']]
    for n,b,z in casos:
        w,g=c('web-'+n,b,z),c('godot-'+n,b,z); W=Image.new('RGB',(w.width*2+6,w.height),'white'); W.paste(w,(0,0)); W.paste(g,(w.width+6,0)); W.save(f'ref/comparado-{n}.png')
        d=ImageChops.difference(c('web-'+n,b,1),c('godot-'+n,b,1)).convert('L'); h=d.histogram(); print(n,'casi iguales %.1f %%'%(100*sum(h[:9])/sum(h)))
    f=[Image.open(f'ref/comparado-{n}.png') for n in ['artilleria-0_5','artilleria-1_5','artilleria-4_0','artilleria-30_0']]; W=Image.new('RGB',(2030,1010)); [W.paste(i,((k%2)*1020,(k//2)*508)) for k,i in enumerate(f)]; W.save('ref/_c.png')
    f=[Image.open(f'ref/comparado-{n}.png') for n in ['t90','marcha-fin']]; W=Image.new('RGB',(1290,810)); [W.paste(i,(0,k*408)) for k,i in enumerate(f)]; W.save('ref/_d.png')
