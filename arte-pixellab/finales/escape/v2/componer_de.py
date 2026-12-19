# Variantes D y E: barrio de las fotos, carretera rota y atropello.
# Uso: python -X utf8 componer_de.py "<ruta a escape>"
import os, sys
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'componer.py'), encoding='utf-8').read()
exec(_src.split('# ===== A:')[0])
exec(_src[_src.index('# ===== capas nuevas'):_src.index('# ---------- B:')])

SPD_B, SPD_R = 16, 24          # fachadas+acera 16 px/f (tira 128), carretera 24 px/f (tira 192)

def night(spr, k=0.58, seed=1, soot=0.06, smash=0.35):
    """luz de luna: oscurece sin perder el color del ladrillo; ventanas oscuras, algunas reventadas, hollín."""
    rnd = random.Random(seed); out = spr.copy(); h, w = out.shape[:2]
    f = out[:, :, :3].astype(float)
    lum = f.mean(2)
    sat = f.max(2) - f.min(2)
    # motas naranjas dentro de ventanas (podrían leerse como fuego) -> oscuro
    orange = (f[:, :, 0] > 150) & (f[:, :, 2] < 90) & (f[:, :, 1] < 150) & (f[:, :, 1] > 60)
    m = f.mean(2, keepdims=True); f = m + (f - m)*1.35   # que el ladrillo conserve el color
    f = f*k + np.array([2, 0, 6])
    f[lum < 70] = (22, 17, 14)
    f[orange & (lum < 140)] = (22, 17, 14)
    grad = np.linspace(1.0, 0.82, h)[:, None]       # más sombra abajo
    f *= grad[:, :, None]
    for y in range(h):          # hollín encima de lo oscuro (ventanas)
        for x in range(w):
            if lum[y, x] < 70 and rnd.random() < soot:
                for j in range(1, rnd.randint(3, 7)):
                    if y-j >= 0: f[y-j, x] *= 0.55
    out[:, :, :3] = np.clip(f, 0, 255).astype(np.uint8)
    return out

def collapse(spr, x0, x1, depth, seed):
    """trozo de esquina derrumbado arriba: deja ver el cielo."""
    rnd = random.Random(seed); out = spr.copy()
    d = depth
    for x in range(x0, x1):
        d = max(2, min(depth+3, d + rnd.choice([-2, -1, 0, 1, 2])))
        dd = int(d * (1 - abs((x-(x0+x1)/2)/((x1-x0)/2))**3)) + 1
        out[:dd, x, 3] = 0
        if dd < out.shape[0]: out[dd, x, :3] = (out[dd, x, :3]*0.5).astype(np.uint8)
    return out

def obj2(x0, x1, unlit=False):
    o = OB2[:, x0:x1].copy(); o[44:] = 0
    al = o[:, :, 3] > 128
    rows = np.where(al.any(1))[0]; cols = np.where(al.any(0))[0]
    o = o[rows[0]:rows[-1]+1, cols[0]:cols[-1]+1]
    f = o[:, :, :3].astype(int)
    if unlit:
        lamp = (f[:, :, 0] > 150) & (f[:, :, 2] < 170)
        o[lamp, :3] = (50, 48, 46)
    o[:, :, :3] = (o[:, :, :3]*0.75).astype(np.uint8)
    return o
OB2 = load('calle-objetos2.png')
TREE1, LAMPB, LAMP, RUBBLE, DUMP, FENCE, TREE2 = obj2(3, 22), obj2(22, 40), obj2(40, 52, True), obj2(52, 66), obj2(66, 93), obj2(94, 134), obj2(134, 158)

# --- carretera rota (tira de 192 px que va a 24 px/f) ---
def road_tile(seed):
    rnd = random.Random(seed); RW = 192
    t = np.zeros((18, RW, 4), np.uint8); t[:] = (63, 58, 54, 255)
    t[0] = (95, 90, 80, 255)                          # bordillo
    for x in range(RW):                               # bordillo roto a trozos
        if rnd.random() < 0.12: t[0, x] = (47, 40, 37, 255)
    def put(x, y, c):
        if 0 <= y < 18: t[y, x % RW] = c + (255,)
    # parches de asfalto
    for _ in range(5):
        x0 = rnd.randint(0, RW); w = rnd.randint(8, 22); y0 = rnd.randint(2, 14); hh = rnd.randint(2, 4)
        for y in range(y0, y0+hh):
            for x in range(x0, x0+w): put(x, y, (70, 66, 60))
    # línea de carril borrada a trozos
    for d0 in range(0, RW, 32):
        if 40 < d0 < 70: continue                     # un tramo sin línea
        gone0 = rnd.randint(0, 14); gone1 = gone0 + rnd.choice([0, 0, 3, 5, 8])
        faded = rnd.random() < 0.35
        for x in range(d0, d0+14):
            if gone0 <= x-d0 < gone1: continue
            for y in (10, 11): put(x, y, (143, 136, 120) if faded else (200, 178, 124))
    # grietas
    for _ in range(9):
        x = rnd.randint(0, RW); y = rnd.randint(1, 17)
        for k in range(rnd.randint(5, 14)):
            put(x, y, (35, 30, 27)); x += 1; y += rnd.choice([-1, 0, 0, 1])
            y = max(1, min(17, y))
    # baches
    for _ in range(3):
        cx = rnd.randint(0, RW); cy = rnd.randint(4, 15); rx = rnd.randint(3, 5)
        for y in range(cy-2, cy+3):
            for x in range(cx-rx-1, cx+rx+2):
                d = ((x-cx)/rx)**2 + ((y-cy)/1.8)**2
                if d < 1: put(x, y, (30, 26, 24))
                elif d < 1.6: put(x, y, (82, 78, 72) if y < cy else (47, 40, 37))
    # tapa de alcantarilla
    cx, cy = rnd.randint(100, 160), 14
    for y in range(cy-2, cy+3):
        for x in range(cx-4, cx+5):
            d = ((x-cx)/4.2)**2 + ((y-cy)/2.2)**2
            if d < 1: put(x, y, (76, 76, 75) if (x+y) % 2 else (59, 55, 52))
            elif d < 1.5: put(x, y, (40, 36, 33))
    # escombros y cristales
    for _ in range(40):
        x = rnd.randint(0, RW); y = rnd.randint(1, 17)
        put(x, y, rnd.choice([(93, 74, 56), (59, 45, 37), (143, 136, 120), (154, 147, 137), (101, 100, 96)]))
    for _ in range(4):
        x = rnd.randint(0, RW); 
        for k in range(rnd.randint(3, 6)): put(x+k, rnd.choice([1, 2, 16, 17]), rnd.choice([(93, 74, 56), (122, 74, 44), (76, 76, 75)]))
    return t

# --- sangre ---
BLOOD = ((102, 20, 18), (138, 28, 22), (70, 14, 14))
def splat_van(van, seed):
    """mancha el morro, la rejilla, los faros y un poco el parabrisas."""
    rnd = random.Random(seed); v = van.copy()
    a = v[:, :, 3] > 0
    ys, xs = np.where(a)
    front = xs.max()
    for y, x in zip(ys, xs):
        dx = front - x
        if y < 22: continue
        p = 0.0
        if dx <= 3: p = 0.55              # morro y rejilla
        elif dx <= 9: p = 0.22 if y > 34 else 0.12   # faros, paragolpes, parabrisas
        elif dx <= 24 and y > 44: p = 0.06  # salpicadura a lo largo, abajo
        if rnd.random() < p:
            c = v[y, x, :3].astype(int)
            v[y, x, :3] = BLOOD[2] if c[0] > 100 and c[1] < 70 else rnd.choice(BLOOD[:2])
    # dos chorretones que caen del morro
    for k in range(2):
        x = front - rnd.randint(0, 2); y0 = rnd.randint(38, 44)
        for y in range(y0, y0 + rnd.randint(3, 6)):
            if 0 <= y < v.shape[0] and v[y, x, 3] > 0: v[y, x, :3] = BLOOD[0]
    return v
vans_sangre = [splat_van(vans[f], 77) for f in range(8)]

ZOMBI = load('zombi.png')
# camina de espaldas a la furgo, sin verla venir
al = ZOMBI[:, :, 3] > 128; rows = np.where(al.any(1))[0]; cols = np.where(al.any(0))[0]
ZOMBI = ZOMBI[rows[0]:rows[-1]+1, cols[0]:cols[-1]+1]
ZOMBI = np.array(Image.fromarray(ZOMBI).resize((int(ZOMBI.shape[1]*0.8), int(ZOMBI.shape[0]*0.8)), Image.NEAREST))
pink = (ZOMBI[:, :, 0] > 150) & (ZOMBI[:, :, 1] < 100)
ZOMBI[pink, :3] = (102, 20, 18)
def rot(spr, ang):
    im = Image.fromarray(spr).rotate(ang, resample=Image.NEAREST, expand=True)
    a = np.array(im); al = a[:, :, 3] > 128
    rows = np.where(al.any(1))[0]; cols = np.where(al.any(0))[0]
    return a[rows[0]:rows[-1]+1, cols[0]:cols[-1]+1]

def paste_at(img, spr, x, ybottom):
    paste(img, spr, int(x), int(ybottom - spr.shape[0]))

def splash(img, cx, cy, r, seed, n=18):
    rnd = random.Random(seed)
    for _ in range(n):
        a = rnd.uniform(-math.pi*0.95, -math.pi*0.05) if rnd.random() < 0.8 else rnd.uniform(0, math.pi)
        d = rnd.uniform(0, r)
        x, y = int(cx + math.cos(a)*d), int(cy + math.sin(a)*d*0.8)
        if 0 <= x < W and 0 <= y < H: img[y, x] = rnd.choice(BLOOD) + (255,)
        if d < r*0.4 and 0 <= x+1 < W and 0 <= y < H: img[y, x+1] = BLOOD[0] + (255,)

def make(name, facades, collapse_at, plumes_win, seed):
    TB = np.zeros((H, 128, 4), np.uint8)
    for i, (src, sd, k) in enumerate(facades):
        spr = night(load(src)[:, :, :].copy(), k=k, seed=sd)
        spr[:, :, 3] = 255
        if i == collapse_at[0]: spr = collapse(spr, collapse_at[1], collapse_at[2], collapse_at[3], sd)
        layer_paste(TB, spr, 64*i, 46)
    # acera: árbol, farola apagada, contenedor, valla caída, escombros (mismo plano que las fachadas)
    PB = np.zeros((H, 128, 4), np.uint8)
    layer_paste(PB, TREE1, 2, 47); layer_paste(PB, LAMP, 40, 47); layer_paste(PB, RUBBLE, 52, 47)
    layer_paste(PB, TREE2, 66, 47); layer_paste(PB, DUMP, 92, 47)
    RT = road_tile(seed)
    def frame(f, kind):
        im = sky_base()
        plume(im, f, 70, 30, 30, 14, 4, SMK)
        scroll(im, TB, SPD_B*f)
        # humo saliendo de ventanas, se mueve con la fachada
        for bx, by, hh in plumes_win:
            for rep in (0, 128):
                X = bx + rep - SPD_B*f
                if -20 < X < W+10: plume(im, f, X, by, hh, 10, 3.5, ((50, 44, 40), (70, 66, 60), (95, 90, 80)))
        scroll(im, PB, SPD_B*f)
        street_smoke(im, f, SPD_B, 128, seed, y0=41, y1=46, keep=0.3)
        rt = RT[:, [(x + SPD_R*f) % 192 for x in range(W)]]
        im[46:] = rt
        exhaust(im, f, drift=10, seed=seed)
        van = vans_sangre[f] if kind == 'manchada' else vans[f]
        dy = 0
        if kind == 'atropello':
            zx = {0: 140, 1: 127, 2: 116, 3: 106}.get(f)   # el zombi se tambalea por la carretera; la furgo le alcanza en el 4
            if zx is not None and zx < W:
                paste_at(im, ZOMBI, zx, 55 - (f % 2))
            if f >= 5:   # restos en el suelo que se quedan atrás
                rx = 98 - (f-5)*SPD_R
                splash(im, rx, 55, 5, 300+f, n=14)
                for k in range(-3, 5):
                    X = rx+k
                    if 0 <= X < W: im[56 + (k % 2), X] = BLOOD[2] + (255,)
            van = vans_sangre[f] if f >= 4 else vans[f]
            dy = -1 if f == 5 else 0
        paste(im, van, VX, VY+dy)
        if kind == 'atropello':
            if f == 4:
                paste_at(im, rot(ZOMBI, -35), 98, 52)
                splash(im, 104, 40, 9, 41, n=30)
            if f == 5:
                paste_at(im, rot(ZOMBI, -100), 100, 30)
                splash(im, 106, 32, 12, 51, n=26)
            if f == 6:
                splash(im, 108, 26, 8, 61, n=10)
        return im
    for kind in ('normal', 'atropello', 'manchada'):
        save(f'{name}-{kind}', [frame(f, kind) for f in range(N)])

make('d', [('fachada1-arena.png', 3, 0.6), ('fachada3-mercado-b.png', 4, 0.6)], (1, 30, 64, 10), [(20, 24, 22), (86, 14, 18)], 11)
make('e', [('fachada2-franjas.png', 5, 0.7), ('fachada1-arena-b.png', 6, 0.62)], (1, 34, 64, 12), [(40, 20, 22), (100, 28, 20)], 12)
print('ok')
