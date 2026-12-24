/* La partida de prueba (tutorial.js) da siempre lo mismo, tarde lo que tarde cada uno, y respeta las reglas:
   node prueba-tutorial.js [partidas] */
const A = require('./motor.js'), T = require('./tutorial.js'), N = +process.argv[2] || 200, fallos = [];
const mal = m => { if (!fallos.includes(m)) fallos.push(m); }, tarda = () => Math.random() < .5 ? null : new Promise(r => setTimeout(r, Math.random() * 3));
const cuenta = xs => xs.reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {});
async function una() {
  const G = T.nueva(), log = [];
  await T.juega(G, { ev: async (t, d) => { log.push(t + JSON.stringify(A.ser(G, d))); await tarda(); }, jugador: async (t, d) => { log.push('?' + t + JSON.stringify(d.x)); await tarda(); } });
  return { G, log };
}
(async () => {
  /* el reparto podría salir en una partida de verdad */
  const G0 = T.nueva(), posibles = cuenta('cuchillo cuchillo bate bate hacha pistola escopeta molotov adrenalina tablones tablones alambrada medicinas vendas linterna mochila chaleco whisky plano diario trasto'.split(' '));
  for (const p of G0.jug) { if (p.mano.length !== A.AJUSTES.manoInicial) mal('mano inicial de otro tamaño'); for (const c of p.mano) if (!posibles[c]) mal('no puede empezar con ' + c); }
  G0.mazos.forEach((m, i) => { const l = A.LUGARES[i], hay = cuenta(l.m.split(' ').concat(l.p)); if (m.length !== A.AJUSTES.cartas(3)) mal(l.n + ': mazo de otro tamaño');
    for (const [c, n] of Object.entries(cuenta(m))) if (c === 'correa' ? i !== G0.correaEn : n > (hay[c] || 0)) mal(`${l.n}: no puede haber ${n} de ${c}`); for (const x of l.p) if (!m.includes(x)) mal(`${l.n}: falta ${x}`); });
  if (G0.mazos.flat().filter(c => c === 'correa').length !== 1 || G0.mazos[G0.correaEn].indexOf('correa') < A.AJUSTES.cartas(3) / 2) mal('la correa no está en la mitad de abajo de un solo mazo');

  const base = await una(), { G, log } = base;
  for (let i = 0; i < N; i += 50) for (const x of await Promise.all(Array.from({ length: 50 }, una))) if (x.log.join() !== log.join()) mal('dos partidas distintas');
  const hay = (t, f = '') => log.some(x => x.startsWith(t) && x.includes(f));
  if (G.fin?.tipo !== 'huida' || G.fin.dentro.join() !== '0,1' || !G.jug[0].gana || G.jug[2].gana) mal('no acaba como debe');
  if (G.noche !== 4) mal('no dura cuatro días');
  for (const [t, f] of [['poner', 'combustible'], ['whisky', 'correa'], ['acusar'], ['herida', '"causa":"calle","nueva":true'], ['herida', '"traje":true'], ['medica', '"ok":true'], ['grupo'], ['base'], ['tratoFin', '"ok":true'], ['expulsion']]) if (!hay(t, f)) mal('falta en la partida: ' + t + ' ' + (f || ''));
  if (process.argv.includes('--ver')) console.log(log.join('\n'));
  console.log(fallos.length ? 'FALLOS\n- ' + fallos.join('\n- ') : `Tutorial: ${N} partidas iguales, ${log.length} pasos. Todo bien`); process.exit(fallos.length ? 1 : 0);
})();
