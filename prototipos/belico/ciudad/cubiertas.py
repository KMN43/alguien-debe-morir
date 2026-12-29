"""python cubiertas.py: material y color de cada cubierta, sacados de la ortofoto -> datos/cubiertas.json (en el orden de los volúmenes)."""
import json, os
import numpy as np
from ciudad import area, AQUI
from raster import orto, volumenes

PLANA, TEJA, CHAPA = 0, 1, 2
# (R-B)/R de la mediana: por encima es teja. Contrastado a ojo sobre la ortofoto
UMBRAL = .10


def igual(I, k):
    m = np.ones(I.shape, bool)
    for dx, dy in ((k, 0), (-k, 0), (0, k), (0, -k)): m &= np.roll(I, (dy, dx), (0, 1)) == I
    return m


def clasifica(d):
    L, I, _ = volumenes(d); o = orto(); lum = o.mean(-1)
    f = np.flatnonzero(((I > 0) & igual(I, 2) & (lum > 70)).ravel()); ids = I.ravel()[f]; s = np.argsort(ids, kind='stable'); f = f[s]
    ini = np.searchsorted(ids[s], np.arange(1, len(L) + 2)); C = o.reshape(-1, 3); mat, col = [None] * len(L), [None] * len(L); eds = {}
    for i, (e, p) in enumerate(L):
        eds.setdefault(e['ref'], []).append(i); q = C[f[ini[i]:ini[i + 1]]]
        if len(q) <= 30: continue
        r, g, b = np.median(q, 0); col[i] = [int(r), int(g), int(b)]
        mat[i] = TEJA if (r - b) / (r + 1) > UMBRAL else CHAPA if (r + g + b) / 3 > 200 and p['p'] <= 2 else PLANA
    medido = sum(m is not None for m in mat)
    for v in eds.values():  # lo que es muy pequeño para verse: como el resto de su edificio; el casetón de arriba, plano
        s = [i for i in v if mat[i] is not None]; g = max(s, key=lambda i: area(L[i][1]['r'][0])) if s else None; arriba = max(L[i][1]['p'] for i in v)
        for i in v:
            if mat[i] is None: mat[i] = PLANA if g is None or L[i][1]['p'] == arriba and L[g][1]['p'] < arriba else mat[g]; col[i] = col[g] if g is not None else [150, 146, 138]
    return mat, col, medido


if __name__ == '__main__':
    d = json.load(open(os.path.join(AQUI, 'datos', 'avenida.json'), encoding='utf-8')); mat, col, medido = clasifica(d)
    json.dump(dict(mat=mat, col=col, fuente='PNOA CC-BY 4.0 scne.es'), open(os.path.join(AQUI, 'datos', 'cubiertas.json'), 'w'), separators=(',', ':'))
    A = [0, 0, 0]
    for m, p in zip(mat, (p for e in d['edificios'] for p in e['partes'])): A[m] += sum(area(q) for q in p['r'])
    print(f'{medido} de {len(mat)} medidas en la foto · m²: plana {A[0]:.0f}, teja {A[1]:.0f}, chapa {A[2]:.0f}')
