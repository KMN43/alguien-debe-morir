"""Rejilla común de 0,25 m: ortofoto y qué volumen hay en cada píxel. Fila 0 al norte."""
import os, subprocess
import numpy as np
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
O, S, E, N, MPP = 677140, 4612258, 678540, 4612983, .25  # EPSG:25830
ANCHO, ALTO, TROZOS = int((E - O) / MPP), int((N - S) / MPP), 4
WMS = ('https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25830'
       '&BBOX={},{},{},{}&WIDTH={}&HEIGHT={}&FORMAT=image/jpeg')


def orto():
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
