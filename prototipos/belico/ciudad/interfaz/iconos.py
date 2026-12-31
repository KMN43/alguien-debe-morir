"""Junta los iconos en iconos.png (una fila, 32 px cada uno, en el orden de ICONOS de interfaz.js).
Cada icono se edita en iconos/<nombre>.png, a dos tonos. Aquí solo queda la opacidad: el color lo pone la interfaz (claro = entero, oscuro = 55 %)."""
import re
from pathlib import Path
import numpy as np
from PIL import Image
AQUI = Path(__file__).parent
nombres = re.findall(r"'(\w+)'", re.search(r"ICONOS = \[(.*?)\]", (AQUI.parent / 'interfaz.js').read_text(encoding='utf8')).group(1))
hoja = np.zeros((32, 32 * len(nombres), 4), np.uint8)
for i, n in enumerate(nombres):
    a = np.asarray(Image.open(AQUI / 'iconos' / f'{n}.png').convert('RGBA'))
    assert a.shape[:2] == (32, 32), n
    v = a[..., 3] > 127; claro = a[..., :3].mean(-1) > 180
    hoja[:, i * 32:(i + 1) * 32, :3] = 255
    hoja[:, i * 32:(i + 1) * 32, 3] = np.where(v, np.where(claro, 255, 140), 0)
Image.fromarray(hoja).save(AQUI / 'iconos.png', optimize=True); print(len(nombres), 'iconos')
