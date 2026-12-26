"""Copia los elegidos a <id>.png, comprueba tamaño, alfa y paleta, y monta hoja.png."""
from pathlib import Path
from PIL import Image
A = Path(__file__).parent
ELEGIDOS = dict(mortero=6, dron=14, aire=18, artilleria=27, pesada=38, bomba=42, fosforo=51, municion=60)
PALETA = {'231a16', '3b2d25', 'f2e7cc', 'c8b27c', 'e6d6b0', '8f8878', 'b3261e', 'e0ae3c'}
hoja = Image.new('RGBA', (4 * 220, 60 + 2 * 220), '#5c4a3c')
for i, (id_, n) in enumerate(ELEGIDOS.items()):
    im = Image.open(A / f'originales/c{n:02d}.png').convert('RGBA')
    px = list(im.getdata())
    fuera = {'%02x%02x%02x' % p[:3] for p in px if p[3]} - PALETA
    assert im.size == (40, 40) and {p[3] for p in px} == {0, 255} and not fuera, (id_, im.size, fuera)
    im.save(A / f'{id_}.png')
    print(id_, n, 'caja', im.getbbox(), 'opacos', sum(p[3] > 0 for p in px))
    hoja.alpha_composite(im, (10 + i * 60, 10))
    hoja.alpha_composite(im.resize((200, 200), 0), (10 + i % 4 * 220, 70 + i // 4 * 220))
hoja.convert('RGB').save(A / 'hoja.png')
