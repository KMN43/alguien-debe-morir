"""Lo que la demo de la web necesita y no va en git, porque sale del barrio real: Las Fuentes sin cráteres de serie en cada estilo,
   sus edificios en ruinas, de quién es cada píxel y la miniatura animada.   python para-web.py   (antes, exporta.py)"""
import base64, io, json, pathlib, subprocess, tempfile, unicodedata
import numpy as np
from PIL import Image
AQUI = pathlib.Path(__file__).resolve().parent; WEB = AQUI.parents[2] / 'juego/web'
j = json.loads((AQUI / 'datos/demo.json').read_text(encoding='utf8'))
abre = lambda u: Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1])))
def webp(u): b = io.BytesIO(); abre(u).convert('RGB').save(b, 'WEBP', lossless=True, quality=100, method=4); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
L = j['luz']; T = L['parches']; W, H = j['w'], j['h']; hecho = {}
def w1(k, u):   # las que se repiten en varios estilos, una sola vez
    if k not in hecho: hecho[k] = webp(u)
    return hecho[k]
for n, e in j['estilos'].items():
    d = 'diaNieve' if e['nieve'] else 'diaSol' if e['sol'] else 'dia'
    m = {'id': 'barrio', 'ancho': W, 'alto': H, d: w1(d, j[d]), 'estilos': {n: {**e, 'noche': webp(e['noche'])}}, 'humo': j['humo'], 'fuegos': j['fuegos'], 'velas': j['velas'],
         'luz': {**L, 'plano': w1('plano', L['plano']), 'parches': {'ancho': T['ancho'], 'alto': T['alto'], d: w1('p' + d, T[d]), n: webp(T[n])}},
         'ruina': {'dia': w1('r' + d, j['ruina'][d]), 'noche': webp(j['ruina']['noche'][n])}, 'estado': j['estado']}
    f = WEB / ('mapa-demo-' + unicodedata.normalize('NFD', n.lower()).encode('ascii', 'ignore').decode() + '.json'); f.write_text(json.dumps(m, separators=(',', ':'))); print(f.name, f.stat().st_size // 1024, 'KB')
# de quién es cada píxel (en pie, en ruinas y su sombra: 16 bits cada uno, 0 = nadie) y qué hay en el suelo (8 bits)
(WEB / 'mapa-demo.bin').write_bytes(base64.b64decode(j['ids']) + (AQUI.parent / 'terreno/datos/las-fuentes/tipo.bin').read_bytes())
X, Y, A, B, N = 455, 190, 200, 112, 60
with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t); [np.array(abre(u).convert('RGBA')).tofile(t / k) for k, u in (('dia', j['dia']), ('plano', L['plano']))]
    subprocess.run(['node', str(AQUI / 'miniatura.mjs'), str(t), *map(str, (W, H, X, Y, A, B, N))], check=True)
    f = [Image.fromarray(x) for x in np.fromfile(t / 'sale', dtype=np.uint8).reshape(N, B, A, 4)[..., :3]]
f[0].save(WEB / 'mapa-explosiones.webp', save_all=True, append_images=f[1:], duration=100, loop=0, quality=70, method=5)
f[21].save(WEB / 'mapa-explosiones-fija.webp', quality=80)
