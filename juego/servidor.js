/* Alguien debe morir en red: varias salas a la vez, cada persona con su móvil, y bots para completar.
   node servidor.js            escucha en la red de casa (puerto 8841); en /qr se crea una sala y sale su código QR
   node servidor.js --local    solo en este ordenador (para pruebas)
   node servidor.js --abrir    abre además la página del QR
   Ajustes, por variable de entorno (o --url=...):
     URL_PUBLICA   dirección que va en el QR (https://juego.ejemplo/); sin ella, la IP de casa
     PUERTO        8841
     MAX_SALAS     30 salas a la vez
     CADUCA_MIN    15 minutos sin nadie conectado y la sala se borra
     MAX_CREAR     10 salas nuevas por persona (por IP) cada 10 minutos
     MAX_FALLOS    30 códigos equivocados por persona cada 10 minutos
     DATOS         carpeta para las estadísticas; sin ella no se guarda nada (estadisticas.js)
     PUERTO_PANEL  puerto del panel de estadísticas; sin él no se abre
     TRAS_CLOUDFLARE=1  la IP de cada uno la dice el túnel de Cloudflare
   Las partidas y los bots corren aquí; a cada móvil solo le llega lo que su jugador puede ver. Sin dependencias. */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), crypto = require('crypto'), { exec } = require('child_process');
const A = require('./motor.js'), crearSala = require('./sala.js'), qrcode = require('./qrcode.js'), estadisticas = require('./estadisticas.js')(process.env.DATOS || '');

const numero = (n, x) => { const v = process.env[n] ? +process.env[n] : x; if (!(v >= 0)) sal(`${n} tiene que ser un número`); return v; };
const sal = m => { console.error(m); process.exit(1); };
const PUERTO = numero('PUERTO', 8841), MAX_SALAS = numero('MAX_SALAS', 30), CADUCA = numero('CADUCA_MIN', 15) * 60000;
const MAX_CREAR = numero('MAX_CREAR', 10), MAX_FALLOS = numero('MAX_FALLOS', 30), MAX_CANALES = 30;
const LOCAL = process.argv.includes('--local'), DIR = __dirname;
const PUBLICA = process.argv.find(a => a.startsWith('--url='))?.slice(6) || process.env.URL_PUBLICA || '';
const URL_RED = PUBLICA ? direccion(PUBLICA) : `http://${LOCAL ? 'localhost' : ipCasa()}:${PUERTO}/`;
function direccion(x) {
  let u; try { u = new URL(x); } catch {}
  if (!u || !/^https?:$/.test(u.protocol) || u.pathname !== '/') sal(`La dirección pública no vale: «${x}». Tiene que ser como https://juego.ejemplo/ o http://kosmodrom:8841/, sin nada detrás.`);
  return u.origin + '/';
}
function ipCasa() {
  const todas = Object.entries(os.networkInterfaces()).filter(([n]) => !/vethernet|virtual|vmware|wsl|loopback|bluetooth/i.test(n))
    .flatMap(([n, xs]) => xs.filter(x => x.family === 'IPv4' && !x.internal).map(x => x.address));
  return todas.find(a => a.startsWith('192.168.')) || todas.find(a => /^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)) || todas[0] || '127.0.0.1';
}

/* ---------- salas ---------- */
const LETRAS = 'BCDFGHJKLMNPQRSTVWXYZ'; // sin vocales: ni palabras ni confusiones con 0 y 1
const salas = new Map(); // código -> { cod, sala, canales, adios }
const busca = s => salas.get(String(s ?? '').toUpperCase());
function crear(deprueba) {
  if (salas.size >= MAX_SALAS) return null;
  let cod; do cod = Array.from({ length: 4 }, () => LETRAS[crypto.randomInt(LETRAS.length)]).join(''); while (salas.has(cod));
  const llave = crypto.randomBytes(12).toString('hex');
  const x = { cod, llave, canales: 0, sala: crearSala(A, () => crypto.randomBytes(12).toString('hex'), () => crypto.randomInt(2 ** 32), estadisticas.deSala(deprueba), llave) };
  salas.set(cod, x); vacia(x); return x;
}
/* sin ningún móvil conectado empieza la cuenta atrás; al volver alguien, se para */
function vacia(x) { clearTimeout(x.adios); x.adios = setTimeout(() => { salas.delete(x.cod); x.sala.caduca(); }, CADUCA); }

/* ---------- límite por persona: que nadie llene las salas ni pruebe códigos hasta acertar ---------- */
const VENTANA = 600000, gastos = new Map(); // ip -> { crear, fallos, tuto, hasta }
function gasto(req) {
  let ip = process.env.TRAS_CLOUDFLARE === '1' && req.headers['cf-connecting-ip'] || req.socket.remoteAddress || '';
  if (ip.includes(':') && !ip.includes('.')) ip = ip.split(':').slice(0, 4).join(':'); // en IPv6 cada casa tiene un bloque entero
  let g = gastos.get(ip); if (!g || g.hasta < Date.now()) gastos.set(ip, g = { crear: 0, fallos: 0, tuto: 0, hasta: Date.now() + VENTANA });
  return g;
}
setInterval(() => { for (const [ip, g] of gastos) if (g.hasta < Date.now()) gastos.delete(ip); }, VENTANA).unref();
const FRENO = 'Demasiados intentos seguidos. Espera diez minutos y vuelve a probar.';
/* la sala de ese código, o { freno } si esa persona ha fallado demasiado: ni acertando se le dice. Quien ya está dentro (su ficha vale) no se frena */
function prueba(req, cod, t) {
  const g = gasto(req), x = busca(cod); if (x && t && x.sala.api('hola', { t }).ok) return x;
  if (g.fallos >= MAX_FALLOS) return { freno: true };
  if (!x) g.fallos++; return x;
}

function eventos(req, res, u) {
  const t = u.searchParams.get('t'), x = prueba(req, u.searchParams.get('s'), t);
  if (!x || x.freno || x.canales >= MAX_CANALES || !x.sala.api('hola', { t }).ok) { res.writeHead(404); return res.end(); }
  /* x-accel-buffering: que un proxy inverso no retenga los avisos */
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive', 'x-accel-buffering': 'no' });
  x.canales++; clearTimeout(x.adios);
  const latido = setInterval(() => res.write(': sigo\n\n'), 15000);
  res.on('close', () => { clearInterval(latido); x.sala.cierra(res); if (!--x.canales) vacia(x); });
  x.sala.conecta(res, t, +(req.headers['last-event-id'] ?? -1));
}
function api(req, ruta, b) {
  if (ruta === 'crear') { const g = gasto(req); if (g.crear >= MAX_CREAR) return { error: FRENO }; const x = crear(b.prueba === true); if (x) g.crear++; return x ? { s: x.cod, k: x.llave } : { error: 'Ahora mismo no caben más salas. Prueba dentro de un rato.' }; }
  if (ruta === 'tutorial') { const g = gasto(req); if (g.tuto++ < 20) estadisticas.apunta(b.acaba === true ? 'tutofin' : 'tuto'); return {}; }
  const x = prueba(req, b.s, b.t); if (x?.freno) return { ok: false, error: FRENO }; if (!x) return { ok: false, caducada: true, error: 'Esa sala ya no existe.' };
  return x.sala.api(ruta, b);
}

/* ---------- archivos: comprimidos una vez y en memoria (sin comprimir son 10 MB por móvil) ---------- */
const ARCHIVOS = ['estilo.js', 'fuente.js', 'caras.js', 'mapas.js', 'mapa.js', 'arte.js', 'motor.js', 'pantalla.js', 'sonido.js', 'sonido-datos.js', 'tutorial.js', 'prueba-pareja.js',
  ...fs.readdirSync(path.join(DIR, 'web')).filter(f => !f.endsWith('.html')).map(f => 'web/' + f)];
const HTML = 'text/html; charset=utf-8', TIPO = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', bin: 'application/octet-stream' }, guardados = new Map();
function comprimido(f) {
  const r = path.join(DIR, f), { mtimeMs, size } = fs.statSync(r), etag = `"${mtimeMs.toString(36)}-${size.toString(36)}"`;
  if (guardados.get(f)?.etag !== etag) guardados.set(f, { etag, gz: zlib.gzipSync(fs.readFileSync(r)) });
  return guardados.get(f);
}
function archivo(req, res, f, dato = comprimido(f)) {
  const { etag, gz } = dato, cab = { 'content-type': TIPO[f.split('.').pop()], 'cache-control': 'no-cache', etag, vary: 'accept-encoding' };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, cab); return res.end(); }
  if (!/\bgzip\b/.test(req.headers['accept-encoding'] || '')) { res.writeHead(200, cab); return zlib.gunzip(gz, (e, d) => e ? res.destroy() : res.end(d)); }
  res.writeHead(200, { ...cab, 'content-encoding': 'gzip', 'content-length': gz.length }); res.end(gz);
}
/* cada mapa en cada modo por separado (unos 700 KB en vez de 5 MB), para el explorador y el tutorial. Se sacan de mapas.js
   al arrancar y se guardan ya comprimidos */
let porPartes = null;
function mapa(nombre) {
  if (!porPartes && !fs.existsSync(path.join(DIR, 'mapas.js'))) return null;
  if (!porPartes) {
    porPartes = new Map(); const { etag } = comprimido('mapas.js'), s = fs.readFileSync(path.join(DIR, 'mapas.js'), 'utf8');
    for (const m of JSON.parse(s.slice(s.indexOf('=') + 1).trim().replace(/;$/, ''))) for (const [n, e] of Object.entries(m.estilos)) {
      const dia = e.nieve && m.diaNieve ? 'diaNieve' : e.sol ? 'diaSol' : 'dia', { dia: _1, diaSol: _2, diaNieve: _3, ...x } = m;
      x[dia] = m[dia]; x.estilos = { [n]: e };
      if (m.luz) { const { ancho, alto } = m.luz.parches; x.luz = { ...m.luz, parches: { ancho, alto, [dia]: m.luz.parches[dia], [n]: m.luz.parches[n] } }; }
      porPartes.set(`${m.id}-${n.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}.json`, { etag, gz: zlib.gzipSync(JSON.stringify(x)) });
    }
  }
  return porPartes.get(nombre);
}

/* ---------- páginas ---------- */
/* Cloudflare hace que los navegadores guarden los archivos 4 horas sin preguntar, diga lo que diga cache-control. Por eso cada
   página los pide con su versión (?v=): si uno cambia, cambia su dirección. VERSION es para los que se cargan desde un script */
const conVersion = f => `/${f}?v=${comprimido(f).etag.replace(/\W/g, '')}`;
/* los módulos de War Assets que carga su trabajador: ahí no hay importmap, así que llevan todos la versión del conjunto (?g=) */
const DE_WAR = ARCHIVOS.filter(f => /^web\/((war-assets|vehiculos|disparos|fortificaciones|explosiones|escena)-\w+|three[\w.]*)\.js$/.test(f)); let grupo = { v: '', gz: new Map() };
function conjunto() { const v = crypto.createHash('sha1').update(DE_WAR.map(conVersion).join()).digest('hex').slice(0, 12); if (v !== grupo.v) grupo = { v, gz: new Map() }; return grupo; }
function deConjunto(f) { const { v, gz } = conjunto(); if (!gz.has(f)) gz.set(f, { etag: `"${v}"`, gz: zlib.gzipSync(fs.readFileSync(path.join(DIR, f), 'utf8').replace(/from '\.\/([\w-]+\.js)'/g, `from './$1?g=${v}'`)) }); return gz.get(f); }
const versiones = html => html.replace(/\b(src|href)="\/?((?:web\/)?[\w-]+\.\w+)"/g, (m, a, f) => ARCHIVOS.includes(f) ? `${a}="${conVersion(f)}"` : m)
  .replace('</title>', () => `</title><script>window.VERSION=${JSON.stringify(Object.fromEntries(['mapa.js', 'sonido.js', 'sonido-datos.js'].map(f => [f, conVersion(f)])))}</script>`);
const pagina = (res, html, estado = 200) => { html = versiones(html); res.writeHead(estado, { 'content-type': HTML, 'cache-control': 'no-store' }); res.end(html); };
const juego = x => fs.readFileSync(path.join(DIR, 'index.html'), 'utf8').replace('<script src="mapas.js"></script>', `<script>window.RED = true; window.SALA = '${x.cod}'</script>\n<script src="mapas.js"></script>`);
const web = f => fs.readFileSync(path.join(DIR, 'web', f), 'utf8');
/* el tutorial es el mismo juego con un guion: un solo mapa y el sonido después de empezar, para que cargue pronto */
const tutorial = () => fs.readFileSync(path.join(DIR, 'index.html'), 'utf8').replace('<title>', '<base href="/"><title>').replace('<script src="mapas.js"></script>', '').replace('<script src="sonido-datos.js"></script>', '').replace('<script src="sonido.js"></script>', '<script src="tutorial.js"></script>');
const marco = cuerpo => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Alguien debe morir</title><link rel="icon" href="data:,">
<link rel="stylesheet" href="/web/web.css"><script src="/fuente.js"></script></head><body><div class="sola"><div class="sheet"><div class="tit">SALA</div><div class="cu"><h1>Alguien debe morir</h1>${cuerpo}</div></div></div></body></html>`;
const portada = (aviso = '') => web('portada.html').replace('<!--AVISO-->', aviso && `<p class="aviso" role="alert">${aviso}</p>`);
/* la sala la crea la página, no la visita: así no la gasta quien solo mira la dirección */
const paginaCrear = () => marco(`<p id="m" role="status">Creando la sala…</p><p><a class="b" href="/">Volver</a></p><script>fetch('/api/crear',{method:'POST',body:JSON.stringify({prueba:new URLSearchParams(location.search).has('prueba')})}).then(r=>r.json()).then(r=>{if(!r.s)return m.textContent=r.error;try{localStorage['adm-k-'+r.s]=r.k}catch{}location.replace('/qr?s='+r.s)}).catch(()=>m.textContent='El servidor no responde.')</script>`);
function paginaQR(x) {
  const url = URL_RED + x.cod, q = qrcode(0, 'M'); q.addData(url); q.make();
  const svg = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }).replace('fill="white"', 'fill="#f2e7cc"').replace('fill="black"', 'fill="#231a16"');
  return marco(`<p>Escanead el código con la cámara del móvil, cada uno con el suyo.</p>${svg}
<p>O abrid <code>${url}</code></p><ul id="g"></ul><div class="fila"><a class="b r" href="/${x.cod}">Jugar en este aparato</a><button class="b" id="t" hidden>Terminar la partida</button></div>
<p class="p">${PUBLICA ? '' : 'El móvil y este ordenador tienen que estar en el mismo wifi. No cierres la ventana negra mientras jugáis. '}Si no queda nadie conectado, la sala se borra a los ${Math.round(CADUCA / 60000)} minutos.</p>
<script>const O=${JSON.stringify(A.OFICIOS.map(o => o.n))},P=r=>fetch('/api/'+r,{method:'POST',body:'{"s":"${x.cod}"}'}).then(r=>r.json());async function v(){try{const r=await P('estado');
if(r.caducada){clearInterval(z);t.hidden=true;return g.innerHTML='<li><b>Esta sala ha caducado.</b> <a href="/qr">Crear otra</a></li>'}
g.innerHTML=r.gente.length?r.gente.map((h,i)=>'<li>'+'Persona '+(i+1)+': '+(h.of==null?'oficio al azar':O[h.of])+(h.conectado?'':' (desconectado)')+'</li>').join('')+'<li>'+(r.estado==='espera'?'En la sala de espera':r.estado==='juego'?'Partida en marcha':'Partida terminada')+'</li>':'<li>Aún no ha entrado nadie.</li>';t.hidden=r.estado==='espera'}catch{g.innerHTML='<li>El servidor no responde.</li>'}}
t.onclick=async()=>{if(confirm('¿Terminar la partida para todos?')){await P('terminar');v()}};const z=setInterval(v,2000);v()</script>`);
}

/* ---------- web ---------- */
function atiende(req, res) {
  const u = new URL(req.url, 'http://x'), ruta = u.pathname;
  if (ruta === '/api/eventos') return eventos(req, res, u);
  if (ruta.startsWith('/api/') && req.method === 'POST') {
    let cuerpo = ''; req.on('data', c => { cuerpo += c; if (cuerpo.length > 1e5) req.destroy(); });
    return req.on('end', () => {
      let b = null, r; try { b = JSON.parse(cuerpo || '{}'); } catch {}
      try { r = api(req, ruta.slice(5), b && typeof b === 'object' ? b : {}); } catch (e) { console.error(e); r = { error: 'fallo' }; }
      res.writeHead(r == null ? 404 : 200, { 'content-type': 'application/json' }); res.end(JSON.stringify(r ?? { error: 'no existe' }));
    });
  }
  /* para el vigilante (Docker, Uptime Kuma) y para medir la memoria */
  if (ruta === '/salud') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ ok: true, salas: salas.size, max: MAX_SALAS, memoriaMB: Math.round(process.memoryUsage.rss() / 104857.6) / 10 })); }
  if (ruta === '/') return pagina(res, portada());
  if (ruta === '/proyectos') return pagina(res, web('proyectos.html'));
  if (ruta === '/proyectos/explosiones') return pagina(res, web('explosiones.html').replace('/*MODULOS*/', () => JSON.stringify({ imports: Object.fromEntries(['recetas', 'pintor', 'patron'].map(f => `web/explosiones-${f}.js`).map(f => ['/' + f, conVersion(f)])) }))
    .replace('/*ARCHIVOS*/', () => JSON.stringify(Object.fromEntries(ARCHIVOS.filter(f => /^web\/(mapa-demo|explosion-)/.test(f)).map(f => [f.slice(4), conVersion(f)])))));
  if (ruta === '/proyectos/war-assets') return pagina(res, web('war-assets.html').replace('/*MODULOS*/', () => JSON.stringify({ imports: Object.fromEntries(DE_WAR.map(f => ['/' + f, conVersion(f)])) })).replace('/*OBRERO*/', () => JSON.stringify(`/web/war-assets-obrero.js?g=${conjunto().v}`)));
  /* en el archivo las rutas son relativas, para abrirlo también sin este servidor */
  if (ruta === '/proyectos/war-assets/escena') return pagina(res, web('escena.html').replace('../fuente.js', '/fuente.js').replace('"escena-pantalla.js"', '"/web/escena-pantalla.js"').replace(/href="[^"]*boceto\.html"/, 'href="/proyectos/war-assets"')
    .replace('<script type="importmap">{}', () => '<script type="importmap">' + JSON.stringify({ imports: Object.fromEntries(DE_WAR.map(f => ['/' + f, conVersion(f)])) })));
  if (ruta === '/tutorial') return pagina(res, tutorial());
  if (ruta === '/qr' && !u.searchParams.has('s')) return pagina(res, paginaCrear());
  const cod = ruta === '/qr' ? u.searchParams.get('s') : /^\/([a-z]{4})$/i.exec(ruta)?.[1];
  if (cod != null) { const x = prueba(req, cod); if (x?.freno) return pagina(res, portada(FRENO), 429); return x ? pagina(res, ruta === '/qr' ? paginaQR(x) : juego(x)) : pagina(res, portada('Esa sala no existe o ha caducado.'), 404); }
  if (ruta.startsWith('/mapa/')) { const d = mapa(ruta.slice(6)); if (d) return archivo(req, res, ruta, d); }
  if (u.searchParams.has('g') && DE_WAR.includes(ruta.slice(1))) return archivo(req, res, ruta.slice(1), deConjunto(ruta.slice(1)));
  if (ARCHIVOS.includes(ruta.slice(1))) return archivo(req, res, ruta.slice(1));
  res.writeHead(404); res.end('No existe');
}
/* un fallo al atender a alguien no puede llevarse por delante las demás salas */
const server = http.createServer((req, res) => { try { atiende(req, res); } catch (e) { if (e.code !== 'ERR_INVALID_URL') console.error(e); if (!res.headersSent) res.writeHead(400); res.end(); } });

server.on('error', e => sal(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} está ocupado: ¿ya hay otro servidor abierto?` : e));
for (const f of ARCHIVOS) if (fs.existsSync(path.join(DIR, f))) comprimido(f); else console.error(`Falta juego/${f}`);
if (fs.existsSync(path.join(DIR, 'mapas.js'))) mapa(); // tarda: mejor al arrancar que con partidas en marcha
server.listen(PUERTO, LOCAL ? '127.0.0.1' : '0.0.0.0', () => {
  const p = server.address().port;
  console.log(`\n  Alguien debe morir, en red\n  Dirección: ${URL_RED}\n  Crear sala y ver su QR: http://localhost:${p}/qr\n  Hasta ${MAX_SALAS} salas; las vacías se borran a los ${CADUCA / 60000} min\n  (Ctrl+C para cerrar)\n`);
  if (process.env.PUERTO_PANEL) estadisticas.panel(numero('PUERTO_PANEL'), LOCAL ? '127.0.0.1' : '0.0.0.0', q => { console.log(`  Estadísticas: http://localhost:${q}/\n`); process.send?.({ panel: q }); });
  process.send?.({ puerto: p });
  if (process.argv.includes('--abrir')) exec(`start "" "http://localhost:${p}/qr"`);
});
