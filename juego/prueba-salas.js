/* node prueba-salas.js [salas] [http://servidor]: muchas salas a la vez, por HTTP y con el servidor de verdad.
   1. El motor: sus tablas no cambian al jugar (sin estado global) y la misma semilla da la misma partida, sola o mezclada con otras.
   2. Las salas: todas en marcha a la vez, y a cada móvil solo le llega lo de la suya. Mide la memoria.
   3. El máximo, la caducidad y que una petición rota no tumbe el servidor (solo en local).
   Con una dirección, hace el punto 2 contra ese servidor (por ejemplo, el contenedor de Docker). */
const A = require('./motor.js'), http = require('http'), crypto = require('crypto'), { fork } = require('child_process');
const N = +process.argv[2] || 30, FUERA = process.argv[3], fallos = [];
const mal = m => { if (fallos.length < 20) fallos.push(m); };
const duerme = ms => new Promise(r => setTimeout(r, ms));
const hasta = async (f, que, ms = 40000) => { const t = Date.now(); while (!await f()) { if (Date.now() - t > ms) throw Error('no llega: ' + que); await duerme(20); } };

/* ---------- 1. motor ---------- */
function congela(x) { if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(congela); } }
/* la huella de una partida: todo lo que pasa en ella, en orden. humanos: los contesta la IA, cada uno con su demora */
async function huella(semilla, humanos = [], demora = () => 0) {
  const G = A.nueva({ n: 3 + semilla % 4, humanos, semilla }), h = crypto.createHash('sha1');
  const respira = async k => { do await new Promise(r => setImmediate(r)); while (k-- > 0); };
  await A.jugar(G, {
    async ev(t, d) { h.update(t + JSON.stringify([A.ser(G, d), A.vista(G, 0, true)])); await respira(0); },
    async pide(p, t, ...a) { await respira(demora(p.i)); return A.IA[t](G, p, ...a); },
  });
  return h.digest('hex');
}
async function motor() {
  congela(A);
  const S = Array.from({ length: 200 }, (_, i) => i + 1), solas = [];
  for (const s of S) solas.push(await huella(s, [null, null]));
  const juntas = await Promise.all(S.map(s => huella(s, [null, null])));
  if (S.some((_, i) => solas[i] !== juntas[i])) mal('motor: una partida cambia al jugarse a la vez que otras');
  if (new Set(solas).size !== S.length) mal('motor: dos semillas dan la misma partida');
  const lentas = await Promise.all(S.map(s => huella(s, [null, null], i => i ? 0 : 3)));
  const otras = S.filter((_, i) => solas[i] !== lentas[i]).length;
  console.log(`Motor: sin estado global; ${S.length} semillas repiten su partida, solas y a la vez. Si contestan en otro orden, cambian ${otras}`);
}

/* ---------- 2. salas ---------- */
const agente = new http.Agent({ keepAlive: true, maxSockets: 100 });
const pide = (base, ruta, b, metodo = 'POST', ip = '10.0.0.1') => new Promise((ok, no) => {
  const q = http.request(base + ruta, { method: metodo, agent: agente, headers: { 'cf-connecting-ip': ip } }, r => { let s = ''; r.setEncoding('utf8').on('data', c => s += c).on('end', () => { let j = null; try { j = JSON.parse(s); } catch {} ok({ estado: r.statusCode, j }); }); });
  q.on('error', no); q.end(metodo === 'POST' ? JSON.stringify(b ?? {}) : undefined);
});
const salud = async base => (await pide(base, 'salud', null, 'GET')).j;
const levanta = env => new Promise((ok, no) => {
  const p = fork(__dirname + '/servidor.js', ['--local'], { env: { ...process.env, URL_PUBLICA: '', PUERTO: '0', TRAS_CLOUDFLARE: '1', ...env }, execArgv: ['--max-old-space-size=128'], silent: true });
  p.stderr.on('data', d => mal('servidor: ' + String(d).trim().slice(0, 300))); p.on('exit', c => { if (c) mal('el servidor se ha caído'); });
  p.on('message', m => ok({ p, base: `http://127.0.0.1:${m.puerto}/` })); p.on('error', no);
});
/* un móvil: escucha su canal, comprueba cada mensaje y contesta */
function movil(base, S, yo, t, vuelve = false) {
  const m = { t, seq: -1, estado: null, frenada: [] };
  const contesta = x => {
    /* casi todo se deja a la sala (null); de vez en cuando se acusa a alguien, para que haya más avisos */
    const v = x.t === 'dia' && Math.random() < .3 ? { a: 'acusar', j: (yo + 1) % S.n } : null;
    pide(base, 'api/resp', { t, s: S.cod, seq: x.seq, v }).catch(e => mal(e.message));
  };
  const mira = x => {
    const donde = `sala ${S.cod}, persona ${yo}`;
    if (x.k === 'sala') {
      m.estado = x.estado; if (x.estado === 'espera') return;
      if (x.yo !== yo || x.n !== S.n || x.mapa !== S.mapa || x.estilo !== S.estilo || x.gente.map(g => g.of).join() !== S.of.join()) mal(`${donde}: le llega el resumen de otra sala`);
      return;
    }
    if (x.k === 'vivo' || x.k === 'cierra') return;
    if (x.seq !== m.seq + 1) mal(`${donde}: mensaje ${x.seq} después del ${m.seq}`); m.seq = x.seq;
    if (x.yo !== yo || x.v.n !== S.n || S.of.some((of, i) => x.v.jug[i].of !== of || !x.v.jug[i].humano) || x.v.jug.filter(q => q.humano).length !== S.of.length) mal(`${donde}: le llega la partida de otra sala`);
    if (x.k === 'ev' && x.t === 'fin') m.fin = JSON.stringify(x.v);
    if (x.hecho || x.mira || x.k === 'espera' || (x.k === 'ev' && x.lado)) return;
    if (vuelve) m.sin = true; else if (S.suelta) contesta(x); else m.frenada.push(x);
  };
  m.sigue = () => m.frenada.splice(0).forEach(contesta);
  return new Promise((ok, no) => {
    m.q = http.get(`${base}api/eventos?s=${S.cod}&t=${t}`, { agent: false }, r => {
      if (r.statusCode !== 200) return no(Error('canal ' + r.statusCode));
      let s = ''; r.setEncoding('utf8').on('data', c => { s += c; let k; while ((k = s.indexOf('\n\n')) >= 0) { const d = s.slice(0, k).split('\n').find(l => l.startsWith('data: ')); s = s.slice(k + 2); if (d) mira(JSON.parse(d.slice(6))); } });
      r.on('error', () => {}); ok(m);
    }); m.q.on('error', e => { if (!m.q.destroyed) no(e); });
  });
}
async function salas(base) {
  const antes = (await salud(base)).memoriaMB, todas = [];
  await Promise.all(Array.from({ length: N }, async (_, i) => {
    const { s: cod, error } = (await pide(base, 'api/crear', { prueba: true }, 'POST', '10.1.0.' + i)).j; if (!cod) throw Error(error);
    /* cada sala, distinta de sus vecinas: personas, oficios, jugadores, mapa y estilo */
    const g = 1 + i % 4, S = { cod, n: Math.max(3, g) + i % 3, of: Array.from({ length: g }, (_, k) => (i + k) % 6), mapa: ['barrio', 'el-gancho', 'actur', 'inventada'][(i >> 1) % 4], estilo: ['Original', 'Ceniza', 'Óxido', 'Enfermizo'][(i >> 2) % 4], m: [] };
    for (const [k, of] of S.of.entries()) S.m.push(await movil(base, S, k, (await pide(base, 'api/unirse', { s: cod, of })).j.t));
    await pide(base, 'api/sala', { s: cod, t: S.m[0].t, n: S.n, mapa: S.mapa, estilo: S.estilo }); todas.push(S);
  }));
  if (new Set(todas.map(S => S.cod)).size !== N) mal('códigos repetidos');
  /* la ficha de una sala no vale en otra */
  for (const [i, S] of todas.entries()) {
    const otra = todas[(i + 1) % N], t = S.m[0].t; if (otra === S) break;
    if ((await pide(base, 'api/hola', { s: otra.cod, t })).j.ok) mal(`la ficha de ${S.cod} vale en ${otra.cod}`);
    if ((await pide(base, `api/eventos?s=${otra.cod}&t=${t}`, null, 'GET')).estado !== 404) mal(`el canal de ${otra.cod} se abre con la ficha de ${S.cod}`);
  }
  const estan = e => todas.every(S => S.m.every(m => m.estado === e));
  await Promise.all(todas.map(S => pide(base, 'api/empezar', { s: S.cod, t: S.m[0].t })));
  /* nadie contesta hasta que todas han empezado: así están de verdad a la vez */
  await hasta(() => estan('juego'), 'que empiecen todas');
  const t0 = Date.now(); let pico = 0; for (const S of todas) { S.suelta = true; S.m.forEach(m => m.sigue()); }
  await hasta(async () => { pico = Math.max(pico, (await salud(base)).memoriaMB); return estan('fin') || fallos.length; }, 'que acaben todas');
  const seg = (Date.now() - t0) / 1000, final = (await salud(base)).memoriaMB;
  /* al acabar se enseña todo: tiene que ser igual en los móviles de una sala y distinto entre salas */
  for (const S of todas) if (new Set(S.m.map(m => m.fin)).size !== 1 || !S.m[0].fin) mal(`sala ${S.cod}: sus móviles no acaban igual`);
  if (new Set(todas.map(S => S.m[0].fin)).size !== N) mal('dos salas acaban con la misma partida');
  /* quien vuelve a entrar desde cero recibe su partida entera, ya contestada */
  await Promise.all(todas.map(async S => { const k = S.m.length - 1, v = await movil(base, S, k, S.m[k].t, true); await hasta(() => v.fin, 'que se repita la partida', 20000); if (v.seq !== S.m[k].seq || v.fin !== S.m[k].fin) mal(`sala ${S.cod}: la reconexión no repite la partida`); if (v.sin) mal(`sala ${S.cod}: al volver se pregunta otra vez`); v.q.destroy(); }));
  const gente = todas.reduce((a, S) => a + S.m.length, 0), men = todas.reduce((a, S) => a + S.m.reduce((b, m) => b + m.seq + 1, 0), 0);
  console.log(`Salas: ${N} a la vez, ${gente} móviles, ${men} mensajes en ${seg.toFixed(1)} s, ${fallos.length ? 'CON FALLOS' : 'nada se mezcla'}`);
  console.log(`Memoria del servidor: ${antes} MB sin salas, ${pico} MB de pico, ${final} MB al acabar (${((pico - antes) / N).toFixed(2)} MB por sala)`);
  return todas;
}

/* ---------- 3. límites ---------- */
async function limites() {
  const { p, base } = await levanta({ MAX_SALAS: '3', CADUCA_MIN: '0.02', URL_PUBLICA: 'https://juego.ejemplo' }); // 1,2 s
  const crea = async () => (await pide(base, 'api/crear')).j, existe = async s => !(await pide(base, 'api/estado', { s })).j.caducada;
  const [a, b, c] = [await crea(), await crea(), await crea()], S = { cod: a.s, n: 4, of: [0] };
  if (!c.s || !(await crea()).error) mal('el máximo de salas no se respeta');
  /* la web: portada con su aviso, imágenes con su tipo, un mapa por modo y el tutorial sin los mapas enteros */
  const w = async r => { const x = await fetch(base + r); return { e: x.status, t: x.headers.get('content-type'), c: await x.text() }; };
  const po = await w(''), no = await w('ZZZZ'), tu = await w('tutorial'), im = await w('web/jorge.png'), ma = await w('mapa/actur-ceniza.json');
  if (po.e !== 200 || !po.c.includes('id="mapas"') || po.c.includes('role="alert"')) mal('la portada no sale bien');
  if (no.e !== 404 || !no.c.includes('role="alert"')) mal('una sala que no existe no avisa en la portada');
  if (!tu.c.includes('tutorial.js') || /src="[^"]*mapas\.js/.test(tu.c)) mal('el tutorial no se sirve bien');
  /* todo archivo propio va con su versión: Cloudflare hace guardar los demás 4 horas */
  const ju = await w(a.s); for (const [n, x] of Object.entries({ portada: po, tutorial: tu, juego: ju, crear: await w('qr'), proyectos: await w('proyectos'), explosiones: await w('proyectos/explosiones'), 'war assets': await w('proyectos/war-assets') })) { const sin = x.c.match(/(src|href)="[^"]+\.(js|css|png|webp|svg)"/g); if (sin || !/\?v=\w+/.test(x.c)) mal(`${n}: archivos sin versión ${sin}`); }
  if (im.t !== 'image/png') mal('las imágenes no llevan su tipo');
  if (ma.e !== 200 || Object.keys(JSON.parse(ma.c).estilos).join() !== 'Ceniza' || !JSON.parse(ma.c).diaNieve) mal('el mapa suelto no trae su modo');
  /* otros proyectos y la demo de explosiones, con sus dos módulos también con versión */
  const pr = await w('proyectos'), ex = await w('proyectos/explosiones'), mods = Object.values(JSON.parse(/<script type="importmap">(.*?)<\/script>/.exec(ex.c)?.[1] || '{}').imports || {});
  if (pr.e !== 200 || !pr.c.includes('href="/proyectos/explosiones"') || !po.c.includes('href="/proyectos"')) mal('no se llega a la demo de explosiones');
  if (mods.length !== 3 || !mods.every(f => /\?v=\w+/.test(f))) mal('la demo no lleva sus módulos'); for (const f of mods) { const x = await w(f.slice(1)); if (x.e !== 200 || !/javascript/.test(x.t)) mal('no se sirve ' + f); }
  const demo = JSON.parse(/ARCHIVOS = (\{.*?\})</.exec(ex.c)?.[1] || '{}');   // sus mapas no están en git: si están, los cinco
  const suyos = Object.keys(demo), mapas = suyos.filter(f => f.startsWith('mapa-')); if (suyos.length - mapas.length !== 8) mal('a la demo le faltan iconos');
  if (mapas.length && (mapas.length !== 5 || !['original', 'ceniza', 'oxido', 'enfermizo'].every(e => demo[`mapa-demo-${e}.json`]))) mal('a la demo le faltan mapas');
  for (const f of Object.values(demo).filter(f => /\.(bin|png)/.test(f))) if ((await w(f.slice(1))).e !== 200) mal('no se sirve ' + f);
  /* War Assets: todo lo que importa cada módulo está en el mapa y se sirve */
  const wa = await w('proyectos/war-assets'), im2 = JSON.parse(/<script type="importmap">(.*?)<\/script>/.exec(wa.c)?.[1] || '{}').imports || {};
  if (wa.e !== 200 || !pr.c.includes('href="/proyectos/war-assets"') || !im2['/web/war-assets-motor.js']) mal('no se llega a War Assets');
  const es = await w('proyectos/war-assets/escena'), im3 = JSON.parse(/<script type="importmap">(.*?)<\/script>/.exec(es.c)?.[1] || '{}').imports || {};
  if (es.e !== 200 || !wa.c.includes('href="/proyectos/war-assets/escena"') || !im3['/web/escena-mundo.js'] || !im3['/web/three.module.min.js'] || !/src="\/web\/escena-pantalla\.js\?v=/.test(es.c) || es.c.includes('../')) mal('no se llega a la escena');
  for (const f of Object.values(im2)) { const x = await w(f.slice(1)); if (x.e !== 200 || !/\?v=\w+/.test(f)) mal('no se sirve ' + f); for (const [, q] of x.c.matchAll(/from '\.\/([\w-]+\.js)'/g)) if (!im2['/web/' + q]) mal(`${f} pide ${q}, que no va con versión`); }
  /* y lo que carga su trabajador lleva la versión del conjunto, hasta el último */
  const ob = /OBRERO = "\/([^"]+)"/.exec(wa.c)?.[1] || 'nada', vistos = new Set([ob]); for (const f of vistos) { const x = await w(f); if (x.e !== 200 || !/\?g=\w+$/.test(f)) mal('el trabajador no carga ' + f); for (const [, q] of x.c.matchAll(/from '\.\/([^']+)'/g)) vistos.add('web/' + q); } if (vistos.size < 6) mal('al trabajador le faltan módulos');
  if ((await w('mapa/nada.json')).e !== 404 || (await w('web/..%2fservidor.js')).e === 200) mal('se sirve lo que no se debe');
  const m = await movil(base, S, 0, (await pide(base, 'api/unirse', { s: a.s.toLowerCase(), of: 0 })).j.t);
  const qr = await (await fetch(base + 'qr?s=' + a.s)).text(); if (!qr.includes('https://juego.ejemplo/' + a.s) || !qr.includes('<svg')) mal('el QR no lleva la dirección pública');
  await duerme(1800);
  if (await existe(b.s) || await existe(c.s)) mal('una sala vacía no caduca');
  if (!await existe(a.s)) mal('caduca una sala con gente');
  if (!(await crea()).s) mal('al caducar no queda sitio');
  m.q.destroy(); await duerme(600);
  /* quien vuelve a tiempo la mantiene viva */
  const m2 = await movil(base, S, 0, m.t); await duerme(1500); if (!await existe(a.s)) mal('caduca aunque hayan vuelto');
  m2.q.destroy(); await duerme(1800); if (await existe(a.s)) mal('no caduca al irse todos');
  /* peticiones rotas */
  const crudo = x => new Promise(r => { const s = require('net').connect(new URL(base).port, '127.0.0.1', () => s.write(x)); s.on('error', r); s.on('close', r); s.setTimeout(500, () => s.destroy()); });
  await crudo('GET // HTTP/1.1\r\nHost: x\r\n\r\n'); await crudo('GET /%zz HTTP/1.1\r\nHost: x\r\n\r\n');
  for (const r of ['__proto__', 'constructor', 'hola', 'resp']) await pide(base, 'api/' + r, null);
  await pide(base, 'api/estado', { s: { a: 1 } }); if (!(await salud(base)).ok) mal('no responde');
  /* el límite es de cada uno: quien se pasa se frena, y los demás no lo notan */
  const { p: p2, base: b2 } = await levanta({ MAX_CREAR: '3', MAX_FALLOS: '5' }), malo = '10.9.9.9', d = (r, b, ip) => pide(b2, 'api/' + r, b, 'POST', ip).then(x => x.j);
  /* manda quien creó la sala aunque entre después; sin su llave, quien entró primero */
  { const c = await d('crear'), abre = async t => { const ac = new AbortController(), r = await fetch(b2 + `api/eventos?s=${c.s}&t=${t}`, { signal: ac.signal }), l = r.body.getReader(), tx = new TextDecoder(); const y = { sala: null, txt: '', cierra: () => ac.abort() };
      (async () => { let b = ''; try { for (;;) { const { value, done } = await l.read(); if (done) break; b += tx.decode(value, { stream: true }); let i; while ((i = b.indexOf('\n\n')) >= 0) { const q = b.slice(0, i); b = b.slice(i + 2); y.txt += q; const m = q.split('\n').find(z => z.startsWith('data: ')); if (m) { const j = JSON.parse(m.slice(6)); if (j.k === 'sala') y.sala = j; } } } } catch {} })(); await duerme(120); return y; };
    const t1 = (await d('unirse', { s: c.s, k: 'falsa' })).t, uno = await abre(t1); if (!uno.sala.anfitrion || uno.sala.dueno) mal('sin quien creó la sala, no manda quien entró primero');
    const t2 = (await d('unirse', { s: c.s, k: c.k })).t, dos = await abre(t2); if (!dos.sala.anfitrion || uno.sala.anfitrion || !uno.sala.dueno) mal('no manda quien creó la sala');
    await d('sala', { s: c.s, t: t1, n: 6 }); await d('sala', { s: c.s, t: t2, mapa: 'actur' }); await d('empezar', { s: c.s, t: t1 }); await duerme(120);
    if (dos.sala.n === 6 || dos.sala.mapa !== 'actur' || dos.sala.estado !== 'espera') mal('otro puede cambiar o empezar la partida'); if (uno.txt.includes(c.k)) mal('la llave llega a los demás');
    dos.cierra(); await duerme(150); if (!uno.sala.anfitrion) mal('si se va quien creó la sala, nadie manda'); uno.cierra(); await d('terminar', { s: c.s }); }
  const suya = (await d('crear', null, malo)).s, ficha = (await d('unirse', { s: suya }, malo)).t; await d('crear', null, malo); await d('crear', null, malo);
  if ((await d('crear', null, malo)).s) mal('crea salas sin límite');
  const otra = (await d('crear')).s; if (!otra) mal('el límite de uno frena a otro');
  for (let i = 0; i < 5; i++) await d('estado', { s: 'AAA' + i }, malo);
  if ((await d('estado', { s: otra }, malo)).gente || (await pide(b2, otra, null, 'GET', malo)).estado !== 429) mal('se pueden probar códigos sin límite');
  if (!(await d('hola', { s: suya, t: ficha }, malo)).ok) mal('se frena a quien ya está jugando');
  if (!(await d('estado', { s: otra })).gente) mal('los fallos de uno frenan a otro');
  p2.kill();
  p.kill(); console.log('Límites: máximo, intentos por persona, caducidad, dirección pública y peticiones rotas');
}

(async () => {
  try {
    if (FUERA) (await salas(FUERA.replace(/\/?$/, '/'))).forEach(S => S.m.forEach(m => m.q.destroy()));
    else {
      await motor();
      const { p, base } = await levanta({ MAX_SALAS: String(N) }); await salas(base); p.kill();
      await limites();
    }
  } catch (e) { mal(e.stack); }
  console.log(fallos.length ? 'FALLOS:\n' + fallos.join('\n') : 'Varias salas: todo bien');
  process.exit(fallos.length ? 1 : 0);
})();
