"""Lo que no son edificios ni calles en la zona grande: ríos, puentes, vías y campos. Escribe datos/grande/obras.json y obras.png.
   ZONA=grande python obras.py   (después de calle.py; unos 20 s)
El MDT trae los puentes como diques de tierra y el agua como suelo: aquí se quita el dique, se hunde el cauce y se dice a qué cota va el agua."""
import gzip, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from ciudad import utm
from raster import DATOS, GRANDE, orto

if not GRANDE: sys.exit('Solo para la zona grande: ZONA=grande')
OSM = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'mapa-barrio', 'datos.json.gz')
d = json.load(open(os.path.join(DATOS, 'avenida.json'), encoding='utf8')); s = d['suelo']; X0, Y0 = d['centro']
CAJA = (d['caja'][0] - X0, d['caja'][1] - Y0, d['caja'][2] - X0, d['caja'][3] - Y0)
Z = np.array(s['z'], float).reshape(s['ny'], s['nx']); Z1 = Z.copy(); P = s['paso']
GY, GX = np.mgrid[0:s['ny'], 0:s['nx']]; GX = s['x'] + GX * P; GY = s['y'] + GY * P
MPP = .5; ox, oy = 676550 - X0, 4613661 - Y0; W, H = 4660, 3044 # el doble de grueso que la calle
px = lambda q: [((x - ox) / MPP, (oy - y) / MPP) for x, y in q]
NIVEL, AZUD = (190.12, 187.25), ((549, 614), (619, 820)) # aguas arriba y abajo del azud
# Tableros: extremos (x, y, cota) y ancho. Los ejes son de OpenStreetMap; la cota, del MDT
PUENTES = [
    dict(id='union', a=(105, 661.5, 204), b=(253, 973.5, 204), ancho=13.2, vanos=(93, 145, 93)), dict(id='union', a=(90, 668.5, 204), b=(238, 980.5, 204), ancho=13.2, vanos=(93, 145, 93)),
    dict(id='z30', a=(787, 475.5, 203), b=(847, 823.5, 203), ancho=28), dict(id='tren', a=(892.5, 456, 201.5), b=(945.5, 761, 194.4), ancho=11),
    dict(id='huerva', a=(-93.5, 759.5, 197), b=(-21, 735, 197), ancho=25), dict(id='azud', a=(549, 614, 197.5), b=(619, 820, 197.5), ancho=6)]


def recorta(q, m=40):
    """Sutherland-Hodgman contra la caja, con el margen que ya pinta de azul la calle."""
    for eje, lim, sg in ((0, CAJA[0] - m, 1), (0, CAJA[2] + m, -1), (1, CAJA[1] - m, 1), (1, CAJA[3] + m, -1)):
        r = []
        for a, b in zip(q, q[1:] + q[:1]):
            da, db = (a[eje] - lim) * sg, (b[eje] - lim) * sg
            if da >= 0: r.append(a)
            if da * db < 0: k = da / (da - db); r.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
        q = r
        if not q: return q
    return q


def parte(q, lado):
    """La mitad del anillo a un lado de la recta del azud."""
    (ax, ay), (bx, by) = AZUD; f = lambda p: ((bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax)) * lado; r = []
    for a, b in zip(q, q[1:] + q[:1]):
        da, db = f(a), f(b)
        if da >= 0: r.append(a)
        if da * db < 0: k = da / (da - db); r.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
    return r


def geo(g): x, y = utm(np.array([q['lat'] for q in g]), np.array([q['lon'] for q in g])); return list(zip((x - X0).tolist(), (y - Y0).tolist()))


def anillos(E):
    for e in E:
        if e['type'] != 'relation' or (e.get('tags') or {}).get('water') != 'river': continue
        T = [geo(m['geometry']) for m in e['members'] if m['role'] == 'outer' and m.get('geometry')]
        while T:
            r = T.pop(); sigue = True
            while r[0] != r[-1] and sigue:
                sigue = False
                for i, t in enumerate(T):
                    if t[-1] == r[-1]: t = t[::-1]
                    if t[0] == r[-1]: r = r + t[1:]; T.pop(i); sigue = True; break
            if len(r) > 3 and r[0] == r[-1]: yield r[:-1]


def dentro(q, encoge=0):
    """Nodos del relieve dentro de un anillo, separados de su orilla."""
    im = Image.new('L', (W, H)); D = ImageDraw.Draw(im); D.polygon(px(q), fill=1)
    if encoge: D.line(px(q + q[:1]), fill=0, width=int(2 * encoge / MPP))
    a = np.asarray(im); c = np.clip(((GX - ox) / MPP).astype(int), 0, W - 1); f = np.clip(((oy - GY) / MPP).astype(int), 0, H - 1)
    return (a[f, c] > 0) & (GX > CAJA[0] - 40)


def tablero(p, mas=0, quita=0):
    a, b = np.array(p['a'][:2]), np.array(p['b'][:2]); l = np.hypot(*(b - a)); u = (b - a) / l; t = (GX - a[0]) * u[0] + (GY - a[1]) * u[1]; w = (GX - a[0]) * u[1] - (GY - a[1]) * u[0]
    return (t > quita) & (t < l - quita) & (abs(w) < p['ancho'] / 2 + mas)


E = json.load(gzip.open(OSM, 'rt', encoding='utf8'))['elements']
# 1. fuera los diques: cada hueco se rellena con lo que hay a los lados, sin subir nunca el suelo
hueco = np.zeros(Z.shape, bool)
for p in PUENTES:
    if p['id'] != 'azud': hueco |= tablero(p, 9, 10)
R = Z.copy(); R[hueco] = np.median(Z[~hueco & (abs(GY - 750) < 150)])
for _ in range(1500): m = (np.roll(R, 1, 0) + np.roll(R, -1, 0) + np.roll(R, 1, 1) + np.roll(R, -1, 1)) / 4; R[hueco] = m[hueco]
Z1[hueco] = np.minimum(Z, R)[hueco]
# 2. el agua y su lecho
agua, cauce = [], np.zeros((H, W), bool); o = orto()[:H * 2, :W * 2].astype(np.int16); o = (o[::2, ::2] + o[1::2, ::2] + o[::2, 1::2] + o[1::2, 1::2]) // 4
for r in anillos(E):
    r = recorta(r)
    if len(r) < 3: continue
    for lado, n in (1, NIVEL[0]), (-1, NIVEL[1]):
        q = parte(r, lado)
        if len(q) < 3: continue
        im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon(px(q), fill=1); cauce |= np.asarray(im) > 0; I = dentro(q)
        Z1[I] = np.minimum(Z1[I], n - .15); Z1[dentro(q, 3)] = n - 1.8; agua.append(dict(rio='ebro', n=n, q=[[round(x, 1), round(y, 1)] for x, y in q]))
# la Huerva solo viene como línea: una cinta que baja con el fondo del cauce y que el terreno recorta
for e in E:
    t = e.get('tags') or {}
    if t.get('waterway') != 'river' or 'Huerva' not in t.get('name', '') or t.get('tunnel'): continue
    q = np.array(geo(e['geometry'])); l = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; k = np.linspace(0, l[-1], int(l[-1] / 6) + 2); x, y = np.interp(k, l, q[:, 0]), np.interp(k, l, q[:, 1])
    I = (x > CAJA[0]) & (x < CAJA[2]) & (y > CAJA[1]) & (y < CAJA[3]); x, y = x[I], y[I]; z = []
    for a, b in zip(x, y): m = (abs(GX - a) < 9) & (abs(GY - b) < 9); z.append(max(NIVEL[0], float(Z1[m].min()) + .35))
    z = np.minimum.accumulate(z); agua.append(dict(rio='huerva', eje=[[round(float(a), 1), round(float(b), 1), round(float(c), 2)] for a, b, c in zip(x, y, z)]))
# playas de grava: lo claro de la ortofoto dentro del cauce, aguas abajo del azud
clase = np.zeros((H, W), np.uint8); tono = np.zeros((H, W), np.uint8); giro = np.zeros((H, W), np.uint8)
FY, FX = np.mgrid[0:H, 0:W]; wx, wy = ox + FX * MPP, oy - FY * MPP
playa = cauce & (o.sum(2) > 390) & (o[..., 0] > o[..., 2] + 8) & (wx > 610); im = Image.fromarray(playa.astype(np.uint8) * 255)
from PIL import ImageFilter
playa = (np.asarray(im.filter(ImageFilter.BoxBlur(5))) > 128) & cauce
for p in PUENTES: # un tablero claro no es grava
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).line(px([p['a'][:2], p['b'][:2]]), fill=1, width=int((p['ancho'] + 14) / MPP)); playa &= np.asarray(im) == 0
c = np.clip(((GX - ox) / MPP).astype(int), 0, W - 1); f = np.clip(((oy - GY) / MPP).astype(int), 0, H - 1); Z1[playa[f, c]] = NIVEL[1] + .45
# 3. clases: 1 tierra, 2 segado, 3 verde, 4 balasto, 5 linde, 6 grava, 7 lecho del río
im = Image.new('L', (W, H)); D = ImageDraw.Draw(im); quita = Image.new('L', (W, H)); K = ImageDraw.Draw(quita); vias = []
for e in E:
    t, g = e.get('tags') or {}, [q for q in e.get('geometry') or [] if q]
    if len(g) < 2: continue
    if t.get('landuse') == 'farmland' and len(g) > 2: D.polygon(px(geo(g)), fill=1)
    if t.get('highway') and not t.get('tunnel'): K.line(px(geo(g)), fill=1, width=int(({'track': 4, 'path': 2, 'footway': 2}.get(t['highway'], 8)) / MPP))
    if t.get('building') or t.get('landuse') in ('farmyard', 'industrial'): K.polygon(px(geo(g)), fill=1)
    if t.get('railway') == 'rail' and not t.get('tunnel'): vias.append(geo(g))
for v in vias: K.line(px(v), fill=1, width=int(11 / MPP))
campo = (np.asarray(im) > 0) & (np.asarray(quita) == 0) & ~cauce
B = 8; h, w = H // B, W // B; suma = lambda a: a[:h * B, :w * B].reshape(h, B, w, B).mean((1, 3)) # casillas de 4 m
r, g, b = (suma(o[..., i]) for i in range(3)); hay = suma(campo) > .5; verde = (r < 105) & (g > r - 4)
V = np.asarray(Image.fromarray((verde * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 0
L = np.zeros((h, w), int); n = 0; parcelas = []
for j0, i0 in zip(*np.nonzero(hay)):
    if L[j0, i0]: continue
    n += 1; pila = [(j0, i0)]; L[j0, i0] = n; C = []
    while pila:
        j, i = pila.pop(); C.append((j, i))
        for a, c2 in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
            if 0 <= a < h and 0 <= c2 < w and hay[a, c2] and not L[a, c2] and V[a, c2] == V[j0, i0]: L[a, c2] = n; pila.append((a, c2))
    parcelas.append(C)
grande = lambda M: np.kron(M, np.ones((B, B), M.dtype))
TI, GI, CI = (np.zeros((h, w), np.uint8) for _ in range(3)); lista = []
for k, C in enumerate(parcelas, 1):
    C = np.array(C); j, i = C.T
    if len(C) < 25: CI[j, i] = 1; continue # jirones: tierra
    ang = .5 * np.arctan2(2 * np.mean((i - i.mean()) * -(j - j.mean())), np.var(i) - np.var(j)) % np.pi; CI[j, i] = 3 if V[j[0], i[0]] else 2; TI[j, i] = k * 67 % 256; GI[j, i] = round(ang / np.pi * 255); lista.append((int(CI[j[0], i[0]]), len(C) * 16))
def llena(M): a = np.zeros((H, W), np.uint8); q = grande(M); a[:q.shape[0], :q.shape[1]] = q; return a
clase[campo] = llena(CI)[campo]; tono[campo] = llena(TI)[campo]; giro[campo] = llena(GI)[campo]
LL = np.zeros((H, W), int); q = grande(L); LL[:q.shape[0], :q.shape[1]] = q; LL[~campo] = 0
borde = campo & ((LL != np.roll(LL, 2, 0)) | (LL != np.roll(LL, -2, 0)) | (LL != np.roll(LL, 2, 1)) | (LL != np.roll(LL, -2, 1))); clase[borde] = 5
im = Image.new('L', (W, H)); D = ImageDraw.Draw(im)
for v in vias: D.line(px(v), fill=1, width=int(4.4 / MPP), joint='curve')
clase[np.asarray(im) > 0] = 4
im = Image.new('L', (W, H)); D = ImageDraw.Draw(im)
for p in PUENTES:
    if p['id'] != 'azud': # sin los arranques, que siguen siendo calle
        a, b = np.array(p['a'][:2]), np.array(p['b'][:2]); u = (b - a) / np.hypot(*(b - a)) * 13; D.line(px([a + u, b - u]), fill=1, width=int((p['ancho'] + 1) / MPP))
clase[(np.asarray(im) > 0)] = 1; clase[cauce] = 7; clase[playa] = 6
# 4. ejes de vía cada 5 m, con su cota: la del tablero sobre el río y la mayor del entorno en tierra, alisada
def cota(x, y): return float(Z[np.clip(round((y - s['y']) / P), 0, s['ny'] - 1), np.clip(round((x - s['x']) / P), 0, s['nx'] - 1)])
tren = next(p for p in PUENTES if p['id'] == 'tren'); V3 = []
def une(L): # OpenStreetMap parte cada vía en el puente: se unen por los extremos para alisarlas enteras
    for i in range(len(L)):
        for j in range(i + 1, len(L)):
            for a in (L[i], L[i][::-1]):
                for b in (L[j], L[j][::-1]):
                    if np.hypot(a[-1][0] - b[0][0], a[-1][1] - b[0][1]) < 1: return une([a + b[1:]] + [v for k, v in enumerate(L) if k not in (i, j)])
    return L
vias = une(vias)
for v in vias:
    q = np.array(v); l = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; t = np.linspace(0, l[-1], max(2, int(l[-1] / 5))); x, y = np.interp(t, l, q[:, 0]), np.interp(t, l, q[:, 1]); z = np.array([cota(a, b) for a, b in zip(x, y)])
    k = (y - tren['a'][1]) / (tren['b'][1] - tren['a'][1]); sobre = (k > 0) & (k < 1) & (abs(x - tren['a'][0] - k * (tren['b'][0] - tren['a'][0])) < 8); z[sobre] = tren['a'][2] + k[sobre] * (tren['b'][2] - tren['a'][2])
    if len(z) > 25: z = np.convolve(np.pad(z, 12, 'edge'), np.ones(25) / 25, 'valid')
    z[sobre] = tren['a'][2] + k[sobre] * (tren['b'][2] - tren['a'][2]); extremo = lambda i: min(np.hypot(x[i] - p[0], y[i] - p[1]) for p in (tren['a'], tren['b'])) < 6 # los tramos empalman a la cota del tablero
    for i in (0, -1):
        if extremo(i): z[i] = tren['a' if abs(y[i] - tren['a'][1]) < 9 else 'b'][2]; sobre[i] = True
    for orden in (range(1, len(z)), range(len(z) - 2, -1, -1)): # y ninguna rampa pasa del 4 %
        for i in orden:
            v0 = z[i - 1] if orden.step > 0 else z[i + 1]
            if not sobre[i]: z[i] = np.clip(z[i], v0 - .2, v0 + .2)
    I = (x > CAJA[0]) & (x < CAJA[2]) & (y > CAJA[1]) & (y < CAJA[3])
    if I.sum() > 1: V3.append([[round(float(a), 1), round(float(b), 1), round(float(c), 2), int(m)] for a, b, c, m in zip(x[I], y[I], z[I], sobre[I])])
cambia = np.nonzero(abs(Z1 - Z).ravel() > .01)[0]
json.dump(dict(x=ox, y=oy, mpp=MPP, ancho=W, alto=H, suelo=[[int(i), round(float(Z1.ravel()[i]), 2)] for i in cambia], agua=agua, puentes=PUENTES, vias=V3, azud=AZUD), open(os.path.join(DATOS, 'obras.json'), 'w'), separators=(',', ':'))
Image.fromarray(np.stack([clase, tono, giro], 2)).save(os.path.join(DATOS, 'obras.png'))
print(f'{len(cambia)} nodos de suelo corregidos, {len(agua)} láminas de agua, {len(V3)} tramos de vía, {len(lista)} parcelas ({sum(a for c, a in lista if c == 3) / 1e4:.1f} ha verdes, {sum(a for c, a in lista if c == 2) / 1e4:.1f} segadas), grava {playa.sum() * MPP * MPP:.0f} m²')
