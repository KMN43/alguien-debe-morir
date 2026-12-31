"""Rejilla común de 0,25 m: ortofoto y qué volumen hay en cada píxel. Fila 0 al norte."""
import os, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
GRANDE = os.environ.get('ZONA') == 'grande'  # ZONA=grande: la zona ampliada (zona.py), con sus datos aparte
DATOS = os.path.join(AQUI, 'datos', *(['grande'] if GRANDE else []))
O, S, E, N, MPP = (*((676550, 4612139, 678880, 4613661) if GRANDE else (677140, 4612258, 678540, 4612983)), .25)  # EPSG:25830; las dos, con la misma cuadrícula de 2 m
ANCHO, ALTO, TROZOS = int((E - O) / MPP), int((N - S) / MPP), 4
WMS = ('https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25830'
       '&BBOX={},{},{},{}&WIDTH={}&HEIGHT={}&FORMAT=image/jpeg')


def orto_grande(col=5, fil=3):
    """Lo mismo que orto(), en trozos de unos 500 m: la zona ampliada no cabe en cuatro tiras."""
    C, F = [ANCHO * i // col for i in range(col + 1)], [ALTO * j // fil for j in range(fil + 1)]; im = Image.new('RGB', (ANCHO, ALTO))
    def trozo(q):
        i, j = q; f = os.path.join(AQUI, 'fuentes', 'grande', f'orto-{i}-{j}.jpg')
        if not os.path.exists(f):
            subprocess.run(['curl', '-sSf', '-m', '200', '-o', f + '.baja', WMS.format(O + C[i] * MPP, N - F[j + 1] * MPP, O + C[i + 1] * MPP, N - F[j] * MPP, C[i + 1] - C[i], F[j + 1] - F[j])], check=True); Image.open(f + '.baja').load(); os.replace(f + '.baja', f)
        return q, f
    with ThreadPoolExecutor(3) as p:
        for (i, j), f in p.map(trozo, [(i, j) for i in range(col) for j in range(fil)]): im.paste(Image.open(f).convert('RGB'), (C[i], F[j]))
    return np.asarray(im)


def orto():
    if GRANDE: return orto_grande()
    im = Image.new('RGB', (ANCHO, ALTO)); m = (E - O) // TROZOS
    for i in range(TROZOS):
        f = os.path.join(AQUI, 'fuentes', f'orto-{i}.jpg')
        if not os.path.exists(f):
            subprocess.run(['curl', '-sSf', '-m', '200', '-o', f, WMS.format(O + i * m, S, O + (i + 1) * m, N, ANCHO // TROZOS, ALTO)], check=True)
        im.paste(Image.open(f).convert('RGB'), (i * ANCHO // TROZOS, 0))
    return np.asarray(im)


class Rejilla:
    def __init__(self, centro): self.dx, self.dy = centro[0] - O, N - centro[1]
    def px(self, x, y): return (np.asarray(x) + self.dx) / MPP, (self.dy - np.asarray(y)) / MPP
    def puntos(self, q): return [tuple(self.px(a, b)) for a, b in q]
    def xy(self, c, f): return (np.asarray(c) + .5) * MPP - self.dx, self.dy - (np.asarray(f) + .5) * MPP


def volumenes(d):
    """[(edificio, parte)] y la rejilla con su número (0 = suelo). Los grandes primero: los de dentro quedan encima."""
    from ciudad import area
    L = [(e, p) for e in d['edificios'] for p in e['partes']]; r = Rejilla(d['centro']); im = Image.new('I', (ANCHO, ALTO)); D = ImageDraw.Draw(im)
    for i in sorted(range(len(L)), key=lambda i: -area(L[i][1]['r'][0])): D.polygon(r.puntos(L[i][1]['r'][0]), fill=i + 1)
    return L, np.array(im), r
