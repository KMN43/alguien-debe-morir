/* Estadísticas del servidor de salas: qué se juega, nunca quién. Cada línea del archivo es un suceso con números:
   sala, entra, empieza, fin, deja, tuto, tutofin y arranca. Ni nombres, ni IP, ni códigos de sala.
   Solo se guarda si hay carpeta (DATOS), y un fallo del disco no puede molestar a las partidas.
   El panel va en otro puerto (PUERTO_PANEL), que no se publica en internet: ver pi/LEEME.md. */
const http = require('http'), fs = require('fs'), path = require('path');
const TOPE = 20e6; // bytes: de sobra para años; que nadie pueda llenar la tarjeta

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
    return { ahora: Date.now(), desde, fallo, salas: [...salas.values()], partidas: [...partidas.values()], tuto };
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
        if (req.url === '/fuente.js') { const h = await fs.promises.readFile(path.join(__dirname, 'fuente.js')); res.writeHead(200, cab('text/javascript')); return res.end(h); }
        if (req.url === '/datos') { const d = JSON.stringify(await resumen()); res.writeHead(200, cab('application/json')); return res.end(d); }
        res.writeHead(404); res.end();
      } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(500); res.end(); }
    });
    srv.on('error', e => aviso('Panel de estadísticas cerrado: ' + e.message)); // el juego sigue
    srv.listen(puerto, host, () => alAbrir?.(srv.address().port));
  }
  return { apunta, deSala, resumen, panel };
};
