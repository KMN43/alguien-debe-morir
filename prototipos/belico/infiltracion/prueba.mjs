// node prueba.mjs [partidas] [reglas|estrategias|dilemas]: reglas, privacidad, consecuencias y equilibrio de Infiltración.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import os from 'node:os'; import { Worker } from 'node:worker_threads';
import { vista, REGLAS, MISIONES, FINALES, SUCESOS } from './reglas.js';
import { juega, SIMPLES, SENSATA } from './estrategias.mjs';
const N = +process.argv[2] || 1500, PARTE = process.argv[3], pc = x => (100 * x / N).toFixed(0).padStart(3) + ' %';
// 1. Las cifras heredadas siguen siendo las de ../sim.js
const sim = vm.runInNewContext(fs.readFileSync(new URL('../sim.js', import.meta.url), 'utf8').match(/const REGLAS = (\{[\s\S]*?\n\});/)[0].replace('const REGLAS =', 'globalThis.R =') + 'R');
for (let H = 0; H <= 10; H++) assert.equal(REGLAS.localizar(H), sim.localizar(H)); for (let k = -10; k <= 10; k++) assert.equal(REGLAS.favorable(k), sim.favorable(k));
assert.deepEqual({ ...sim.dificultad }, REGLAS.dificultad); assert.equal(sim.huella.radio, REGLAS.huella.radio); assert.equal(sim.huella.dron, REGLAS.huella.dron); assert.equal(sim.huella.bajaAlAmanecer, REGLAS.huella.baja); assert.equal(sim.estres.max, REGLAS.estresMax);
// 2. Misma semilla, misma partida
assert.equal(JSON.stringify(juega(77, SENSATA)), JSON.stringify(juega(77, SENSATA)));
// 3. Privacidad: si se revuelve todo lo que el otro no ha contado, este móvil enseña exactamente lo mismo
if (!PARTE || PARTE === 'reglas') {
  let n = 0; const espia = S => { for (const k of [0, 1]) { if (S.fin || S.J[k].muerto) { if (S.J[k].muerto && !S.fin) assert.ok(!JSON.stringify(vista(S, k)).includes('hilos')); continue; }
    const antes = JSON.stringify(vista(S, k)), Z = structuredClone(S), q = Z.J[1 - k], p = Z.J[k], juntos = !q.muerto && !q.fuera && !p.fuera && q.pos === p.pos;
    Object.assign(q, { huella: 9, estres: 5, karma: -7, vendas: q.vendas ? 0 : 1, sena: 1, orden: { a: 'plaza', modo: 'rapido' }, log: [{ turno: 1, txt: 'SECRETO' }], sabe: { bultos: { ve: ['plaza'], hay: ['plaza'] }, rumbos: [{ cerca: true }], patrullas: ['plaza'] }, dichos: {}, paso: { cae: 1 - k, umbral: 12 }, volado: 'plaza', listo: !q.listo, sitioNo: ['ermita'], sitioSi: !q.sitioSi });
    if (!juntos) { Object.assign(q, { herido: !q.herido, suceso: { tipo: 'vecino', carta: 'vecino', op: 'dejar', res: { txt: 'SECRETO', cuenta: 'SECRETO' } }, pos: ['mejanas', 'movera', 'cajal'].find(x => x !== p.pos && x !== q.pos) }); if (!q.fuera) q.muerto = q.muerto ? 0 : Z.turno; }
    Z.pats = [{ id: 0, en: 'puebla', de: null }]; Z.bultos = []; Z.pend = []; Z.hilos.forEach(h => { h.txt = 'SECRETO'; }); if (!p.sitioSi && Z.mision.tipo === 'operadores' && !p.suceso) Z.mision.sitio = Z.mision.candidatos.find(c => c !== S.mision.sitio);
    if (juntos && q.suceso) q.suceso = { ...q.suceso, res: { txt: 'SECRETO' } };
    assert.equal(JSON.stringify(vista(Z, k)), antes, `fuga hacia ${k} en ${S.fase}, semilla ${S.semilla}`); n++; } };
  for (let s = 1; s <= 400; s++) juega(s, { ...SENSATA, dilemas: null, radio: s % 2 ? 'nada' : 'todo', ruta: s % 3 ? 'mejor' : 'azar', espia });
  console.log(`Privacidad: ${n} vistas comparadas, sin fugas.`);
}
// 4. Equilibrio: cada estrategia en su hilo
const filas = [...Object.entries(SIMPLES).map(([n, E]) => [n, E, null]), ['Sensata', SENSATA, null], ...Object.keys(MISIONES).map(m => ['  ' + m, SENSATA, m])];
const finales = {}, exito = {};
async function mideTodo(filas) { const salida = [], cola = filas.map((f, i) => [f, i]);
  const corre = async () => { while (cola.length) { const [[n, E, m], i] = cola.shift(); salida[i] = await new Promise((ok, mal) => { const w = new Worker(new URL('mide.mjs', import.meta.url), { workerData: { E, m, N } }); w.once('message', ok); w.once('error', mal); }); salida[i].n = n; } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(6, os.availableParallelism() - 2)) }, corre)); return salida; }
if (!PARTE || PARTE === 'estrategias') {
const salida = await mideTodo(filas);
console.log('Estrategia'.padEnd(26), 'éxito  alguno  misión  reunión  muertos  Chuika');
for (const f of salida) { exito[f.n] = f.a / N; for (const k in f.finales) finales[k] = (finales[k] || 0) + f.finales[k]; console.log(f.n.padEnd(26), pc(f.a), ' ', pc(f.b), ' ', pc(f.c), '  ', pc(f.d), '  ', (f.e / N).toFixed(2), '   ', pc(f.f)); }
console.log('Finales:', finales); assert.equal(Object.keys(finales).length, Object.keys(FINALES).length, 'algún final no sale nunca');
for (const n in SIMPLES) assert.ok(exito[n] < .45, n + ' gana demasiado'); for (const n of ['Esperar siempre', 'Correr siempre', 'Ir siempre a cubierto', 'Callar siempre', 'Hablar todo el rato', 'Cada uno por su cuenta']) assert.ok(exito.Sensata > exito[n] + .03, 'pensar no compensa frente a: ' + n);
}
// 5. Ningún dilema tiene una opción buena sin más: éxito, supervivencia y karma según lo que se elige
if (!PARTE || PARTE === 'dilemas') {
const base = SENSATA.dilemas, casos = ['vecino', 'voz', 'centinela', 'vendas'].flatMap(t => Object.keys(SUCESOS[t].o).map(op => [`${t}: ${op}`, { ...SENSATA, dilemas: { ...base, [t]: op }, solo1: t }]));
const porOpcion = await mideTodo(casos.map(([n, E]) => [n, E, null]));
console.log('\nDilema'.padEnd(27), 'éxito  alguno  muertos  karma (solo partidas donde sale)');
for (const f of porOpcion) { const p = x => (100 * x / f.n0).toFixed(0).padStart(3) + ' %'; console.log(f.n.padEnd(26), p(f.a), ' ', p(f.b), ' ', (f.e / f.n0).toFixed(2), '  ', (f.k / f.n0).toFixed(1)); }
for (const t of ['vecino', 'voz', 'centinela', 'vendas']) { const e = porOpcion.filter(f => f.n.startsWith(t + ':')).map(f => f.a / f.n0); assert.ok(Math.max(...e) - Math.min(...e) < .15, 'opción demasiado buena en ' + t); }
}
console.log('Todo bien.');
