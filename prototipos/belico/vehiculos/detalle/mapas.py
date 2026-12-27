# python mapas.py: dibujo de PixelLab → mapas.js (tono por casilla en ejes del vehículo; solo claro y oscuro, el color lo pone la pintura)
from PIL import Image; import numpy as np, json, base64
PPM, out = 16, {}
for p, morro, base in (('casco', 3.6, .05), ('torre', 6.5, .85)):
    for v in '12':
        i = np.array(Image.open(f'pixellab/{p}-{v}.png').convert('RGBA')).astype(float); L = i[..., :3] @ [.3, .59, .11]; ok = i[..., 3] > 128
        med, sd = np.median(L[ok]), L[ok].std(); t = np.clip(base + (L - med) / sd * .95, -2, 3)
        q = np.where(ok, 1 + np.round((t + 2) / 5 * 254), 0).astype(np.uint8)[::-1].T   # filas = b, columnas = a; 0 = nada
        out[p + v] = dict(w=q.shape[1], h=q.shape[0], ppm=PPM, a0=morro - i.shape[0] / PPM, b0=-i.shape[1] / 2 / PPM, d=base64.b64encode(q.tobytes()).decode())
open('mapas.js', 'w', encoding='utf-8').write('// lo genera mapas.py\nconst M = ' + json.dumps(out) + ";\nfor (const k in M) M[k].t = Float32Array.from(atob(M[k].d), c => { const v = c.charCodeAt(0); return v ? (v - 1) / 254 * 5 - 2 : NaN; });\nexport default M;\n")
