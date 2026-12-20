"""Prepara compartir/explicacion y compartir/mockup: cada carpeta es una página con sus archivos."""
import shutil, glob, os
R = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(R, '..', '..')
for nombre, html in [('explicacion', 'explicacion.html'), ('mockup', 'index.html')]:
    d = os.path.join(R, 'compartir', nombre); shutil.rmtree(d, ignore_errors=True); os.makedirs(os.path.join(d, 'juego')); os.makedirs(os.path.join(d, 'arte'))
    s = open(os.path.join(R, html), encoding='utf-8').read().replace('../../juego/', 'juego/').replace('../../arte-pixellab/belico/', 'arte/')
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(s)
    for f in ('fuente.js', 'estilo.js'): shutil.copy(os.path.join(RAIZ, 'juego', f), os.path.join(d, 'juego'))
    for f in glob.glob(os.path.join(RAIZ, 'arte-pixellab', 'belico', '*.png')): shutil.copy(f, os.path.join(d, 'arte'))
    for f in ['datos.json'] if nombre == 'explicacion' else ['mapa-dia.png', 'mapa-ceniza-noche.png', 'gancho-dia.png', 'gancho-noche.png']: shutil.copy(os.path.join(R, f), d)
    print(nombre, sorted(os.listdir(d)))

# Archivos únicos para el móvil: todo dentro (letra, datos e imágenes)
import base64, re, json
def b64(p): return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
for nombre, salida in [('explicacion', 'Frente de Pastriz - matematicas.html'), ('mockup', 'Frente de Pastriz - mockup.html')]:
    d = os.path.join(R, 'compartir', nombre); s = open(os.path.join(d, 'index.html'), encoding='utf-8').read()
    for js in ('fuente.js', 'estilo.js'):
        s = s.replace(f'<script src="juego/{js}"></script>', '<script>' + open(os.path.join(d, 'juego', js), encoding='utf-8').read().replace('</script', '<\\/script') + '</script>')
    if nombre == 'explicacion':
        s = s.replace("fetch('datos.json').then(r => r.json())", 'Promise.resolve(' + open(os.path.join(d, 'datos.json'), encoding='utf-8').read() + ')')
    imgs = {f'arte/{f}': b64(os.path.join(d, 'arte', f)) for f in os.listdir(os.path.join(d, 'arte'))}
    for f in os.listdir(d):
        if f.endswith('.png'): imgs[f] = b64(os.path.join(d, f))
    s = s.replace('<script>\n', '<script>\nconst IMG = ' + json.dumps(imgs) + ';\n', 1)
    # rutas de imagen → data URI (en atributos y en las llamadas)
    s = re.sub(r'src="(arte/[^"$]+\.png)"', lambda m: f'src="{imgs[m.group(1)]}"', s)
    s = s.replace("src=\"arte/${i}.png\"", 'src="${IMG[\'arte/\' + i + \'.png\']}"')
    s = s.replace("const ARTE = 'arte/';", "const ARTE = 'arte/';")
    s = s.replace("src=\"${ARTE + img}.png\"", "src=\"${IMG[ARTE + img + '.png']}\"").replace("src=\"${ARTE}suceso-sotano.png\"", "src=\"${IMG[ARTE + 'suceso-sotano.png']}\"")
    s = s.replace("carga(ARTE + c[0] + '.png')", "carga(IMG[ARTE + c[0] + '.png'])")
    s = re.sub(r"carga\('([a-z-]+\.png)'\)", lambda m: f"carga(IMG['{m.group(1)}'])", s)
    open(os.path.join(R, 'compartir', salida), 'w', encoding='utf-8').write(s)
    print(salida, len(s) // 1024, 'KB', 'quedan rutas:', re.findall(r"['\"](?:arte/|juego/)[^'\"]*['\"]", s.split('const IMG')[0])[:3])
