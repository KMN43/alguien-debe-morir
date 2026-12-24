/* node prueba-mapa.js: los incendios de cada partida. Misma semilla, mismo mapa; semillas distintas, dentro del margen;
   y en red, la misma semilla visual para todos (también al reconectar) sin que se cuele la del motor. */
const fs = require('fs'), A = require('./motor.js'), crearSala = require('./sala.js');
const lee = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), fallos = [], mal = (ok, m) => { if (!ok) fallos.push(m); };
const nuevo = () => { const w = {}; new Function('window', lee('mapa.js'))(w); return w.Mapa; }, w = {};
if (fs.existsSync(__dirname + '/mapas.js')) new Function('window', lee('mapas.js'))(w); else console.log('Sin mapas.js: solo se prueba la sala');
for (const m of w.MAPAS || []) {
  const a = nuevo(), b = nuevo(), L = m.luz, todos = new Set(), grandes = new Set(); let lo = 99, hi = 0;
  mal(L, m.id + ': sin capa de luz'); if (!L) continue;
  const ruinas = m.humo.filter(h => !h[3]).length;
  for (let s = 0; s < 500; s++) {
    const x = a.incendios(m, s), t = JSON.stringify(x), n = x.fuegos.length - 3, h = x.humo.filter(q => !q[3]).length; todos.add(t); grandes.add(x.gran); lo = Math.min(lo, n + 1); hi = Math.max(hi, n + 1);
    mal(t === JSON.stringify(b.incendios(m, s)), `${m.id} ${s}: no es determinista`);
    mal(n >= Math.round(L.fuegos.length * .6) && n <= Math.round(L.fuegos.length * 1.4), `${m.id} ${s}: ${n} fuegos`);
    mal(h >= Math.round(ruinas * .6) && h <= Math.round(ruinas * 1.4), `${m.id} ${s}: ${h} humos`);
    mal(new Set(x.fuegos.slice(3).map(f => f[3])).size === n, `${m.id} ${s}: un edificio arde dos veces`);
  }
  mal(todos.size > 490, m.id + ': demasiadas partidas iguales'); mal(grandes.size === L.gran.length, m.id + ': hay monumentos que nunca arden');
  const { luz, ...viejo } = m; mal(a.incendios(viejo, 5).fuegos === m.fuegos, m.id + ': un mapa antiguo no conserva sus fuegos');
  console.log(`${m.titulo}: de ${lo} a ${hi} incendios, ${L.gran.length} monumentos, ${todos.size} mapas distintos de 500`);
}
/* la sala */
const MOTOR = 123456789, salas = []; let f = 0;
const sala = crearSala(A, () => 'f' + ++f, () => MOTOR), canal = () => { const c = { l: [], write(t) { c.l.push(t); } }; return c; };
const deSala = c => c.l.flatMap(t => t.split('\n')).filter(t => t.startsWith('data: ')).map(t => JSON.parse(t.slice(6))).filter(m => m.k === 'sala').pop();
const t1 = sala.api('unirse', {}).t, t2 = sala.api('unirse', {}).t, c1 = canal(), c2 = canal(); sala.conecta(c1, t1, -1); sala.conecta(c2, t2, -1); sala.api('empezar', { t: t1 });
setTimeout(() => {
  const s = deSala(c1).fuegos; mal(Number.isInteger(s) && s === deSala(c2).fuegos, 'red: los móviles no reciben la misma semilla visual');
  sala.cierra(c2); const c3 = canal(); sala.conecta(c3, t2, -1); mal(deSala(c3).fuegos === s, 'red: al reconectar cambia el mapa');
  mal(![...c1.l, ...c3.l].some(t => t.includes(String(MOTOR))), 'red: se envía la semilla del motor');
  const antes = s; sala.api('terminar', { t: t1 }); sala.api('empezar', { t: t1 }); mal(deSala(c1).fuegos !== antes, 'red: otra partida, mismo mapa');
  console.log(fallos.length ? 'FALLOS:\n' + fallos.slice(0, 20).join('\n') : 'Mapa: todo bien'); process.exit(fallos.length ? 1 : 0);
}, 50);
