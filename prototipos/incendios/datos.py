"""Datos del prototipo: exporta Las Fuentes desde el visualizador (paraJuego() a mapas/las-fuentes/juego-luz.json) y
   python datos.py lo pasa a juego-luz.js, fuera de git. Mismo formato que tendrá juego/mapas.js."""
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
exec(open(os.path.join(R, 'mapa-barrio', 'para-juego.py'), encoding='utf-8').read().split('AQUI =')[0])   # webp()
M = os.path.join(R, 'prototipos', 'mapa-capas', 'mapas', 'las-fuentes'); j = json.load(open(os.path.join(M, 'juego-luz.json'))); s = json.load(open(os.path.join(M, 'sitios.json')))
L = j['luz']; L['plano'] = webp(L['plano']); L['parches'] = {k: webp(v) if isinstance(v, str) else v for k, v in L['parches'].items()}
m = {'id': 'barrio', 'titulo': 'Las Fuentes y San José', 'ancho': j['w'], 'alto': j['h'], 'base': s['base'], 'sitios': s['sitios'], 'dia': webp(j['dia']), 'diaSol': webp(j['diaSol']), 'diaNieve': webp(j['diaNieve']),
     'estilos': {n: {**e, 'noche': webp(e['noche'])} for n, e in j['estilos'].items()}, 'humo': j['humo'], 'fuegos': j['fuegos'], 'velas': j['velas'], 'luz': L}
t = 'window.MAPA_LUZ=' + json.dumps(m, separators=(',', ':')) + ';'; open(os.path.join(M, 'juego-luz.js'), 'w').write(t)
print(len(t) // 1024, 'KB; parches', sum(len(v) for v in L['parches'].values() if isinstance(v, str)) // 1024, 'KB', [g['caja'] for g in L['gran']])
