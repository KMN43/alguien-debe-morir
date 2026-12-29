"""python lamina.py: captura las 3 variantes en 4 vistas (sin usar la gráfica; servidor 8840 en marcha) y las une en datos/lamina-fachadas.png.
python lamina.py zona: el conjunto, las cuatro familias y un colegio, en Relieve -> datos/lamina-zona.png."""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont
AQUI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(tempfile.gettempdir(), 'adm-ver-ciudad')
CLAVES = ('x', 'y', 'lejos', 'giro', 'inclina')
VISTAS = [(85, 104, 165, 148, 42), (112, 118, 75, -120, 35), (103, 84, 72, -38, 40), (70, 126, 80, -30, 45)]  # x, y, lejos, giro, inclina
f = lambda n: ImageFont.truetype('C:/Windows/Fonts/consolab.ttf', n)
FUENTE = 'volumen: Dirección General del Catastro · cubiertas: PNOA CC-BY 4.0 scne.es · calle: © OpenStreetMap · fachadas inventadas con reglas'
if sys.argv[1:] == ['zona']:
    Z = [('Toda la zona · 718 edificios', (0, 0, 1250, 0, 60)), ('Dron · vista al abrir', (0, 0, 330, -25, 42)), ('Casa baja · hasta 3 plantas', (-255, 160, 95, 130, 35)), ('Barrio · 4 y 5', (420, 250, 110, -20, 38)), ('Medio · 6 a 8', (-110, -40, 120, 150, 38)), ('Alto · 9 o más', (-480, 100, 150, 160, 35)), ('Colegio: ni balcones ni locales', (300, 150, 170, -20, 40)), ('Manzana 80292, la elegida', (85, 104, 165, 148, 42))]
    subprocess.run(['node', 'ver-sin-grafica.mjs', *(json.dumps(dict(zip(CLAVES, v), fachada='relieve')) for _, v in Z)], cwd=AQUI, check=True)
    I = [Image.open(os.path.join(D, f'{k}.png')).convert('RGB') for k in range(len(Z))]; W, H = I[0].size; M, C = 10, 44; o = Image.new('RGB', (2 * W + 3 * M, 4 * (H + C + M) + 34), '#231a16'); d = ImageDraw.Draw(o)
    for k, (t, _) in enumerate(Z): x, y = M + k % 2 * (W + M), k // 2 * (H + C + M); d.text((x, y + 7), t, font=f(28), fill='#e0ae3c'); o.paste(I[k], (x, y + C))
    d.text((M, o.height - 28), FUENTE, font=f(18), fill='#b9a98c'); o.save(os.path.join(AQUI, 'datos', 'lamina-zona.png')); print(o.size); sys.exit()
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
