/* Estadísticas del servidor de salas: qué se juega, nunca quién. Cada línea del archivo es un suceso con números:
   sala, entra, empieza, fin, deja, tuto, tutofin y arranca. Ni nombres, ni IP, ni códigos de sala.
   Las visitas a la web van aparte, en visitas.jsonl: página, ciudad aproximada (la dice Cloudflare), origen y si es móvil.
   Solo se guarda si hay carpeta (DATOS), y un fallo del disco no puede molestar a las partidas.
   El panel va en otro puerto (PUERTO_PANEL), que no se publica en internet: ver pi/LEEME.md. */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const TOPE = 20e6; // bytes: de sobra para años; que nadie pueda llenar la tarjeta
const TOPE_VISITAS = 8e6, DIAS_PANEL = 181; // unas 70.000 visitas; al llenarse se tira la mitad más vieja. El panel compara 90 días con los 90 de antes
const ROBOT = /bot|crawl|spider|slurp|preview|scan|monitor|uptime|headless|lighthouse|facebookexternalhit|whatsapp|telegram|curl|wget|python|java\/|okhttp|go-http|node|axios|libwww/i;
const ORIGEN = [[/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)(facebook\.com|fb\.me)$/, 'Facebook'], [/(^|\.)(twitter\.com|x\.com|t\.co)$/, 'X'], [/(^|\.)reddit\.com$/, 'Reddit'], [/(^|\.)github\.(com|io)$/, 'GitHub'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/(^|\.)whatsapp\.com$/, 'WhatsApp']];
/* de las cabeceras a lo que se guarda, o null si no es una persona abriendo una página. Aquí no entra la IP */
function visita(h, ruta, propio) {
  const ua = h['user-agent'] || '';
  if (!ua.startsWith('Mozilla/') || ROBOT.test(ua) || /prefetch|prerender/i.test(`${h['sec-purpose']} ${h.purpose}`) || (h['sec-fetch-dest'] || 'document') !== 'document') return null;
  const x = { r: ruta }, texto = n => { const v = h[n] || '', u = Buffer.from(v, 'latin1').toString('utf8'); return (u.includes('\ufffd') ? v : u).replace(/[\x00-\x1f]/g, '').trim().slice(0, 60); };
  const pais = texto('cf-ipcountry'), ciudad = texto('cf-ipcity'), num = (n, max) => { const v = parseFloat(h[n]); return Math.abs(v) <= max ? Math.round(v * 10) / 10 : null; }, la = num('cf-iplatitude', 90), lo = num('cf-iplongitude', 180);
  if (/^[A-Z]{2}$/.test(pais) && pais !== 'XX') x.p = pais; if (ciudad && x.p && la != null && lo != null) Object.assign(x, { c: ciudad, la, lo });
  if (h['sec-ch-ua-mobile'] === '?1' || /Mobi|Android/i.test(ua)) x.m = 1;
  let host = ''; try { host = new URL(h.referer).hostname.toLowerCase(); } catch {}
  if (host && host !== propio && host !== (h.host || '').split(':')[0]) x.de = ORIGEN.find(([re]) => re.test(host))?.[1] || (/^[a-z0-9.-]{1,60}$/.test(host) ? host.replace(/^www\./, '') : 'Otros');
  return x;
}

module.exports = (carpeta, aviso = console.error) => {
  const archivo = carpeta && path.join(carpeta, 'partidas.jsonl');
  let fallo = null, tam = 0, cola = Promise.resolve(), n = 0;
  const vez = Date.now().toString(36); // cada arranque numera lo suyo
  const falla = e => { if (!fallo) aviso('Estadísticas sin guardar: ' + e.message); fallo = e.message; };
  if (archivo) try { tam = fs.existsSync(archivo) ? fs.statSync(archivo).size : 0; } catch (e) { falla(e); }
  function apunta(t, d = {}) {
    if (!archivo) return;
    const l = JSON.stringify({ t, f: Date.now(), ...d }) + '\n'; if (tam + l.length > TOPE) return falla(Error('el archivo ha llegado a su tope'));
    tam += l.length; cola = cola.then(() => fs.promises.appendFile(archivo, l)).then(() => { fallo = null; }, falla);
  }
  apunta('arranca');
  /* ---------- visitas ---------- */
  const archivoV = carpeta && path.join(carpeta, 'visitas.jsonl'); let tamV = 0; if (archivoV) try { tamV = fs.existsSync(archivoV) ? fs.statSync(archivoV).size : 0; } catch (e) { falla(e); }
  /* para no contar dos veces a la misma persona en un día: un resumen irreversible con una clave que solo está en memoria y cambia cada día. No se guarda */
  let dia = '', sal = null; const vistos = new Map(), madrid = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short' });
  async function poda() { const l = (await fs.promises.readFile(archivoV, 'utf8')).trim().split('\n'), s = l.slice(l.length >> 1).join('\n') + '\n'; await fs.promises.writeFile(archivoV + '.nuevo', s); await fs.promises.rename(archivoV + '.nuevo', archivoV); tamV = Buffer.byteLength(s); }
  function apuntaVisita(cabeceras, ruta, ip, propio) {
    if (!archivoV) return; const x = visita(cabeceras, ruta, propio); if (!x) return;
    const f = Date.now(), hoy = madrid.format(f); if (hoy !== dia) { dia = hoy; sal = crypto.randomBytes(32); vistos.clear(); }
    const q = crypto.createHmac('sha256', sal).update(ip + ' ' + cabeceras['user-agent']).digest('base64').slice(0, 16);
    if (!vistos.has(q)) x.u = 1; if (x.u && vistos.size >= 50000) return; vistos.set(q, f);
    const l = JSON.stringify({ f, ...x }) + '\n';
    cola = cola.then(async () => { if (tamV > TOPE_VISITAS) await poda(); await fs.promises.appendFile(archivoV, l); tamV += Buffer.byteLength(l); }).then(() => { fallo = null; }, falla);
  }
  async function visitas() {
    let txt = ''; try { txt = await fs.promises.readFile(archivoV, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') falla(e); }
    const xs = [], ini = Date.now() - DIAS_PANEL * 864e5; let desdeV = null;
    for (const l of txt.split('\n')) { let x; try { x = JSON.parse(l); } catch { continue; } desdeV ??= x.f; if (x.f >= ini) xs.push(x); }
    let conectados = 0; for (const f of vistos.values()) if (Date.now() - f < 3e5) conectados++;
    return { visitas: xs, desdeV, conectados };
  }
  /* de los sucesos sueltos a una lista de salas y otra de partidas, que es lo que pinta el panel */
  async function resumen() {
    await cola; let txt = ''; try { txt = await fs.promises.readFile(archivo, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') falla(e); }
    const salas = new Map(), partidas = new Map(), tuto = []; let desde = null;
    for (const l of txt.split('\n')) {
      let x; try { x = JSON.parse(l); } catch { continue; } desde ??= x.f;
      if (x.t === 'arranca') { for (const p of partidas.values()) if (!p.fin && !p.deja) p.deja = 'reinicio'; }
      else if (x.t === 'sala') salas.set(x.s, { f: x.f, prueba: x.prueba });
      else if (x.t === 'entra') { const s = salas.get(x.s); if (s) s.entra = true; }
      else if (x.t === 'empieza') { const s = salas.get(x.s); if (s) s.empieza = true; partidas.set(x.p, { s: x.s, f: x.f, g: x.g, n: x.n, mapa: x.mapa, estilo: x.estilo, of: x.of, prueba: x.prueba }); }
      else if (x.t === 'fin' || x.t === 'deja') { const p = partidas.get(x.p); if (!p) continue; p.noches = x.noches; p.min = Math.round((x.f - p.f) / 60000);
        if (x.t === 'fin') { Object.assign(p, { fin: x.fin, esc: x.esc, ganan: x.ganan }); const s = salas.get(p.s); if (s) s.termina = true; } else p.deja = x.fase; }
      else if (x.t === 'tuto') tuto.push({ f: x.f }); else if (x.t === 'tutofin') tuto.push({ f: x.f, ok: true });
    }
    for (const p of partidas.values()) delete p.s;
    const v = archivoV ? await visitas() : { visitas: [], desdeV: null, conectados: 0 };
    return { ahora: Date.now(), desde, fallo, ...v, salas: [...salas.values()], partidas: [...partidas.values()], tuto };
  }
  /* para una sala nueva: lo que hay que llamar cuando le pasa algo */
  function deSala(prueba) {
    const s = `${vez}-${++n}`, marca = prueba ? { prueba: true } : {}; let p = null, dentro = false;
    apunta('sala', { s, ...marca });
    return (t, d) => {
      if (t === 'entra') { if (!dentro) apunta('entra', { s }); dentro = true; }
      else if (t === 'empieza') { p = `${vez}-${++n}`; apunta('empieza', { s, p, ...d, ...marca }); }
      else if (p) { apunta(t, { p, ...d }); p = null; }
    };
  }
  function panel(puerto, host, alAbrir) {
    const html = path.join(__dirname, 'estadisticas.html');
    const srv = http.createServer(async (req, res) => {
      /* si algún día el túnel apuntara aquí por error, desde internet no se ve nada */
      if (Object.keys(req.headers).some(k => k.startsWith('cf-')) || req.method !== 'GET') { res.writeHead(404); return res.end(); }
      const cab = t => ({ 'content-type': t + '; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      try {
        if (req.url === '/') { const h = await fs.promises.readFile(html); res.writeHead(200, cab('text/html')); return res.end(h); }
        if (req.url === '/fuente.js' || req.url === '/costa.js') { const h = await fs.promises.readFile(path.join(__dirname, req.url)); res.writeHead(200, cab('text/javascript')); return res.end(h); }
        if (req.url === '/datos') { const d = JSON.stringify(await resumen()); res.writeHead(200, cab('application/json')); return res.end(d); }
        res.writeHead(404); res.end();
      } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(500); res.end(); }
    });
    srv.on('error', e => aviso('Panel de estadísticas cerrado: ' + e.message)); // el juego sigue
    srv.listen(puerto, host, () => alAbrir?.(srv.address().port));
  }
  return { apunta, apuntaVisita, deSala, resumen, panel };
};
