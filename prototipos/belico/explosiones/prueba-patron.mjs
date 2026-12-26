// node prueba-patron.mjs: del trazo pintado a los disparos (sin pantalla)
import { patron, cerco, limpia, TIRO, MAX } from './patron.js';
import { TIPOS } from './recetas.js';
let mal = 0, n = 0; const ok = (c, t) => { n++; if (!c) { mal++; if (mal < 15) console.log('FALLO', t); } };
const MPP = 3.9345, arco = (vuelta, r = 60, m = 40) => Array.from({ length: m + 1 }, (_, i) => { const a = vuelta * 2 * Math.PI * i / m; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; });
const recta = (L, m = 50) => Array.from({ length: m + 1 }, (_, i) => [50 + L * i / m, 200]), media = l => l.reduce((a, b) => a + b, 0) / l.length;
// qué cuenta como cerrado
ok(cerco(arco(1)), 'círculo'); ok(cerco(arco(.93)), 'círculo casi cerrado'); ok(cerco(arco(1.15)), 'círculo que se pasa'); ok(!cerco(arco(.75)), 'una C es una línea'); ok(!cerco(arco(.5)), 'medio círculo'); ok(!cerco(recta(200)), 'recta');
ok(!cerco([...recta(200), ...recta(200).reverse()]), 'ir y volver no encierra'); ok(!cerco([[1, 1]]) && !cerco([[1, 1], [2, 2]]), 'casi nada');
{ ok(cerco([[0, 40], [100, 50], [200, 100], [200, 0], [110, 60], [90, 30]]), 'lazo con rabos cortos'); ok(!cerco([...recta(300), [350, 220], [340, 180], [330, 215]]), 'línea con un rizo al final'); }
// suavizado: círculo perfecto si es casi redondo; si no, la misma forma sin temblor
{ const tiembla = (l, k) => l.map(([x, y], i) => [x + k * Math.sin(i * 2.3), y + k * Math.cos(i * 1.7)]), giro = l => { let g = 0; for (let i = 2; i < l.length; i++) { const a = Math.atan2(l[i - 1][1] - l[i - 2][1], l[i - 1][0] - l[i - 2][0]), b = Math.atan2(l[i][1] - l[i - 1][1], l[i][0] - l[i - 1][0]); g += Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); } return g; };
  const c = limpia(tiembla(arco(.95), 4)), cx = media(c.cerco.map(p => p[0])), cy = media(c.cerco.map(p => p[1])), r = c.cerco.map(p => Math.hypot(p[0] - cx, p[1] - cy)); ok(c.redondo && Math.max(...r) - Math.min(...r) < 1e-6 && Math.abs(r[0] - 60) < 4, 'círculo perfecto');
  const e = limpia(arco(1).map(([x, y]) => [x, 200 + (y - 200) * .5])); ok(e.cerco && !e.redondo, 'un óvalo sigue siendo óvalo'); const w = e.cerco.map(p => p[0]), h = e.cerco.map(p => p[1]); ok(Math.abs(Math.max(...w) - Math.min(...w) - 120) < 8 && Math.abs(Math.max(...h) - Math.min(...h) - 60) < 6, 'el óvalo no encoge');
  const l = tiembla(arco(.5), 3), s = limpia(l).linea; ok(giro(s) < giro(l) * .4, 'línea sin temblor'); ok(Math.hypot(s[0][0] - l[0][0], s[0][1] - l[0][1]) < .01 && Math.hypot(s.at(-1)[0] - l.at(-1)[0], s.at(-1)[1] - l.at(-1)[1]) < .01, 'la línea conserva sus puntas'); }
for (const tipo of Object.keys(TIPOS)) { const T = TIRO[tipo]; ok(T, tipo + ' tiene su tiro'); const seps = [], desv = [], fuera = [], cuad = [0, 0, 0, 0];
  for (let s = 1; s <= 25; s++) { const o = { tipo, mpp: MPP, semilla: s }, a = patron(arco(1), o), l = patron(recta(300), o);
    ok(JSON.stringify(a) === JSON.stringify(patron(arco(1), o)), tipo + ': misma semilla, mismo ataque');
    for (const q of [a, l]) { ok(q.tiros.length >= 3 && q.tiros.length <= MAX, tipo + ': número de disparos ' + q.tiros.length); ok(q.tiros.every((t, i) => Number.isFinite(t.x + t.y + t.t) && (!i || t.t > q.tiros[i - 1].t)), tipo + ': válidos y en orden'); }
    ok(a.cerco && !l.cerco, tipo + ': área y línea');
    for (const t of a.tiros) { const d = Math.hypot(t.x - 200, t.y - 200); fuera.push(d > 60 ? 1 : 0); ok(d < 60 + 2.5 * T.punt / MPP + .1, tipo + ': ninguno se va lejos'); cuad[(t.x > 200 ? 1 : 0) + (t.y > 200 ? 2 : 0)]++; }
    l.tiros.forEach((t, i) => { desv.push(Math.abs(t.y - 200)); if (i) seps.push(t.x - l.tiros[i - 1].x); }); }
  ok(media(fuera) < .3, tipo + ': casi todo dentro ' + media(fuera).toFixed(2)); ok(Math.min(...cuad) > Math.max(...cuad) * .7, tipo + ': el área se cubre por igual ' + cuad);
  const m = media(seps), v = Math.sqrt(media(seps.map(x => (x - m) ** 2))); ok(Math.abs(m * MPP / T.paso - 1) < .15, tipo + ': separación media ' + (m * MPP).toFixed(0)); ok(v > m * .25, tipo + ': separación irregular'); ok(media(desv) > 0 && Math.max(...desv) <= 2.5 * T.punt / MPP + .1, tipo + ': puntería'); }
{ const g = patron(recta(5000), { tipo: 'mortero', mpp: MPP, semilla: 1 }).tiros; ok(g.at(-1).x > 4500, 'un trazo enorme se cubre hasta el final'); ok(patron([[10, 10], [11, 10]], { tipo: 'bomba', mpp: MPP, semilla: 2 }).tiros.length === 1, 'un trazo mínimo, un disparo'); }
console.log(mal ? mal + ' fallos de ' + n : 'Todo bien: ' + n + ' comprobaciones'); process.exit(mal ? 1 : 0);
