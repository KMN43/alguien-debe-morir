"""Prepara compartir/explicacion y compartir/mockup: cada carpeta es una página con sus archivos."""
import shutil, glob, os
R = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(R, '..', '..')
for nombre, html in [('explicacion', 'explicacion.html'), ('mockup', 'index.html')]:
    d = os.path.join(R, 'compartir', nombre); shutil.rmtree(d, ignore_errors=True); os.makedirs(os.path.join(d, 'juego')); os.makedirs(os.path.join(d, 'arte'))
    s = open(os.path.join(R, html), encoding='utf-8').read().replace('../../juego/', 'juego/').replace('../../arte-pixellab/belico/', 'arte/')
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(s)
    for f in ('fuente.js', 'estilo.js'): shutil.copy(os.path.join(RAIZ, 'juego', f), os.path.join(d, 'juego'))
    for f in glob.glob(os.path.join(RAIZ, 'arte-pixellab', 'belico', '*.png')): shutil.copy(f, os.path.join(d, 'arte'))
    for f in ['datos.json'] if nombre == 'explicacion' else ['mapa-dia.png', 'mapa-ceniza-noche.png']: shutil.copy(os.path.join(R, f), d)
    print(nombre, sorted(os.listdir(d)))
