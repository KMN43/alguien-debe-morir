import numpy as np, sys, os, random, math

from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from util import dilate

E = sys.argv[1]            # carpeta escape

SC = os.path.dirname(os.path.abspath(__file__))

OUT = os.path.join(E, 'v2'); CR = os.path.join(OUT, 'pixellab-crudo')

W, H, N = 128, 64, 8

def rgb(h): return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

SKY = (35, 26, 22)



raw = [np.array(Image.open(f'{E}/pixellab-crudo/{i}.png').convert('RGBA')) for i in range(9)]

B = [np.array(Image.open(f'{E}/b{i}.png').convert('RGBA')) for i in range(8)]

vans = [np.array(Image.open(f'{SC}/furgo-sin-humo/van{i}.png')) for i in range(8)]

VX, VY = 14, -3

PIPE = (43, 48)



# --- reconstruir el fondo original (sin furgo ni humo) ---

cov = []

for i in range(8):

    c = np.zeros((H, W), bool); r = raw[i+1]

    ys, xs = np.where(r[:, :, 3] > 0)

    for y, x in zip(ys, xs):

        yy, xx = y+VY, x+VX

        if 0 <= yy < H and 0 <= xx < W: c[yy, xx] = True

    cov.append(dilate(c, 1))

def recon(rows, speed, width):

    strip = np.zeros((len(rows), width, 4), np.uint8); got = np.zeros((len(rows), width), bool)

    for i in range(8):

        for k, y in enumerate(rows):

            for x in range(W):

                if not cov[i][y, x]:

                    u = (x + speed*i) % width

                    if not got[k, u]: strip[k, u] = B[i][y, x]; got[k, u] = True

    return strip, got

sky, gs = recon(range(0, 30), 0, W)

sky[~gs] = SKY + (255,)

bld, gb = recon(range(30, 46), 2, W + 14)

# rellena huecos de edificios con el vecino de la izquierda

for k in range(bld.shape[0]):

    for u in range(bld.shape[1]):

        if not gb[k, u]: bld[k, u] = bld[k, u-1]

road = np.zeros((18, W, 4), np.uint8); road[:] = (63, 58, 54, 255); road[0] = (95, 90, 80, 255)

def orig_bg(f):

    im = np.zeros((H, W, 4), np.uint8)

    im[0:30] = sky

    for k in range(16):

        im[30+k] = bld[k, [(x + 2*f) % (W+14) for x in range(W)]]

    im[46:] = road

    for x in range(W):

        if ((x + 8*f) % 16) < 8: im[56:58, x] = (200, 178, 124, 255)

    return im



# --- humo ---

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

def blobs_draw(img, blobs, cols, keep, ox, oy):

    """blobs: lista (cx,cy,r). cols: (sombra, medio, luz). keep: fracción 0..1 que queda (dither)."""

    if not blobs: return

    x0 = int(min(b[0]-b[2] for b in blobs))-1; x1 = int(max(b[0]+b[2] for b in blobs))+2

    y0 = int(min(b[1]-b[2] for b in blobs))-1; y1 = int(max(b[1]+b[2] for b in blobs))+2

    for y in range(max(0, y0), min(H, y1)):

        for x in range(max(0, x0), min(W, x1)):

            best = None

            for cx, cy, r in blobs:

                d = math.hypot(x+0.5-cx, (y+0.5-cy)*1.15)

                if d <= r:

                    v = (y+0.5-cy)/max(r, 0.5)

                    if best is None or v < best: best = v

            if best is None: continue

            if keep < 1 and BAYER[((y-oy)//2) % 4, ((x-ox)//2) % 4] >= keep: continue

            c = cols[2] if best < -0.35 else (cols[0] if best > 0.45 else cols[1])

            img[y, x] = c + (255,)



def exhaust(img, f, drift, dens=1.0, seed=1, rise=1.9):

    """bocanadas que salen del tubo; vida 8 fotogramas -> bucle exacto."""

    px, py = PIPE

    puffs = []

    for age in range(7, -1, -1):

        e = (f - age) % 8

        rnd = random.Random(seed*100 + e)

        big = (e % 2 == 0)

        jx = rnd.uniform(-1, 1); jy = rnd.uniform(-0.7, 0.7)

        x = px - 3 - age*drift + jx

        y = py - 1.5 - age*rise - 0.1*age*age + jy

        r = ((2.6 + age*0.95) if big else (1.7 + age*0.6))*dens

        if age < 3:

            bl = [(x, y, r), (x+r*0.5, y+r*0.25, r*0.7)]

        else:

            k = age-3

            sub = r*(0.62 - 0.06*k)

            spread = r*(0.45 + 0.12*k)

            bl = []

            for j in range(3):

                a = rnd.uniform(0, 2*math.pi)

                bl.append((x+math.cos(a)*spread + k*0.6, y+math.sin(a)*spread*0.8 - k*0.4, sub*rnd.uniform(0.85, 1.15)))

        keep = [1, 1, 1, 1, 1, 0.8, 0.55, 0.3][age]

        if age <= 1: cols = ((50, 44, 40), (76, 76, 75), (101, 100, 96))

        elif age <= 4: cols = ((63, 58, 54), (95, 90, 80), (143, 136, 120))

        else: cols = ((76, 76, 75), (114, 112, 109), (154, 147, 137))

        puffs.append((bl, cols, keep, int(x), int(y)))

    for bl, cols, keep, ox, oy in puffs:   # las viejas primero (detrás)

        blobs_draw(img, bl, cols, keep, ox, oy)



def plume(img, f, bx, by, h, lean, rmax, cols):

    """columna de humo lejano que sube en bucle."""

    sp = 4.0

    nb = int(h/sp)+2

    for k in range(nb, -1, -1):

        s = (k + f/8.0)*sp

        t = s/h

        if t > 1.05: continue

        x = bx - lean*t**1.6

        y = by - s

        r = 1.5 + rmax*t**0.8

        keep = 1.0 if t < 0.7 else max(0.0, 1 - (t-0.7)*2.6)

        blobs_draw(img, [(x, y, r), (x-r*0.6, y+r*0.3, r*0.7)], cols, keep, 0, 0)



def paste(img, spr, x, y):

    h, w = spr.shape[:2]

    for yy in range(h):

        for xx in range(w):

            X, Y = x+xx, y+yy

            if 0 <= X < W and 0 <= Y < H and spr[yy, xx, 3] > 128:

                img[Y, X] = spr[yy, xx]

def paste_van(img, f): paste(img, vans[f], VX, VY)



def save(name, frames):

    d = os.path.join(OUT, name); os.makedirs(d, exist_ok=True)

    strip = Image.new('RGBA', (W*N, H))

    for i, fr in enumerate(frames):

        im = Image.fromarray(fr); im.save(os.path.join(d, f'{i}.png')); strip.paste(im, (W*i, 0))

    strip.save(os.path.join(OUT, f'huida-v2-{name}.png'))



# ===== A: fondo de siempre, humo nuevo =====

fr = []

for f in range(N):

    im = orig_bg(f); exhaust(im, f, drift=7.5, seed=3); paste_van(im, f); fr.append(im)

save('a', fr)



# ===== capas nuevas =====

def load(n): return np.array(Image.open(os.path.join(CR, n)).convert('RGBA'))

# horizonte lejano (cielo1): silueta

c1 = load('cielo1.png')

sil = (np.abs(c1[:, :, :3].astype(int) - (42, 34, 48)).sum(2) > 12)

SX0 = 100   # trozo elegido del panorama

def skyline(img, dy=-5, col=(49, 40, 37), rim=(63, 55, 50)):

    for y in range(H):

        for x in range(W):

            sy = y - dy

            if 0 <= sy < 64 and sil[sy, (x+SX0) % 256]:

                top = sy == 0 or not sil[sy-1, (x+SX0) % 256]

                img[y, x] = (rim if top else col) + (255,)

            # ventana rota que deja ver cielo

def sky_base():

    im = np.zeros((H, W, 4), np.uint8); im[:] = SKY + (255,)

    im[0:30] = sky   # luna y estrellas de la huida B

    return im



def recolor_ruins(spr, seed, lit=1, darken=0.62):

    rnd = random.Random(seed)

    out = spr.copy()

    a = out[:, :, 3] > 128

    rgbf = out[:, :, :3].astype(float)

    lum = rgbf.mean(2)

    bright = (lum > 150) & a       # ventanas iluminadas -> rotas/oscuras

    out[:, :, :3] = np.clip(rgbf*darken + np.array([6, 2, 0]), 0, 255).astype(np.uint8)

    ys, xs = np.where(bright)

    for y, x in zip(ys, xs): out[y, x, :3] = (22, 17, 14)

    # unas pocas ventanas con luz tenue

    pts = list(zip(ys, xs)); rnd.shuffle(pts)

    for y, x in pts[:lit]: out[y, x, :3] = (168, 105, 58)

    return out



def jag(spr, seed, depth=6):

    """muerde el tejado: borde superior irregular y algún hueco."""

    rnd = random.Random(seed); out = spr.copy(); h, w = out.shape[:2]

    cut = 0

    for x in range(w):

        cut = max(0, min(depth, cut + rnd.choice([-2, -1, 0, 0, 1, 2])))

        col = np.where(out[:, x, 3] > 128)[0]

        if len(col): out[col[0]:col[0]+cut, x, 3] = 0

    return out



def segments(spr):

    a = (spr[:, :, 3] > 128).any(0); segs = []; x = 0; w = len(a)

    while x < w:

        if a[x]:

            s = x

            while x < w and a[x]: x += 1

            segs.append((s, x))

        else: x += 1

    return segs



def rubble(img, x0, x1, ybase, seed, cols=((59, 45, 37), (93, 74, 56), (35, 26, 22))):

    rnd = random.Random(seed)

    for x in range(x0, x1):

        hgt = rnd.choice([1, 1, 2, 2, 3])

        for k in range(hgt):

            y = ybase - 1 - k

            if 0 <= y < H: img[y, x % W] = rnd.choice(cols[:2]) + (255,)



# --- B: ruinas bajas (ruinas3) en tira de 64 px ---

r3 = load('ruinas3.png')

segsB = segments(r3)

def build_tile(width, sprites_x, src, seed, darken, lit):

    tile = np.zeros((H, width, 4), np.uint8)

    rnd = random.Random(seed)

    for (s, e), x in sprites_x:

        spr = src[:, s:e]

        rows = np.where((spr[:, :, 3] > 128).any(1))[0]

        spr = spr[rows[0]:rows[-1]+1]

        spr = jag(recolor_ruins(spr, rnd.randint(0, 999), lit=lit, darken=darken), rnd.randint(0, 999))

        h = spr.shape[0]

        for yy in range(h):

            for xx in range(spr.shape[1]):

                X = (x+xx) % width; Y = 46 - h + yy

                if 0 <= Y < H and spr[yy, xx, 3] > 128: tile[Y, X] = spr[yy, xx]

    return tile


# ======== capas del barrio en ruinas ========
SMK = ((47, 40, 37), (63, 58, 54), (82, 78, 72))        # humo lejano, apagado
def ruin(spr, seed, night=0.5, holes=3, bite=12, soot=True):
    """oscurece de noche, ennegrece de hollín, muerde el tejado y abre boquetes."""
    rnd = random.Random(seed); out = spr.copy(); h, w = out.shape[:2]
    a = out[:, :, 3] > 128
    f = out[:, :, :3].astype(float)
    lum = f.mean(2)
    # ventanas claras -> reventadas y oscuras
    win = (lum > 175) & a
    f = f*night + np.array([4, 1, 0])
    f[win] = (22, 17, 14)
    if soot:   # hollín: manchas que suben desde las ventanas
        for y in range(h):
            for x in range(w):
                if a[y, x] and rnd.random() < 0.05:
                    for k in range(rnd.randint(2, 6)):
                        if y-k >= 0 and a[y-k, x]: f[y-k, x] *= 0.6
    out[:, :, :3] = np.clip(f, 0, 255).astype(np.uint8)
    # tejado mordido: perfil irregular con caídas fuertes
    cut = rnd.randint(0, bite//2)
    for x in range(w):
        if rnd.random() < 0.12: cut = rnd.randint(0, bite)
        else: cut = max(0, min(bite, cut + rnd.choice([-2, -1, 0, 1, 2])))
        col = np.where(out[:, x, 3] > 128)[0]
        if len(col): out[col[0]:col[0]+cut, x, 3] = 0
    # boquetes que dejan ver el cielo
    for _ in range(holes):
        cx = rnd.uniform(2, w-2); cy = rnd.uniform(2, h*0.55); rx = rnd.uniform(1.5, 4); ry = rx*rnd.uniform(0.7, 1.3)
        for y in range(h):
            for x in range(w):
                d = ((x-cx)/rx)**2 + ((y-cy)/ry)**2
                if d < 1: out[y, x, 3] = 0
                elif d < 1.8 and out[y, x, 3] > 128: out[y, x, :3] = (out[y, x, :3]*0.55).astype(np.uint8)
    # borde del derrumbe más oscuro
    al = out[:, :, 3] > 128
    for x in range(w):
        col = np.where(al[:, x])[0]
        if len(col): out[col[0], x, :3] = (out[col[0], x, :3]*0.6).astype(np.uint8)
    return out

def crop_seg(src, x0, x1, top=None, bottom=None):
    spr = src[:, x0:x1].copy()
    rows = np.where((spr[:, :, 3] > 128).any(1))[0]
    t = rows[0] if top is None else top; b = rows[-1] if bottom is None else bottom
    return spr[t:b+1]

def layer_paste(tile, spr, x, base):
    h, w = spr.shape[:2]; TW = tile.shape[1]
    for yy in range(h):
        for xx in range(w):
            if spr[yy, xx, 3] > 128:
                Y = base - h + yy
                if 0 <= Y < H: tile[Y, (x+xx) % TW] = spr[yy, xx]

def scroll(img, tile, off):
    TW = tile.shape[1]
    idx = [(x + off) % TW for x in range(W)]
    t = tile[:, idx]
    m = t[:, :, 3] > 128
    img[m] = t[m]

def dashes(img, f, speed, period, length):
    for x in range(W):
        if ((x + speed*f) % period) < length: img[56:58, x] = (200, 178, 124, 255)
def road_draw(img, rubble_seed=None, speed=0, f=0):
    img[46:] = road

def street_smoke(img, f, speed, period, seed, y0=36, y1=46, keep=0.5):
    """bancos de humo bajo en la calle que pasan con el barrio."""
    rnd = random.Random(seed)
    banks = [(rnd.uniform(0, period), rnd.uniform(y0, y1), rnd.uniform(3, 6)) for _ in range(max(2, period//20))]
    for bx, by, r in banks:
        for rep in (-1, 0, 1, 2):
            x = bx + rep*period - speed*f
            if -10 < x < W+10:
                blobs_draw(img, [(x, by, r), (x+r, by+1, r*0.8), (x-r, by+1.5, r*0.7)], ((47, 40, 37), (63, 58, 54), (82, 78, 72)), keep, int(bx), 0)

def building_plume(img, f, x, base_y, h, lean, rmax, cols=((63, 58, 54), (82, 78, 72), (101, 100, 96))):
    plume(img, f, x, base_y, h, lean, rmax, cols)

def ash(img, f, seed, n=14, vx=5, vy=1.5):
    rnd = random.Random(seed)
    for j in range(n):
        e = j % 8; age = (f - e) % 8
        x0 = rnd.uniform(0, W+40); y0 = rnd.uniform(-4, 40)
        x = int(x0 - vx*age); y = int(y0 + vy*age + (age % 2))
        if 0 <= x < W and 0 <= y < H and age < 7:
            img[y, x] = ((154, 147, 137) if j % 3 else (101, 100, 96)) + (255,)

# ---------- B: barrio abandonado (bloques de ladrillo de 4-5 plantas) ----------
rb1 = load('ruinas-barrio1.png')
objs = load('calle-objetos.png')
def obj(x0, x1):
    o = objs[:, x0:x1].copy(); o[36:] = 0
    rows = np.where((o[:, :, 3] > 128).any(1))[0]; o = o[rows[0]:rows[-1]+1]
    # farola apagada: lo amarillo/crema pasa a gris oscuro
    f = o[:, :, :3].astype(int)
    lamp = (f[:, :, 0] > 150) & (f[:, :, 2] < 150)
    o[lamp, :3] = (63, 58, 54)
    o[:, :, :3] = (o[:, :, :3]*0.7).astype(np.uint8)
    return o
TREE, LAMP, DUMP, FENCE = obj(8, 31), obj(32, 46), obj(76, 96), obj(97, 132)

TB = np.zeros((H, 64, 4), np.uint8)    # tira de 64 px, va a 8 px/fotograma
segs = [(1, 24), (61, 80), (146, 170)]
x = 0
for i, (s0, s1) in enumerate(segs):
    spr = crop_seg(rb1, s0, s1)
    spr = spr[max(0, spr.shape[0]-32):]       # solo las plantas de abajo: más bajo y lejano
    spr = ruin(spr, 40+i, night=0.42, holes=2, bite=10)
    layer_paste(TB, spr, x, 46); x += spr.shape[1] + 0
PB = np.zeros((H, 96, 4), np.uint8)    # objetos de la acera, 12 px/fotograma
layer_paste(PB, TREE, 4, 47); layer_paste(PB, LAMP, 40, 47); layer_paste(PB, DUMP, 60, 47)

def variant_b():
    fr = []
    for f in range(N):
        im = sky_base()
        plume(im, f, 64, 34, 30, 12, 4, SMK)
        skyline(im)
        # humo que sale de los bloques (se mueve con ellos)
        bl = np.zeros_like(im); bl[:] = 0
        scroll(im, TB, 8*f)
        for bx, by, hh in ((44, 26, 22),):
            for rep in (0, 64, 128):
                X = bx + rep - (8*f) % 64
                if -20 < X < W+10: plume(im, f, X, by, hh, 9, 3.5, ((50, 44, 40), (63, 58, 54), (82, 78, 72)))
        street_smoke(im, f, 8, 64, 5, y0=41, y1=46, keep=0.3)
        im[46:] = road
        scroll(im, PB, 12*f)   # (los objetos se pegan sobre la acera)
        dashes(im, f, 16, 64, 20)
        exhaust(im, f, drift=9, seed=5); paste_van(im, f)
        fr.append(im)
    return fr
save('b', variant_b())

# ---------- C: barrio arrasado, más rápido, con ceniza ----------
rb2 = load('ruinas-barrio2-a.png')
TC = np.zeros((H, 128, 4), np.uint8)   # 16 px/fotograma
spr = rb2[:, 0:128].copy()
spr = spr[6:46]                        # 40 px de alto
# trocear en bloques y arruinar cada uno distinto
for i, (s0, s1) in enumerate([(0, 26), (26, 52), (52, 76), (76, 102), (102, 128)]):
    piece = ruin(spr[:, s0:s1], 70+i, night=0.5, holes=3, bite=16)
    layer_paste(TC, piece, s0, 46)
# hueco de escombros en la costura del bucle
for x in list(range(124, 128)) + list(range(0, 4)):
    TC[:, x, 3] = 0
rubble(TC, 122, 134, 46, 9)

def variant_c():
    fr = []
    for f in range(N):
        im = sky_base()
        plume(im, f, 30, 30, 30, 14, 4.5, SMK)
        plume(im, f, 96, 32, 28, 12, 4, SMK)
        skyline(im)
        scroll(im, TC, 16*f)
        for bx, by, hh in ((14, 16, 20), (80, 14, 22)):
            for rep in (0, 128):
                X = bx + rep - 16*f
                if -20 < X < W+10: plume(im, f, X, by, hh, 12, 4, ((50, 44, 40), (63, 58, 54), (82, 78, 72)))
        street_smoke(im, f, 16, 128, 8, y0=40, y1=46, keep=0.35)
        im[46:] = road
        dashes(im, f, 24, 64, 24)
        ash(im, f, 4)
        exhaust(im, f, drift=11, seed=9, dens=1.1); paste_van(im, f)
        fr.append(im)
    return fr
save('c', variant_c())
print('ok')
