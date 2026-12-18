/* Sirve la APK por el wifi de casa y enseña un QR para descargarla en el móvil.
   node app/servir-apk.js      (desde alguien-debe-morir/) → abre http://localhost:8850/ en el PC
   Solo sirve la APK y esta página; se cierra con Ctrl+C. */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const PUERTO = 8850, APK = path.join(__dirname, '..', 'Alguien debe morir.apk');
const ip = (() => {
  const t = Object.entries(os.networkInterfaces()).filter(([n]) => !/vethernet|virtual|vmware|wsl|loopback|bluetooth/i.test(n))
    .flatMap(([, xs]) => xs.filter(x => x.family === 'IPv4' && !x.internal).map(x => x.address));
  return t.find(a => a.startsWith('192.168.')) || t.find(a => /^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)) || t[0];
})();
const URL_APK = `http://${ip}:${PUERTO}/alguien-debe-morir.apk`;
let qr = '';
try { qr = execFileSync('python', ['-c', "import segno,sys;sys.stdout.write(segno.make(sys.argv[1],error='m').svg_inline(omitsize=True,border=2,dark='#231a16',light='#f2e7cc'))", URL_APK]).toString(); }
catch { qr = '<p>No se ha podido dibujar el QR (falta Python con segno).</p>'; }
const pagina = () => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Instalar Alguien debe morir</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#17120f;color:#f2e7cc;font:20px/1.4 monospace}
.h{background:#231a16;border:2px solid #e6d6b0;box-shadow:6px 6px 0 #000a;padding:24px 32px;max-width:520px;text-align:center}
h1{margin:0 0 8px;font-size:30px;text-shadow:3px 3px 0 #b3261e}svg{width:300px;height:300px;image-rendering:pixelated;display:block;margin:16px auto}
code{color:#e0ae3c;word-break:break-all}ol{text-align:left;font-size:16px;color:#e6d6b0}</style></head><body><div class="h">
<h1>Instalar la APK</h1>${qr}<code>${URL_APK}</code>
<ol><li>El móvil tiene que estar en el mismo wifi que este ordenador.</li><li>Escanea el código con la cámara y descarga el archivo.</li>
<li>Ábrelo y permite instalar apps de ese origen cuando lo pida.</li></ol></div></body></html>`;
http.createServer((req, res) => {
  if (req.url === '/alguien-debe-morir.apk') {
    if (!fs.existsSync(APK)) { res.writeHead(404); return res.end('Falta la APK: compílala con npm.cmd run apk'); }
    res.writeHead(200, { 'content-type': 'application/vnd.android.package-archive', 'content-length': fs.statSync(APK).size, 'content-disposition': 'attachment; filename="alguien-debe-morir.apk"' });
    console.log('Descarga desde', req.socket.remoteAddress);
    return fs.createReadStream(APK).pipe(res);
  }
  if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(pagina()); }
  res.writeHead(404); res.end();
}).listen(PUERTO, '0.0.0.0', () => console.log(`QR en http://localhost:${PUERTO}/  ·  APK en ${URL_APK}`));
