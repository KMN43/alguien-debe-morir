"""Alturas medidas por láser (IGN, MDS normalizado de edificación, 2,5 m) para los edificios singulares. python alturas.py -> tabla; lee(x0, y0, x1, y1) da la rejilla."""
import os, re, urllib.request
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); X0, Y0 = 677832, 4612620.5
def lee(x0, y0, x1, y1):
    f = os.path.join(AQUI, 'fuentes', 'grande', f'mdsn-{x0}-{y0}.asc')
    if not os.path.exists(f):
        u = f'https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=mdsn_e025&FORMAT=ArcGrid&SUBSET=x({x0},{x1})&SUBSET=y({y0},{y1})'
        b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read()
        if b'ncols' not in b: raise SystemExit('El IGN no ha dado alturas')
        open(f, 'wb').write(b)
    t = open(f, encoding='latin-1').read(); t = t[t.index('ncols'):]; c = {}
    while m := re.match(r'\s*([A-Za-z_]+)\s+(-?[\d.eE+-]+)\s*\n', t): c[m[1].lower()] = float(m[2]); t = t[m.end():]
    n, k = int(c['ncols']), int(c['nrows']); z = np.array(t.split('--wcs')[0].split(), float)[:n * k].reshape(k, n); dx, dy = c.get('cellsize') or c['dx'], c.get('cellsize') or c['dy']; z[z < 0] = 0
    return z, c['xllcorner'] + dx / 2 - X0, c['yllcorner'] + dy * (k - .5) - Y0, dx, dy
if __name__ == '__main__':
    import json
    L = json.load(open(os.path.join(AQUI, 'datos', 'grande', 'singulares.json'), encoding='utf8')); G = [lee(676500, 4612900, 677500, 4613700), lee(677300, 4612150, 677500, 4612400)]
    d = json.load(open(os.path.join(AQUI, 'datos', 'grande', 'avenida.json'), encoding='utf8'))['edificios']
    for q in L:
        z, x, y, dx, dy = G[q['y'] < 0]; r = q['lado'] / 2 + 3; P = np.array([v for p in d[q['e']]['partes'] for v in p['r'][0]]); (a, b), (c, e) = P.min(0) - 2, P.max(0) + 2
        J, I = np.mgrid[0:z.shape[0], 0:z.shape[1]]; X, Y = x + I * dx, y - J * dy; m = (X > a) & (X < c) & (Y > b) & (Y < e); o = np.argsort(-z[m]); XX, YY, ZZ = X[m][o], Y[m][o], z[m][o]; pic = []
        for u, v, w in zip(XX, YY, ZZ):
            if w > 5 and all(np.hypot(u - s[0], v - s[1]) > 9 for s in pic): pic.append((round(float(u)), round(float(v)), round(float(w), 1)))
            if len(pic) == 5: break
        print(q['e'], q['nombres'][0][:30], '| mediana', round(float(np.median(ZZ[ZZ > 3])), 1), '| picos', pic)
