# De los fotogramas de PixelLab a las hojas que lee figuras.js: python figuras.py <carpeta con una subcarpeta de PNG por figura>
# Cada hoja es un PNG gris con el número de tinta de cada píxel (0, transparente) y un JSON con medidas y tintas. Quita el último fotograma si repite el primero.
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
# tintas: [color, cuánto brilla]. sinborde: tinta que solo hace de contorno y se cambia por la de dentro
VIVA = [['#5a1f1c', .2], ['#a8321c', .5], ['#e2601c', .8], ['#f9a22c', 1], ['#ffe07a', 1], ['#fffbe6', 1]]
LISA = [['#8c3a3a', .3], ['#d9643c', .7], ['#f0a24a', 1], ['#fbe6a2', 1]]
FIGURAS = {
    'brasa': {'tintas': [['#3d2630', 0], ['#733d38', 0], ['#b8704f', .1], ['#bf4a2e', .35], ['#d67542', .5], ['#f77521', .8], ['#ffad33', 1], ['#ffe861', 1]]},
    'columna': {'tintas': [['#1d1b20', 0], ['#34313a', 0], ['#524e58', 0], ['#77727c', 0], ['#a19ba3', 0]]},
    'recorte': {'tintas': [['#5a4e4e', 0], ['#85786f', 0], ['#b5a58c', 0], ['#e6dfc9', 0]], 'sinborde': 1},
    'llama': {'tintas': VIVA}, 'hoguera': {'tintas': VIVA},
    'recorte-llama': {'tintas': LISA}, 'recorte-hoguera': {'tintas': LISA},
}
rgb = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]

def indices(im, tintas):
    a = np.array(im.convert('RGBA')).astype(int); pal = np.array([rgb(t[0]) for t in tintas])
    k = ((a[..., None, :3] - pal) ** 2).sum(-1).argmin(-1) + 1
    return np.where(a[..., 3] > 127, k, 0).astype(np.uint8)

def vecinos(k):
    p = np.pad(k, 1); return np.stack([p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1], p[:-2, 1:-1], p[2:, 2:], p[2:, :-2], p[:-2, 2:], p[:-2, :-2]])

def sin_borde(k, tinta):  # el contorno: tinta oscura que toca lo transparente y también otra tinta
    v = vecinos(k); borde = (k == tinta) & (v == 0).any(0); fuera = np.where((v == tinta) | (v == 0), 0, v).max(0)
    return np.where(borde & (fuera > 0), fuera, k).astype(np.uint8)

def limpia(k):  # un píxel suelto dentro de una mancha toma el tono de alrededor
    v = vecinos(k); lado = v[:4]; igual = (lado == lado[0]).all(0) & (lado[0] > 0)
    return np.where(igual, lado[0], k).astype(np.uint8)

if __name__ == '__main__':
    sale = Path(__file__).parent / 'figuras'; sale.mkdir(exist_ok=True)
    for nombre, f in FIGURAS.items():
        de = Path(sys.argv[1]) / nombre
        if not de.is_dir(): print('sin fotogramas:', nombre); continue
        F = [indices(Image.open(p), f['tintas']) for p in sorted(de.glob('*.png'))][:-1]
        if f.get('sinborde'): F = [limpia(sin_borde(k, f['sinborde'])) for k in F]
        h, w = F[0].shape; todo = np.any([k > 0 for k in F], 0); filas = np.where(todo.any(1))[0]; base = int(h - 1 - filas.max())  # hueco vacío por debajo del dibujo
        ancla = round(float(np.mean([np.where((k[h - base - 6:h - base] > 0).any(0))[0].mean() for k in F if (k[h - base - 6:h - base] > 0).any()])), 1)  # columna de la que nace, para clavarla en el foco
        col = int(np.ceil(np.sqrt(len(F) * h / w))); hoja = np.zeros((h * int(np.ceil(len(F) / col)), w * col), np.uint8)
        for i, k in enumerate(F): hoja[i // col * h:(i // col + 1) * h, i % col * w:(i % col + 1) * w] = k
        Image.fromarray(hoja, 'L').save(sale / f'{nombre}.png', optimize=True)
        (sale / f'{nombre}.json').write_text(json.dumps({'w': w, 'h': h, 'n': len(F), 'columnas': col, 'base': base, 'ancla': ancla, 'tintas': f['tintas']}), encoding='utf8')
        print(nombre, len(F), 'fotogramas', w, 'x', h, 'hoja', hoja.shape[::-1])
