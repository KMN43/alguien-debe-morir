"""Imágenes del prototipo de la landing: día y noche de cada mapa con el color de su estilo, como las deja juego/mapa.js.
   Salen de juego/mapas.js y no van a git (barrios reales)."""
import base64, io, json, pathlib
import numpy as np
from PIL import Image
A = pathlib.Path(__file__).parent; s = (A / '../../juego/mapas.js').read_text(encoding='utf8')
MAPAS = json.loads(s[s.index('=') + 1:].strip().rstrip(';'))
abre = lambda u: np.asarray(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')).astype(float)
def tono(d, T):
    h, w, _ = d.shape; r, g, b = d[..., 0], d[..., 1], d[..., 2]
    l = r * .3 + g * .55 + b * .15; k = T['desat'] * (1 - np.where((r > g * 1.45) & (r > b * 1.45), T['rojos'], 0))
    y, x = np.mgrid[0:h, 0:w]; v = 1 - T['vineta'] * np.minimum(1, ((x / w - .5) ** 2 + (y / h - .5) ** 2) * 2.2)
    return np.stack([((c + (l - c) * k - 128) * T['contraste'] + 128 - T['oscurecer']) * t * v for c, t in ((r, T['tR']), (g, T['tG']), (b, T['tB']))], -1)
def guarda(i, n):
    i.quantize(64, dither=Image.Dither.NONE).convert('RGB').save(A / 'img' / n, lossless=True, quality=60, method=4); return f"{n} {(A / 'img' / n).stat().st_size // 1024} KB"
def hace(t):
    m, e = MAPAS[t[0]], t[1]; x = m['estilos'][e]; n = f"{m['id']}-{e.lower().replace('ó', 'o')}"
    im = lambda d: Image.fromarray(np.clip(d, 0, 255).astype('uint8'))
    dia = im(tono(abre(m['diaNieve'] if x['nieve'] and m.get('diaNieve') else m['diaSol'] if x['sol'] else m['dia']), x['tono']))
    return [guarda(dia, n + '-dia.webp'), guarda(im(255 * (abre(x['noche']) / 255) ** .72 * 1.15), n + '-noche.webp'),
            guarda(dia.crop((222, 124, 666, 372)).resize((222, 124), Image.Resampling.BOX), n + '-mini.webp')]
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as p:
        for r in p.map(hace, [(k, e) for k, m in enumerate(MAPAS) for e in m['estilos']]): print(*r, sep=' · ')
