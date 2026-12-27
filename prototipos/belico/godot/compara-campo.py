# Compara ref/web-campo-N.png con ref/godot-campo-N.png (0, 1,5 y 3 s, y 1,5 s con los mandos cambiados) y monta ref/comparado-campo.png: web a la izquierda, Godot a la derecha, ampliado
from PIL import Image; import numpy as np, sys
CASOS = ['0 s', '1,5 s', '3 s', '1,5 s y otro viento']; a = [[np.asarray(Image.open(f'ref/{q}-campo-{i}.png').convert('RGB')).astype(int) for i in range(4)] for q in ('web', 'godot')]; mal = 0
for i, n in enumerate(CASOS):
    d = np.abs(a[0][i] - a[1][i]).max(2); igual = (d <= 1).mean() * 100; mal += igual < 99.5; print(f'{n}: iguales {igual:.3f} %, distintos {(d > 1).sum()}, diferencia media {d.mean():.3f}, mayor {d.max()}')
print('se mueve (pixeles que cambian de 0 a 1,5 s): web %.1f %%, Godot %.1f %%' % tuple((np.abs(q[0] - q[1]).max(2) > 1).mean() * 100 for q in a))
hoja = Image.new('RGB', (1290, 970), 'white')   # arriba, campo y matas; abajo, el pinar
for f, (x, y) in enumerate([(380, 300), (40, 560)]):
    for n, q in enumerate(a): hoja.paste(Image.fromarray(q[1].astype('uint8')).crop((x, y, x + 320, y + 240)).resize((640, 480), 0), (n * 650, f * 490))
hoja.save('ref/comparado-campo.png'); sys.exit(1 if mal else 0)
