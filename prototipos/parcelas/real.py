"""Datos reales para probar las parcelas: caminos, agua y usos del suelo de OpenStreetMap.
python real.py <nombre> <lat> <lon> [--ancho 1920] [--mpp 2]
Guarda reales/<nombre>.json con todo ya en píxeles (mpp metros por píxel). Fuera de git.
Datos: © OpenStreetMap contributors (ODbL)."""
import sys, os, json, math, argparse, urllib.request, urllib.parse, time
ap = argparse.ArgumentParser(); ap.add_argument('nombre'); ap.add_argument('lat', type=float); ap.add_argument('lon', type=float)
ap.add_argument('--ancho', type=float, default=1920); ap.add_argument('--mpp', type=float, default=2)
a = ap.parse_args()
W = round(a.ancho / a.mpp); H = round(W * 9 / 16)
dlon = a.ancho / (111320 * math.cos(math.radians(a.lat))); dlat = H * a.mpp / 111200
lo0, la1 = a.lon - dlon / 2, a.lat + dlat / 2
m = .05; caja = (a.lat - dlat / 2 - dlat * m, lo0 - dlon * m, la1 + dlat * m, lo0 + dlon * (1 + m))
bb = '%.5f,%.5f,%.5f,%.5f' % caja
q = f"""[out:json][timeout:120];
(way["highway"]({bb}); way["waterway"]({bb}); way["railway"]({bb}); way["landuse"]({bb}); way["natural"]({bb}); way["building"]({bb}); relation["landuse"]({bb}); relation["natural"]({bb}););
out geom;"""
for url in ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']:
    try:
        d = json.loads(urllib.request.urlopen(urllib.request.Request(url, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'parcelas-prueba/0.1'}), timeout=200).read()); break
    except Exception as e: print('falla', url.split('/')[2], e); time.sleep(5)
else: sys.exit('OpenStreetMap no responde')
px = lambda g: [[round((p['lon'] - lo0) * 111320 * math.cos(math.radians(a.lat)) / a.mpp, 2), round((la1 - p['lat']) * 111200 / a.mpp, 2)] for p in g]
def une(trozos):
    """une los trozos de un contorno de relación en anillos cerrados"""
    clave = lambda p: (round(p['lat'], 7), round(p['lon'], 7)); anillos = []; trozos = [t[:] for t in trozos if len(t) > 1]
    while trozos:
        a = trozos.pop()
        while clave(a[0]) != clave(a[-1]):
            for i, t in enumerate(trozos):
                if clave(t[0]) == clave(a[-1]): a += t[1:]; break
                if clave(t[-1]) == clave(a[-1]): a += t[::-1][1:]; break
                if clave(t[-1]) == clave(a[0]): a = t + a[1:]; break
                if clave(t[0]) == clave(a[0]): a = t[::-1] + a[1:]; break
            else: break
            trozos.pop(i)
        if clave(a[0]) == clave(a[-1]): anillos.append(a)
    return anillos
lineas, zonas, casas = [], [], []
for e in d['elements']:
    t = e.get('tags', {})
    geoms = [e['geometry']] if e['type'] == 'way' and 'geometry' in e else une([mm['geometry'] for mm in e.get('members', []) if mm.get('role') == 'outer' and 'geometry' in mm])
    for g in geoms:
        pts = px(g); cerrada = len(g) > 3 and g[0] == g[-1]
        if 'building' in t and cerrada: casas.append(pts)
        elif 'highway' in t: lineas.append({'tipo': 'h', 'v': t['highway'], 'pts': pts})
        elif 'waterway' in t: lineas.append({'tipo': 'w', 'v': t['waterway'], 'pts': pts})
        elif 'railway' in t: lineas.append({'tipo': 'r', 'v': t['railway'], 'pts': pts})
        elif cerrada and ('landuse' in t or 'natural' in t): zonas.append({'uso': t.get('landuse') or t.get('natural'), 'pts': pts})
os.makedirs(os.path.join(os.path.dirname(__file__), 'reales'), exist_ok=True)
json.dump({'nombre': a.nombre, 'lat': a.lat, 'lon': a.lon, 'W': W, 'H': H, 'mpp': a.mpp, 'lineas': lineas, 'zonas': zonas, 'casas': casas},
          open(os.path.join(os.path.dirname(__file__), 'reales', a.nombre + '.json'), 'w'), separators=(',', ':'))
from collections import Counter
print(W, H, 'líneas', len(lineas), Counter(l['v'] for l in lineas).most_common(8), 'zonas', Counter(z['uso'] for z in zonas).most_common(8), 'casas', len(casas))
