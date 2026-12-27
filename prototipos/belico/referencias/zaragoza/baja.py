# Ortofotos PNOA (IGN) a la escala de la escena: 320 x 210 m, 0,25 m por píxel; y la zona ancha, 1280 x 840 m a 1 m por píxel.
# Con curl: el servidor rechaza la firma de Python (error 1010). Licencia CC BY 4.0 scne.es.
import math, os, subprocess, sys, time, urllib.parse
SITIOS = {'soto-ebro': (41.6050, -0.7650), 'huerta-pastriz': (41.6170, -0.7900), 'yesos-alfajarin': (41.6500, -0.6900), 'secano-farlete': (41.6800, -0.5300),
          'pinar-penaflor': (41.7900, -0.7200), 'pinar-valmadrid': (41.4500, -0.8900), 'estepa-planeron': (41.3700, -0.6300), 'val-torrecilla': (41.4900, -0.8000)}
def utm(la, lo, l0=-3.0):   # ETRS89 / UTM 30N
    a, f, k = 6378137.0, 1 / 298.257222101, .9996; e = f * (2 - f); p, d = math.radians(la), math.radians(lo - l0); ep = e / (1 - e)
    N = a / math.sqrt(1 - e * math.sin(p) ** 2); T = math.tan(p) ** 2; C = ep * math.cos(p) ** 2; A = d * math.cos(p)
    M = a * ((1 - e / 4 - 3 * e * e / 64 - 5 * e ** 3 / 256) * p - (3 * e / 8 + 3 * e * e / 32 + 45 * e ** 3 / 1024) * math.sin(2 * p) + (15 * e * e / 256 + 45 * e ** 3 / 1024) * math.sin(4 * p) - 35 * e ** 3 / 3072 * math.sin(6 * p))
    return (k * N * (A + (1 - T + C) * A ** 3 / 6) + 5e5, k * (M + N * math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24)))
aqui = os.path.dirname(os.path.abspath(__file__))
for n, (la, lo) in SITIOS.items():
    if len(sys.argv) > 1 and n not in sys.argv[1:]: continue
    x, y = utm(la, lo)
    for nom, w, h in (('cerca', 320, 210), ('lejos', 1280, 840)):
        q = urllib.parse.urlencode(dict(SERVICE='WMS', VERSION='1.3.0', REQUEST='GetMap', LAYERS='OI.OrthoimageCoverage', STYLES='', CRS='EPSG:25830', BBOX=f'{x-w/2},{y-h/2},{x+w/2},{y+h/2}', WIDTH=1280, HEIGHT=840, FORMAT='image/jpeg'))
        b = subprocess.run(['curl', '-s', '-m', '60', 'https://www.ign.es/wms-inspire/pnoa-ma?' + q], capture_output=True).stdout; time.sleep(1)
        if b[:2] != b'\xff\xd8': print('MAL', n, nom, b[:300]); continue
        open(os.path.join(aqui, f'{n}-{nom}.jpg'), 'wb').write(b); print(n, nom, len(b))
