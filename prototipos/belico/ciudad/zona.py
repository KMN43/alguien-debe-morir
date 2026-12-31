"""python zona.py: la zona grande (del casco a los campos, con la ribera del Ebro) -> datos/grande/avenida.json, con el mismo formato que datos/avenida.json.
Mismo origen de coordenadas que la ciudad de siempre, aunque ya no sea el centro de la caja: así nada de lo que hay se mueve."""
import gzip, json, os, re, subprocess, sys
import ciudad
from ciudad import AQUI, area, campo

ORIGEN = (677832, 4612620.5)
CAJA = (676590, 4612180, 678840, 4613620)  # EPSG:25830, de encajar la captura de Jorge en la ortofoto
LADO = 250  # metros de cada pieza del visor, contados desde el origen
MX, MY, MN = 677715, 4612900, 677152
SUR = {'0': (CAJA[0], CAJA[1], MX, MY), '1': (MX, CAJA[1], CAJA[2], MY), '3': (MX, MY, CAJA[2], CAJA[3])}
# El Catastro no responde a trozos muy grandes: se pide a cuartos, y el casco, en dos mitades
TROZOS = {'building': {**SUR, '2a': (CAJA[0], MY, MN, CAJA[3]), '2b': (MN, MY, MX, CAJA[3])}, 'buildingpart': {**SUR, '2': (CAJA[0], MY, MX, CAJA[3])}}


def lee(tipo):
    vistos, r, nombre = set(), [], 'BuildingPart' if tipo == 'buildingpart' else 'Building'; corte = f'<bu-ext2d:{nombre} gml:id'
    for k, c in TROZOS[tipo].items():
        f = os.path.join(AQUI, 'fuentes', 'grande', f'{tipo}-{k}.gml.gz')
        if not os.path.exists(f):
            os.makedirs(os.path.dirname(f), exist_ok=True); d = subprocess.run(['curl', '-sSf', '-m', '300', ciudad.WFS.format(tipo, *c)], capture_output=True, check=True).stdout
            if b'</gml:FeatureCollection>' not in d[-200:]: sys.exit(f'Descarga incompleta: {tipo} {k}')
            with gzip.open(f, 'wb') as g: g.write(d)
        for b in gzip.open(f, 'rt', encoding='utf-8').read().split(corte)[1:]:
            i = campo(b, 'localId')  # lo que cae en un borde viene en los dos trozos
            if i not in vistos: vistos.add(i); r.append(corte + b)
    return ''.join(r)


def ordena(lista):
    """Primero los edificios de avenida.json, con sus partes en su orden: ese orden numera los muros y sus semillas, y el Catastro lo cambia de una petición a otra."""
    f = os.path.join(AQUI, 'datos', 'avenida.json')
    if not os.path.exists(f): return lista
    antes = [e['ref'] for e in json.load(open(f, encoding='utf-8'))['edificios']]; partes = {e['ref']: [json.dumps(p) for p in e['partes']] for e in json.load(open(f, encoding='utf-8'))['edificios']}
    puesto = {r: i for i, r in enumerate(antes)}; lista = sorted(lista, key=lambda e: puesto.get(e['ref'], len(antes)))
    for e in lista[:len(antes)]:
        o = partes.get(e['ref'], []); e['partes'].sort(key=lambda p: o.index(json.dumps(p)) if json.dumps(p) in o else len(o))
    return lista


def comprueba(d, rel, sin_planta, total):
    E = d['edificios']; z = d['suelo']['z']; prop = [sum(sum(area(q) for q in p['r']) for p in e['partes']) / e['a'] for e in E if e['a'] > 1]; pisan = sum(v > 1.05 for v in prop)
    pruebas = [('proyección del relieve con menos de 10 cm de error', rel.error < .1, f'{rel.error:.3f} m'), ('ningún edificio perdido', len(E) >= total * .99, f'{len(E)} de {total}'),
               ('casi ningún edificio tiene partes que se pisan', pisan <= len(E) * .001, f'{pisan}: escalonados con la planta de abajo repetida'),
               ('relieve verosímil, con el río (183-225 m)', min(z) > 183 and max(z) < 225, f'{min(z):.1f} a {max(z):.1f} m'),
               ('suelo de cada edificio dentro del relieve', all(min(z) - 1 <= e['suelo'] <= max(z) + 1 for e in E), ''), ('alturas de 4 a 70 m', all(4 <= e['alto'] <= 70 for e in E), f"máx. {max(e['alto'] for e in E):.0f} m")]
    for t, ok, v in pruebas: print('bien ' if ok else 'FALLO', t, v)
    print(f"{len(E)} edificios, {sum(len(e['partes']) for e in E)} volúmenes; {sin_planta} partes sin plantas sobre rasante, fuera")
    return all(p[1] for p in pruebas)


if __name__ == '__main__':
    ciudad.CAJA, ciudad.lee = CAJA, lee; r = ciudad.genera(ORIGEN); d = r[0]; d['edificios'] = ordena(d['edificios']); d.update(zona='Zaragoza: del casco a los campos', lado=LADO)
    os.makedirs(os.path.join(AQUI, 'datos', 'grande'), exist_ok=True); f = os.path.join(AQUI, 'datos', 'grande', 'avenida.json')
    json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(f'{os.path.getsize(f) / 1e6:.1f} MB')
    sys.exit(0 if comprueba(*r) else 1)
