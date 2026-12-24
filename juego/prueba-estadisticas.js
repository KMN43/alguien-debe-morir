/* Estadísticas: que cuenten bien, que no guarden nada de nadie y que el panel no salga por el puerto del juego.
   node prueba-estadisticas.js */
const { fork } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), A = require('./motor.js'), crearSala = require('./sala.js'), crea = require('./estadisticas.js');
const fallos = [], mal = m => fallos.push(m), duerme = ms => new Promise(r => setTimeout(r, ms)), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adm-')), archivo = path.join(dir, 'partidas.jsonl');
/* una partida entera con una persona que contesta lo que diría la IA por defecto */
async function partida(sala, tope) {
  const { t } = sala.api('unirse', { of: 1 }); let fin; const acaba = new Promise(r => { fin = r; }); let veces = 0;
  const c = { write(s) { const l = s.split('\n').find(x => x.startsWith('data: ')); if (!l) return; const m = JSON.parse(l.slice(6)); if (m.k === 'sala' && m.estado === 'fin') fin(); if (m.seq == null || m.hecho) return;
    if (++veces > tope) return fin(); const v = m.k !== 'pide' ? null : m.t === 'voto' ? { l: 0, quien: m.a[0] === 1 ? [0] : [0, 1] } : m.t === 'expulsar' ? -1 : m.t === 'elegir' ? 0 : null; setImmediate(() => sala.api('resp', { t, seq: m.seq, v })); } };
  sala.conecta(c, t, -1); sala.api('empezar', { t }); await acaba; return t;
}
(async () => {
  try {
    const E = crea(dir), nueva = pr => crearSala(A, () => 'ficha-secreta', () => 7, E.deSala(pr));
    nueva(false); // nadie entra
    const una = nueva(false), t = await partida(una, 1e6); una.api('otra', { t }); una.api('empezar', { t }); una.caduca(); // acaba una y deja otra a medias
    await partida(nueva(true), 5); // de prueba, sigue en marcha
    E.apunta('tuto'); E.apunta('tutofin');
    let r = await E.resumen(); const [p, q, x] = r.partidas;
    if (r.salas.length !== 3 || r.salas.filter(s => s.entra).length !== 2 || r.salas.filter(s => s.termina).length !== 1) mal('salas mal contadas: ' + JSON.stringify(r.salas));
    if (r.partidas.length !== 3 || !['huida', 'robo', 'cae', 'muertos'].includes(p.fin) || !(p.noches > 0) || p.g !== 1 || p.n !== 4 || p.of.join() !== '1' || p.esc > 1 || p.ganan > 1) mal('partida terminada mal contada: ' + JSON.stringify(p));
    if (q.fin || !q.deja) mal('la abandonada no consta'); if (!x.prueba || x.fin || x.deja) mal('la de prueba no va aparte'); if (r.tuto.length !== 2) mal('tutorial mal contado');
    r = await crea(dir).resumen(); if (r.partidas[2].deja !== 'reinicio') mal('un reinicio no corta la partida en marcha');
    const s = fs.readFileSync(archivo, 'utf8'); if (/ficha|secreta/.test(s)) mal('se guarda algo de la persona');
    for (const l of s.trim().split('\n')) for (const k of Object.keys(JSON.parse(l))) if (!['t', 'f', 's', 'p', 'g', 'n', 'mapa', 'estilo', 'of', 'fin', 'noches', 'esc', 'ganan', 'fase', 'prueba'].includes(k)) mal('campo sin prever: ' + k);
    const roto = []; const R = crea(path.join(dir, 'no-existe'), m => roto.push(m)); R.apunta('tuto'); if (!(await R.resumen()).fallo || roto.length !== 1) mal('un disco que falla no se avisa una sola vez');

    /* con el servidor de verdad */
    const h = fork(__dirname + '/servidor.js', ['--local'], { env: { ...process.env, URL_PUBLICA: '', PUERTO: '0', PUERTO_PANEL: '0', DATOS: dir, TRAS_CLOUDFLARE: '1' }, silent: true }), d = {};
    await new Promise((ok, no) => { h.on('message', m => { Object.assign(d, m); if (d.puerto && d.panel) ok(); }); h.on('exit', () => no(Error('el servidor no arranca'))); });
    const J = `http://127.0.0.1:${d.puerto}/`, P = `http://127.0.0.1:${d.panel}/`, IP = '203.0.113.77', api = (ruta, b = {}) => fetch(J + 'api/' + ruta, { method: 'POST', headers: { 'cf-connecting-ip': IP }, body: JSON.stringify(b) }).then(r => r.json());
    const cod = (await api('crear')).s; await api('unirse', { s: cod, of: 0 }); await api('tutorial'); for (let i = 0; i < 40; i++) await api('tutorial', { acaba: true });
    const datos = await (await fetch(P + 'datos')).json(), txt = fs.readFileSync(archivo, 'utf8');
    if (datos.salas.length !== 4 || !datos.salas[3].entra) mal('el servidor no apunta la sala'); if (datos.tuto.length !== 22) mal('el tutorial se puede inflar: ' + datos.tuto.length);
    if (txt.includes(IP) || txt.includes(cod)) mal('se guarda la IP o el código');
    if (!(await (await fetch(P)).text()).includes('Estadísticas')) mal('el panel no abre');
    if ((await fetch(P + 'datos', { headers: { 'cf-ray': 'x' } })).status !== 404) mal('el panel contesta a través del túnel');
    for (const f of ['datos', 'estadisticas.html', 'estadisticas.js', 'partidas.jsonl']) if ((await fetch(J + f)).status !== 404) mal('sale por el puerto del juego: ' + f);
    h.removeAllListeners('exit'); h.kill();
  } catch (e) { mal(e.stack); }
  await duerme(200); fs.rmSync(dir, { recursive: true, force: true });
  console.log(fallos.length ? 'FALLOS:\n' + fallos.join('\n') : 'Estadísticas: todo bien'); process.exit(fallos.length ? 1 : 0);
})();
