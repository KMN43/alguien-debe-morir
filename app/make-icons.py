"""Iconos y pantalla de arranque de Android con el logo del juego (logo-original.jpg: hexágono negro con la calavera blanca).
    python make-icons.py
Colores de la paleta: hexágono tinta, calavera crema; fondo crema en el icono y tinta en el arranque."""
import os
from PIL import Image, ImageChops, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
RES = os.path.join(AQUI, "android", "app", "src", "main", "res")
TINTA, CREMA = (35, 26, 22), (242, 231, 204)

gris = Image.open(os.path.join(AQUI, "logo-original.jpg")).convert("L")
oscuro = gris.point(lambda v: 255 if v < 128 else 0)
# el hexágono entero: rellena desde fuera lo que no es oscuro, y lo que queda dentro es hexágono
fuera = oscuro.copy(); ImageDraw.floodfill(fuera, (0, 0), 128)
hexa = fuera.point(lambda v: 0 if v == 128 else 255)
marca = ImageChops.subtract(hexa, oscuro)
caja = hexa.getbbox(); hexa, marca = hexa.crop(caja), marca.crop(caja)
lado = max(hexa.size)
def centra(m):
    c = Image.new("L", (lado, lado), 0); c.paste(m, ((lado - m.width) // 2, (lado - m.height) // 2)); return c
hexa, marca = centra(hexa), centra(marca)
hexa.save(os.path.join(AQUI, "logo-hexagono.png")); marca.save(os.path.join(AQUI, "logo-marca.png"))

def logo(tam, fondo, color_hex, color_marca, escala):
    im = Image.new("RGBA", (tam, tam), fondo + (255,) if fondo else (0, 0, 0, 0))
    n = max(1, int(tam * escala)); o = (tam - n) // 2
    h = hexa.resize((n, n), Image.LANCZOS); m = marca.resize((n, n), Image.LANCZOS)
    im.paste(Image.new("RGBA", (n, n), color_hex + (255,)), (o, o), h)
    im.paste(Image.new("RGBA", (n, n), color_marca + (255,)), (o, o), m)
    return im

def redondo(im):
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).ellipse((0, 0, im.width - 1, im.height - 1), fill=255)
    r = Image.new("RGBA", im.size, (0, 0, 0, 0)); r.paste(im, (0, 0), m); return r

DENS = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
for nombre, k in DENS.items():
    d = os.path.join(RES, f"mipmap-{nombre}")
    logo(int(48 * k), CREMA, TINTA, CREMA, .78).save(os.path.join(d, "ic_launcher.png"))
    redondo(logo(int(48 * k), CREMA, TINTA, CREMA, .66)).save(os.path.join(d, "ic_launcher_round.png"))
    logo(int(108 * k), None, TINTA, CREMA, .56).save(os.path.join(d, "ic_launcher_foreground.png"))
with open(os.path.join(RES, "values", "ic_launcher_background.xml"), "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#F2E7CC</color>\n</resources>\n')

# arranque: el logo en crema sobre tinta, en todas las pantallas que ya trae Capacitor
for raiz, _, archivos in os.walk(RES):
    for a in archivos:
        if a == "splash.png":
            p = os.path.join(raiz, a); w, h = Image.open(p).size
            im = Image.new("RGB", (w, h), TINTA); n = int(min(w, h) * .4)
            l = logo(n, None, CREMA, TINTA, 1)
            im.paste(l, ((w - n) // 2, (h - n) // 2), l); im.save(p)
logo(512, CREMA, TINTA, CREMA, .78).save(os.path.join(AQUI, "icono-512.png"))
logo(192, None, CREMA, TINTA, 1).save(os.path.join(AQUI, "src", "logo.png"))   # el de la pantalla de inicio
print("iconos listos")
