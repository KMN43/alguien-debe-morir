"""Edificios singulares de la zona grande: corrige con el láser del IGN las alturas del Catastro, separa las torres como volúmenes propios y escribe los remates.
   ZONA=grande python singulares.py, justo después de zona.py -> avenida.json (el original queda en avenida-catastro.json) y remates.json, que levanta singulares-zona.js."""
import json, math, os, shutil, sys
import numpy as np
from ciudad import area
from raster import DATOS, GRANDE
from alturas import lee

if not GRANDE: sys.exit('Solo para la zona grande: ZONA=grande')
F, ORI = os.path.join(DATOS, 'avenida.json'), os.path.join(DATOS, 'avenida-catastro.json')
d = json.load(open(F, encoding='utf8'))
if d.get('singulares'): d = json.load(open(ORI, encoding='utf8'))
else: shutil.copyfile(F, ORI)
G = [lee(676500, 4612900, 677500, 4613700), lee(677300, 4612150, 677500, 4612400)]; E = {e['ref']: e for e in d['edificios']}; R = []
plantas = lambda h: max(1, round((h - d['bajo']) / d['planta']) + 1)

def dentro(P, X, Y):
    s = np.zeros(X.shape, bool)
    for (ax, ay), (bx, by) in zip(P, P[1:] + P[:1]):
        if ay != by: s ^= ((ay > Y) != (by > Y)) & (X < ax + (Y - ay) / (by - ay) * (bx - ax))
    return s
def rect(x, y, giro, a, b):  # antihorario
    c, s = math.cos(math.radians(giro)), math.sin(math.radians(giro)); return [[round(x + u * a / 2 * c - v * b / 2 * s, 3), round(y + u * a / 2 * s + v * b / 2 * c, 3)] for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
def corta(P, a, b, dentro_):  # el lado izquierdo de a->b, o el derecho
    f = lambda q: ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) * (1 if dentro_ else -1); r = []
    for p, q in zip(P, P[1:] + P[:1]):
        u, v = f(p), f(q)
        if u >= 0: r.append(p)
        if (u >= 0) != (v >= 0): t = u / (u - v); r.append([round(p[0] + (q[0] - p[0]) * t, 3), round(p[1] + (q[1] - p[1]) * t, 3)])
    s = [q for i, q in enumerate(r) if math.dist(q, r[i - 1]) > .02]; return s if len(s) > 2 else []
def separa(e, T):  # quita del edificio la planta T (convexa) y deja lo demás en trozos
    nuevas = []
    for p in e['partes']:
        resto, trozos = p['r'][0], []
        for a, b in zip(T, T[1:] + T[:1]):
            f = corta(resto, a, b, False) if resto else []; resto = corta(resto, a, b, True) if resto else []
            if f and abs(area(f)) > .4: trozos.append(f)
        if not resto or abs(area(resto)) < .4: nuevas.append(p); continue
        p.setdefault('de', id(p)); nuevas += [dict(p, r=[f] + (p['r'][1:] if len(trozos) == 1 else [])) for f in trozos]
    e['partes'] = nuevas
def torre(e, T, h, **k): separa(e, T); q = dict(p=plantas(h), r=[T], fijo=1); e['partes'].append(q); remate(e, q, **k); return q
def remate(e, q, tipo, **k): R.append(dict(ref=e['ref'], parte=q, tipo=tipo, **k))
def mide(e):
    for p in e['partes']:
        if p.get('fijo'): continue
        x0, y0 = p['r'][0][0]; z, x, y, dx, dy = G[y0 < 0]; J, I = np.mgrid[0:z.shape[0], 0:z.shape[1]]; X, Y = x + I * dx, y - J * dy; m = np.zeros(X.shape, bool)
        for r in p['r']: m ^= dentro(r, X, Y)
        for t in e['partes']:  # lejos de las torres, que ensucian la medida de lo que tienen al lado
            if t.get('fijo'): q = np.array(t['r'][0]); c0 = q.mean(0); m &= np.hypot(X - c0[0], Y - c0[1]) > np.hypot(*(q - c0).T).max() + 1.2
        v = z[m & (z > 2.5)]  # con una o dos medidas manda el Catastro: puede ser la torre del vecino
        if len(v) > 2: p['p'] = plantas(float(np.median(v)) - (1 if len(v) > 12 else 0)); p['n'] = len(v)
    for p in e['partes']:  # los recortes junto a una torre siguen al trozo mayor del que salieron
        L = [q for q in e['partes'] if q.get('de') and q.get('de') == p.get('de') and q.get('n')]
        if L and p.get('n', 0) < 12: p['p'] = max(L, key=lambda q: q['n'])['p']

LAD, OCRE, CLARO, PIEDRA, REV = '#a87a55', '#b58c62', '#c4a47c', '#b3a78f', '#cbbd9f'
FICHA = lambda color, patron='PPPVPPP', mat='ladrillo': dict(mat=mat, color=color, ante=color, bajo=color, comercio=False, patron=patron, imposta=1, ciego=1)
c = lambda e, i: e['partes'][i]
# 1. La Seo: torre barroca de unos 90 m (documentada; el láser la corta a 40), cimborrio mudéjar y pináculos
e = E['6938601XM7163H']; e['ficha'] = FICHA(OCRE); aro, eje, ci, li = c(e, 15), c(e, 12), c(e, 17), c(e, 18); nave = c(e, 13)
aro['r'] = aro['r'][:1]; e['partes'].remove(eje); torre(e, rect(-971.8, 1034.6, 35, 11.4, 11.4), 40, tipo='torre', estilo='seo', cima=90)
ci['p'], ci['fijo'] = plantas(33), 1; li['p'], li['fijo'] = plantas(39), 1; remate(e, li, 'cupula', lados=8, alto=5.7, color='#8f7f66', linterna=2.2); remate(e, ci, 'pinaculos', color=LAD, alto=3.4); remate(e, nave, 'pinaculos', color=LAD, alto=3.8, cada=9)
# 2. La Magdalena: torre mudéjar de 45 m
e = E['7135401XM7173E']; e['ficha'] = FICHA(LAD); torre(e, rect(-808.6, 752.4, -31, 7.6, 7.6), 37, tipo='torre', estilo='mudejar', cima=45)
# 3. San Miguel de los Navarros: torre en el lado norte y capilla con cimborrio
e = E['6932201XM7163D']; e['ficha'] = FICHA(OCRE); torre(e, rect(-1007.6, 433, -12, 5.6, 5.6), 22, tipo='torre', estilo='mudejar', cima=27); torre(e, [[round(-1008.4 + 4.6 * math.cos(math.radians(a)), 3), round(411.2 + 4.6 * math.sin(math.radians(a)), 3)] for a in range(22, 382, 45)], 12, tipo='cupula', lados=8, alto=2.6, color='#9a8468', linterna=.8)
# 4. San Gil: torre de 36 m
e = E['6635402XM7163F']; e['ficha'] = FICHA(LAD); q = c(e, 14); q['p'], q['fijo'] = plantas(28), 1; remate(e, q, 'torre', estilo='mudejar', cima=36)
# 5. Teatro Romano: la nave de chapa pasa a ser cubierta translúcida sobre las gradas
e = E['6735602XM7163F']; e['ficha'] = FICHA('#b9ae9b', 'PVPPV', 'revoco'); lote = c(e, 7); e['partes'].remove(lote); otra = E['6735614XM7163F']; d['edificios'].remove(otra); R.append(dict(ref=e['ref'], parte=None, tipo='teatro', centro=[-1096.4, 711.7], radio=52, de=121, a=299, alto=20, suelo=e['suelo'], lotes=[lote['r'][0], otra['partes'][0]['r'][0]]))
# 6. Teatro Principal: caja escénica, sala curva y templete de la esquina
e = E['6635701XM7163F']; e['ficha'] = FICHA('#c9bda3', 'VVV', 'revoco') | dict(ciego=0); sala = c(e, 0); torre(e, [[-1255.6, 704.7], [-1242.9, 696.7], [-1234.6, 711], [-1249.2, 720.1]], 25, tipo='cornisa', color='#a9a79f', vuelo=.4)
R.append(dict(ref=e['ref'], parte=sala, tipo='boveda', c=[-1233.4, 699], radio=[12.5, 9], giro=-58, alto=3.4, color='#75777a')); R.append(dict(ref=e['ref'], parte=sala, tipo='templete', c=[-1219.4, 704.4], radio=2.7, alto=5.5, color='#cfccc2', tapa='#a9aeb0'))
# 7. San Carlos: galería de arquillos bajo el alero y linterna
e = E['7034201XM7173C']; e['ficha'] = FICHA(LAD, 'VPV'); remate(e, c(e, 11), 'galeria', color=LAD); q = c(e, 10); q['p'], q['fijo'] = plantas(24), 1; remate(e, q, 'torre', estilo='baja', cima=29); q = c(e, 0); remate(e, q, 'cupula', lados=4, alto=3, color='#5b6268', linterna=0)
# 8. San Nicolás y Santo Sepulcro: torreones de la muralla romana al Coso Bajo y campanario
e = E['7237409XM7173E']; e['ficha'] = FICHA(CLARO, 'PVP'); q = c(e, 12); q['p'], q['fijo'] = plantas(19), 1; remate(e, q, 'espadana', color=LAD, alto=4.6)
for x, y in ((-648.8, 919), (-646, 899.4), (-644.8, 882)): R.append(dict(ref=e['ref'], parte=c(e, 15), tipo='torreon', c=[x, y], radio=4.6, alto=14.5, color=PIEDRA))
# 9. Centro de Historias (San Agustín): torre y fachada barroca
e = E['7434216XM7173C']; e['ficha'] = FICHA('#b9936a', 'PVPP'); q = c(e, 3); q['p'], q['fijo'] = plantas(19), 1; remate(e, q, 'torre', estilo='baja', cima=25); remate(e, c(e, 2), 'fronton', hacia=[-1, .45], color=CLARO, alto=5)
# Los demás
e = E['7425703XM7172C']; e['ficha'] = FICHA('#a56f55', 'PPV'); R.append(dict(ref=e['ref'], parte=c(e, 1), tipo='abanico', c=[-452.9, -358.8], radio=20.8, de=-28, a=72, alto=13, borde=8.6, color='#7f8a92'))
e = E['6732401XM7163D']; e['ficha'] = FICHA(LAD, 'PVPP'); remate(e, c(e, 1), 'espadana', color=LAD, alto=5.2, en=[-1212, 498])
e = E['6735601XM7163F']; e['ficha'] = FICHA('#a9674c', 'PVPP')
for x, y in ((-1060.8, 740.4), (-1048.2, 733.4)): torre(e, rect(x, y, -30, 5.8, 5.8), 31, tipo='torre', estilo='romanica', cima=38.4)
e = E['6737505XM7163H']; e['ficha'] = FICHA(CLARO, 'PPV'); remate(e, c(e, 3), 'cupula', lados=8, alto=3, color='#9c866b', linterna=1); remate(e, c(e, 1), 'fronton', hacia=[-.8, -.6], color=CLARO, alto=3)
e = E['6738122XM7163H']; e['ficha'] = FICHA('#b7b3aa', 'VVP', 'revoco') | dict(ciego=0); remate(e, c(e, 4), 'lucernario', c=[-1256.6, 988.2], color='#5d6f78')
e = E['6937401XM7163H']; e['ficha'] = FICHA('#ad7f58', 'VPV') | dict(ciego=0)
for i in (0, 2, 4): remate(e, c(e, i), 'galeria', color='#ad7f58')
e = E['7434217XM7173C']; e['ficha'] = FICHA(CLARO, 'PPVP'); remate(e, c(e, 3), 'cupula', lados=8, alto=2.6, color='#9c866b', linterna=.8)
e = E['7534501XM7173D']; e['ficha'] = FICHA('#c9c8c2', 'PPV', 'revoco'); R.append(dict(ref=e['ref'], parte=c(e, 0), tipo='pliegue', q=[[-354.3, 657.2], [-354, 640.5], [-339.6, 636.8], [-331.4, 658.1]], c=[-343.7, 649.4], alto=13.8, borde=8, color='#c3c8c8'))

for e in d['edificios']:
    if 'ficha' in e: mide(e); e['alto'] = d['bajo'] + d['planta'] * (max(p['p'] for p in e['partes']) - 1)
k, de = 0, {}
for i, e in enumerate(d['edificios']):
    for p in e['partes']: de[id(p)] = (k, i, p, e); k += 1
faltan = 0
for r in R:
    p = r.pop('parte'); r['e'] = next(i for i, e in enumerate(d['edificios']) if e['ref'] == r['ref'])
    if p is None: continue
    if id(p) not in de:  # la parte se partió al separar una torre: vale el trozo mayor que quede bajo el remate o, si no, el mayor
        T = [p2 for e in (E[r['ref']],) for p2 in e['partes'] if not p2.get('fijo')]; q = r.get('c'); L = [t for t in T if q and dentro(t['r'][0], np.array([q[0]]), np.array([q[1]]))[0]] or T; p = max(L, key=lambda t: abs(area(t['r'][0]))); faltan += 1
    k, _, p, e = de[id(p)]; r.update(k=k, z=e['suelo'] + d['bajo'] + d['planta'] * (p['p'] - 1), suelo=e['suelo']); r['r'] = p['r'][0]
for e in d['edificios']:
    for p in e['partes']: [p.pop(a, None) for a in ('fijo', 'de', 'n')]
d['singulares'] = 1
json.dump(d, open(F, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False); json.dump(R, open(os.path.join(DATOS, 'remates.json'), 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(len(R), 'remates en', len({r['ref'] for r in R}), 'edificios;', sum(len(e['partes']) for e in d['edificios']), 'volúmenes; recolocados', faltan)
for r in R: print(r['tipo'], r.get('estilo', ''), 'e', r['e'], 'k', r.get('k'), 'z', round(r.get('z', 0) - r['suelo'], 1))
