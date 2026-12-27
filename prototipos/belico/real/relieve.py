# Relieve real de un trozo de 320 x 210 m para el campo de ../vegetacion: baja el MDT de 5 m del IGN (4 x 4 km alrededor, para saber de dónde viene el agua)
# y saca a datos/<sitio>.json la cota, el agua que recoge cada punto y el fondo llano del val. python relieve.py [sitio]   Licencia del relieve: CC BY 4.0 scne.es
import base64, heapq, importlib.util, json, os, re, subprocess, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); ZAR = os.path.join(AQUI, '..', 'referencias', 'zaragoza', 'baja.py')
GW, GH, MARGEN, PASO = 321, 211, 2000, 2.5
CUENCA, SUBE, PENDIENTE = 3e4, 3, .18   # m² de cuenca, metros sobre el cauce y pendiente máxima del fondo
# rejilla de salida, a 1 m; metros alrededor; paso para seguir el agua

def suave(A, s):   # desenfoque gaussiano, s en celdas
    n = max(1, int(3 * s + .5)); k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * s * s)); k /= k.sum()
    for e in (0, 1):
        B = np.moveaxis(A, e, 0); P = np.pad(B, ((n, n), (0, 0)), 'edge'); A = np.moveaxis(sum(k[i] * P[i:i + B.shape[0]] for i in range(2 * n + 1)), 0, e)
    return A

def muestra(A, u, v, curva=True):   # A en las filas v y columnas u (con decimales): cúbica que pasa por los puntos, o la celda más cercana
    if not curva: return A[np.clip(np.rint(v).astype(int), 0, A.shape[0] - 1)][:, np.clip(np.rint(u).astype(int), 0, A.shape[1] - 1)]
    for e, q in ((0, v), (1, u)):
        B = np.moveaxis(A, e, 0); i = np.floor(q).astype(int); t = (q - i)[:, None]; g = lambda k: B[np.clip(i + k, 0, B.shape[0] - 1)]
        A = np.moveaxis(.5 * (2 * g(0) + (g(1) - g(-1)) * t + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * t ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * t ** 3), 0, e)
    return A

def sitios():   # sitios y proyección, de baja.py sin ejecutar su descarga: así el relieve cae justo bajo la foto
    t = open(ZAR, encoding='utf-8').read().split('aqui = os.path')[0]; d = {}; exec(compile(t, ZAR, 'exec'), d); return d['SITIOS'], d['utm']

def baja(nombre, x, y):
    f = os.path.join(AQUI, 'fuentes', f'mdt-{nombre}.asc')
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        u = ('https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=Elevacion25830_5&FORMAT=ArcGrid'
             f'&SUBSET=x({x-MARGEN:.0f},{x+MARGEN:.0f})&SUBSET=y({y-MARGEN:.0f},{y+MARGEN:.0f})')
        curl = os.path.join(os.environ.get('SystemRoot', 'C:/Windows'), 'System32', 'curl.exe')   # el de Windows: conoce el certificado de la FNMT
        b = subprocess.run([curl, '-s', '-m', '170', u], capture_output=True).stdout
        if b'ncols' not in b: raise SystemExit('El IGN no ha dado relieve: ' + b[:600].decode('utf-8', 'replace'))
        open(f, 'wb').write(b)
    t = open(f, encoding='latin-1').read(); t = t[t.index('ncols'):]; cab = {}
    while True:
        m = re.match(r'\s*([A-Za-z_]+)\s+(-?[\d.eE+-]+)\s*\n', t)
        if not m: break
        cab[m[1].lower()] = float(m[2]); t = t[m.end():]
    n, m = int(cab['ncols']), int(cab['nrows']); z = np.array(t.split('--wcs')[0].split(), dtype=np.float64)[:n * m].reshape(m, n)
    dx, dy = cab.get('cellsize') or cab['dx'], cab.get('cellsize') or cab['dy']; assert (z > -100).all(), 'hay huecos sin dato'
    return z, cab['xllcorner'] + dx / 2, cab['yllcorner'] + dy * (m - .5), dx, dy     # centro de la celda de arriba a la izquierda

def agua(z, paso):   # cada celda desagua en la más baja de alrededor, rellenando hoyos; devuelve m² recogidos y a dónde va cada una
    M, N = z.shape; T = M * N; zl = z.ravel().tolist(); de = list(range(T)); visto = bytearray(T); orden = []; h = []
    for i in range(T):
        x = i % N
        if x in (0, N - 1) or i < N or i >= T - N: visto[i] = 1; h.append((zl[i], i))
    heapq.heapify(h); lleno = zl[:]; V = [(-1, 1), (1, 1), (-N, 1), (N, 1), (-N - 1, 1.414), (-N + 1, 1.414), (N - 1, 1.414), (N + 1, 1.414)]
    hecho = bytearray(T)
    while h:
        c, i = heapq.heappop(h); orden.append(i); hecho[i] = 1; x = i % N; borde = x in (0, N - 1) or i < N or i >= T - N
        if borde: 
            vec = [i + v for v, _ in V if 0 <= i + v < T and abs((i + v) % N - x) <= 1]
        else:
            vec = [i + v for v, _ in V]; mejor = -1
            for v, l in V:
                j = i + v
                if hecho[j] and (c - lleno[j]) / l > mejor: mejor = (c - lleno[j]) / l; de[i] = j
        for j in vec:
            if not visto[j]: visto[j] = 1; lleno[j] = max(zl[j], c + 1e-5); heapq.heappush(h, (lleno[j], j))
    A = [paso * paso] * T
    for i in reversed(orden):
        if de[i] != i: A[de[i]] += A[i]
    return np.array(A).reshape(M, N), de, orden

def saca(nombre):
    S, utm = sitios(); cx, cy = utm(*S[nombre]); z, x0, y0, dx, dy = baja(nombre, cx, cy)
    # rejilla de 2,5 m en 4 x 4 km
    n = int(2 * (MARGEN - 20) / PASO); fx, fy = cx - n * PASO / 2, cy + n * PASO / 2; k = np.arange(n) * PASO
    f = muestra(z, (fx + k - x0) / dx, (y0 - fy + k) / dy); f = suave(f, 1.6); A, de, orden = agua(f, PASO)   # el MDT trae escalones de curva de nivel: se liman con 4 m de desenfoque
    # fondo del val: llano y poco más alto que el cauce (3 ha o más) al que va su agua. Medido con la foto de val-torrecilla; ver LEEME.md
    cauce, ref = (A.ravel() > CUENCA).tolist(), f.ravel().tolist()
    for i in orden:
        if not cauce[i] and de[i] != i: ref[i] = ref[de[i]]
    gy, gx = np.gradient(f, PASO); llano = suave(((f - np.array(ref).reshape(f.shape) < SUBE) & (np.hypot(gx, gy) < PENDIENTE)).astype(float), 2.5)
    # el trozo de la escena, a 1 m, con 20 m de más para que las distancias no se corten en el borde
    E = 20; u, v = (cx - 160 - E + np.arange(GW + 2 * E) - fx) / PASO, (fy - cy - 105 - E + np.arange(GH + 2 * E)) / PASO; den = muestra(llano, u, v) > .5
    if den.any() and not den.all():
        o = np.zeros_like(den); o[:, 1:] |= den[:, 1:] != den[:, :-1]; o[1:] |= den[1:] != den[:-1]; py, px = np.nonzero(o); Y, X = np.mgrid[:den.shape[0], :den.shape[1]]
        d = np.full(den.shape, 1e9)
        for k in range(0, len(px), 64): d = np.minimum(d, ((X[..., None] - px[k:k + 64] + .5) ** 2 + (Y[..., None] - py[k:k + 64] + .5) ** 2).min(2))
        borde = np.where(den, -np.sqrt(d), np.sqrt(d))
    else: borde = np.full(den.shape, -99. if den.all() else 99.)
    ancho = np.maximum(0, -borde)          # media anchura del fondo aquí: lo más hondo que hay a 12 m
    for e in (0, 1):
        P = np.pad(ancho, [(12, 12) if k == e else (0, 0) for k in (0, 1)], 'edge'); ancho = np.max([np.take(P, np.arange(k, k + ancho.shape[e]), e) for k in range(25)], 0)
    zf = muestra(f, u, v); valle = suave(zf, 8); q = lambda M: M[E:-E, E:-E]     # valle: la cota sin detalle; los ribazos cruzan el fondo por sus curvas de nivel
    lg = suave(np.log2(muestra(A, u, v, False)), .8); lg = np.where(lg > 8.6, 8.6 + (lg - 8.6) * np.clip((suave(zf, 6) - zf) / .15, 0, 1), lg)   # en una ladera lisa el agua sale en regueros paralelos que no existen: solo cuenta en lo hondo
    r = dict(cota=q(zf) - q(zf).min(), agua=q(lg), borde=q(suave(borde, 1.5)), ancho=q(suave(ancho, 3)), valle=q(valle) - q(zf).min())
    os.makedirs(os.path.join(AQUI, 'datos'), exist_ok=True)
    json.dump(dict(sitio=nombre, lat=S[nombre][0], lon=S[nombre][1], utm30=[round(cx, 1), round(cy, 1)], ancho=GW, alto=GH, cota_min=round(float(q(zf).min()), 2), desnivel=round(float(np.ptp(q(zf))), 2), fondo=round(float((r['borde'] < 0).mean()), 3), fuente='MDT05 CC BY 4.0 scne.es',
                   capas={k: base64.b64encode(x.astype('<f4').tobytes()).decode() for k, x in r.items()}), open(os.path.join(AQUI, 'datos', nombre + '.json'), 'w'))
    print(f"{nombre}: {np.ptp(q(zf)):.1f} m de desnivel, fondo {(r['borde'] < 0).mean():.0%}, cuenca mayor {q(muestra(A, u, v, False)).max() / 1e4:.0f} ha"); return r

def fondo_foto(nombre):   # el campo labrado de la foto (claro y liso), solo para medir
    from PIL import Image
    f = os.path.join(AQUI, '..', 'referencias', 'zaragoza', nombre + '-cerca.jpg'); g = np.asarray(Image.open(f).convert('L')).astype(float)
    return suave(((suave(g, 6) > 195) & (suave(np.hypot(*np.gradient(suave(g, 1))), 8) < 7))[2::4, 2::4].astype(float), 4) > .45

if __name__ == '__main__':
    n = sys.argv[1] if len(sys.argv) > 1 else 'val-torrecilla'; r = saca(n)
    if n == 'val-torrecilla': a, b = r['borde'][:210, :320] < 0, fondo_foto(n); c = (a & b).sum() / (a | b).sum(); print(f'fondo contra la foto: {c:.0%} en común'); assert c > .75, 'el fondo ya no cae donde el campo'
