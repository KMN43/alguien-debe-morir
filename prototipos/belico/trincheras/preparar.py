"""Saca del mapa de Pastriz lo que usa el generador de trincheras: suelo y máscaras (4 m por píxel)."""
import gzip, json, os
from PIL import Image, ImageDraw
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'mapa-capas', 'mapas', '41-6204-0-7843')
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'datos')
W, H = 888, 497
import math
# misma proyección que mapa-barrio/dibuja.py (caja sin margen, 3000 m de ancho) y el recorte vertical del tablero (18 px, medido contra calle.png)
lat, lon, ancho = 41.62044, -0.78432, 3000.0
dlon = ancho / (111320 * math.cos(math.radians(lat))); dlat = ancho * 2 / 3 / 111200
LO0, LO1, LA1 = lon - dlon / 2, lon + dlon / 2, lat + dlat / 2
LAC = LA1 - (LO1 - LO0) * math.cos(math.radians(LA1)) * 111320 / 111200 / 3
MPP = (LO1 - LO0) * 111320 * math.cos(math.radians(LAC)) / W   # 3,38 m por píxel
P = lambda p: ((p['lon'] - LO0) / (LO1 - LO0) * W, (LA1 - p['lat']) * 111200 / MPP - 18)
d = json.load(gzip.open(os.path.join(M, 'datos.json.gz')))
monte = Image.new('L', (W, H)); caminos = Image.new('L', (W, H)); acequias = Image.new('L', (W, H))
gm, gc, ga = ImageDraw.Draw(monte), ImageDraw.Draw(caminos), ImageDraw.Draw(acequias)
for e in d['elements']:
    t = e.get('tags', {}); g = [p for p in (e.get('geometry') or []) if p]
    if len(g) < 2: continue
    pts = [P(p) for p in g]
    if t.get('natural') in ('wood', 'scrub') or t.get('landuse') in ('forest', 'orchard'): gm.polygon(pts, fill=255)
    elif t.get('highway') in ('track', 'path', 'unclassified'): gc.line(pts, fill=255, width=1)
    elif t.get('waterway') in ('ditch', 'drain', 'canal'): ga.line(pts, fill=255, width=1)
monte.save(os.path.join(D, 'monte.png')); caminos.save(os.path.join(D, 'caminos.png')); acequias.save(os.path.join(D, 'acequias.png'))
# edificios: cualquier píxel con alfa en la capa de edificios enteros
ed = Image.open(os.path.join(M, 'ed-ok.png')).split()[-1].point(lambda a: 255 if a > 40 else 0); ed.save(os.path.join(D, 'edificios.png'))
for f in ('calle.png', 'agua.png', 'parque.png'): Image.open(os.path.join(M, f)).save(os.path.join(D, f))
Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mapa-dia.png')).save(os.path.join(D, 'suelo.png'))
for f in sorted(os.listdir(D)):
    im = Image.open(os.path.join(D, f)); print(f, im.size, im.mode, sum(1 for v in im.convert('L').getdata() if v > 0))
