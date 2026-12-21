"""Pisos 0 y 1 del terreno del juego bélico, para cualquier mapa del visor de capas (888×497 celdas).

Piso 0, terreno: qué hay en cada celda (OpenStreetMap), su cota (relieve del IGN, 5 m)
  y la altura de lo que hay encima (estimada con alturas.json).
Piso 1, análisis: coste de moverse a pie y en vehículo, cobertura (protege del fuego)
  y ocultación (tapa a la vista de un dron). Se calcula, nunca se pinta a mano.
Cada valor del piso 1 guarda la regla que lo decidió: el visor la enseña como su porqué.

  python terreno.py [mapa]   genera datos/<mapa>/ y lo comprueba (sale con error si falla algo).
                             mapa: un id de mapa-capas/mapas/indice.json (por defecto, Pastriz: 41-6204-0-7843)

Lo lee vision.js (visibilidad), visor.html (depuración) y prueba.mjs.
"""
import gzip, hashlib, json, math, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
MAPAS = os.path.join(AQUI, '..', '..', 'mapa-capas', 'mapas')
POR_DEFECTO = '41-6204-0-7843'   # Pastriz
URL_MDT = ('https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage'
           '&COVERAGEID=Elevacion4258_5&FORMAT=ArcGrid&SUBSET=Lat({la0:.4f},{la1:.4f})&SUBSET=Long({lo0:.4f},{lo1:.4f})')
W, H = 888, 497


def situar(mapa):
    """Fija la proyección del mapa: la misma que mapa-barrio/dibuja.py le dio al dibujarlo."""
    global MAPA, DATOS_OSM, MDT, SAL, LO0, LO1, LA1, MPP, DY
    MAPA = os.path.join(MAPAS, mapa); MDT = os.path.join(AQUI, 'fuentes', f'mdt-{mapa}.asc'); SAL = os.path.join(AQUI, 'datos', mapa)
    if mapa == 'las-fuentes':   # el tablero del juego: recuadro y datos fijos de dibuja.py
        LO0, LO1, LA1, LAC = -0.8895, -0.8475, 41.6553, 41.645
        DATOS_OSM = os.path.join(AQUI, '..', '..', '..', 'mapa-barrio', 'datos.json.gz')
    else:                       # como generar.py: centro y ancho del índice
        x = next((m for m in json.load(open(os.path.join(MAPAS, 'indice.json'), encoding='utf-8')) if m['id'] == mapa), None)
        if not x: sys.exit(f'No hay mapa «{mapa}» en {MAPAS}/indice.json')
        dlon = x['ancho'] / (111320 * math.cos(math.radians(x['lat']))); dlat = x['ancho'] * 2 / 3 / 111200
        LO0, LO1, LA1 = x['lon'] - dlon / 2, x['lon'] + dlon / 2, x['lat'] + dlat / 2
        LAC = LA1 - (LO1 - LO0) * math.cos(math.radians(LA1)) * 111320 / 111200 / 3
        DATOS_OSM = os.path.join(MAPA, 'datos.json.gz')
    MPP = (LO1 - LO0) * 111320 * math.cos(math.radians(LAC)) / W
    DY = 0


P = lambda p: ((p['lon'] - LO0) / (LO1 - LO0) * W, (LA1 - p['lat']) * 111200 / MPP - DY)

T = json.load(open(os.path.join(AQUI, 'alturas.json'), encoding='utf-8'))
SUELOS = ['campo', 'parque', 'corral', 'frutal', 'matorral', 'arbolado', 'via', 'camino', 'calle', 'acequia', 'agua', 'edificio']
ID = {k: i for i, k in enumerate(SUELOS)}
ANCHO_VIA = {'motorway': 20, 'trunk': 14, 'trunk_link': 7, 'primary': 12, 'primary_link': 7, 'secondary': 9, 'secondary_link': 6, 'tertiary_link': 5, 'steps': 2, 'secondary': 9, 'tertiary': 8, 'residential': 6, 'unclassified': 5, 'pedestrian': 5, 'service': 4,
             'living_street': 5, 'track': 3, 'path': 1.5, 'footway': 1.5, 'cycleway': 2}
CAMINO = {'track', 'path', 'footway', 'cycleway'}


def suelo_de(t):
    """Tipo de suelo de un área de OSM, o None si no es un área de suelo."""
    lu, na, le = t.get('landuse'), t.get('natural'), t.get('leisure')
    if na == 'water' or le == 'swimming_pool' or t.get('waterway') == 'riverbank': return 'agua'
    if na == 'wood' or lu == 'forest': return 'arbolado'
    if na == 'scrub': return 'matorral'
    if lu in ('orchard', 'vineyard'): return 'frutal'
    if lu in ('farmyard', 'residential', 'industrial'): return 'corral'
    if lu in ('grass', 'meadow', 'cemetery', 'recreation_ground') or le in ('garden', 'park', 'pitch', 'playground', 'sports_centre'): return 'parque'
    if t.get('amenity') == 'parking': return 'calle'
    return None


def leer_mdt():
    if not os.path.exists(MDT):
        m = 0.003   # margen para interpolar en el borde
        LA0 = LA1 - (H + DY) * MPP / 111200
        url = URL_MDT.format(la0=LA0 - m, la1=LA1 + m, lo0=LO0 - m, lo1=LO1 + m)
        print('Bajando el relieve del IGN...', flush=True)
        os.makedirs(os.path.dirname(MDT), exist_ok=True)
        try:
            with urllib.request.urlopen(url, timeout=180) as r: datos = r.read()
        except OSError:   # el Python de algunas instalaciones no reconoce el certificado de la FNMT: el curl de Windows sí
            import subprocess
            datos = subprocess.run([r'C:\Windows\System32\curl.exe', '-s', '-m', '180', url], capture_output=True, check=True).stdout
        if b'ncols' not in datos[:2000]: sys.exit('El IGN no devolvió relieve: ' + datos[:300].decode('latin-1'))
        open(MDT, 'wb').write(datos)
    t = open(MDT, encoding='latin-1').read().split('\n')
    i = next(k for k, l in enumerate(t) if l.startswith('ncols'))
    h = dict(l.split() for l in t[i:i + 5]); nc, nr = int(h['ncols']), int(h['nrows'])
    x0, y0, cs = float(h['xllcorner']), float(h['yllcorner']), float(h['cellsize'])
    z = np.array(' '.join(t[i + 5:]).split()[:nc * nr], float).reshape(nr, nc)
    px, py = np.meshgrid(np.arange(W) + 0.5, np.arange(H) + 0.5)
    LON = LO0 + px / W * (LO1 - LO0); LAT = LA1 - (py + DY) * MPP / 111200
    fx = (LON - x0) / cs - 0.5; fy = (y0 + nr * cs - LAT) / cs - 0.5
    ix, iy = np.floor(fx).astype(int), np.floor(fy).astype(int); ax, ay = fx - ix, fy - iy
    g = lambda yy, xx: z[np.clip(yy, 0, nr - 1), np.clip(xx, 0, nc - 1)]
    return (g(iy, ix) * (1 - ax) * (1 - ay) + g(iy, ix + 1) * ax * (1 - ay)
            + g(iy + 1, ix) * (1 - ax) * ay + g(iy + 1, ix + 1) * ax * ay).astype(np.float32)


def anillos(e):
    """Anillos (exteriores, interiores) de una vía cerrada o de una relación multipolígono."""
    if e['type'] == 'way':
        g = [p for p in e.get('geometry') or [] if p]
        return ([[P(p) for p in g]] if len(g) >= 3 else []), []
    tramos = {'outer': [], 'inner': []}
    for m in e.get('members', []):
        g = [p for p in m.get('geometry') or [] if p]
        if len(g) >= 2: tramos['inner' if m.get('role') == 'inner' else 'outer'].append(g)
    return [[P(p) for p in r] for r in unir(tramos['outer'])], [[P(p) for p in r] for r in unir(tramos['inner'])]


def unir(tramos):
    """Une los tramos de una relación (un río suele venir en varios) en anillos cerrados."""
    k = lambda p: (round(p['lat'], 7), round(p['lon'], 7))
    tramos = [list(t) for t in tramos]; anillos = []
    while tramos:
        r = tramos.pop(0)
        while k(r[0]) != k(r[-1]):
            for i, t in enumerate(tramos):
                if k(t[0]) == k(r[-1]): r += t[1:]; break
                if k(t[-1]) == k(r[-1]): r += t[-2::-1]; break
            else: break   # no cierra: se rellena tal cual
            tramos.pop(i)
        if len(r) >= 3: anillos.append(r)
    return anillos


def mascara(ext, inte):
    im = Image.new('1', (W, H)); d = ImageDraw.Draw(im)
    for r in ext: d.polygon(r, fill=1)
    for r in inte: d.polygon(r, fill=0)
    return np.array(im, bool)


def linea(pts, ancho_m):
    im = Image.new('1', (W, H)); ImageDraw.Draw(im).line(pts, fill=1, width=max(1, round(ancho_m / MPP)))
    return np.array(im, bool)


def medir_recorte(osm):
    """El tablero recorta el dibujo por arriba: busca cuántos píxeles casando nuestras calles con calle.png."""
    global DY
    DY = 0; extra = 200
    im = Image.new('1', (W, H + extra)); d = ImageDraw.Draw(im)
    for e in osm:
        t = e.get('tags', {}); hw = t.get('highway')
        if e['type'] == 'way' and e.get('geometry') and hw in ANCHO_VIA and hw not in CAMINO and t.get('tunnel') != 'yes':
            d.line([P(p) for p in e['geometry'] if p], fill=1, width=max(1, round(ANCHO_VIA[hw] / MPP)))
    mias = np.array(im, bool); suya = np.array(Image.open(os.path.join(MAPA, 'calle.png')).convert('L')) > 127
    iou = [(mias[dy:dy + H] & suya).sum() / max(1, (mias[dy:dy + H] | suya).sum()) for dy in range(extra)]
    DY = int(np.argmax(iou))
    return DY, iou[DY]


def generar(osm):
    tipo = np.full((H, W), ID['campo'], np.uint8)
    edif = np.full((H, W), -1, np.int16)
    edificios = []

    # 1. Áreas de suelo, de menos a más importante (cada una pisa a la anterior)
    orden = ['parque', 'corral', 'frutal', 'matorral', 'arbolado']
    areas = {k: np.zeros((H, W), bool) for k in orden + ['agua', 'calle']}
    for e in osm:
        t = e.get('tags', {})
        if 'building' in t: continue
        s = suelo_de(t)
        if s and (e['type'] == 'relation' or (e.get('geometry') and e['geometry'][0] == e['geometry'][-1])):
            areas[s] |= mascara(*anillos(e))
    for k in orden: tipo[areas[k]] = ID[k]
    tipo[areas['calle']] = ID['calle']
    # 2. Vías y acequias (líneas con su ancho). Los puentes van después del agua.
    puentes = []
    for e in osm:
        t = e.get('tags', {}); hw = t.get('highway'); rw = t.get('railway')
        if e['type'] != 'way' or not e.get('geometry') or t.get('tunnel') in ('yes', 'culvert'): continue
        pts = [P(p) for p in e['geometry'] if p]
        if hw in ANCHO_VIA: clase, ancho_m = ('camino' if hw in CAMINO else 'calle'), ANCHO_VIA[hw]
        elif rw == 'rail': clase, ancho_m = 'via', 5
        elif t.get('waterway') in ('ditch', 'drain', 'stream'): clase, ancho_m = 'acequia', 3
        elif t.get('waterway') == 'canal': areas['agua'] |= linea(pts, 12); continue
        elif t.get('waterway') == 'river': areas['agua'] |= linea(pts, 9); continue
        else: continue
        if t.get('bridge') and t['bridge'] != 'no': puentes.append((pts, ancho_m, clase))
        else: tipo[linea(pts, ancho_m)] = ID[clase]
    tipo[areas['agua']] = ID['agua']
    for pts, ancho_m, clase in puentes: tipo[linea(pts, ancho_m)] = ID[clase]
    # 3. Edificios, con su altura
    mpp_planta = T['metros_por_planta']
    for e in osm:
        t = e.get('tags', {})
        if 'building' not in t and t.get('man_made') != 'storage_tank': continue
        ext, inte = anillos(e)
        if not ext: continue
        m = mascara(ext, inte)
        if not m.any(): continue
        clave = t.get('amenity') if t.get('amenity') in T['edificios'] else (
            'storage_tank' if t.get('man_made') == 'storage_tank' else t.get('building'))
        regla = T['edificios'].get(clave) or T['edificios']['_otro']
        alto = None
        try:
            if t.get('height'): alto, fuente = float(str(t['height']).replace(',', '.').split()[0].rstrip('m')), 'altura de OpenStreetMap'
            elif t.get('building:levels'):
                pl = max(float(x.replace(',', '.')) for x in str(t['building:levels']).split(';'))
                alto, fuente = pl * mpp_planta, f"{pl:g} plantas de OpenStreetMap"
        except ValueError: alto = None
        if alto is not None and alto > 0: pass
        elif 'plantas' in regla:
            alto, fuente = regla['plantas'] * mpp_planta, f"estimado: {regla['plantas']} plantas por ser «{regla['nombre']}»"
        else:
            alto, fuente = float(regla['alto']), f"estimado: {regla['alto']} m por ser «{regla['nombre']}»"
        i = len(edificios)
        edificios.append({'osm': f"{e['type']}/{e['id']}", 'tipo': regla['nombre'], 'alto': round(alto, 1), 'fuente': fuente,
                          'cobertura': regla['cobertura'], 'ocultacion': regla['ocultacion'], 'paredes': regla.get('paredes', True)})
        edif[m] = i; tipo[m] = ID['edificio']

    cota = leer_mdt()
    return tipo, edif, edificios, cota


def analizar(tipo, edif, edificios, cota):
    reglas, idx = [], {}
    def R(texto):
        if texto not in idx: idx[texto] = len(reglas); reglas.append(texto)
        return idx[texto]
    num = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.').replace('.', ',')

    # Alturas: sólidas (edificios) y de vegetación (se atraviesan, pero tapan)
    alto_sol = np.zeros((H, W), np.float32); alto_veg = np.zeros((H, W), np.float32)
    for i, b in enumerate(edificios): alto_sol[edif == i] = b['alto']
    for k in ('parque', 'frutal', 'matorral', 'arbolado'): alto_veg[tipo == ID[k]] = T['suelos'][k]['alto']

    # Pendiente y escalones (a pie de un escalón: el vecino más alto te tapa desde ese lado)
    gy, gx = np.gradient(cota, MPP)
    pend = np.degrees(np.arctan(np.hypot(gx, gy))).astype(np.float32)
    # Un escalón es un salto brusco, no una cuesta: se mide sobre la cota sin la pendiente de fondo (media en ~20 m)
    E = T['escalon']; d = E['distancia_m'] / MPP
    r = max(1, round(E.get('fondo_m', 20) / MPP)); k = 2 * r + 1
    c = np.pad(np.pad(cota.astype(np.float64), r, mode='edge').cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    local = cota - (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / k ** 2
    salto = np.zeros((H, W), np.float32); rumbo = np.zeros((H, W), np.float32)
    o = math.ceil(d) + 1; vec = np.pad(local, o, mode='edge')
    for a in range(0, 360, 45):
        dx, dy = round(math.sin(math.radians(a)) * d), round(-math.cos(math.radians(a)) * d)
        dz = vec[o + dy:o + dy + H, o + dx:o + dx + W] - local
        mejor = dz > salto; salto[mejor] = dz[mejor]; rumbo[mejor] = a
    salto[salto < E['minimo_m']] = 0; rumbo[salto == 0] = 0
    salto[(tipo == ID['edificio']) | (tipo == ID['agua'])] = 0

    # Valores por celda, cada uno con su regla
    n = H * W
    ft = tipo.ravel(); fe = edif.ravel(); fs = salto.ravel(); fp = pend.ravel()
    pie = np.zeros(n, np.float32); veh = np.zeros(n, np.float32); cob = np.zeros(n, np.float32); ocu = np.zeros(n, np.float32)
    r_pie = np.zeros(n, np.uint16); r_veh = np.zeros(n, np.uint16); r_cob = np.zeros(n, np.uint16); r_ocu = np.zeros(n, np.uint16)
    P_ = T['pendiente']; S = T['suelos']
    for k in SUELOS:
        m = ft == ID[k]
        if not m.any(): continue
        s = S[k]
        if s.get('coste_pie') is None: pie[m] = np.inf; r_pie[m] = R(f"{s['nombre']}: no se cruza a pie")
        else: pie[m] = s['coste_pie']; r_pie[m] = R(f"{s['nombre']}: {num(s['coste_pie'])}")
        if s.get('coste_vehiculo') is None: veh[m] = np.inf; r_veh[m] = R(f"{s['nombre']}: un vehículo no pasa")
        else: veh[m] = s['coste_vehiculo']; r_veh[m] = R(f"{s['nombre']}: {num(s['coste_vehiculo'])}")
        if k != 'edificio':
            cob[m] = s['cobertura']; r_cob[m] = R(f"{s['nombre']}: {num(s['cobertura'])}")
            ocu[m] = s['ocultacion']; r_ocu[m] = R(f"{s['nombre']}: {num(s['ocultacion'])}")
    for i, b in enumerate(edificios):
        m = fe == i
        cob[m] = b['cobertura']; r_cob[m] = R(f"{b['tipo']}: {num(b['cobertura'])}" + ('' if b['paredes'] else ' (sin paredes)'))
        ocu[m] = b['ocultacion']; r_ocu[m] = R(f"{b['tipo']}: {num(b['ocultacion'])}")
    # Pendiente: frena a pie, corta a vehículos
    vial = np.isin(ft, [ID['calle'], ID['camino'], ID['via']])
    m = (fp > P_['pie_dificil_grados']) & np.isfinite(pie) & ~vial
    pie[m] *= P_['pie_factor_dificil']; r_pie[m] = R(f"pendiente de más de {P_['pie_dificil_grados']}°: coste ×{P_['pie_factor_dificil']}")
    m = (fp > P_['vehiculo_max_grados']) & np.isfinite(veh) & ~vial
    veh[m] = np.inf; r_veh[m] = R(f"pendiente de más de {P_['vehiculo_max_grados']}°: un vehículo no pasa")
    # Escalones: cobertura si gana a la del suelo
    ce = np.minimum(E['cobertura_max'], fs * E['cobertura_por_metro'])
    m = ce > cob
    for v in np.unique(np.round(fs[m], 1)):
        mm = m & (np.round(fs, 1) == v)
        cob[mm] = ce[mm]; r_cob[mm] = R(f"a pie de un escalón de {num(v)} m: {num(min(E['cobertura_max'], v * E['cobertura_por_metro']))}")

    capas = {
        'tipo': tipo, 'edificio': edif, 'cota': cota, 'alto_solido': alto_sol, 'alto_vegetacion': alto_veg,
        'pendiente': pend, 'escalon': salto, 'escalon_rumbo': rumbo,
        'coste_pie': pie.reshape(H, W), 'coste_vehiculo': veh.reshape(H, W),
        'cobertura': cob.reshape(H, W), 'ocultacion': ocu.reshape(H, W),
        'regla_pie': r_pie.reshape(H, W), 'regla_vehiculo': r_veh.reshape(H, W),
        'regla_cobertura': r_cob.reshape(H, W), 'regla_ocultacion': r_ocu.reshape(H, W),
    }
    return capas, reglas


def guardar(capas, reglas, edificios):
    os.makedirs(SAL, exist_ok=True)
    h = hashlib.sha256(); meta_capas = {}
    for k, a in capas.items():
        a = np.ascontiguousarray(a); b = a.astype(a.dtype.newbyteorder('<')).tobytes()
        open(os.path.join(SAL, k + '.bin'), 'wb').write(b); h.update(b)
        meta_capas[k] = {'tipo': {'uint8': 'u8', 'int16': 'i16', 'uint16': 'u16', 'float32': 'f32'}[a.dtype.name]}
    meta = {'mapa': os.path.basename(SAL), 'ancho': W, 'alto': H, 'metros_por_pixel': MPP, 'piso': {'0': ['tipo', 'edificio', 'cota', 'alto_solido', 'alto_vegetacion', 'pendiente', 'escalon', 'escalon_rumbo'],
            '1': ['coste_pie', 'coste_vehiculo', 'cobertura', 'ocultacion']},
            'georef': {'lon0': LO0, 'lon1': LO1, 'lat_arriba': LA1, 'recorte_px': DY},
            'suelos': [{'clave': k, 'nombre': T['suelos'][k]['nombre']} for k in SUELOS],
            'capas': meta_capas, 'reglas': reglas, 'edificios': edificios, 'huella': h.hexdigest()[:16],
            'fuentes': ['OpenStreetMap (ODbL)', 'Modelo Digital del Terreno 5 m, IGN (CC-BY 4.0)']}
    json.dump(meta, open(os.path.join(SAL, 'meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # lista de mapas generados, para el visor
    lista_f = os.path.join(AQUI, 'datos', 'mapas.json')
    lista = json.load(open(lista_f, encoding='utf-8')) if os.path.exists(lista_f) else []
    ind = {m['id']: m.get('titulo', m['id']) for m in json.load(open(os.path.join(MAPAS, 'indice.json'), encoding='utf-8'))}
    lista = [m for m in lista if m['id'] != meta['mapa'] and os.path.exists(os.path.join(AQUI, 'datos', m['id'], 'meta.json'))]
    lista.append({'id': meta['mapa'], 'titulo': {'41-6204-0-7843': 'Pastriz'}.get(meta['mapa'], ind.get(meta['mapa'], meta['mapa']))})
    json.dump(sorted(lista, key=lambda m: m['titulo']), open(lista_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return meta


def comprobar(capas, edificios):
    """Reglas que el terreno tiene que cumplir. Devuelve la lista de fallos."""
    fallos, ok = [], []
    def exige(cond, texto): (ok if cond else fallos).append(texto)
    t, pie, veh = capas['tipo'], capas['coste_pie'], capas['coste_vehiculo']
    iou = lambda a, b: (a & b).sum() / max(1, (a | b).sum())
    # Encaje con el mapa dibujado (misma proyección)
    def mapa(*fs):   # máscaras en gris o capas RGBA (por su alfa)
        m = np.zeros((H, W), bool)
        for f in fs:
            im = Image.open(os.path.join(MAPA, f)); m |= np.array(im.split()[-1] if im.mode == 'RGBA' else im.convert('L')) > 40
        return m
    ed = mapa('ed-ok.png', 'ed-roto.png', 'ed-quemado.png', 'ed-ruina.png'); v = iou(t == ID['edificio'], ed)
    exige(v >= 0.7, f'los edificios encajan con el mapa dibujado (IoU {v:.2f} ≥ 0.7)')
    # El dibujo solo marca la orilla del Ebro como agua, no el cauce: se exige que toda su agua esté aquí
    ag = mapa('agua.png'); v = (ag & (t == ID['agua'])).sum() / max(1, ag.sum())
    exige(v >= 0.95, f'toda el agua del mapa dibujado está en el terreno ({v:.0%})')
    ca = mapa('calle.png'); v = (ca & (t == ID['agua'])).sum() / max(1, ca.sum())
    exige(v < 0.01, f'casi ninguna calle del mapa dibujado cae en agua ({v:.1%})')
    exige(np.isinf(pie[t == ID['agua']]).all(), 'el agua no se cruza a pie')
    exige(np.isinf(veh[t == ID['edificio']]).all(), 'un vehículo no atraviesa edificios')
    exige(np.isfinite(pie[t == ID['calle']]).all() and (pie[t == ID['calle']] <= 1).all(), 'las calles son lo más barato a pie')
    exige((capas['alto_solido'][t == ID['edificio']] > 0).all(), 'todo edificio tiene altura')
    exige(all(b['alto'] > 0 for b in edificios), 'la tabla de edificios no tiene alturas nulas')
    exige(((capas['cobertura'] >= 0) & (capas['cobertura'] <= 1)).all() and ((capas['ocultacion'] >= 0) & (capas['ocultacion'] <= 1)).all(), 'cobertura y ocultación entre 0 y 1')
    # Los escalones tienen que estar en las lindes, no repartidos al azar
    esc = capas['escalon'] >= 0.4
    lindes = np.zeros_like(esc)
    for k in ('camino', 'calle', 'acequia'): lindes |= t == ID[k]
    for _ in range(3): lindes = lindes | np.roll(lindes, 1, 0) | np.roll(lindes, -1, 0) | np.roll(lindes, 1, 1) | np.roll(lindes, -1, 1)
    campo = t == ID['campo']
    if campo.mean() < 0.2:
        ok.append(f'escalones: no se comprueban, solo hay un {campo.mean():.0%} de campo'); return ok, fallos
    r = (esc & lindes & campo).sum() / max(1, (esc & campo).sum()) / max(1e-9, (lindes & campo).sum() / campo.sum())
    exige(r >= 1.3, f'los escalones se concentran junto a caminos y acequias ({r:.1f} veces más que al azar)')
    g = capas['escalon'] >= 0.7
    exige(g.mean() < 0.10, f'los escalones que tapan (0,7 m o más) son pocos: {g.mean():.1%} de las celdas')
    return ok, fallos


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    mapa = sys.argv[1] if len(sys.argv) > 1 else POR_DEFECTO
    situar(mapa)
    osm = json.load(gzip.open(DATOS_OSM))['elements']
    dy, encaje = medir_recorte(osm)
    print(f'{mapa}: recorte del tablero {dy} px (las calles casan con IoU {encaje:.2f})')
    tipo, edif, edificios, cota = generar(osm)
    capas, reglas = analizar(tipo, edif, edificios, cota)
    meta = guardar(capas, reglas, edificios)
    print(f'{W}×{H} celdas de {MPP:.2f} m, {sum(1 for b in edificios if not b["fuente"].startswith("estimado"))} con altura de OSM, {len(edificios)} edificios, {len(reglas)} reglas, huella {meta["huella"]}')
    print('suelos:', ', '.join(f"{k} {(tipo == ID[k]).mean():.0%}" for k in SUELOS if (tipo == ID[k]).any()))
    ok, fallos = comprobar(capas, edificios)
    for x in ok: print('  ✔', x)
    for x in fallos: print('  ✘', x)
    sys.exit(1 if fallos else 0)
