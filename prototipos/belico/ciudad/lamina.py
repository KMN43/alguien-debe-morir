"""python lamina.py: captura las 3 variantes en 4 vistas (sin usar la gráfica; servidor 8840 en marcha) y las une en datos/lamina-fachadas.png.
python lamina.py zona: el conjunto, las cuatro familias y un colegio, en Relieve -> datos/lamina-zona.png.
python lamina.py danos: los aspectos de daño, con los mismos impactos, en la 80292 -> datos/lamina-danos.png.
python lamina.py marcas: balas, metralla e incendio, antes y después -> datos/lamina-marcas.png.
python lamina.py derribo: esferas restadas y edificio hundido -> datos/lamina-derribo.png.
python lamina.py armas: la misma fachada con seis armas -> datos/lamina-armas.png.
python lamina.py explosiones: un disparo de carro y un derrumbe, paso a paso -> datos/lamina-explosiones.png.
python lamina.py miniatura: tres intensidades del aspecto de maqueta -> datos/lamina-miniatura.png.
python lamina.py fuego: los tres tipos de fuego y el efecto del viento, en la parcela -> datos/lamina-fuego.png y datos/fuego-animado.mp4 (ffmpeg).
python lamina.py ambientes: Óxido y Ceniza, de día y de noche -> datos/lamina-ambientes.png
python lamina.py cielos: Techo de humo, Escarcha y Apagón junto a Ceniza -> datos/lamina-cielos.png
python lamina.py danada: la zona dañada por semilla -> datos/lamina-danada.png."""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont
AQUI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(tempfile.gettempdir(), 'adm-ver-ciudad')
CLAVES = ('x', 'y', 'lejos', 'giro', 'inclina')
VISTAS = [(85, 104, 165, 148, 42), (112, 118, 75, -120, 35), (103, 84, 72, -38, 40), (70, 126, 80, -30, 45)]  # x, y, lejos, giro, inclina
f = lambda n: ImageFont.truetype('C:/Windows/Fonts/consolab.ttf', n)
FUENTE = 'volumen: Dirección General del Catastro · cubiertas: PNOA CC-BY 4.0 scne.es · calle: © OpenStreetMap · fachadas inventadas con reglas'
if sys.argv[1:] == ['marcas']:
    Z = [((84, 78, 60, -12, 46), (0, 0, 992, 400)), ((84, 78, 60, -12, 46), (285, 45, 645, 305)), ((84, 78, 60, -12, 46), (30, 20, 390, 280)), ((110, 84, 60, -30, 40), (220, 90, 580, 350))]
    V = [Z[0][0], Z[3][0]]; subprocess.run(['node', 'ver-sin-grafica.mjs', *(json.dumps(dict(zip(CLAVES, v), fachada='relieve', danos=n)) for n in ('antes', 'ejemplo') for v in V)], cwd=AQUI, check=True, env=dict(os.environ, SOLO_VER='1'))
    I = [Image.open(os.path.join(D, f'{k}.png')).convert('RGB') for k in range(4)]; M = 10; W = 1488; o = Image.new('RGB', (W + 2 * M, 2 * 650 + 440), '#231a16'); d = ImageDraw.Draw(o)
    for r, t in enumerate(('Antes · por celdas; sin balas ni incendios propios', 'Después · máscara de daños sobre el muro')): y = r * 650 + 8; d.text((M, y), t, font=f(30), fill='#e0ae3c'); o.paste(I[r * 2].crop(Z[0][1]).resize((W, 600), Image.NEAREST), (M, y + 40))
    w = (W - 2 * M) // 3
    for c, (t, k, q) in enumerate((('Incendio', 2, Z[1][1]), ('Proyectil, metralla y balas', 2, Z[2][1]), ('Ráfagas en revoco gris', 3, Z[3][1]))): x = M + c * (w + M); d.text((x, 1306), t, font=f(26), fill='#e0ae3c'); o.paste(I[k].crop(q).resize((w, round(w * 260 / 360)), Image.NEAREST), (x, 1342))
    d.text((M, o.height - 24), FUENTE + ' · daños inventados', font=f(16), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', 'lamina-marcas.png')); print(o.size); sys.exit()
if sys.argv[1:] == ['ambientes']:
    E = [('Óxido, día', 'oxido-dia'), ('Óxido, noche', 'oxido-noche'), ('Ceniza, día', 'ceniza-dia'), ('Ceniza, noche', 'ceniza-noche')]; dan = dict(aspecto='guerra', disparos=[['termobarica', 80, -2, 9], ['fosforo', 52, 1.6, 9], ['artilleria', 104, -4, 9]], incendios=[[82, 73, 9, 2, 3], [150, 62, 5, 2, 3]])
    vs = [dict(zip(CLAVES, c), ambiente=k, en=28) for c in ((118, 60, 270, -12, 40), (80, 10, 95, 6, 32)) for _, k in E]; vs[0].update(mini='a', danos=dan, viento=[5, 45])
    subprocess.run(['node', 'ver-sin-grafica.mjs', *map(json.dumps, vs)], cwd=AQUI, check=True, env=dict(os.environ, SOLO_VER='1', MAS='&parcela', LIMITE='110', VENTANA='700,640')); I = [Image.open(os.path.join(D, f'{k}.png')).convert('RGB') for k in range(8)]
    w, h = I[0].size; M = 10; o = Image.new('RGB', (4 * w + 5 * M, 50 + 2 * (h + M) + 30), '#231a16'); d = ImageDraw.Draw(o)
    for k, i in enumerate(I): o.paste(i, (M + k % 4 * (w + M), 50 + k // 4 * (h + M)))
    for k, (t, _) in enumerate(E): d.text((M + k * (w + M), 8), t, font=f(32), fill='#e0ae3c')
    d.text((M, o.height - 28), FUENTE + ' · daños inventados', font=f(18), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', 'lamina-ambientes.png')); sys.exit()
if sys.argv[1:] == ['cielos']:
    E = [('Ceniza, día (la de antes)', 'ceniza-dia'), ('Techo de humo', 'techo-dia'), ('Escarcha, alba', 'escarcha-alba'), ('Ceniza, noche (la de antes)', 'ceniza-noche'), ('Apagón', 'apagon-noche')]; dan = dict(aspecto='guerra', disparos=[['termobarica', 80, -2, 9], ['fosforo', 52, 1.6, 9], ['artilleria', 104, -4, 9]], incendios=[[82, 73, 9, 2, 3], [150, 62, 5, 2, 3]])
    vs = [dict(zip(CLAVES, c), ambiente=k, en=28) for c in ((118, 60, 270, -12, 40), (80, 10, 95, 6, 32)) for _, k in E]; vs[0].update(mini='a', danos=dan, viento=[5, 45])
    subprocess.run(['node', 'ver-sin-grafica.mjs', *map(json.dumps, vs)], cwd=AQUI, check=True, stdin=subprocess.DEVNULL, env=dict(os.environ, SOLO_VER='1', MAS='&parcela', LIMITE='170', VENTANA='700,640')); I = [Image.open(os.path.join(D, f'{k}.png')).convert('RGB') for k in range(len(vs))]
    w, h = I[0].size; M = 10; o = Image.new('RGB', (5 * w + 6 * M, 50 + 2 * (h + M) + 30), '#231a16'); d = ImageDraw.Draw(o)
    for k, i in enumerate(I): o.paste(i, (M + k % 5 * (w + M), 50 + k // 5 * (h + M)))
    for k, (t, _) in enumerate(E): d.text((M + k * (w + M), 8), t, font=f(32), fill='#e0ae3c')
    d.text((M, o.height - 28), FUENTE + ' · daños inventados', font=f(18), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', 'lamina-cielos.png')); sys.exit()
if sys.argv[1:] == ['fuego']:
    E = [('Con vendaval', 'd', 'La misma columna, tumbada y más deshecha'), ('Edificio', 'd', 'Negro y a jirones: 60 s de media'), ('Combustible', 'e', 'Más llama y columna más alta: 90 s'), ('Vehículo', 'f', 'Columna fina de puntos: 45 s')]; V = lambda j: [17, 90] if j == 0 else [5, 45]
    dan = dict(aspecto='guerra', incendios=[[104, -4, 4, 3, 2], [52, 1.6, 8, 1, 3], [82, 73, 9, 2, 3], [150, 62, 9, 2, 3]]); cerca, todo = dict(zip(CLAVES, (62, 40, 150, 8, 36))), dict(zip(CLAVES, (122, 66, 250, -12, 42))); corre = lambda vs, **e: subprocess.run(['node', 'ver-sin-grafica.mjs', *map(json.dumps, vs)], cwd=AQUI, check=True, env=dict(os.environ, SOLO_VER='1', MAS='&parcela', LIMITE='200', **e))
    corre([dict(todo, mini='a', danos=dan, fuego=k, viento=V(j), en=20) if j == 0 else dict(todo, fuego=k, viento=V(j), en=20) for j, (_, k, _) in enumerate(E)] + [dict(cerca, fuego='d', viento=V(0), en=20)], VENTANA='760,760'); I = [Image.open(os.path.join(D, f'{k}.png')).convert('RGB') for k in range(5)]
    corre([dict(cerca, mini='a', danos=dan, fuego=k, viento=V(1), en=20) if j == 0 else dict(cerca, fuego=k, viento=V(1), en=20) for j, (_, k, _) in enumerate(E[1:])], VENTANA='760,760', PELI='60'); N = [I[4]] + [Image.open(os.path.join(D, f'{k}.png')).convert('RGB') for k in range(3)]
    corta = lambda i, w: i.crop(((i.width - w) // 2, 0, (i.width + w) // 2, i.height)); W, H, M, CAB = 620, I[0].height, 10, 84; h = round(H * W / I[0].width); o = Image.new('RGB', (4 * W + 5 * M, CAB + H + h + 2 * M + 34), '#231a16'); d = ImageDraw.Draw(o)
    for c, (t, _, s) in enumerate(E): x = M + c * (W + M); d.text((x, 8), t, font=f(32), fill='#e0ae3c'); d.text((x, 50), s, font=f(20), fill='#f2e7cc'); o.paste(corta(N[c], W), (x, CAB)); o.paste(I[c].resize((W, h), Image.LANCZOS), (x, CAB + H + M))
    d.text((M, o.height - 28), FUENTE + ' · incendios inventados', font=f(18), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', 'lamina-fuego.png')); print(o.size)
    P = tempfile.mkdtemp(); w = 480
    T = [[corta(Image.open(os.path.join(D, f'{k}-{q:02d}.png')).convert('RGB'), w) for q in range(60)] for k in range(3)]
    for q in range(60):
        o = Image.new('RGB', (3 * w + 4 * M, (H + 56) // 2 * 2), '#231a16'); d = ImageDraw.Draw(o)
        for c in range(3): d.text((M + c * (w + M), 8), E[c + 1][0], font=f(30), fill='#e0ae3c'); o.paste(T[c][q], (M + c * (w + M), 48))
        o.save(os.path.join(P, f'{q:02d}.png'))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '12', '-stream_loop', '1', '-i', os.path.join(P, '%02d.png'), '-c:v', 'libx264', '-crf', '15', '-pix_fmt', 'yuv420p', os.path.join(AQUI, 'datos', 'fuego-animado.mp4')], check=True); sys.exit()
if sys.argv[1:] == ['derribo']:
    V = [(84, 78, 60, -12, 46), (98, 73, 34, -28, 48)]; subprocess.run(['node', 'ver-sin-grafica.mjs', *(json.dumps(dict(zip(CLAVES, v), fachada='relieve', danos=n)) for n, v in ((None, V[0]), ('ejemplo', V[0]), ('hundido', V[0])))], cwd=AQUI, check=True, env=dict(os.environ, SOLO_VER='1'))
    I = [Image.open(os.path.join(D, f'{k}.png')).convert('RGB').crop((560, 0, 992, 480)) for k in range(3)]; M = 10; w = 648; o = Image.new('RGB', (3 * w + 4 * M, 720 + 84), '#231a16'); d = ImageDraw.Draw(o)
    for c, t in enumerate(('Entero', 'Esferas restadas', 'Sin apoyos abajo: cae entero')): x = M + c * (w + M); d.text((x, 8), t, font=f(28), fill='#e0ae3c'); o.paste(I[c].resize((w, 720), Image.NEAREST), (x, 48))
    d.text((M, o.height - 26), FUENTE + ' · daños inventados', font=f(16), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', 'lamina-derribo.png')); print(o.size); sys.exit()
if sys.argv[1:] == ['armas']:
    A = [('ametralladora', 'Ametralladora · solo marcas'), ('cohete', 'Cohete RPG · 1,3 m'), ('carroHE', 'Carro, explosivo · 2,1 m'), ('artilleria', 'Artillería · 3 m'), ('pesada', 'Artillería pesada · 4,3 m'), ('bomba', 'Bomba aérea · 7,5 m')]
    subprocess.run(['node', 'ver-sin-grafica.mjs', *(json.dumps(dict(zip(CLAVES, (84, 78, 60, -12, 46)), fachada='relieve', danos=dict(disparos=[[k, 97, 70.5, 11, 0, 15]]))) for k, _ in A)], cwd=AQUI, check=True, env=dict(os.environ, SOLO_VER='1'))
    M = 10; w = 648; h = 675; o = Image.new('RGB', (3 * w + 4 * M, 2 * (h + 46) + 40), '#231a16'); d = ImageDraw.Draw(o)
    for k, (_, t) in enumerate(A): x = M + k % 3 * (w + M); y = k // 3 * (h + 46); d.text((x, y + 6), t, font=f(26), fill='#e0ae3c'); o.paste(Image.open(os.path.join(D, f'{k}.png')).convert('RGB').crop((560, 30, 992, 480)).resize((w, h), Image.NEAREST), (x, y + 42))
    d.text((M, o.height - 28), FUENTE + ' · daños inventados', font=f(16), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', 'lamina-armas.png')); print(o.size); sys.exit()
if sys.argv[1:] == ['explosiones']:
    P, Q = dict(x=120, y=112, lejos=100, giro=-112, inclina=38, danos=None), dict(x=84, y=78, lejos=60, giro=-12, inclina=46, danos=dict(esferas=[[92, 74, 2, 3.2]]))
    A = [('Carro, explosivo: sale (0,03 s)', dict(P, mini='a', fachada='relieve', tiros=[[.4, .33, 'carroHE']], en=.03)), ('0,25 s: impacto, y polvo en la boca', dict(en=.25)), ('1,1 s: polvo en los dos sitios', dict(en=1.1)), ('Derrumbe: 0,5 s', dict(Q, tiros=[[.72, .62, 'carroHE'], [.63, .62, 'artilleria']], en=.5)), ('1,9 s: los trozos llegan abajo', dict(en=1.9)), ('6 s: el polvo rueda por la calle', dict(en=6))]
    subprocess.run(['node', 'ver-sin-grafica.mjs', *(json.dumps(v) for _, v in A)], cwd=AQUI, check=True, env=dict(os.environ, SOLO_VER='1', LIMITE='110'))
    M = 10; w = 992; h = 602; o = Image.new('RGB', (2 * w + 3 * M, 3 * (h + 46) + 34), '#231a16'); d = ImageDraw.Draw(o)
    for k, (t, _) in enumerate(A): x = M + k % 2 * (w + M); y = k // 2 * (h + 46); d.text((x, y + 6), t, font=f(26), fill='#e0ae3c'); o.paste(Image.open(os.path.join(D, f'{k}.png')).convert('RGB').resize((w, h), Image.LANCZOS), (x, y + 42))
    d.text((M, o.height - 26), FUENTE + ' · daños inventados', font=f(16), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', 'lamina-explosiones.png')); print(o.size); sys.exit()
if sys.argv[1:] == ['miniatura']:
    P, Q = (92, 71, 78, -14, 44), (300, 215, 300, -25, 42); A = [('Sin efecto', '', P, 'parcial'), ('A · Suave', 'a', P, None), ('B · Maqueta', 'b', P, None), ('C · Juguete', 'c', P, None), ('B, toda la zona dañada', 'b', Q, dict(semilla=4)), ('B, foco del este de cerca', 'b', (262, 248, 90, -83, 48), None)]
    I = []
    for g in (A[:4], A[4:]): # en dos tandas: sin gráfica, cada vista de estas tarda más de diez segundos
        subprocess.run(['node', 'ver-sin-grafica.mjs', *(json.dumps(dict(zip(CLAVES, v), fachada='relieve', mini=m, **(dict(danos=n) if n else {}))) for _, m, v, n in g)], cwd=AQUI, check=True, env=dict(os.environ, SOLO_VER='1', LIMITE='110')); I += [Image.open(os.path.join(D, f'{k}.png')).convert('RGB') for k in range(len(g))]
    M = 10; w = 992; h = 602; o = Image.new('RGB', (2 * w + 3 * M, 3 * (h + 46) + 34), '#231a16'); d = ImageDraw.Draw(o)
    for k, (t, *_) in enumerate(A): x = M + k % 2 * (w + M); y = k // 2 * (h + 46); d.text((x, y + 6), t, font=f(26), fill='#e0ae3c'); o.paste(I[k].resize((w, h), Image.LANCZOS), (x, y + 42))
    d.text((M, o.height - 26), FUENTE + ' · daños inventados', font=f(16), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', 'lamina-miniatura.png')); print(o.size); sys.exit()
if sys.argv[1:] == ['danos']:
    IMP = dict(semilla=1, cuanto=.8, manzana='80292', focos=False, derrumbes=False, impactos=[[127, 109, 9, 3.6], [126, 120, 14, 2.2], [100, 70, 9, 3.4], [116, 72, 13, 2.6]])
    A = [('metralla', 'A · Metralla', 'Ventanas reventadas, muro picado y hollín', 'Agujeros pintados, sin interior', {}), ('boquete', 'B · Boquete', 'A, con habitaciones detrás del hueco', 'y escombro al pie', {}), ('derrumbe', 'C · Derrumbe', 'B, y además mordiscos hasta el tejado', 'Forjados colgando y mucho escombro', dict(mordiscos=[[126, 107, 11, 0], [98, 71, 11, 0]]))]
    Z = [((104, 80, 66, -32, 42), (75, 20, 465, 330)), ((116, 112, 70, -112, 38), (130, 20, 520, 330)), ((104, 100, 950, -32, 42), None)]  # vista y recorte; la última, con la versión lejana
    subprocess.run(['node', 'ver-sin-grafica.mjs', *(json.dumps(dict(zip(CLAVES, v), fachada='relieve', danos=dict(IMP, aspecto=a, **x))) for a, *_, x in A for v, _ in Z)], cwd=AQUI, check=True, env=dict(os.environ, SOLO_VER='1'))
    W, H, CAB, M = 780, 620, 118, 10; o = Image.new('RGB', (3 * W + 4 * M, CAB + 3 * (H + M) + 34), '#231a16'); d = ImageDraw.Draw(o)
    for c, (_, t, s1, s2, _) in enumerate(A):
        x = M + c * (W + M); d.text((x, 10), t, font=f(38), fill='#e0ae3c'); d.text((x, 56), s1, font=f(22), fill='#f2e7cc'); d.text((x, 84), s2, font=f(22), fill='#f2e7cc')
        for r, (_, q) in enumerate(Z):
            i = Image.open(os.path.join(D, f'{c * 3 + r}.png')).convert('RGB'); a, b = i.width // 2, i.height // 2; o.paste(i.crop(q or (a - 195, b - 155, a + 195, b + 155)).resize((W, H), Image.NEAREST), (x, CAB + r * (H + M)))
    d.text((M, o.height - 28), 'Manzana 80292 · mismos impactos en las tres · abajo, a 950 m, versión lejana · ' + FUENTE.split(' · fachadas')[0] + ' · daños inventados', font=f(18), fill='#b9a98c')
    o.save(os.path.join(AQUI, 'datos', 'lamina-danos.png')); print(o.size); sys.exit()
if sys.argv[1:] in (['zona'], ['danada']):
    dan = sys.argv[1] == 'danada'; Z = [('Semilla 4 · toda la zona, por focos', (0, 0, 1250, 0, 60)), ('Dron · el foco del este', (300, 210, 330, -25, 42)), ('Edificios hundidos en la esquina', (262, 248, 90, -83, 48)), ('Fachada caída a la calle', (284, 132, 90, 96, 48)), ('Ocho plantas en el suelo', (-444, 31, 100, -173, 48)), ('Manzana castigada', (382, 230, 90, -83, 48))] if dan else [('Toda la zona · 718 edificios', (0, 0, 1250, 0, 60)), ('Dron · vista al abrir', (0, 0, 330, -25, 42)), ('Casa baja · hasta 3 plantas', (-255, 160, 95, 130, 35)), ('Barrio · 4 y 5', (420, 250, 110, -20, 38)), ('Medio · 6 a 8', (-110, -40, 120, 150, 38)), ('Alto · 9 o más', (-480, 100, 150, 160, 35)), ('Colegio: ni balcones ni locales', (300, 150, 170, -20, 40)), ('Manzana 80292, la elegida', (85, 104, 165, 148, 42))]
    subprocess.run(['node', 'ver-sin-grafica.mjs', *(json.dumps(dict(zip(CLAVES, v), fachada='relieve', **(dict(danos=dict(semilla=4)) if dan and not k else {}))) for k, (_, v) in enumerate(Z))], cwd=AQUI, check=True, env=dict(os.environ, SOLO_VER='1'))
    I = [Image.open(os.path.join(D, f'{k}.png')).convert('RGB') for k in range(len(Z))]; W, H = I[0].size; M, C = 10, 44; o = Image.new('RGB', (2 * W + 3 * M, -(-len(Z) // 2) * (H + C + M) + 34), '#231a16'); d = ImageDraw.Draw(o)
    for k, (t, _) in enumerate(Z): x, y = M + k % 2 * (W + M), k // 2 * (H + C + M); d.text((x, y + 7), t, font=f(28), fill='#e0ae3c'); o.paste(I[k], (x, y + C))
    d.text((M, o.height - 28), FUENTE, font=f(18), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', f'lamina-{sys.argv[1]}.png')); print(o.size); sys.exit()
subprocess.run(['node', 'ver-sin-grafica.mjs', *(json.dumps(dict(zip(('x', 'y', 'lejos', 'giro', 'inclina'), v), fachada=n)) for n in ('plana', 'relieve', 'gastada') for v in VISTAS)], cwd=AQUI, check=True)
COL = [('A · Plana', 'Todo pintado en el muro', '6.400 triángulos'), ('B · Relieve', 'Balcones, terrazas y galerías salen', '13.500 triángulos'), ('C · Gastada', 'B, con abandono: cierres, manchas, desconchados', '13.200 triángulos')]
W, H, CAB, M = 760, 470, 92, 10
o = Image.new('RGB', (3 * W + 4 * M, CAB + 4 * (H + M) + 34), '#231a16'); d = ImageDraw.Draw(o)
for c, (t, s, n) in enumerate(COL):
    x = M + c * (W + M); d.text((x, 10), t, font=f(38), fill='#e0ae3c'); d.text((x, 58), f'{s} · {n}', font=f(20), fill='#f2e7cc')
    for r in range(4):
        i = Image.open(os.path.join(D, f'{c * 4 + r}.png')).convert('RGB'); a, b = (i.width - W) // 2, (i.height - H) // 2; o.paste(i.crop((a, b, a + W, b + H)), (x, CAB + r * (H + M)))
d.text((M, o.height - 30), 'Manzana 80292, Las Fuentes · volumen: Dirección General del Catastro · cubiertas: PNOA CC-BY 4.0 scne.es · fachadas inventadas con reglas', font=f(18), fill='#b9a98c')
o.save(os.path.join(AQUI, 'datos', 'lamina-fachadas.png')); print(o.size)
