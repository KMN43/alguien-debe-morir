"""Recortes de mapa para la guía de estilo: día (sin llamas ni texto) y noche con luz que respeta los edificios.
Uso: python mapa_guia.py   (escribe mapa-*.png y vista.png aquí al lado)"""
import os, sys, math, random
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); MB = os.path.join(AQUI, '..', 'mapa-barrio')
sys.argv = ['dibuja.py', os.path.join(MB, 'datos.json.gz'), 'x.png', '888', '--web']
src = open(os.path.join(MB, 'dibuja.py'), encoding='utf-8').read().replace("exec(open(__file__.replace('dibuja.py', 'apocalipsis.py'), encoding='utf-8').read())", '')
__file__ = os.path.join(MB, 'dibuja.py'); exec(src)
apo = open(os.path.join(MB, 'apocalipsis.py'), encoding='utf-8').read(); apo = apo[:apo.index('# ---------- fuego y humo')].replace('SOS if k % 3 == 0 else EQUIS', 'EQUIS')
exec(apo)
if '--vista' in sys.argv[0:] or os.environ.get('VISTA'): im.save(os.path.join(AQUI, 'vista.png')); sys.exit()

# ---------- máscaras: edificio entero, fachada (pared) y azotea, con un id por edificio ----------
TODO = np.zeros((H, W), bool); PARED = np.zeros((H, W), bool); TECHO = np.zeros((H, W), bool); IDE = np.zeros((H, W), int); EST = {}
for k, (m, x0, y0, n, est, ident, area, trocea, ang) in enumerate(piezas):
    if est == 'ruina': continue
    h, w = m.shape; X0, Y0, X1, Y1 = max(x0, 0), max(y0, 0), min(x0 + w, W), min(y0 + h, H)
    if X1 <= X0 or Y1 <= Y0: continue
    loc = np.s_[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; te = desp(m, 0, -n); to = m.copy()
    for j in range(1, n + 1): to |= desp(m, 0, -j)
    TODO[Y0:Y1, X0:X1] |= to[loc]; TECHO[Y0:Y1, X0:X1] |= te[loc]; PARED[Y0:Y1, X0:X1] |= (to & ~te)[loc]; IDE[Y0:Y1, X0:X1][to[loc]] = k + 1; EST[k + 1] = est
PARED &= ~TECHO

# ---------- recorte ----------
CX, CY, CW, CH = int(os.environ.get('CX', 250)), int(os.environ.get('CY', 200)), 240, 160
sl = np.s_[CY:CY + CH, CX:CX + CW]
def humo(a, x, y, largo, fuerza, noche=False, seed=0):
    """Humo con tramado: más grande y más claro (deja ver el mapa) que el de la lámina."""
    rnd = random.Random(seed); n = int(largo / 4); puffs = []
    for k in range(n):
        t = k / n; r = (4 + 30 * t ** .8) * fuerza; b = .62 + .10 * math.sin(k * .5 + x)
        puffs.append((x + math.cos(b) * t * largo + rnd.gauss(0, r * .28), y + math.sin(b) * t * largo - 7 * (1 - t) + rnd.gauss(0, r * .28), r * rnd.uniform(.75, 1.1), t))
    h_, w_ = a.shape[:2]; YY, XX = np.mgrid[0:h_, 0:w_]
    for X, Y, r, t in puffs[::-1]:
        d = np.hypot(XX - X, YY - Y) / r; dens = np.clip((1.05 - d) * 2, 0, 1) * (1 - t) ** .9 * .5
        m_ = dens > BAYER[YY % 4, XX % 4]; luz_ = ((XX - X) + (YY - Y)) / r
        if noche:
            c0 = hx('#3a2a26') * (1 - t) + hx('#1d1c24') * t; abajo = np.clip(1 - t * 2.2, 0, 1)
            a[m_] = c0; a[m_ & (luz_ > .2) & (abajo > .3)] = hx('#8a3f22') * abajo + c0 * (1 - abajo)
            a[m_ & (luz_ > .55) & (abajo > .55)] = hx('#c75a26')
        else:
            c0 = hx('#4a403a') * (1 - t) + hx('#9a8f7e') * t; a[m_] = c0; a[m_ & (luz_ < -.35)] = c0 * .55 + hx('#b5a88f') * .45; a[m_ & (luz_ > .6)] = c0 * .78
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
dia = np.array(im).astype(float)[sl].copy()
todo, pared, techo, ide = TODO[sl], PARED[sl], TECHO[sl], IDE[sl]
libre = ~todo
YY, XX = np.mgrid[0:CH, 0:CW]
# incendios del recorte: edificios quemados grandes
cands = [k for k in np.unique(ide) if k and EST.get(k) == 'quemado' and (ide == k).sum() > 60]
random.seed(4); random.shuffle(cands); fuegos = cands[:3]
cent = lambda k: tuple(np.argwhere(ide == k).mean(0)[::-1])
dia_h = dia.copy()
for i, k in enumerate(fuegos): x, y = cent(k); humo(dia_h, x, y, 150 - i * 35, 1.15 - i * .2, seed=i)

# ---------- noche ----------
lum = (dia @ np.array([.3, .55, .15])) / 255
RAMPA = np.array([hx(c) for c in ('#0b0d14', '#11151f', '#171d2a', '#1f2736', '#2a3444', '#384457')])
noche = RAMPA[np.clip((lum * 6.5 - .6).astype(int), 0, 5)]
noche[techo & (lum > .55)] = hx('#26303f')
CAL = {'fuego': np.array([1.0, .52, .22]), 'foco': np.array([.92, .95, 1.0]), 'base': np.array([1.0, .78, .42]), 'ventana': np.array([1.0, .74, .32])}
NIV = [.0, .42, .68, .95]
luz = np.zeros((CH, CW)); col = np.zeros((CH, CW, 3))
def visible(sx, sy, R, cono=None):
    """Píxeles que ve una luz a pie de calle: rayos que se paran en el primer edificio. La fachada que da a la luz se ilumina; la azotea, no."""
    v = np.zeros((CH, CW), bool); nr = int(R * 7)
    for i in range(nr):
        a = i / nr * 2 * math.pi
        if cono and abs((a - cono[0] + math.pi) % (2 * math.pi) - math.pi) > cono[1]: continue
        dx, dy = math.cos(a), math.sin(a); x, y = sx + .5, sy + .5
        for _ in range(int(R * 1.5)):
            xi, yi = int(x), int(y)
            if not (0 <= xi < CW and 0 <= yi < CH) or math.hypot(x - sx, y - sy) > R: break
            if todo[yi, xi]:
                if not pared[yi, xi]: break   # azotea: la luz no sube
                v[yi, xi] = True; x += dx * .5; y += dy * .5; continue   # la fachada entera se ilumina
            v[yi, xi] = True; x += dx * .5; y += dy * .5
    return v
YY, XX = np.mgrid[0:CH, 0:CW]
def pon_luz(v, sx, sy, R, c):
    d = np.hypot(XX - sx, YY - sy) / R
    f = np.clip(1 - d, 0, 1) ** 1.6; f = np.floor(f * 8 + BAYER[YY % 4, XX % 4]) / 8 * v   # caída gradual, tramada en 8 pasos
    mejor = f > luz; luz[mejor] = f[mejor]; col[mejor] = CAL[c]
def fuente(k):
    """Puntos de la fachada de un edificio que dan a la calle."""
    b = (ide == k) & (desp(libre, 0, 1) | desp(libre, 1, 0) | desp(libre, -1, 0) | desp(libre, 0, -1)); p = np.argwhere(b); random.shuffle(p := list(p)); return p[:14]
for k in fuegos:
    R = 40
    for y, x in fuente(k):
        for oy, ox in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= y + oy < CH and 0 <= x + ox < CW and libre[y + oy, x + ox]: pon_luz(visible(x + ox, y + oy, R), x, y, R, 'fuego'); break
    m = (ide == k) & techo; ember = m & (BAYER[YY % 4, XX % 4] < .3)
# controles y coches con faros: busca puntos libres de calle
anch = libre.copy()
for _ in range(3): anch &= desp(anch, 1, 0) & desp(anch, -1, 0) & desp(anch, 0, 1) & desp(anch, 0, -1)
calles = np.argwhere(anch & (XX > 20) & (XX < CW - 20) & (YY > 15) & (YY < CH - 15)); random.seed(9)
FOCOS = [tuple(calles[random.randrange(len(calles))])[::-1] for _ in range(2)]
for x, y in FOCOS: pon_luz(visible(x, y, 34), x, y, 34, 'foco')
FAROS = []
for _ in range(3):
    x, y = calles[random.randrange(len(calles))][::-1]; a = random.random() * 6.28; FAROS.append((x, y, a)); pon_luz(visible(x, y, 26, (a, .3)), x, y, 26, 'foco')
img_n = noche.copy(); lv = np.minimum(luz * 1.1, 1)[..., None]
img_n = np.where(luz[..., None] > 0, noche * (1 - lv) + dia * col * lv * 1.05, noche)
# fachadas iluminadas un punto más
img_n[(luz > 0) & pared] = np.minimum(img_n[(luz > 0) & pared] * 1.15, 255)
# edificios en llamas: brasas dentro, sin llama
for k in fuegos:
    m = (ide == k); img_n[m] = hx('#2a1612'); img_n[m & (BAYER[YY % 4, XX % 4] < .22)] = hx('#7a2a18'); img_n[m & (BAYER[YY % 4, XX % 4] < .06)] = hx('#d9622b')
# ventanas encendidas de otros refugios (en fachadas), y una hoguera en una azotea que ilumina solo su azotea
ks = [k for k in np.unique(ide) if k and EST.get(k) == 'ok' and (pared & (ide == k)).sum() > 25]; random.seed(2); random.shuffle(ks)
for k in ks[:4]:
    pv = np.argwhere(pared & (ide == k) & (XX % 3 == 0) & (YY % 2 == 0)); random.shuffle(pv := list(pv))
    for y, x in pv[:3]: img_n[y, x] = hx('#f2c14e'); 
for k in ks[4:5]:
    t = np.argwhere(techo & (ide == k));
    if not len(t): continue
    y, x = t[len(t) // 2]; m = techo & (ide == k); d = np.hypot(XX - x, YY - y)
    for r, f in ((10, .35), (6, .6), (3, .9)): s = m & (d + BAYER[YY % 4, XX % 4] * 2 < r); img_n[s] = noche[s] * (1 - f) + dia[s] * CAL['fuego'] * f
    img_n[y, x] = hx('#f2c14e'); img_n[y - 1, x] = hx('#e2702f')
for i, k in enumerate(fuegos): x, y = cent(k); humo(img_n, x, y, 150 - i * 35, 1.15 - i * .2, noche=True, seed=i)
# zombis: solo se adivinan donde hay luz
# imagen "toda iluminada" para que el juego pinte la luz que se mueve (nuestra base)
lleno = np.where(pared[..., None], np.minimum(dia * CAL['base'] * 1.1, 255), dia * CAL['base'])
sv = lambda a, n: Image.fromarray(a.clip(0, 255).astype('uint8')).save(os.path.join(AQUI, n))
sv(dia, 'mapa-dia-limpio.png'); sv(dia_h, 'mapa-dia.png'); sv(img_n, 'mapa-noche.png'); sv(noche, 'mapa-noche-base.png'); sv(lleno, 'mapa-luz.png')
mk = np.zeros((CH, CW, 3)); mk[todo] = (255, 0, 0); mk[pared] = (0, 255, 0); sv(mk, 'mapa-muros.png')
# casillas de refugio candidatas: puntos de calle amplios
print('ok', CX, CY, 'fuegos', len(fuegos))
# ---------- datos para la página: imágenes incrustadas (así funciona abriendo el archivo sin servidor) ----------
import base64, io, json as _j
def uri(n):
    b = io.BytesIO(); Image.open(os.path.join(AQUI, n)).save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
random.seed(21); pts = [tuple(int(v) for v in calles[random.randrange(len(calles))][::-1]) for _ in range(40)]
base = min(pts, key=lambda p: math.hypot(p[0] - CW * .45, p[1] - CH * .55))
cerca_ed = [p for p in pts if p != base and math.hypot(p[0] - base[0], p[1] - base[1]) > 50]
mont = sorted(cerca_ed, key=lambda p: p[0])[:1] + sorted(cerca_ed, key=lambda p: -p[0])[:1]
d = dict(w=CW, h=CH, base=base, montones=mont, dia=uri('mapa-dia.png'), noche=uri('mapa-noche.png'), luz=uri('mapa-luz.png'), muros=uri('mapa-muros.png'))
open(os.path.join(AQUI, 'mapas.js'), 'w', encoding='utf-8').write('/* Generado por mapa_guia.py. Datos: © OpenStreetMap contributors (ODbL) */\nwindow.MAPAS=' + _j.dumps(d) + ';\n')
print('base', base, 'montones', mont)
