"""python calle.py: pinta la calle a 0,25 m por píxel -> datos/calle-0.png, calle-1.png (índices de paleta) y datos/calle.json (paleta y objetos).
Real: calzadas, pasos, bici y zonas verdes de OpenStreetMap; verde, tierra y árboles de la ortofoto. Inventado con regla: farolas, contenedores y bancos."""
import gzip, json, os
import numpy as np
from PIL import Image, ImageDraw
from ciudad import AQUI, area, utm
from raster import ALTO, ANCHO, MPP, Rejilla, orto, volumenes

OSM = os.path.join(AQUI, '..', '..', '..', 'mapa-barrio', 'datos.json.gz')
PALETA = ['#a39d92', '#99938a', '#8d877e', '#55555a', '#4e4e53', '#5e5d60', '#d9d6cc', '#c2bdb1', '#6f7f47', '#647340', '#7c8a50', '#a08c6c', '#94805f', '#ac9979',
          '#5d4a38', '#9a5648', '#8f4e42', '#5c8a72', '#8a5648', '#5b8796', '#8a8680', '#827e78']
ACERA, ASF, BLANCO, BORD, VERDE, TIERRA, ALC, BICI, PISTA, PISTA2, AGUA, PATIO = 0, 3, 6, 7, 8, 11, 14, 15, 17, 18, 19, 20
CARRIL, APARCA = 3.1, 2.1
CLASES = {'primary': 3, 'secondary': 2, 'tertiary': 1, 'residential': 1, 'living_street': 1, 'secondary_link': 1, 'primary_link': 1, 'trunk': 2, 'trunk_link': 1, 'service': 1}


def caja(a, r):
    """Media en un cuadrado de lado 2r+1."""
    p = np.pad(a.astype(np.float32), ((r + 1, r), (r + 1, r)), 'edge').cumsum(0, dtype=np.float64).cumsum(1); n = 2 * r + 1
    return ((p[n:, n:] - p[:-n, n:] - p[n:, :-n] + p[:-n, :-n]) / n ** 2).astype(np.float32)


def vias(rj):
    for e in json.load(gzip.open(OSM, 'rt', encoding='utf8'))['elements']:
        t, g = e.get('tags') or {}, [q for q in e.get('geometry') or [] if q]
        if not t or len(g) < 2: continue
        x, y = utm(np.array([q['lat'] for q in g]), np.array([q['lon'] for q in g])); c, f = rj.px(x - rj.c[0], y - rj.c[1])
        if c.max() > -80 and f.max() > -80 and c.min() < ANCHO + 80 and f.min() < ALTO + 80: yield t, np.stack([c, f], 1)


def tramo(a, b, m, forma):
    """Ventana en torno a un segmento: (recorte, metros a lo largo, metros a un lado)."""
    k = m / MPP; c0, c1 = max(0, int(min(a[0], b[0]) - k)), min(ANCHO, int(max(a[0], b[0]) + k) + 1); f0, f1 = max(0, int(min(a[1], b[1]) - k)), min(ALTO, int(max(a[1], b[1]) + k) + 1)
    l = np.hypot(*(b - a))
    if c0 >= c1 or f0 >= f1 or l < 1e-6: return None
    F, C = np.mgrid[f0:f1, c0:c1]; u, v = C + .5 - a[0], F + .5 - a[1]; tx, ty = (b - a) / l
    return (slice(f0, f1), slice(c0, c1)), (u * tx + v * ty) * MPP, (u * ty - v * tx) * MPP, l * MPP


def pinta(d):
    L, I, rj = volumenes(d); rj.c = d['centro']; casa = I > 0; o = orto().astype(np.int16); rng = np.random.default_rng(49)
    R, G, B = o[..., 0], o[..., 1], o[..., 2]; lum = (R + G + B) / 3; verdor = 2 * G - R - B
    V = list(vias(rj)); forma = (ALTO, ANCHO)
    # distancia a la fachada más cercana, a saltos de 1 m: limita el ancho de las calles
    lejos = np.full(forma, 12., np.float32)
    for r in range(11, 0, -1): lejos[caja(casa, int(r / MPP)) > 0] = r
    calz = np.zeros(forma, bool); marcas = np.zeros(forma, bool); bici = np.zeros(forma, bool); ejes = []
    for t, q in V:
        h = t.get('highway')
        if h not in CLASES or t.get('area') == 'yes' or t.get('tunnel'): continue
        n = int((t.get('lanes') or str(CLASES[h])).split(';')[0]); aparca = 2 if h in ('residential', 'tertiary') else 1 if h == 'secondary' and t.get('oneway') == 'yes' else 0
        if any(t.get(k) == 'no' for k in ('parking:both', 'parking:lane:both')): aparca = 0
        mitad = max(3.0 if h == 'service' else 3.6, n * CARRIL + aparca * APARCA) / 2; s = 0
        for a, b in zip(q, q[1:]):
            w = tramo(a, b, mitad + 2, forma)
            if not w: continue
            z, u, v, l = w; m = (a + b) / 2; c, f = int(np.clip(m[0], 0, ANCHO - 1)), int(np.clip(m[1], 0, ALTO - 1)); k = min(mitad, max(1.6, lejos[f, c] - 1.7)) if lejos[f, c] < 12 else mitad
            calz[z] |= np.hypot(np.maximum(0, np.maximum(-u, u - l)), v) < k
            if n > 1 and h != 'service':
                for j in range(1, n):
                    e = (j - n / 2) * CARRIL; doble = t.get('oneway') != 'yes' and j == n // 2
                    marcas[z] |= (abs(v - e) < .14) & (u >= 0) & (u < l) & (doble | ((u + s) % 5 < 2))
            ejes.append((a, b, k, h, s, l)); s += l
    calz &= ~casa
    mapa = np.zeros(forma, np.uint8); ruido = rng.random(forma, np.float32); mancha = caja(rng.random(forma, np.float32), 6)
    im = Image.new('L', (ANCHO, ALTO)); D = ImageDraw.Draw(im)
    for t, q in V:
        if t.get('landuse') == 'grass' or t.get('leisure') in ('park', 'garden'): D.polygon([tuple(p) for p in q], fill=1)
    parque = np.array(im) > 0; im = Image.new('L', (ANCHO, ALTO)); D = ImageDraw.Draw(im)
    for t, q in V:
        if t.get('leisure') == 'pitch': D.polygon([tuple(p) for p in q], fill=2 if 'green' in t.get('surface', '') or int(np.median(q[:, 0])) % 2 else 3)
        elif t.get('leisure') == 'swimming_pool' or t.get('natural') == 'water' or t.get('amenity') == 'fountain': D.polygon([tuple(p) for p in q], fill=4)
    fijo = np.array(im); cerca = caja(calz, 20) > 0
    v, li = caja(verdor, 4), caja(lum, 4); cal = caja(R - B, 4)
    copa = (caja(G - R, 3) > 1.8) & (caja(lum, 3) < 115) & ~casa  # en sombra manda el azul: lo que separa copa de asfalto es verde menos rojo
    verde = (v > 14) & (parque | ~cerca); tierra = ~verde & (cal > 26) & (li > 95) & (parque | (caja(calz, 36) == 0)); jard = parque & (caja(copa, 6) > .6); tierra |= ~verde & ~cerca & (caja(copa, 10) > .45)
    tono = lambda base, n=3: base + np.where(ruido < .12, 1, 0) + (np.where((ruido > .9) & (mancha > .5), 2, 0) if n > 2 else 0)
    losa = np.add.outer(np.arange(ALTO) % 8 == 0, np.arange(ANCHO) % 8 == 0) > 0  # juntas de acera cada 2 m
    mapa[:] = np.where(losa, 1, 0) + np.where(~losa & (ruido > .97), 2, 0)
    pon = lambda m, x: np.copyto(mapa, x.astype(np.uint8), where=m)
    pon(tierra, tono(TIERRA)); pon(verde | jard, tono(VERDE))
    for t, q in V:
        if t.get('highway') == 'cycleway':
            for a, b in zip(q, q[1:]):
                w = tramo(a, b, 2, forma)
                if w: z, u, x, l = w; bici[z] |= np.hypot(np.maximum(0, np.maximum(-u, u - l)), x) < 1
    pon(bici, tono(BICI, 2)); borde = calz & (caja(calz, 1) < .99); pon(calz, tono(ASF)); pon(calz & marcas & ~borde, np.full(forma, BLANCO)); pon(borde & ~bici, np.full(forma, BORD))
    pasos = np.zeros(forma, bool); npasos = 0
    for t, q in V:
        if t.get('footway') == 'crossing' or t.get('crossing') and t.get('highway') in ('footway', 'cycleway', 'path'):
            s = 0; npasos += 1
            for a, b in zip(q, q[1:]):
                w = tramo(a, b, 3, forma)
                if not w: continue
                z, u, x, l = w; m = (u >= -.2) & (u <= l + .2) & (abs(x) < 1.9) & calz[z]; pasos[z] |= m; mapa[z][m] = np.where((u[m] + s) % 1 < .5, BLANCO, ASF); s += l
    for k, c in ((2, PISTA), (3, PISTA2), (4, AGUA)): pon(fijo == k, np.full(forma, c))
    # patios de manzana y superficies abiertas de una parcela: hormigón
    ab = Image.new('L', (ANCHO, ALTO)); D = ImageDraw.Draw(ab)
    for r in d['abiertas']: D.polygon(rj.puntos(r[0]), fill=1)
    pon((np.array(ab) > 0) & (fijo == 0) & ~verde, tono(PATIO, 2)); pon(casa, np.full(forma, PATIO))
    # árboles: manchas verdes y oscuras de la foto (copas), las más llenas primero
    de = {r: caja(copa, r) for r in (6, 9, 13, 17)}; p = de[9][::4, ::4]; fs, cs = np.nonzero(p > .55); orden = np.argsort(-(p[fs, cs] + de[17][::4, ::4][fs, cs]) + rng.random(len(fs)) * .02)
    libre = np.ones(forma, bool); arb = []
    for i in orden:
        f, c = fs[i] * 4, cs[i] * 4
        if not libre[f, c]: continue
        r = 4.2 if de[17][f, c] > .8 else 3.2 if de[13][f, c] > .7 else 2.3; k = int(r * 1.55 / MPP); libre[max(0, f - k):f + k, max(0, c - k):c + k] = False; arb.append((c, f, r))
    fuera = []
    for c, f, r in arb:  # el tronco no va en mitad de la calzada: a la acera más cercana
        w = 24; z = (slice(max(0, f - w), f + w), slice(max(0, c - w), c + w)); ok = ~(calz[z] | casa[z])
        if not ok.any(): continue
        F, C = np.nonzero(ok); j = np.argmin((F + z[0].start - f) ** 2 + (C + z[1].start - c) ** 2); f, c = F[j] + z[0].start, C[j] + z[1].start; fuera.append((c, f, r))
        if mapa[f, c] < 3: mapa[max(0, f - 2):f + 2, max(0, c - 2):c + 2] = np.where(calz[max(0, f - 2):f + 2, max(0, c - 2):c + 2], mapa[max(0, f - 2):f + 2, max(0, c - 2):c + 2], ALC)
    arb = fuera; ocup = np.zeros(forma, bool); obj = dict(farola=[], contenedor=[], banco=[])
    for c, f, _ in arb: ocup[max(0, f - 5):f + 5, max(0, c - 5):c + 5] = True
    ocup |= caja(pasos, 8) > 0
    def coloca(k, a, b, u, lado, m, radio):
        t = (b - a) / np.hypot(*(b - a)); n = np.array([t[1], -t[0]]) * lado; q = a + (t * u + n * m) / MPP; c, f = int(q[0]), int(q[1])
        if not (8 < c < ANCHO - 8 and 8 < f < ALTO - 8) or calz[f, c] or casa[f, c] or ocup[f, c]: return
        ocup[f - radio:f + radio, c - radio:c + radio] = True; obj[k].append([round(float(v), 2) for v in (*rj.xy(q[0] - .5, q[1] - .5), np.degrees(np.arctan2(-n[1], n[0])))])
    for k, paso, desf, m, radio in (('farola', 24, 5, .7, 24), ('contenedor', 95, 40, -1.0, 12), ('banco', 38, 17, 1.6, 8)):
        for a, b, mitad, h, s, l in ejes:
            if h in ('service', 'trunk', 'trunk_link') or k == 'banco' and h != 'secondary': continue
            for u in np.arange((desf - s) % paso, l, paso):
                n = int(round((u + s) / paso)); coloca(k, a, b, u, 1 if n % 2 else -1, mitad + (m if m > 0 else .9), radio)
    obj['arbol'] = [[*(round(float(v), 2) for v in rj.xy(c, f)), r] for c, f, r in arb]
    return mapa, obj, dict(calzada=float(calz.sum() * MPP ** 2), pasos=npasos, **{k: len(v) for k, v in obj.items()}), dict(calz=calz, casa=casa, o=o)


if __name__ == '__main__':
    d = json.load(open(os.path.join(AQUI, 'datos', 'avenida.json'), encoding='utf-8')); mapa, obj, n, _ = pinta(d); w = ANCHO // 2
    for i in (0, 1): Image.fromarray(mapa[:, i * w:(i + 1) * w]).save(os.path.join(AQUI, 'datos', f'calle-{i}.png'))
    rj = Rejilla(d['centro']); json.dump(dict(paleta=PALETA, x=-rj.dx, y=rj.dy, mpp=MPP, ancho=ANCHO, alto=ALTO, objetos=obj, fuente='© OpenStreetMap contributors'), open(os.path.join(AQUI, 'datos', 'calle.json'), 'w', encoding='utf-8'), separators=(',', ':')); print(n)
