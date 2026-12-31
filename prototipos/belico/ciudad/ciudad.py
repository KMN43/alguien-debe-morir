"""Volúmenes de una zona real: Catastro (planta, plantas, año, uso) + relieve del IGN.
python ciudad.py   lee fuentes/ (lo baja si falta), escribe datos/avenida.json y lo comprueba.
Coordenadas en metros desde el centro: x al este, y al norte. Alturas sobre el nivel del mar."""
import gzip, json, os, re, subprocess, sys
from math import cos, radians, sin, sqrt, tan
import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
ZONA = 'avenida'
CAJA = (677180, 4612298, 678484, 4612943)  # EPSG:25830: oeste, sur, este, norte
MDT = os.path.join(AQUI, '..', 'terreno', 'fuentes', 'mdt-las-fuentes.asc')
PASO = 5
# El Catastro da plantas, no metros: esto es una estimación.
BAJO, PLANTA = 4.0, 3.0
WFS = ('https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&version=2.0.0&request=GetFeature'
       '&typenames=bu:{}&srsname=EPSG::25830&bbox={},{},{},{}')


def alto(plantas): return BAJO + PLANTA * (plantas - 1)


def utm(lat, lon, lon0=-3):
    a, f, k = 6378137, 1 / 298.257222101, .9996
    e = f * (2 - f); p = np.radians(lat); l = np.radians(lon - lon0)
    n = a / np.sqrt(1 - e * np.sin(p) ** 2); t = np.tan(p) ** 2; ep = e / (1 - e); c = ep * np.cos(p) ** 2; A = l * np.cos(p)
    M = a * ((1 - e / 4 - 3 * e * e / 64 - 5 * e ** 3 / 256) * p - (3 * e / 8 + 3 * e * e / 32 + 45 * e ** 3 / 1024) * np.sin(2 * p)
             + (15 * e * e / 256 + 45 * e ** 3 / 1024) * np.sin(4 * p) - (35 * e ** 3 / 3072) * np.sin(6 * p))
    x = 500000 + k * n * (A + (1 - t + c) * A ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep) * A ** 5 / 120)
    y = k * (M + n * np.tan(p) * (A * A / 2 + (5 - t + 9 * c + 4 * c * c) * A ** 4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * ep) * A ** 6 / 720))
    return x, y


def lee(tipo):
    f = os.path.join(AQUI, 'fuentes', f'{ZONA}-{tipo}.gml.gz')
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        d = subprocess.run(['curl', '-sSf', '-m', '300', WFS.format(tipo, *CAJA)], capture_output=True, check=True).stdout
        if b'</gml:FeatureCollection>' not in d[-200:]: sys.exit(f'Descarga incompleta: {tipo}')
        with gzip.open(f, 'wb') as g: g.write(d)
    return gzip.open(f, 'rt', encoding='utf-8').read()


def campo(s, t):
    m = re.search(r'<[\w-]+:' + t + r'\b[^>]*>([^<]*)<', s)
    return m[1] if m else ''


def area(q):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])) / 2


def anillos(s, x0, y0):
    """[exterior, patio, ...] sin punto final repetido; exterior antihorario y patios al revés."""
    r = []
    for tipo, lista in re.findall(r'<gml:(exterior|interior)>.*?<gml:posList[^>]*>([^<]+)<', s, re.S):
        v = [float(n) for n in lista.split()]
        q = [(round(a - x0, 2), round(b - y0, 2)) for a, b in zip(v[::2], v[1::2])]
        q = [p for i, p in enumerate(q) if p != q[i - 1]]
        if len(q) < 3: continue
        if (area(q) > 0) != (tipo == 'exterior'): q.reverse()
        r.append(q)
    return r


def dentro(r, huella):
    """Fracción de un recinto (con patios) que cae en la huella del edificio."""
    x, y = min(a for a, _ in r[0]) - 1, min(b for _, b in r[0]) - 1; z = 2 if area(r[0]) > 200 else 5
    t = (int((max(a for a, _ in r[0]) - x + 1) * z) + 1, int((max(b for _, b in r[0]) - y + 1) * z) + 1)
    def mascara(an):
        m = np.zeros(t[::-1], bool)
        for q in an:
            i = Image.new('1', t); ImageDraw.Draw(i).polygon([((a - x) * z, (b - y) * z) for a, b in q], fill=1); m ^= np.array(i)
        return m
    p = mascara(r); return (p & mascara(huella)).sum() / max(1, p.sum())


class Relieve:
    """Cota del IGN (rejilla en grados) consultada por coordenadas UTM."""
    def __init__(self):
        t = open(MDT, encoding='latin-1').read(); t = t[t.index('ncols'):]
        cab = dict(re.findall(r'^(\w+)\s+(-?[\d.]+)\s*$', t[:400], re.M))
        nc, nf, self.lon, self.lat, self.d = int(cab['ncols']), int(cab['nrows']), *(float(cab[k]) for k in ('xllcorner', 'yllcorner', 'cellsize'))
        nums = []
        for ln in t.splitlines()[5:]:
            if ln.startswith('--'): break
            if ln.strip() and not ln.strip()[0].isalpha(): nums += ln.split()
        self.z = np.array(nums[:nc * nf], float).reshape(nf, nc)[::-1]
        # utm -> grados: ajuste cuadrático en la zona, con su error comprobado
        w, s, e, n = CAJA; self.c = ((w + e) / 2, (s + n) / 2)
        lo, la = np.meshgrid(np.linspace(self.lon, self.lon + nc * self.d, 25), np.linspace(self.lat, self.lat + nf * self.d, 25))
        x, y = utm(la.ravel(), lo.ravel()); B = self.base(x, y)
        self.kl = np.linalg.lstsq(B, lo.ravel(), rcond=None)[0]; self.kt = np.linalg.lstsq(B, la.ravel(), rcond=None)[0]
        self.error = max(abs(B @ self.kl - lo.ravel()).max(), abs(B @ self.kt - la.ravel()).max()) * 111000

    def base(self, x, y):
        u, v = (np.asarray(x, float) - self.c[0]) / 1000, (np.asarray(y, float) - self.c[1]) / 1000
        return np.stack([u * 0 + 1, u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3], -1)

    def cota(self, x, y):
        B = self.base(x, y); c = (B @ self.kl - self.lon) / self.d - .5; f = (B @ self.kt - self.lat) / self.d - .5
        i, j = np.floor(f).astype(int), np.floor(c).astype(int); a, b = f - i, c - j; z = self.z
        return (z[i, j] * (1 - b) + z[i, j + 1] * b) * (1 - a) + (z[i + 1, j] * (1 - b) + z[i + 1, j + 1] * b) * a


def genera(centro=None):  # centro: el origen de las coordenadas; si no se da, el de la caja
    w, s, e, n = CAJA; x0, y0 = centro or ((w + e) / 2, (s + n) / 2)
    rel = Relieve(); edif = {}
    for t in re.split(r'<bu-ext2d:Building gml:id', lee('building'))[1:]:
        edif[campo(t, 'localId')] = dict(ref=campo(t, 'localId'), ano=int((campo(t, 'beginning') or '0')[:4].strip('-') or 0),
                                       uso=campo(t, 'currentUse').split('_')[-1], viv=int(campo(t, 'numberOfDwellings') or 0), partes=[], a=0)
        d = edif[campo(t, 'localId')]; d['huella'] = anillos(t, x0, y0); d['a'] = sum(area(q) for q in d['huella'])
    sin_planta, abiertas = 0, []
    for t in re.split(r'<bu-ext2d:BuildingPart gml:id', lee('buildingpart'))[1:]:
        p = int(campo(t, 'numberOfFloorsAboveGround') or 0)
        if not p: sin_planta += 1; continue  # patios y sótanos: no levantan nada
        r = anillos(t, x0, y0); d = edif.get(campo(t, 'localId').split('_part')[0])
        if not r: continue
        # el Catastro da «1 planta» a patios y pistas de colegio: están fuera de la huella del edificio y no se levantan
        if d and dentro(r, d['huella']) >= .5: d['partes'].append(dict(p=p, r=r))
        else: abiertas.append(r)
    lista = [d for d in edif.values() if d['partes']]
    for d in lista:
        del d['huella']
        q = np.array([v for p in d['partes'] for v in p['r'][0]]); z = rel.cota(q[:, 0] + x0, q[:, 1] + y0)
        d['suelo'], d['pie'] = round(float(np.median(z)), 2), round(float(z.min()) - .5, 2)  # el pie se entierra para no dejar huecos
        d['alto'] = alto(max(p['p'] for p in d['partes']))
    q = np.array([v for d in lista for p in d['partes'] for v in p['r'][0]]); m = 40
    ox, oy = np.floor((q.min(0) - m) / PASO) * PASO; nx, ny = (np.ceil((q.max(0) + m - (ox, oy)) / PASO) + 1).astype(int)
    X, Y = np.meshgrid(ox + np.arange(nx) * PASO, oy + np.arange(ny) * PASO); Z = rel.cota(X + x0, Y + y0)
    datos = dict(zona='Avenida Compromiso de Caspe y alrededores', crs='EPSG:25830', centro=[x0, y0], caja=CAJA, bajo=BAJO, planta=PLANTA,
                 fuente='Dirección General del Catastro · MDT CC-BY 4.0 scne.es',
                 suelo=dict(x=float(ox), y=float(oy), paso=PASO, nx=int(nx), ny=int(ny), z=[round(float(v), 2) for v in Z.ravel()]), edificios=lista, abiertas=abiertas)
    return datos, rel, sin_planta, len(edif)


def comprueba(d, rel, sin_planta, total):
    E = d['edificios']; z = np.array(d['suelo']['z'])
    # la misma superficie por dos caminos: edificios enteros y suma de sus partes
    prop = [sum(sum(area(q) for q in p['r']) for p in e['partes']) / e['a'] for e in E if e['a'] > 1]
    fuera = sum(not .5 <= v <= 1.05 for v in prop)
    pruebas = [('proyección del relieve con menos de 10 cm de error', rel.error < .1, f'{rel.error:.3f} m'),
               ('ningún edificio perdido', len(E) >= total * .99, f'{len(E)} de {total}'),
               ('las partes no se pisan ni exceden su edificio', max(prop) < 1.05, f'máx. {max(prop):.2f}; {fuera} fuera de 0,5-1,05'),
               ('pocas superficies abiertas', len(d['abiertas']) < .02 * sum(len(e['partes']) for e in E), str(len(d['abiertas']))),
               ('relieve verosímil (185-225 m)', z.min() > 185 and z.max() < 225, f'{z.min():.1f} a {z.max():.1f} m'),
               ('suelo de cada edificio dentro del relieve', all(z.min() - 1 <= e['suelo'] <= z.max() + 1 for e in E), ''),
               ('alturas de 4 a 70 m', all(4 <= e['alto'] <= 70 for e in E), f"máx. {max(e['alto'] for e in E):.0f} m")]
    for t, ok, v in pruebas: print('bien ' if ok else 'FALLO', t, v)
    print(f"{len(E)} edificios, {sum(len(e['partes']) for e in E)} volúmenes; {sin_planta} partes sin plantas sobre rasante, fuera")
    return all(p[1] for p in pruebas)


if __name__ == '__main__':
    r = genera(); os.makedirs(os.path.join(AQUI, 'datos'), exist_ok=True); f = os.path.join(AQUI, 'datos', f'{ZONA}.json')
    json.dump(r[0], open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(f'{os.path.getsize(f) / 1e6:.1f} MB')
    sys.exit(0 if comprueba(*r) else 1)
