"""Exporta Las Fuentes para la demo web: python exporta.py, abre http://localhost:8851/index.html y, en la consola,
   (await import('/exporta.js')).default   →   datos/demo.json. Después, python para-web.py"""
import pathlib
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
AQUI = pathlib.Path(__file__).resolve().parent
class S(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=str(AQUI.parents[1] / 'mapa-capas'), **k)
    def log_message(self, *a): pass
    def sale(self, tipo, b): self.send_response(200); self.send_header('Content-Type', tipo); self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(b)
    def do_GET(self): return self.sale('text/javascript', (AQUI / 'exporta.js').read_bytes()) if self.path == '/exporta.js' else super().do_GET()
    def do_POST(self):
        if self.path != '/demo': return self.send_error(404)
        b = self.rfile.read(int(self.headers['Content-Length'])); (AQUI / 'datos').mkdir(exist_ok=True); (AQUI / 'datos/demo.json').write_bytes(b); self.sale('text/plain', str(len(b)).encode())
ThreadingHTTPServer(('127.0.0.1', 8851), S).serve_forever()
