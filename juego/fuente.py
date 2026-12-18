"""Convierte la letra pixelada de estilo.js en una fuente web (escribe fuente.js).
Uso: python fuente.py   (necesita node para leer las letras y fontTools)
Cada píxel es un cuadrado de 100 unidades: a 10 px por cada píxel de la letra (font-size 20, 30...) se ve nítida."""
import json, subprocess, base64, io, os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
AQUI = os.path.dirname(os.path.abspath(__file__))
js = "global.window={};global.document={createElement:()=>({getContext:()=>({fillRect(){},clearRect(){},drawImage(){}}),style:{}})};require('./estilo.js');console.log(JSON.stringify(window.ESTILO.G))"
G = json.loads(subprocess.check_output(['node', '-e', js], cwd=AQUI))
U = 100; ASC = 9; ESP = 3   # 2 filas sobre la mayúscula (tildes), 7 de mayúscula, 2 de bajada
orden = ['.notdef', 'space'] + [f'u{ord(c):04X}' for c in G]
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(orden)
fb.setupCharacterMap({32: 'space', **{ord(c): f'u{ord(c):04X}' for c in G}})
glifos, metr = {}, {}
def vacio(): return TTGlyphPen(None).glyph()
glifos['.notdef'] = vacio(); metr['.notdef'] = (ESP * U, 0)
glifos['space'] = vacio(); metr['space'] = (ESP * U, 0)
for c, g in G.items():
    p = TTGlyphPen(None); w = len(g['r'][0])
    filas = [(r, 7 - j) for j, r in enumerate(g['r'])] + [(r, -1 - j) for j, r in enumerate(g.get('d', []))] + [(r, 9 - j) for j, r in enumerate(g.get('sup', []))]
    for r, fila in filas:        # fila: 0 = sobre la línea base
        for i, ch in enumerate(r):
            if ch == '#':
                x0, y0 = i * U, (fila - 1) * U + U
                p.moveTo((x0, y0 - U)); p.lineTo((x0, y0)); p.lineTo((x0 + U, y0)); p.lineTo((x0 + U, y0 - U)); p.closePath()
    glifos[f'u{ord(c):04X}'] = p.glyph(); metr[f'u{ord(c):04X}'] = ((w + 1) * U, 0)
fb.setupGlyf(glifos); fb.setupHorizontalMetrics(metr)
fb.setupHorizontalHeader(ascent=ASC * U, descent=-3 * U)
fb.setupNameTable({'familyName': 'ADM Pixel', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=ASC * U, sTypoDescender=-3 * U, usWinAscent=ASC * U, usWinDescent=3 * U, sTypoLineGap=0)
fb.setupPost(); b = io.BytesIO(); fb.save(b)
d = base64.b64encode(b.getvalue()).decode()
open(os.path.join(AQUI, 'fuente.js'), 'w', encoding='utf-8').write(
  "/* Generado por fuente.py a partir de la letra de estilo.js */\n(() => { const s = document.createElement('style'); s.textContent = \"@font-face{font-family:'ADM Pixel';src:url(data:font/ttf;base64," + d + ") format('truetype');font-display:block}\"; document.head.append(s); })();\n")
print('glifos', len(G), 'bytes', len(b.getvalue()))
