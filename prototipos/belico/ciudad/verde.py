"""Las zonas verdes de la zona grande: parques, la Huerva, estanques, piscinas y pistas. Escribe datos/grande/verde.json y verde.png.
   ZONA=grande python verde.py   (después de obras.py; unos 15 s)
El relieve a 5 m no puede dibujar un cauce de 8 m: junto a la Huerva se afina a 1 m y se excava, para que el agua se vea entre sus orillas."""
import gzip, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from ciudad import utm
from raster import DATOS, GRANDE, orto

if not GRANDE: sys.exit('Solo para la zona grande: ZONA=grande')
OSM = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'mapa-barrio', 'datos.json.gz')
lee = lambda f: json.load(open(os.path.join(DATOS, f), encoding='utf8'))
d, obras = lee('avenida.json'), lee('obras.json'); s = d['suelo']; X0, Y0 = d['centro']; P = s['paso']; ox, oy, MPP, W, H = (obras[k] for k in ('x', 'y', 'mpp', 'ancho', 'alto'))
Z = np.array(s['z'], float)
for i, z in obras['suelo']: Z[i] = z
Z = Z.reshape(s['ny'], s['nx'])
MEDIO, TALUD, ALCANCE = 4., .85, 13.   # media anchura del agua, pendiente de la orilla y hasta dónde se toca el terreno
TIPOS = dict(jardin=1, ribera=2, piscina=3, estanque=4, losa=5); PISTA = 10                 # de 10 en adelante, el número de la pista
DEPORTE = dict(tennis=1, soccer=2, futsal=2, futbol=2, basketball=3, multi=4, padel=5)
# Centro Deportivo Alberto Maestro: OpenStreetMap lo da como una sola mancha; las pistas, a mano sobre la ortofoto
MAESTRO = [('tennis', [(-75, 696.4), (-58.7, 691), (-69.3, 658.5), (-86, 662.6)]), ('tennis', [(-58.7, 691), (-42.4, 685.6), (-53, 653), (-69.3, 658.5)]),
           ('padel', [(-80, 657), (-59.4, 650), (-63.4, 637.5), (-83.5, 644.5)]), ('padel', [(-83.5, 631.5), (-64.5, 626), (-68.5, 614), (-88, 620)]), ('padel', [(-83, 643), (-63.6, 637), (-67, 626.5), (-86.6, 632)]),
           ('futsal', [(-58, 648), (-39, 641.4), (-52, 603), (-71.4, 609.6)]), ('tennis', [(-89, 612), (-71, 606), (-82, 575.6), (-99.4, 581.6)]), ('basketball', [(-70.6, 603), (-55, 598), (-64.6, 571), (-79, 575.6)]), ('tennis', [(-82, 574), (-60.4, 567), (-71, 534), (-92, 542)])]


def geo(g): g = [q for q in g if q]; x, y = utm(np.array([q['lat'] for q in g]), np.array([q['lon'] for q in g])); return np.c_[x - X0, y - Y0]
def px(q): return [((x - ox) / MPP, (oy - y) / MPP) for x, y in q]
def lienzo(): im = Image.new('L', (W, H)); return im, ImageDraw.Draw(im)
def trozo(q):
    """Un polígono en su recorte: dónde va y qué píxeles son suyos."""
    c, f = np.array(px(q)).T; c0, c1, f0, f1 = (int(np.clip(v, 0, t)) for v, t in ((c.min(), W), (c.max() + 2, W), (f.min(), H), (f.max() + 2, H))); im = Image.new('L', (max(1, c1 - c0), max(1, f1 - f0))); ImageDraw.Draw(im).polygon([(a - c0, b - f0) for a, b in zip(c, f)], fill=1); m = np.asarray(im) > 0
    return ((slice(f0, f1), slice(c0, c1)), m) if c1 > c0 and f1 > f0 else ((slice(0, 1), slice(0, 1)), np.zeros((1, 1), bool))
def media(a, r):
    """Media en un cuadrado de lado 2r+1."""
    p = np.pad(a.astype(np.float32), ((r + 1, r), (r + 1, r)), 'edge').cumsum(0, dtype=np.float64).cumsum(1); n = 2 * r + 1
    return ((p[n:, n:] - p[:-n, n:] - p[n:, :-n] + p[:-n, :-n]) / n ** 2).astype(np.float32)
def cota(x, y):
    u, v = np.clip((np.asarray(x) - s['x']) / P, 0, s['nx'] - 1.001), np.clip((np.asarray(y) - s['y']) / P, 0, s['ny'] - 1.001); i, j = u.astype(int), v.astype(int); a, b = u - i, v - j
    return (Z[j, i] * (1 - a) + Z[j, i + 1] * a) * (1 - b) + (Z[j + 1, i] * (1 - a) + Z[j + 1, i + 1] * a) * b
def suaviza(v, n): return np.convolve(np.pad(v, n, 'edge'), np.ones(2 * n + 1) / (2 * n + 1), 'valid')
def caja(q):
    """El rectángulo más ajustado de un polígono: centro, eje largo y medios lados."""
    mejor = None
    for a, b in zip(q, np.roll(q, -1, 0)):
        l = np.hypot(*(b - a))
        if l < .5: continue
        u = (b - a) / l; n = np.array([-u[1], u[0]]); t, w = q @ u, q @ n; A = np.ptp(t) * np.ptp(w)
        if mejor is None or A < mejor[0] - .01:
            c = u * (t.max() + t.min()) / 2 + n * (w.max() + w.min()) / 2; mejor = (A, c, u, np.ptp(t) / 2, np.ptp(w) / 2) if np.ptp(t) >= np.ptp(w) else (A, c, n, np.ptp(w) / 2, np.ptp(t) / 2)
    return mejor[1:]


E = json.load(gzip.open(OSM, 'rt', encoding='utf8'))['elements']
fuera = lambda q: q[:, 0].max() < ox or q[:, 1].min() > oy or q[:, 0].min() > ox + W * MPP or q[:, 1].max() < oy - H * MPP
# 1. qué hay pintado hoy, y la foto a 0,5 m
calle = np.concatenate([np.asarray(Image.open(os.path.join(DATOS, f'calle-{i}.png'))) for i in (0, 1)], 1)[1:H * 2:2, 1:W * 2:2]; clase0 = np.asarray(Image.open(os.path.join(DATOS, 'obras.png')))[..., 0]
o = orto()[:H * 2, :W * 2].astype(np.float32); o = (o[::2, ::2] + o[1::2, ::2] + o[::2, 1::2] + o[1::2, 1::2]) / 4; R, G, B = o[..., 0], o[..., 1], o[..., 2]; lum = (R + G + B) / 3
duro = np.isin(calle, (3, 4, 5, 6, 7, 15, 16, 20, 21)); blando = (calle >= 8) & (calle <= 14)
im, D = lienzo(); sendas, S = lienzo(); L = []
for e in E:
    t = e.get('tags') or {}; verde = t.get('leisure') in ('park', 'garden', 'playground', 'dog_park') or t.get('landuse') in ('grass', 'forest', 'village_green', 'recreation_ground', 'flowerbed') or t.get('natural') in ('wood', 'scrub')
    partes = [e['geometry']] if e.get('geometry') else [m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')]
    for g in partes:
        if sum(q is not None for q in g) < 2: continue
        q = geo(g)
        if fuera(q): continue
        if verde and len(q) > 3: D.polygon(px(q), fill=1)
        if t.get('leisure') == 'playground' and len(q) > 3: S.polygon(px(q), fill=1)
        if t.get('highway') in ('footway', 'path', 'track', 'pedestrian', 'steps') and not t.get('tunnel') and t.get('footway') not in ('sidewalk', 'crossing'):
            if t['highway'] == 'pedestrian' and t.get('area') == 'yes': S.polygon(px(q), fill=1)
            else: S.line(px(q), fill=1, width=round(2.6 / MPP), joint='curve')
        L.append((t, q))
parque = np.asarray(im) > 0; sendas = np.asarray(sendas) > 0
# 2. el eje de la Huerva al descubierto, de aguas arriba a aguas abajo, y la cota del agua: baja siempre
T = [q for t, q in L if t.get('waterway') == 'river' and 'Huerva' in t.get('name', '') and not t.get('tunnel')]; T = [q for q in T if q[:, 0].min() > -1200 and np.hypot(*np.diff(q, axis=0).T).sum() > 50]; T.sort(key=lambda q: q[0, 0]); q = np.vstack([T[0], T[1][1:]])
l = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; k = np.linspace(0, l[-1], int(l[-1] / 3)); x, y = suaviza(np.interp(k, l, q[:, 0]), 4), suaviza(np.interp(k, l, q[:, 1]), 4)
GY, GX = np.mgrid[0:s['ny'], 0:s['nx']]; GX = s['x'] + GX * P; GY = s['y'] + GY * P
n = np.minimum.accumulate([Z[(abs(GX - a) < 8) & (abs(GY - b) < 8)].min() + .3 for a, b in zip(x, y)]); n = np.maximum(np.minimum.accumulate(suaviza(n, 12)), 190.12)
f, c = np.clip(((oy - y) / MPP).astype(int), 0, H - 1), np.clip(((x - ox) / MPP).astype(int), 0, W - 1); ebro = np.nonzero(clase0[f, c] == 7)[0]; fin = min(len(x), ebro[ebro > len(x) * .8][0] + 4); x, y, n = x[:fin], y[:fin], n[:fin]; k = k[:fin]
ancho = MEDIO + .55 * np.sin(k / 17) + .45 * np.sin(k / 7.3 + 1) + np.clip((k - k[-1] + 90) / 90, 0, 1) * 2
def cerca(px_, py_, m, donde=False):
    """Distancia al eje de cada punto, con la cota y la media anchura de allí (lo que pasa de m, fuera)."""
    D = np.full(px_.shape, 99., np.float32); N = np.zeros_like(D); A = np.zeros_like(D); S_ = np.zeros_like(D); L_ = np.zeros_like(D)
    for a in range(0, len(x) - 1):
        w = (px_ > min(x[a], x[a + 1]) - m) & (px_ < max(x[a], x[a + 1]) + m) & (py_ > min(y[a], y[a + 1]) - m) & (py_ < max(y[a], y[a + 1]) + m) if px_.ndim == 1 else None
        if w is None:
            c0, c1 = int((min(x[a], x[a + 1]) - m - ox) / MPP), int((max(x[a], x[a + 1]) + m - ox) / MPP) + 1; f0, f1 = int((oy - max(y[a], y[a + 1]) - m) / MPP), int((oy - min(y[a], y[a + 1]) + m) / MPP) + 1; w = (slice(max(0, f0), f1), slice(max(0, c0), c1))
        ux, uy = x[a + 1] - x[a], y[a + 1] - y[a]; u = np.clip(((px_[w] - x[a]) * ux + (py_[w] - y[a]) * uy) / (ux * ux + uy * uy), 0, 1); r = np.hypot(px_[w] - x[a] - ux * u, py_[w] - y[a] - uy * u); g = r < D[w]
        for M, v in (D, r), (N, n[a] + (n[a + 1] - n[a]) * u), (A, ancho[a] + (ancho[a + 1] - ancho[a]) * u), *(((S_, a + u), (L_, np.where(ux * (py_[w] - y[a]) - uy * (px_[w] - x[a]) < 0, 1, -1))) if donde else ()): z = M[w]; z[g] = v[g]; M[w] = z
    return (D, N, A, S_, L_) if donde else (D, N, A)
FY, FX = np.mgrid[0:H, 0:W]; wx, wy = (ox + (FX + .5) * MPP).astype(np.float32), (oy - (FY + .5) * MPP).astype(np.float32); dist, _, anch, est, lad = cerca(wx, wy, 38, True)
# 3. puentes que faltaban: el relieve también hunde la calzada donde cruza. Ejes de OpenStreetMap, anchos de sus aceras
PUENTES = []
for a, b, w, tipo in (((-496, 307), (-487, 287), 21, 'calle'), ((-1046, 200), (-1032, 180), 11, 'calle'), ((-942, 352), (-929, 324), 21, 'calle'), ((-161, 473), (-146, 453), 2.6, 'pasarela'), ((-341.5, 348), (-331, 369), 2.6, 'pasarela'), ((-829, 364), (-829, 351), 2.6, 'pasarela')):
    a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.hypot(*(b - a)); a, b = a - u * 2, b + u * 2
    alto = lambda q, lado: max(float(cota(*(q + u * lado * m))) for m in (0, 2, 4)); PUENTES.append(dict(id='huerva' if tipo == 'calle' else 'pasarela', ancho=w, a=[*a.round(1).tolist(), round(alto(a, -1), 2)], b=[*b.round(1).tolist(), round(alto(b, 1), 2)]))
def bajo(px_, py_, mas=0):
    r = np.zeros(px_.shape, bool)
    for p in PUENTES + [q for q in obras['puentes'] if q['id'] == 'huerva']:
        a, b = np.array(p['a'][:2]), np.array(p['b'][:2]); l = np.hypot(*(b - a)); u = (b - a) / l; t, w = (px_ - a[0]) * u[0] + (py_ - a[1]) * u[1], (px_ - a[0]) * u[1] - (py_ - a[1]) * u[0]; r |= (t > 1.5) & (t < l - 1.5) & (abs(w) < p['ancho'] / 2 + mas)
    return r
tapado = bajo(wx, wy, .5); firme = np.isin(calle, (3, 4, 5, 6, 7, 20, 21)) & ~tapado; libre = media(firme, 2) < .02
# 4. las calles que van junto al cauce: el relieve a 5 m las inclina hacia el río. Se ponen a nivel con su lado bueno y se sujetan con un muro
# por cada punto del eje y cada lado: dónde está el muro, hasta dónde se corrige la calle y a qué cota
ACERA, LEJOS, CORONA = 2.2, 34., 1.5   # acera entre calzada y muro; hasta dónde se busca calzada; ancho de la coronación, que tapa el escalón del terreno
tx, ty = np.gradient(x), np.gradient(y); m = np.hypot(tx, ty); tx, ty = tx / m, ty / m; via = media(np.isin(calle, (3, 4, 5, 6, 7, 15, 16)) & ~tapado, 1) > .5; W_ = np.arange(0, LEJOS + 20, .5); MUROS = []
en = lambda M, a, b: M[np.clip(((oy - b) / MPP).astype(int), 0, H - 1), np.clip(((a - ox) / MPP).astype(int), 0, W - 1)]
for lado in (1, -1):
    Xs, Ys = x[:, None] + ty[:, None] * lado * W_, y[:, None] - tx[:, None] * lado * W_; Zs = cota(Xs, Ys); V = en(via, Xs, Ys) & (W_ > ancho[:, None]) & (W_ < LEJOS); casa = en(np.isin(calle, (20, 21)), Xs, Ys); w, fin_, alta = (np.full(len(x), np.nan) for _ in range(3))
    for i in range(len(x)):
        if not V[i].any(): continue
        j = int(np.argmax(V[i])); k1 = j
        if casa[i, :j].any(): continue
        while k1 + 1 < len(W_) and W_[k1 + 1] < W_[j] + 14 and not casa[i, k1 + 1] and en(via, Xs[i, k1 + 1:k1 + 2], Ys[i, k1 + 1:k1 + 2])[0]: k1 += 1
        w[i] = max(ancho[i] + 2, W_[j] - ACERA); alta[i] = np.percentile(Zs[i, j:k1 + 1], 85)
    hay = ~np.isnan(w); q = np.arange(len(x)); tramos = np.split(q, np.nonzero(np.diff(hay.astype(int)) | (abs(np.diff(np.nan_to_num(w))) > 5))[0] + 1)
    for t in tramos:
        if len(t) < 3 or not hay[t[0]]: continue
        ws = np.minimum(suaviza(w[t], 2), w[t] + .8) if len(t) > 5 else w[t]; zs = suaviza(alta[t], 4) if len(t) > 9 else np.full(len(t), np.median(alta[t])); falta = np.array([z - Zs[i, int(a / .5)] for i, a, z in zip(t, ws, zs)]); usa = media((falta > .35)[None].repeat(9, 0), 4)[4] > .25 # lo que ya está a nivel se queda como está
        for r in np.split(np.arange(len(t)), np.nonzero(np.diff(usa.astype(int)))[0] + 1):
            if usa[r[0]] and len(r) > 2: MUROS.append(dict(lado=lado, i0=int(t[r[0]]), w=ws[r], z=zs[r]))
# 5. el relieve a 1 m: solo en las casillas que cambian; en lo demás, los bordes siguen rectos y casan con las de al lado
ix, iy = (GX[:-1, :-1] + P / 2).ravel(), (GY[:-1, :-1] + P / 2).ravel(); Dc = cerca(ix, iy, LEJOS + 22)[0]; celdas = np.nonzero(Dc < LEJOS + 16)[0]; m = np.arange(6.)
J, C = np.divmod(celdas, s['nx'] - 1); gx = (s['x'] + C[:, None] * P + np.tile(m, 6)).ravel(); gy = (s['y'] + J[:, None] * P + np.repeat(m, 6)).ravel(); z = cota(gx, gy); D1, N1, A1, S1, L1 = cerca(gx, gy, LEJOS + 22, True); f, c = np.clip(((oy - gy) / MPP).astype(int), 0, H - 1), np.clip(((gx - ox) / MPP).astype(int), 0, W - 1)
def muro(S, L):
    """Distancia del muro al eje y cota de la calle en cada punto; nan donde no hay."""
    w, h = np.full(S.shape, np.nan, np.float32), np.full(S.shape, np.nan, np.float32)
    for r in MUROS: t = S - r['i0']; v = (L == r['lado']) & (t >= 0) & (t <= len(r['w']) - 1); w[v] = np.interp(t[v], np.arange(len(r['w'])), r['w']); h[v] = np.interp(t[v], np.arange(len(r['w'])), r['z'])
    return w, h
MW, MZ = muro(S1, L1); con = ~np.isnan(MW); orilla = D1 - A1
vale = (D1 < ALCANCE) & (libre[f, c] | (D1 < A1)) & (clase0[f, c] != 7); nueva = np.minimum(z, N1 - .9 + np.clip(orilla + 1.2, 0, 99) * TALUD); nueva = np.where((orilla > 0) & (orilla < 6), np.maximum(nueva, N1 + np.minimum(.5, orilla * .5 - .15)), nueva); nueva = np.where(vale, nueva, z)
pie = con & (D1 < MW - .05) & (orilla > 0) & (clase0[f, c] != 7); nueva = np.where(pie, np.minimum(z, N1 + .35 + orilla * .42), nueva)      # al pie del muro, talud tendido
calzada = con & (D1 >= MW - .05) & (D1 < MW + ACERA + 16); nueva = np.where(calzada, np.maximum(z, MZ), nueva)
nueva = np.round(nueva * 100).astype(int).reshape(-1, 36); cambia = (abs(nueva - z.reshape(-1, 36) * 100) > 1).any(1); fino = [[int(j * s['nx'] + c), *q] for j, c, q, si in zip(J, C, nueva.tolist(), cambia) if si]
LV, LW = [], []
for r in MUROS:
    i = r['i0'] + np.arange(len(r['w'])); X_, Y_ = x[i] + ty[i] * r['lado'] * (r['w'] - .0), y[i] - tx[i] * r['lado'] * (r['w'] - .0); LV.append(dict(lado=r['lado'], p=[[round(float(v), 2) for v in (a, b, h, min(n[k_] + .35 + max(0, w - CORONA - ancho[k_]) * .42, float(cota(x[k_] + ty[k_] * r['lado'] * (w - 2), y[k_] - tx[k_] * r['lado'] * (w - 2)))), ty[k_] * r['lado'], -tx[k_] * r['lado'])] for a, b, h, k_, w in zip(X_, Y_, r['z'], i, r['w'])]))
# 6. clases
clase = np.zeros((H, W), np.uint8); jardin = ((blando & (calle != 14)) | (parque & ~duro)) & (clase0 == 0); claro = (media(lum, 1) > 158); gris = media(R - B, 3) < 17
jardin &= ~(claro & gris & np.isin(calle, (0, 1, 2)))  # losas de plaza: siguen siendo acera
jardin &= media(jardin, 2) > .35; clase[jardin] = 1; ribera = (dist < anch + 7) & (~firme) & (clase0 != 7) & ((clase0 == 0) | tapado); clase[ribera] = 2; rw = muro(est, lad)[0]; tras = ~np.isnan(rw) & (dist < 37); clase[tras & (dist >= rw) & (dist < rw + ACERA + 1) & ~np.isin(calle, (3, 4, 5, 6, 7, 15, 16, 20, 21))] = 6; clase[tras & (dist < rw) & (dist >= rw - CORONA) & ~tapado] = 7
camino = media((claro | sendas) & jardin, 2); camino[ribera | (clase > 5)] = 0
verdor = np.clip((media(2 * G - R - B, 5) + 4) / 34, 0, 1); copa = media((G - R > 1.5) & (lum < 105), 5); verdor = np.maximum(verdor, np.clip(copa * 1.3 - .1, 0, .8))
fuentes, pistas = [], []
for t, q in L:
    agua = t.get('leisure') == 'swimming_pool' or t.get('natural') == 'water' and not t.get('water') == 'river' or t.get('amenity') == 'fountain'
    if len(q) < 4 or not agua: continue
    v, m = trozo(q)
    if not m.any() or clase0[v][m].any(): continue
    pis = t.get('leisure') == 'swimming_pool'; A = abs(np.dot(q[:-1, 0], q[1:, 1]) - np.dot(q[:-1, 1], q[1:, 0])) / 2; fuentes.append(dict(t='piscina' if pis else 'estanque', q=q[:-1].round(2).tolist(), z=round(float(cota(q[:, 0], q[:, 1]).max()), 2), m2=round(float(A), 1)))
def pista(dep, q, v, m):
    c, u, a, b = caja(q); col = np.median(o[v][m], 0) if m.any() else np.array([120, 120, 115]); pistas.append([*c.round(2).tolist(), *u.round(4).tolist(), round(a, 2), round(b, 2), DEPORTE.get(dep, 0), *col.round().astype(int).tolist()]); clase[v][m] = PISTA + len(pistas) - 1
im, D = lienzo(); D.polygon(px([(-103, 536), (-80, 530), (-34, 655), (-20, 684), (-44, 699), (-86, 665)]), fill=1); deporte = (np.asarray(im) > 0) & ~np.isin(calle, (20, 21)); clase[deporte] = 5; camino[deporte] = 0
for t, q in L:
    if t.get('leisure') != 'pitch' or len(q) < 4 or t.get('sport') == 'skateboard': continue
    v, m = trozo(q); m = m & ~np.isin(calle[v], (20, 21))
    if (m & deporte[v]).sum() > m.sum() * .3: clase[v][m] = 5; camino[v][m] = 0
    elif m.any(): pista((t.get('sport') or '').split(';')[0], q[:-1], v, m)
for dep, q in MAESTRO: pista(dep, np.array(q, float), *trozo(q))
for f in fuentes: v, m = trozo(f['q']); clase[v][m] = TIPOS[f['t']]
# canales: clase; caminos (o, en la ribera, lo cerca que queda el agua: 0 a 7 m de la orilla, 200 en ella y 255 en el centro); y lo verde que está
cauce = np.clip(200 - (dist - anch) * 200 / 7, 0, 255); canal = np.where(clase == 2, cauce, np.round(camino * 25) * 10)
capas = np.stack([clase, canal.astype(np.uint8), (np.round(media(verdor, 2) * 12) * 20).astype(np.uint8)], 2); Image.fromarray(capas).save(os.path.join(DATOS, 'verde.png'))
todo = dict(rio=[[round(float(v), 2) for v in q] for q in zip(x, y, n, ancho)], puentes=PUENTES, fino=fino, muros=LV, fuentes=fuentes, pistas=pistas); guarda = lambda q, f: json.dump(q, open(f, 'w'), separators=(',', ':')); guarda(todo, os.path.join(DATOS, 'verde.json'))
# 7. lo mismo para la ciudad de siempre: un recorte, con el mismo origen y los mismos nodos de relieve
CHICA = os.path.join(DATOS, '..'); s2 = json.load(open(os.path.join(CHICA, 'avenida.json'), encoding='utf8'))['suelo']; di, dj = round((s2['x'] - s['x']) / P), round((s2['y'] - s['y']) / P); x1, y1, x2, y2 = s2['x'], s2['y'], s2['x'] + (s2['nx'] - 1) * P, s2['y'] + (s2['ny'] - 1) * P
if any(di <= i % s['nx'] < di + s2['nx'] and dj <= i // s['nx'] < dj + s2['ny'] for i, _ in obras['suelo']): raise SystemExit('obras.py cambia el relieve dentro de la ciudad de siempre')
esta = lambda a, b: x1 < a < x2 and y1 < b < y2; c0, f0 = round((x1 - ox) / MPP), round((oy - y2) / MPP); trozo2 = capas[f0:f0 + round((y2 - y1) / MPP), c0:c0 + round((x2 - x1) / MPP)].copy(); van = [i for i, q in enumerate(pistas) if esta(q[0], q[1])]; tabla = np.arange(256); tabla[PISTA:] = TIPOS['losa']
for i, k_ in enumerate(van): tabla[PISTA + k_] = PISTA + i
trozo2[..., 0] = tabla[trozo2[..., 0]]; Image.fromarray(trozo2).save(os.path.join(CHICA, 'verde.png'))
def corta(p):
    r = [[]]
    for q in p: r[-1].append(q) if esta(q[0], q[1]) else r.append([])
    return [q for q in r if len(q) > 1]
mio = lambda i: (i % s['nx'] - di, i // s['nx'] - dj); guarda(dict(mapa=dict(x=x1, y=y2, mpp=MPP, ancho=trozo2.shape[1], alto=trozo2.shape[0]), rio=max(corta(todo['rio']), key=len), puentes=[p for p in PUENTES if esta(*p['a'][:2]) and esta(*p['b'][:2])], fino=[[b * s2['nx'] + a, *q[1:]] for q in fino for a, b in [mio(q[0])] if 0 <= a < s2['nx'] - 1 and 0 <= b < s2['ny'] - 1],
    muros=[dict(lado=m_['lado'], p=p) for m_ in LV for p in corta(m_['p'])], fuentes=[f for f in fuentes if all(esta(*q) for q in f['q'])], pistas=[pistas[i] for i in van]), os.path.join(CHICA, 'verde.json'))
ha = lambda m: round(float(m.sum() * MPP * MPP / 1e4), 1); print(f'jardín {ha(clase == 1)} ha, caminos {ha((camino > .5))}, ribera {ha(clase == 2)}; río {k[-1]:.0f} m, de {n[0]:.1f} a {n[-1]:.1f}; {len(fino)} casillas finas; {len(MUROS)} muros, {sum(len(r["w"]) for r in MUROS) * 3} m; {len(fuentes)} láminas, {len(pistas)} pistas; puentes', [(p['id'], p['a'][2], p['b'][2]) for p in PUENTES])
vis = Image.fromarray(np.where((clase == 1)[..., None], np.stack([canal, verdor * 255, canal * 0], 2), np.stack([clase * 20., (clase == 2) * 120, canal * (clase == 2)], 2)).clip(0, 255).astype(np.uint8)); vis.crop((1500, 500, 2650, 1900)).save(sys.argv[1]) if len(sys.argv) > 1 else None
