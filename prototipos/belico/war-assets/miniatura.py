"""Miniatura animada de War Assets para juego/web/proyectos.html:  python miniatura.py"""
import pathlib, subprocess, tempfile
from PIL import Image
AQUI = pathlib.Path(__file__).resolve().parent; WEB = AQUI.parents[2] / 'juego/web'
with tempfile.TemporaryDirectory() as t:
    s = pathlib.Path(t) / 'sale'; w, h, n = map(int, subprocess.run(['node', str(AQUI / 'miniatura.mjs'), str(s)], check=True, capture_output=True, text=True).stdout.split())
    b = s.read_bytes(); f = [Image.frombytes('RGBA', (w, h), b[i * w * h * 4:(i + 1) * w * h * 4]).convert('RGB') for i in range(n)]
f[0].save(WEB / 'war-assets.webp', save_all=True, append_images=f[1:], duration=100, loop=0, quality=72, method=5); f[0].save(WEB / 'war-assets-fija.webp', quality=80)
for k in ('war-assets', 'war-assets-fija'): print(k, (WEB / f'{k}.webp').stat().st_size // 1024, 'KB')
