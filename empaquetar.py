"""python empaquetar.py -> junta juego/ en un solo HTML para enviar."""
from pathlib import Path
d = Path(__file__).parent
h = (d / 'juego/index.html').read_text(encoding='utf-8')
for f in ('estilo.js', 'fuente.js', 'caras.js', 'mapas.js', 'mapa.js', 'arte.js', 'motor.js', 'sonido-datos.js', 'sonido.js', 'pantalla.js'):
    js = (d / 'juego' / f).read_text(encoding='utf-8')
    etiqueta = f'<script src="{f}"></script>'
    assert etiqueta in h and '</script' not in js, f
    h = h.replace(etiqueta, f'<script>\n{js}\n</script>')
(d / 'Alguien debe morir.html').write_text(h, encoding='utf-8')
