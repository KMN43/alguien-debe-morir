"""Dónde va cada enser de la ciudad. python enseres.py -> datos/enseres.json (zona real, fuera de Git)
Real: calzadas, aceras y pasos (calle.py). Inventado con regla: qué hay en cada sitio."""
import json, os
import numpy as np
from PIL import Image
from raster import DATOS, GRANDE
AQUI = os.path.dirname(os.path.abspath(__file__)); MPP = .25; VECES = 3 if GRANDE else 1  # la zona ampliada tiene el triple de calles


def sitios():
    m = np.concatenate([np.array(Image.open(os.path.join(DATOS, f'calle-{i}.png'))) for i in (0, 1)], 1); cal = json.load(open(os.path.join(DATOS, 'calle.json'), encoding='utf8')); R = np.random.default_rng(7)
    calz = np.isin(m, (3, 4, 5, 6, 7)); acera = m < 3; blanco = m == 6; H, W = m.shape; xy = lambda c, f: (round(cal['x'] + (c + .5) * MPP, 2), round(cal['y'] - (f + .5) * MPP, 2))
    pc = lambda x, y: (int((x - cal['x']) / MPP), int((cal['y'] - y) / MPP))
    ocup = np.zeros((H, W), bool); O = dict(coche=[], furgon=[], moto=[], basura=[], bolsas=[], papelera=[], iglu=[], cascote=[], palet=[], puesto=[])
    for k in ('arbol', 'farola', 'contenedor', 'banco'):
        for q in cal['objetos'][k]: c, f = pc(q[0], q[1]); r = 6 if k == 'contenedor' else 3; ocup[max(0, f - r):f + r, max(0, c - r):c + r] = True
    s = np.cumsum(np.cumsum(np.pad(calz.astype(np.int32), ((1, 0), (1, 0))), 0), 1)
    def suma(f0, c0, f1, c1): return s[f1, c1] - s[f0, c1] - s[f1, c0] + s[f0, c0]
    def hacia(f, c, r=14):  # hacia dónde queda la acera: contrario a la masa de calzada
        q = calz[f - r:f + r + 1, c - r:c + r + 1]; yy, xx = np.mgrid[-r:r + 1, -r:r + 1]; k = (xx ** 2 + yy ** 2 <= r * r) & q
        v = -np.array([xx[k].sum(), yy[k].sum()], float); l = np.hypot(*v); return v / l if l > 1e-6 else None
    def huella(f, c, t, n, l, a):  # píxeles de un rectángulo de largo l y ancho a (metros)
        u, v = np.meshgrid(np.arange(-l / 2, l / 2 + .01, .25) / MPP, np.arange(-a / 2, a / 2 + .01, .25) / MPP); return (np.clip(np.round(f + u * t[1] + v * n[1]).astype(int), 0, H - 1), np.clip(np.round(c + u * t[0] + v * n[0]).astype(int), 0, W - 1))
    ang = lambda t: round(float(np.degrees(np.arctan2(-t[1], t[0]))), 1)
    # aparcados: en la calzada, a 1,25 m del bordillo, donde es recto y queda sitio para pasar
    borde = np.zeros_like(calz); borde[1:-1, 1:-1] = calz[1:-1, 1:-1] & ((m[:-2, 1:-1] < 3) | (m[2:, 1:-1] < 3) | (m[1:-1, :-2] < 3) | (m[1:-1, 2:] < 3)); fs, cs = np.nonzero(borde); orden = R.permutation(len(fs)); tapado = np.zeros_like(calz)
    for i in orden:
        f, c = fs[i], cs[i]
        if tapado[f, c] or not (40 < f < H - 40 and 40 < c < W - 40): continue
        n = hacia(f, c)
        if n is None: continue
        t = np.array([-n[1], n[0]]); tapado[max(0, f - 5):f + 5, max(0, c - 5):c + 5] = True; r = R.random()
        k, l, a = ('furgon', 5.3, 2) if r < .13 else ('moto', 1.8, .8) if r < .22 else ('coche', 4.1, 1.8); q = np.array([c, f]) - n * (a / 2 + .35) / MPP; hu = huella(q[1], q[0], t, n, l + .9, a)
        if not calz[hu].all() or blanco[huella(q[1], q[0], t, n, l + 5, a + 1)].mean() > .06 or ocup[hu].any(): continue
        lado = [calz[tuple(np.round((np.array([c, f]) + n * 4 + t * e * l / 2 / MPP)[::-1]).astype(int))] for e in (-1, 0, 1)]; dentro = calz[huella(*(q - n * (a / 2 + 1.8) / MPP)[::-1], t, n, l, 3.2)].mean()
        if any(lado) or dentro < .97: continue
        ocup[hu] = True
        if R.random() < .66: continue  # huecos
        O[k].append([*xy(q[0] - .5, q[1] - .5), round((ang(t) + (180 if R.random() < .5 else 0) + R.normal(0, 1.5)) % 360, 1), int(R.random() < .16)])  # último: 1 = quemado
    # en la acera: junto a la calzada, papeleras y palés; en cualquier parte, basura y cascote
    fs, cs = np.nonzero(acera); cerca = lambda f, c, r: suma(f - r, c - r, f + r, c + r) > 0
    for k, cuantos, r, junto in ((k, n * VECES, r, j) for k, n, r, j in (('papelera', 260, 2, 1), ('iglu', 60, 5, 1), ('palet', 70, 5, 0), ('cascote', 170, 7, 0), ('basura', 700, 5, 0))):
        for _ in range(cuantos * 60):
            if len(O[k]) >= cuantos: break
            i = R.integers(len(fs)); f, c = fs[i], cs[i]
            if not (40 < f < H - 40 and 40 < c < W - 40) or not cerca(f, c, 9 if junto else 34) or cerca(f, c, 2) or ocup[f - r:f + r, c - r:c + r].any() or not acera[f - r:f + r, c - r:c + r].all(): continue
            n = hacia(f, c, 34); g = ang(np.array([-n[1], n[0]])) if n is not None and junto else R.random() * 360; O[k].append([*xy(c, f), round(float(g), 1)]); ocup[f - r:f + r, c - r:c + r] = True
    for x, y, g in cal['objetos']['contenedor']:  # bolsas alrededor de los contenedores: hace semanas que no se recogen
        for lado in (-1, 1):
            if R.random() < .55: a = np.radians(g); O['bolsas'].append([round(x + lado * -np.sin(a) * 2, 2), round(y + lado * np.cos(a) * 2, 2), round(g + 90 + R.normal(0, 12), 1)])
    # puestos: calle recta de 8 a 16 m de ancho y a más de 110 m unos de otros. [x, y, dirección a lo largo de la calle, ancho]
    fs, cs = np.nonzero(blanco | calz); pasos = R.permutation(len(fs))
    for i in pasos[:60000]:
        f, c = fs[i], cs[i]
        if not (90 < f < H - 90 and 90 < c < W - 90): continue
        x, y = xy(c, f)
        if any(np.hypot(x - p[0], y - p[1]) < 110 for p in O['puesto']): continue
        D = []
        for g in np.arange(0, 180, 7.5):
            t = np.array([np.cos(np.radians(g)), -np.sin(np.radians(g))]); l = [next((j for j in range(1, 80) if not calz[int(f + e * t[1] * j), int(c + e * t[0] * j)]), 80) for e in (1, -1)]; D.append((sum(l), abs(l[0] - l[1]), g, l))
        a = min(D); n = a[2]; largo = next(q[0] for q in D if abs((q[2] - n) % 180 - 90) < 4)
        if not 32 <= a[0] <= 64 or a[1] > 4 or largo < 118: continue
        t = np.array([np.cos(np.radians(n + 90)), -np.sin(np.radians(n + 90))]); v = np.array([np.cos(np.radians(n)), -np.sin(np.radians(n))]); hu = huella(f, c, t, v, 16, a[0] * MPP)
        if m[hu].tolist().count(6) > 0 and (m[hu] == 6).mean() > .1: continue
        O['puesto'].append([x, y, round((n + 90 + (180 if R.random() < .5 else 0)) % 360, 1), round(a[0] * MPP, 2)])
    for k in ('coche', 'furgon', 'moto'):  # nada aparcado dentro de un puesto
        O[k] = [q for q in O[k] if all(np.hypot(q[0] - p[0], q[1] - p[1]) > 13 for p in O['puesto'])]
    json.dump(O, open(os.path.join(DATOS, 'enseres.json'), 'w', encoding='utf8'), separators=(',', ':')); print({k: len(v) for k, v in O.items()}, 'quemados', sum(q[3] for q in O['coche'] + O['furgon']))


if __name__ == '__main__':
    sitios()
