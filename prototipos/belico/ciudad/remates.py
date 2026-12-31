"""Último paso de la zona grande: quita lo que roza las fachadas y lo que no pega en un tejado histórico, y lista los edificios singulares -> datos/grande/singulares.json
   ZONA=grande python remates.py   (después de calle.py, enseres.py y azoteas.mjs; se puede repetir). La ciudad de siempre no se toca."""
import gzip, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from ciudad import utm
from raster import DATOS, GRANDE

if not GRANDE: sys.exit('Solo para la zona grande: ZONA=grande')
AQUI = os.path.dirname(os.path.abspath(__file__)); leer = lambda f: json.load(open(os.path.join(DATOS, f), encoding='utf8'))
d = leer('avenida.json'); X0, Y0 = d['centro']; hoy = json.load(open(os.path.join(AQUI, 'datos', 'avenida.json'), encoding='utf8')); n0 = len(hoy['edificios']); w, s, e, n = hoy['caja']
de_hoy = lambda q: w - X0 - 20 < q[0] < e - X0 + 20 and s - Y0 - 20 < q[1] < n - Y0 + 20
P = 4; W, H = 2330 * P, 1522 * P; ox, oy = 676550 - X0, 4613661 - Y0; im = Image.new('I', (W, H)); D = ImageDraw.Draw(im)
for i, ed in enumerate(d['edificios'], 1):
    for p in ed['partes']: D.polygon([((x - ox) * P, (oy - y) * P) for x, y in p['r'][0]], fill=i)
M = np.asarray(im)
def en(x, y): return int(M[min(H - 1, max(0, int((oy - y) * P))), min(W - 1, max(0, int((x - ox) * P)))])
# 1. separados de la pared
SITIO = dict(arbol=1.2, farola=.3, contenedor=.5, bolsas=.3); cal = leer('calle.json'); ens = leer('enseres.json'); quita = {}
for O in (cal['objetos'], ens):
    for k, r in SITIO.items():
        if k in O: v = [q for q in O[k] if de_hoy(q) or not any(en(q[0] + a * r, q[1] + b * r) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]; quita[k] = len(O[k]) - len(v); O[k] = v
# 2. singulares: lo que OpenStreetMap da por templo, palacio, museo, teatro o ruina, y su edificio del Catastro
C = [np.array([q for p in ed['partes'] for q in p['r'][0]]) for ed in d['edificios']]; S = {}
for el in json.load(gzip.open(os.path.join(AQUI, '..', '..', '..', 'mapa-barrio', 'datos.json.gz'), 'rt', encoding='utf8'))['elements']:
    t = el.get('tags') or {}
    if not t.get('name') or not (t.get('building') in ('church', 'cathedral', 'chapel', 'palace', 'monastery', 'convent', 'museum', 'theatre') or t.get('historic') in ('monument', 'building', 'church', 'monastery', 'ruins', 'palace') or t.get('tourism') == 'museum' or t.get('amenity') in ('place_of_worship', 'theatre')): continue
    g = [q for q in el.get('geometry') or [] if q] or [q for m in el.get('members', []) for q in m.get('geometry') or [] if q] or ([el] if 'lat' in el else [])
    if not g: continue
    x, y = utm(np.array([q['lat'] for q in g]), np.array([q['lon'] for q in g])); x, y = float(x.mean() - X0), float(y.mean() - Y0); i = en(x, y) if ox < x < ox + W / P and oy - H / P < y < oy else 0
    if i > n0: S.setdefault(i - 1, []).append(t['name'])
L = [dict(e=i, ref=d['edificios'][i]['ref'], nombres=sorted(set(v)), ano=d['edificios'][i]['ano'], plantas=max(p['p'] for p in d['edificios'][i]['partes']), x=round(float(C[i][:, 0].mean()), 1), y=round(float(C[i][:, 1].mean()), 1), lado=round(float(np.ptp(C[i], axis=0).max()), 1)) for i, v in sorted(S.items())]
# 3. en sus tejados, ni antenas ni placas ni chimeneas
azo = leer('azoteas.json'); viejo = {q['e'] + 1 for q in L}; nq = 0
for k, v in azo.items():
    if isinstance(v, list): r = [q for q in v if en(q[0], q[1]) not in viejo or k in ('claraboya', 'lucernario')]; nq += len(v) - len(r); azo[k] = r
for f, o in (('calle.json', cal), ('enseres.json', ens), ('azoteas.json', azo), ('singulares.json', L)): json.dump(o, open(os.path.join(DATOS, f), 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print('quitados', quita, 'y', nq, 'aparatos de tejados históricos')
for q in L: print(q)
