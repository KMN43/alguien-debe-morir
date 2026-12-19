/* node prueba-muertos.js [partidas]: partidas en red (sala.js) con dos personas que juega la IA.
   Quien muere deja el móvil y no vuelve a pulsar nada: la partida tiene que acabar igual. */
const A = require('./motor.js'), crearSala = require('./sala.js');
const N = +process.argv[2] || 40;
let ficha = 0;

function partida(s) {
  return new Promise(fin => {
    const sala = crearSala(A, () => 'f' + (++ficha));
    const t = [0, 1].map(of => sala.api('unirse', { of }).t);
    let muerto = null, acabada = false, ultimo = Date.now();
    const reloj = setInterval(() => { if (Date.now() - ultimo > 3000) { clearInterval(reloj); fin({ s, ok: false, muerto }); } }, 500);
    t.forEach((tk, yo) => sala.conecta({ write(txt) {
      const m = JSON.parse(txt.split('data: ')[1]); ultimo = Date.now();
      if (m.k === 'sala' && m.estado === 'fin' && !acabada) { acabada = true; clearInterval(reloj); fin({ s, ok: true, muerto }); }
      if (m.hecho || (m.k !== 'ev' && m.k !== 'pide')) return;
      if (m.k === 'ev' && m.t === 'muerte' && (m.d.p?.$j ?? m.d.p?.i) === yo) muerto = yo;
      if (muerto === yo) return; // el muerto ya no toca nada
      /* una respuesta vacía: la sala la completa con la IA o con lo que no cambia nada */
      setImmediate(() => sala.api('resp', { t: tk, seq: m.seq, v: null }));
    } }, tk, -1));
    sala.api('sala', { t: t[0], n: 3 + s % 4 });
    sala.api('empezar', { t: t[0] });
  });
}

(async () => {
  let malas = [], conMuerto = 0;
  for (let s = 1; s <= N; s++) { const r = await partida(s); if (r.muerto != null) conMuerto++; if (!r.ok) malas.push(r); }
  console.log(malas.length ? `FALLOS: ${malas.length} partidas atascadas (${malas.slice(0, 5).map(r => 'partida ' + r.s + (r.muerto != null ? ', muerto ' + r.muerto : '')).join('; ')})` : `Muertos: ${N} partidas, ${conMuerto} con una persona muerta, ninguna atascada`);
  process.exit(malas.length ? 1 : 0);
})();
