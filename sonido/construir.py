# Genera juego/sonido-datos.js con los sonidos y la música elegidos (elegidos.json), comprimidos a Ogg y en base64,
# para que vayan dentro del juego, del archivo único y de la APK. Necesita ffmpeg.
#   python sonido/construir.py
import base64, json, os, subprocess, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
CAND = os.path.join(AQUI, 'candidatos')
SALIDA = os.path.join(AQUI, '..', 'juego', 'sonido-datos.js')
elegidos = json.load(open(os.path.join(AQUI, 'elegidos.json'), encoding='utf-8'))


def ogg(origen, musica):
    dst = os.path.join(tempfile.gettempdir(), 'adm-sonido.ogg')
    # música: mono 32 kHz (bucle largo, pesa poco); efectos: mono 32 kHz, recorte del silencio final
    filtros = [] if musica else ['-af', 'areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', origen, *filtros, '-ac', '1', '-ar', '32000', '-c:a', 'libvorbis',
                    '-q:a', '1' if musica else '2', dst], check=True)
    return 'data:audio/ogg;base64,' + base64.b64encode(open(dst, 'rb').read()).decode()


datos, total = {}, 0
for k, f in elegidos['efectos'].items():
    datos[k] = ogg(os.path.join(CAND, f), False)
for k, f in elegidos['musica'].items():
    datos['musica_' + k] = ogg(os.path.join(CAND, f), True)
for k, v in datos.items():
    total += len(v)
js = '/* Sonidos y música del juego (PixelLab), elegidos por Jorge. Generado por sonido/construir.py: no editar a mano. */\n'
js += 'window.SONIDO_DATOS = ' + json.dumps(datos, separators=(',', ':')) + ';\n'
open(SALIDA, 'w', encoding='utf-8').write(js)
print(f'{len(datos)} audios, {total / 1024:.0f} KB en sonido-datos.js')
