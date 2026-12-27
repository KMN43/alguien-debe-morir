// Jugadores automáticos: solo miran vista(S, k), como una persona. Sirven para probar las reglas, no para jugar bien.
import { crear, vista, listo, radio, volar, ordenar, decidir, curar, avisar, resolverChuika, rumbo, p2d6, REGLAS } from './reglas.js';
import { lejos, SALIDAS, IDS } from './lugares.js';
import T from './tabla.js';
import { ordena, avanza } from '../dos-moviles/chuika.js'; import { ataque } from './ataque.js';
export const dado = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function juegaChuika(S, E, r) {
  const A = ataque(S, r), c = S.chuika, abierto = c.claro;
  if (c.juntos) { if (E.chuika !== 'quieto') ordena(A, E.chuika === 'bien' ? abierto : r() < .5 ? 0 : 1, 'corre'); }
  else if (c.blanco === 1) { if (E.chuika === 'bien' ? abierto === 1 : E.chuika === 'corre') ordena(A, 1, 'corre'); }
  else { let o = E.chuika === 'corre' ? 'corre' : 'quieto'; if (E.chuika === 'bien') { if (c.video && E.avisa !== false) { o = abierto === 0 ? 'corre' : 'quieto'; avisar(S, o); } else o = r() < .5 ? 'corre' : 'quieto'; } if (o === 'corre') ordena(A, 0, 'corre'); }
  while (!A.fin) avanza(A, .1); resolverChuika(S, A.fin);
}
const riesgo = (v, o, pats) => { if (o.modo === 'espera') return pats[v.yo.pos] ? .55 * pats[v.yo.pos] : 0; const r = T.rutas[`${v.yo.pos}>${o.a}:${o.modo}`]; let e = 0; for (const [n, w] of Object.entries(pats)) e += w * r.v[IDS.indexOf(n)]; const base = 1 - (o.umbral > 12 ? 0 : p2d6(o.umbral)); return 1 - (1 - base) * Math.exp(-REGLAS.lambdaPatrulla * e); };
function sospecha(v) {   // cruza rumbos y bultos
  if (v.sabe.patrullas) return {}; const ya = v.cruces, P = {},   // las localizadas ya van en el umbral que enseña la vista
     b = v.sabe.bultos, rs = v.sabe.rumbos.filter(r => !r.video);
  if (rs.length) for (const r of rs) { const c = r.cerca ? [r.en || v.yo.pos] : IDS.filter(n => n !== r.desde && Math.abs(((rumbo(r.desde, n) - r.r + 540) % 360) - 180) < 6 && !(b && b.ve.includes(n) && !b.hay.includes(n))); for (const n of c) P[n] = Math.max(P[n] || 0, 1 / c.length); }
  else if (b) for (const n of b.hay) P[n] = .4; for (const n of ya) if (n in P) P[n] = 0; return P;
}
function meta(v, E, k) {
  const pos = v.yo.pos, quedan = 5 - v.turno, sal = [...SALIDAS].sort((a, b) => lejos(pos, a) - lejos(pos, b))[0], cand = v.mision.candidatos, sitio = [...cand].sort((a, b) => lejos(pos, a) - lejos(pos, b))[0];
  if (v.hecha || lejos(pos, sal) >= 2 * quedan - 1 + 1 || quedan === 1) return sal;
  if (!v.junto && !E.solo && v.turno <= 2 && !v.companero) return v.sabe.cita || v.punto;
  if (v.turno >= 4) return sal; return sitio;
}
export function decideRuta(v, E, r) {
  const ops = v.opciones; if (ops.length === 1) return ops[0];
  if (E.ruta === 'espera') return ops[0]; if (E.ruta === 'azar') return ops[Math.floor(r() * ops.length)];
  const m = meta(v, E), pats = E.lista ? sospecha(v) : {}, quedan = 4 - v.turno, fin = SALIDAS.includes(m);
  if (m === v.yo.pos) return ops[0];
  let o = ops.filter(x => x.modo !== 'espera' && (v.companero?.herido ? !!x.cargar : true)); if (!o.length) o = ops.filter(x => x.modo !== 'espera');
  if (E.ruta === 'rapido') { const q = o.filter(x => x.modo === 'rapido'); if (q.length) o = q; } if (E.ruta === 'cubierto') o = o.filter(x => x.modo === 'cubierto');
  const plazo = fin ? quedan : m === v.punto && !v.junto ? Math.max(0, 2 - v.turno) : Math.max(0, 3 - v.turno), paso = v.yo.herido && !v.junto ? 1 : 2;
  const nota = x => riesgo(v, x, pats) * 1 + (lejos(x.a, m) > plazo * paso ? .8 + .2 * lejos(x.a, m) : .06 * lejos(x.a, m)); return o.sort((a, b) => nota(a) - nota(b))[0] || ops[0];
}
export function juega(semilla, E, mision) {
  const S = crear({ semilla, mision }), r = dado(semilla * 7 + 5); let n = 0;
  while (!S.fin) {
    if (++n > 200) throw new Error('atascada ' + semilla + ' ' + S.fase); if (S.fase === 'chuika') { E.espia?.(S); juegaChuika(S, E, r); continue; }
    E.espia?.(S); for (const k of [0, 1]) { const v = vista(S, k); if (v.muerto || v.fuera || v.fin) continue;
      if (S.fase === 'escucha') { if (E.vuela && k === 0) volar(S, v.junto ? meta(v, E) : v.punto); }
      if (['escucha', 'ruta', 'encuentro'].includes(S.fase)) { curar(S, k); if (E.radio === 'todo') for (const m of vista(S, k).mensajes) radio(S, k, m.tipo, v.punto); if (E.radio === 'justo' && S.fase === 'escucha') for (const m of vista(S, k).mensajes) if (m.coste === 0 || (['bultos', 'rumbos'].includes(m.tipo) && v.turno <= E.hasta)) if (m.tipo !== 'cita') radio(S, k, m.tipo); } }
    for (const k of [0, 1]) { const v = vista(S, k); if (v.muerto || v.fuera || v.fin || v.listo) continue; const f = S.fase;
      if (f === 'ruta' && !v.yo.orden) { const o = decideRuta(v, E, r); if (!ordenar(S, k, o.a, o.modo, o.cargar)) throw new Error('orden mala'); }
      if (f === 'encuentro' && v.suceso && !v.suceso.op) { const os = v.suceso.opciones.map(o => o.id), t = v.suceso.tipo; let op;
        if (t === 'mision') op = E.mision || 'a'; else if (t === 'salida') op = v.hecha || v.companero?.muerto || v.turno >= 3 ? 'salir' : 'quedarse'; else if (t === 'falta') op = E.falta || (v.turno === 1 ? 'esperar' : 'senal'); else if (E.dilemas) op = E.dilemas[t]; else op = typeof E.dilema === 'number' ? os[E.dilema] : os[Math.floor(r() * 3)]; decidir(S, k, op); if (E.radio === 'todo') radio(S, k, 'cuenta'); }
      E.espia?.(S); if (!listo(S, k)) throw new Error(`no avanza ${semilla} ${f} ${k}`); if (S.fase !== f) break; }
  }
  return S;
}
const bien = { ruta: 'mejor', lista: true, vuela: true, radio: 'justo', hasta: 2, chuika: 'bien' };
export const SIMPLES = {
  'Esperar siempre': { ruta: 'espera', chuika: 'quieto' }, 'Correr siempre': { ruta: 'rapido', chuika: 'corre' }, 'Ir siempre a cubierto': { ruta: 'cubierto', chuika: 'quieto' },
  'Callar siempre': { ...bien, radio: 'nada', vuela: false, avisa: false }, 'Hablar todo el rato': { ...bien, radio: 'todo' }, 'Al azar': { ruta: 'azar', chuika: 'corre', radio: 'todo' }, 'Cada uno por su cuenta': { ...bien, radio: 'nada', solo: true, falta: 'irse' },
  'Siempre la opción 1': { ...bien, dilema: 0 }, 'Siempre la opción 2': { ...bien, dilema: 1, mision: 'b' }, 'Siempre la opción 3': { ...bien, dilema: 2 },
};
export const SENSATA = { ...bien, dilemas: { vecino: 'dejar', voz: 'contestar', centinela: 'robar', vendas: 'pedir' } };
