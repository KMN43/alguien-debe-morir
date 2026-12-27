# Compara ref/web-campo-N.png con ref/godot-campo-N.png (0, 1,5 y 3 s) y monta ref/comparado-campo.png: web a la izquierda, Godot a la derecha, ampliado
from PIL import Image; import numpy as np, sys
a = [[np.asarray(Image.open(f'ref/{q}-campo-{i}.png').convert('RGB')).astype(int) for i in range(3)] for q in ('web', 'godot')]; mal = 0
for i in range(3):
    d = np.abs(a[0][i] - a[1][i]).max(2); igual = (d <= 1).mean() * 100; mal += igual < 99.5; print(f'instante {i}: iguales {igual:.3f} %, distintos {(d > 1).sum()}, diferencia media {d.mean():.3f}')
print('se mueve (píxeles que cambian de 0 a 1,5 s): web %.1f %%, Godot %.1f %%' % tuple((np.abs(q[0] - q[1]).max(2) > 1).mean() * 100 for q in a))
hoja = Image.new('RGB', (1290, 480), 'white')
for n, q in enumerate(a): hoja.paste(Image.fromarray(q[1].astype('uint8')).crop((380, 300, 700, 540)).resize((640, 480), 0), (n * 650, 0))
hoja.save('ref/comparado-campo.png'); sys.exit(1 if mal else 0)
