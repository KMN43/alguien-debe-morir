/* Alguien debe morir para Windows.
   Un servidor solo para este ordenador (127.0.0.1) sirve la portada, el juego y la sala; la ventana lo enseña.
   Al crear una partida en persona se abre además la sala al wifi de casa (puerto 8841) para que entren los móviles.
   La partida y los bots corren aquí, con la misma sala que servidor.js y el móvil anfitrión (juego/sala.js). */
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');

const WWW = path.join(__dirname, 'www'), JUEGO = path.join(WWW, 'juego');
const A = require(path.join(JUEGO, 'motor.js'));
const sala = require(path.join(JUEGO, 'sala.js'))(A, () => crypto.randomBytes(12).toString('hex'));
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png' };
const DEL_JUEGO = new Set(fs.readdirSync(JUEGO).filter(f => f.endsWith('.js')));
const LOCAL = 8843, RED = 8841;

if (!app.requestSingleInstanceLock()) app.quit();

/* ---------- servidor: el mismo para la ventana y para los móviles ---------- */
function envia(res, archivo, cambio) {
  fs.readFile(archivo, (e, b) => {
    if (e) { res.writeHead(404); return res.end(); }
    if (cambio) b = cambio(b.toString());
    res.writeHead(200, { 'content-type': TIPO[path.extname(archivo).slice(1)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(b);
  });
}
function atiende(req, res) {
  const u = new URL(req.url, 'http://x'), ruta = decodeURIComponent(u.pathname);
  if (ruta === '/api/eventos') {
    const t = u.searchParams.get('t');
    if (!sala.api('hola', { t }).ok) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    sala.conecta(res, t, +(req.headers['last-event-id'] ?? -1));
    const latido = setInterval(() => res.write(': sigo\n\n'), 15000);
    return req.on('close', () => { clearInterval(latido); sala.cierra(res); });
  }
  if (ruta.startsWith('/api/') && req.method === 'POST') {
    let cuerpo = ''; req.on('data', c => { cuerpo += c; if (cuerpo.length > 1e5) req.destroy(); });
    return req.on('end', () => {
      let b = {}; try { b = JSON.parse(cuerpo || '{}'); } catch {}
      let r; try { r = sala.api(ruta.slice(5), b); } catch (e) { console.error(e); r = { error: 'fallo' }; }
      res.writeHead(r == null ? 404 : 200, { 'content-type': 'application/json' }); res.end(JSON.stringify(r ?? { error: 'no existe' }));
    });
  }
  // la partida en red: lo que abren los móviles (y la ventana del anfitrión)
  if (ruta === '/' || ruta === '/index.html') return envia(res, path.join(JUEGO, 'index.html'), s => s.replace('<script src="mapas.js"></script>', '<script>window.RED = true</script>\n<script src="mapas.js"></script>'));
  if (/^\/[\w.-]+\.js$/.test(ruta) && DEL_JUEGO.has(ruta.slice(1))) return envia(res, path.join(JUEGO, ruta.slice(1)));
  // la portada y el juego contra la IA, solo para la ventana
  if (ruta.startsWith('/pc/') && req.socket.localAddress === '127.0.0.1') {
    const f = path.normalize(path.join(WWW, ruta.slice(4) || 'index.html'));
    if (f.startsWith(WWW)) return envia(res, f.endsWith(path.sep) ? path.join(f, 'index.html') : f);
  }
  res.writeHead(404); res.end();
}
const escucha = (puerto, host) => new Promise((ok, mal) => {
  const s = http.createServer(atiende);
  s.once('error', mal); s.listen(puerto, host, () => ok(s));
});
async function primeroLibre(desde, host) {
  for (let p = desde; p < desde + 20; p++) { try { return [await escucha(p, host), p]; } catch (e) { if (e.code !== 'EADDRINUSE') throw e; } }
  throw new Error('No hay ningún puerto libre');
}

/* ---------- la sala en el wifi de casa ---------- */
function ips() {
  return Object.entries(os.networkInterfaces()).filter(([n]) => !/vethernet|virtual|vmware|virtualbox|wsl|loopback|bluetooth|tailscale|zerotier/i.test(n))
    .flatMap(([n, xs]) => xs.filter(x => x.family === 'IPv4' && !x.internal).map(x => x.address))
    .sort((a, b) => (a.startsWith('192.168.') ? 0 : /^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a) ? 1 : 2) - (b.startsWith('192.168.') ? 0 : /^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(b) ? 1 : 2));
}
let red = null, puertoRed = RED;
ipcMain.handle('sala-abrir', async () => {
  if (!red) [red, puertoRed] = await primeroLibre(RED, '0.0.0.0');
  return { puerto: puertoRed, urls: ips().map(ip => `http://${ip}:${puertoRed}/`) };
});
ipcMain.handle('sala-cerrar', () => {
  try { sala.api('terminar', {}); } catch {}
  if (red) { red.closeAllConnections?.(); red.close(); red = null; }
  return true;
});
ipcMain.handle('abrir', (_, url) => { if (/^https:\/\/github\.com\//.test(url)) shell.openExternal(url); });

/* ---------- la ventana ---------- */
let ventana = null, puertoLocal = LOCAL;
app.on('second-instance', () => { if (ventana) { if (ventana.isMinimized()) ventana.restore(); ventana.focus(); } });
app.whenReady().then(async () => {
  [, puertoLocal] = await primeroLibre(LOCAL, '127.0.0.1');
  const origen = `http://127.0.0.1:${puertoLocal}`;
  ventana = new BrowserWindow({
    width: 1280, height: 820, minWidth: 900, minHeight: 600, backgroundColor: '#231a16', autoHideMenuBar: true, show: false,
    title: 'Alguien debe morir', icon: path.join(__dirname, 'icono.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  ventana.setMenu(null);
  ventana.once('ready-to-show', () => { ventana.maximize(); ventana.show(); });
  // F11, pantalla completa; Esc la quita; Ctrl+R recarga
  ventana.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F11') { ventana.setFullScreen(!ventana.isFullScreen()); e.preventDefault(); }
    else if (i.key === 'Escape' && ventana.isFullScreen()) ventana.setFullScreen(false);
    else if (i.control && i.key.toLowerCase() === 'r') ventana.webContents.reload();
  });
  // nada sale de la app salvo los enlaces de GitHub, que se abren en el navegador
  ventana.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\/github\.com\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  ventana.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(origen)) { e.preventDefault(); if (/^https:\/\/github\.com\//.test(url)) shell.openExternal(url); } });
  if (process.env.ADM_PRUEBA_SALA) [red, puertoRed] = await primeroLibre(RED, '0.0.0.0');
  ventana.loadURL(`${origen}/pc/index.html`);
});
app.on('window-all-closed', () => app.quit());
