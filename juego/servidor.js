/* Alguien debe morir en pareja: cada persona con su móvil, por el wifi de casa, y bots para completar.
   node servidor.js            escucha en la red de casa (puerto 8841) y abre la página del QR
   node servidor.js --local    solo en este ordenador (para pruebas)
   La partida y los bots corren aquí; a cada móvil solo le llega lo que su jugador puede ver. Sin dependencias. */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFile, exec } = require('child_process');
const A = require('./motor.js');
const PUERTO = 8841, LOCAL = process.argv.includes('--local'), DIR = __dirname;
const ARCHIVOS = { '/': 'index.html', '/index.html': 'index.html', '/estilo.js': 'estilo.js', '/fuente.js': 'fuente.js', '/caras.js': 'caras.js', '/mapas.js': 'mapas.js', '/mapa.js': 'mapa.js', '/arte.js': 'arte.js', '/motor.js': 'motor.js', '/pantalla.js': 'pantalla.js', '/sonido.js': 'sonido.js', '/sonido-datos.js': 'sonido-datos.js', '/sala.js': 'sala.js', '/prueba-pareja.js': 'prueba-pareja.js' };
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8' };

const sala = require('./sala.js')(A, () => crypto.randomBytes(12).toString('hex'));

function eventos(req, res, t) {
  if (!sala.api('hola', { t }).ok) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
  sala.conecta(res, t, +(req.headers['last-event-id'] ?? -1));
  const latido = setInterval(() => res.write(': sigo\n\n'), 15000);
  req.on('close', () => { clearInterval(latido); sala.cierra(res); });
}

/* ---------- web ---------- */
let QR = '';
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/eventos') return eventos(req, res, u.searchParams.get('t'));
  if (u.pathname.startsWith('/api/') && req.method === 'POST') {
    let cuerpo = ''; req.on('data', c => { cuerpo += c; if (cuerpo.length > 1e5) req.destroy(); });
    return req.on('end', () => {
      let b = {}; try { b = JSON.parse(cuerpo || '{}'); } catch {}
      const ruta = u.pathname.slice(5), r = ruta === 'estado' ? { ...sala.api('estado', b), url: URL_RED, qr: QR } : sala.api(ruta, b) ?? { error: 'no existe' };
      res.writeHead(r.error === 'no existe' ? 404 : 200, { 'content-type': 'application/json' }); res.end(JSON.stringify(r));
    });
  }
  if (u.pathname === '/qr') { res.writeHead(200, { 'content-type': TIPO.html }); return res.end(paginaQR()); }
  const f = ARCHIVOS[u.pathname];
  if (!f) { res.writeHead(404); return res.end('No existe'); }
  let s = fs.readFileSync(path.join(DIR, f), 'utf8');
  if (f === 'index.html') s = s.replace('<script src="mapas.js"></script>', '<script>window.RED = true</script>\n<script src="mapas.js"></script>');
  res.writeHead(200, { 'content-type': TIPO[f.split('.').pop()], 'cache-control': 'no-store' }); res.end(s);
});

function ipCasa() {
  const todas = Object.entries(os.networkInterfaces()).filter(([n]) => !/vethernet|virtual|vmware|wsl|loopback|bluetooth/i.test(n))
    .flatMap(([n, xs]) => xs.filter(x => x.family === 'IPv4' && !x.internal).map(x => x.address));
  return todas.find(a => a.startsWith('192.168.')) || todas.find(a => /^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)) || todas[0] || '127.0.0.1';
}
const URL_RED = `http://${LOCAL ? 'localhost' : ipCasa()}:${PUERTO}/`;
function paginaQR() {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Alguien debe morir · en pareja</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#33201a;font:20px/1.4 Georgia,serif;color:#231a16}.h{background:#f2e7cc;box-shadow:0 0 0 4px #231a16,10px 10px 0 #0006;padding:32px 40px;max-width:560px;text-align:center}
h1{font:400 42px/1 Impact,sans-serif;margin:0 0 6px;letter-spacing:1px}svg{width:300px;height:300px;image-rendering:pixelated;box-shadow:0 0 0 3px #231a16}code{font-size:24px;background:#e0ae3c;padding:2px 8px}
ul{list-style:none;padding:0;margin:12px 0}button{font:inherit;background:none;border:2px solid #231a16;padding:4px 12px;cursor:pointer}.p{font-size:16px;color:#5a4a40}</style></head><body><div class="h">
<h1>Alguien debe morir</h1><p>Escanead el código con la cámara del móvil, cada uno con el suyo.</p><div id="q">${QR || '<p>Preparando el código QR…</p>'}</div>
<p>o abrid <code>${URL_RED}</code></p><ul id="g"></ul><p class="p">El móvil y este ordenador tienen que estar en el mismo wifi. No cierres esta ventana negra mientras jugáis.</p>
<button id="t" hidden>Terminar la partida en curso</button></div>
<script>const O=${JSON.stringify(A.OFICIOS.map(o => o.n))};async function v(){try{const r=await(await fetch('/api/estado',{method:'POST'})).json();
g.innerHTML=r.gente.length?r.gente.map((h,i)=>'<li>'+'Persona '+(i+1)+': '+(h.of==null?'oficio al azar':O[h.of])+(h.conectado?'':' (desconectado)')+'</li>').join('')+'<li>'+(r.estado==='espera'?'En la sala de espera':r.estado==='juego'?'Partida en marcha':'Partida terminada')+'</li>':'<li>Aún no ha entrado nadie.</li>';t.hidden=r.estado==='espera';if(r.qr&&!q.querySelector('svg'))q.innerHTML=r.qr}catch{g.innerHTML='<li>El servidor no responde.</li>'}}
t.onclick=async()=>{if(confirm('¿Terminar la partida para todos?')){await fetch('/api/terminar',{method:'POST'});v()}};v();setInterval(v,2000)</script></body></html>`;
}

server.listen(PUERTO, LOCAL ? '127.0.0.1' : '0.0.0.0', () => {
  console.log(`\n  Alguien debe morir, en pareja\n  Móviles: ${URL_RED}\n  Código QR: http://localhost:${PUERTO}/qr\n  (Ctrl+C para cerrar)\n`);
  /* el QR lo dibuja Python (segno); la página se abre cuando ya está, y si tarda, lo recoge sola */
  const abre = () => { if (process.argv.includes('--abrir')) exec(`start "" "http://localhost:${PUERTO}/qr"`); };
  const espera = setTimeout(abre, 8000);
  execFile('python', ['-c', "import segno,sys;sys.stdout.write(segno.make(sys.argv[1],error='m').svg_inline(omitsize=True,border=2,dark='#231a16',light='#f2e7cc'))", URL_RED], (e, out) => {
    QR = e ? '<p><b>No se ha podido hacer el código QR</b> (falta Python con segno). Escribid la dirección a mano.</p>' : out;
    if (e) console.log('  Sin código QR: ' + e.message.split('\n')[0]);
    clearTimeout(espera); abre();
  });
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} está ocupado: ¿ya hay otro servidor abierto?` : e); process.exit(1); });
