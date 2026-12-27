// node prueba.mjs: recorrido, superficies y pintor de los disparos (sin pantalla). Con «fotos carpeta», deja láminas en PNG.
import { ARMAS, SUPERFICIES, impacto, azar } from './recetas.js';
import { tanda, vuela, lugar, MATS } from './recorrido.js';
import { crea, muestra, MUESTRAS, ESCENA, toca, PPM } from './mundo.js';
import { pinta, pintaMarcas, VARIANTES } from './pintor.js';
let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) { mal++; if (mal < 20) console.log('FALLO', t); } };
const llano = crea([20, 20]), dif = (a, b) => { let k = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) k++; return k; };
// balística: el fusil y la ametralladora frenan; a 500 m la ametralladora va en torno al 60 % (lo que ya usa trincheras)
{ const T = vuela(llano, 'ametralladora', [-600, 10, 60], [1, 0, 0], 3), p = T.puntos.find(q => q[1] > -100); ok(p[4] / T.puntos[0][4] > .57 && p[4] / T.puntos[0][4] < .63, 'a 500 m, ~60 %: ' + p[4] / T.puntos[0][4]);
  const caida = 60 - p[3]; ok(caida > 1.5 && caida < 4, 'a 500 m cae entre 1,5 y 4 m: ' + caida);
  const c = vuela(llano, 'cohete', [-200, 10, 30], [1, 0, 0], 3), v = c.puntos.map(q => q[4]); ok(Math.max(...v) <= 294 && v[0] < 125, 'el cohete acelera hasta 294'); }
for (const a of Object.keys(ARMAS)) { let traz = 0, tot = 0;
  for (const s of MATS) { const M = MUESTRAS[s], W = muestra(s); let toques = 0;
    for (let k = 1; k <= 25; k++) { const S = tanda(W, a, M.de, M.a, { semilla: k }), q = a + '/' + s; if (k < 4) ok(JSON.stringify(S) === JSON.stringify(tanda(W, a, M.de, M.a, { semilla: k })), q + ': misma semilla, mismo tiro'); ok(!/null,|NaN/.test(JSON.stringify(S.tiros.map(T => T.puntos))), q + ': números válidos');
      for (const T of S.tiros) { tot++; if (T.traz) traz++; ok(T.puntos.every((p, i) => !i || p[0] >= T.puntos[i - 1][0]), q + ': el tiempo no retrocede'); ok(ARMAS[a].cohete || T.puntos.every((p, i) => !i || p[4] <= T.puntos[i - 1][4] + 1e-6), q + ': solo frena'); ok(T.sucesos.filter(e => e.fin).length <= 1, q + ': un solo final'); if (T.sucesos.some(e => e.sup === s)) toques++; }
      for (const e of S.sucesos) { if (e.rebota) ok(e.ang < SUPERFICIES[e.sup].critico && !ARMAS[a].estalla, q + ': solo rebota rasante'); if (e.sup === 'agua') ok(!e.receta.marca, q + ': el agua no guarda marca'); if (e.explosion) ok(!!ARMAS[a].estalla, q); } }
    ok(toques > 20 || (ARMAS[a].estalla && toques > 12), a + ' da en ' + s + ': ' + toques); }
  if (a === 'ametralladora') ok(traz / tot > .15 && traz / tot < .3, 'trazadoras 1 de 4-5: ' + traz / tot); if (a === 'fusil') ok(traz / tot < .2, 'fusil casi sin trazadoras: ' + traz / tot); }
// coberturas: la tapia para al fusil y no al 25 mm; el terraplén o la casa tapan lo de detrás; por encima se pasa
{ const W = crea([40, 20], { tapias: [[20, 0, .25, 20, 2]] }), tira = (a, z) => vuela(W, a, [2, 10, z], [1, 0, 0], 5);
  ok(tira('fusil', 1.5).fin === 'para', 'la tapia para al fusil'); ok(tira('canon', 1.5).sucesos.some(e => e.salida), 'el 25 mm atraviesa la tapia'); ok(tira('canonHE', 1.5).fin === 'para', 'el explosivo revienta en la tapia'); ok(!tira('fusil', 3).sucesos.length, 'por encima no toca');
  const C = crea([40, 20], { casas: [[15, 5, 8, 10, 4]] }), q = vuela(C, 'fusil', [2, 10, 1.5], [1, 0, 0], 5); ok(q.fin === 'dentro' && q.sucesos[0].sup === 'muro' && Math.abs(q.sucesos[0].x - 15) < .5 && q.sucesos[0].n[0] < -.9, 'la fachada, no el tejado, y mirando al que dispara');
  const f = vuela(C, 'carro', [2, 10, 1.5], [1, 0, 0], 5); ok(f.sucesos.some(e => e.salida && e.x > 22), 'la flecha del carro sale por el otro lado'); }
// rebote según el ángulo
{ const c = z => { let k = 0; for (let s = 1; s <= 300; s++) if (vuela(llano, 'ametralladora', [-30, 10, z], [40, 0, -z], s).sucesos[0]?.rebota) k++; return k / 300; }; const a = c(1.5), b = c(5), d = c(14); ok(a > .9 && b < a && d === 0, 'rasante rebota, a plomo no: ' + [a, b, d]); }
// el blindaje es el relieve del carro de verdad
{ const W = muestra('blindaje'); ok(W.mat.some(m => MATS[m] === 'blindaje') && Math.max(...W.z) > 1.5, 'el carro tiene altura'); }
// pintor: se ve, se puede rebobinar y acaba dejando solo marcas
for (const v of Object.keys(VARIANTES)) for (const a of Object.keys(ARMAS)) for (const s of MATS) { const W = muestra(s), M = MUESTRAS[s], S = tanda(W, a, M.de, M.a, { semilla: 4 }), foto = (t, noche) => { const d = W.d.slice(); pinta(d, W, [{ sim: S, t }], { variante: v, noche }); return d; }, e = S.sucesos[0]; if (!e) { ok(0, a + s); continue; }
  const x = foto(e.t + .06); ok(dif(x, W.d) > 6, [v, a, s] + ' se ve'); foto(2); ok(dif(x, foto(e.t + .06)) === 0, [v, a, s] + ' igual al rebobinar'); const m = W.d.slice(); pintaMarcas(m, W, S); if (!ARMAS[a].estalla) ok(dif(foto(S.fin + 9), m) === 0, [v, a, s] + ' acaba solo con marcas'); }
// el destello entero, instante a instante (falló una vez justo al empezar, con un índice de color negativo)
for (const v of Object.keys(VARIANTES)) for (const a of Object.keys(ARMAS)) for (let k = 1; k <= 4; k++) { const W = muestra('blindaje'), M = MUESTRAS.blindaje, S = tanda(W, a, M.de, M.a, { semilla: k }); let bien = true;
  try { for (const t0 of [0, S.sucesos[0].t]) for (let e = 0; e < .16; e += .003) pinta(W.d.slice(), W, [{ sim: S, t: t0 + e }], { variante: v, cuadro: e ? .016 : 0 }); } catch (e) { bien = false; } ok(bien, [v, a, k] + ': el destello no rompe el pintor'); }
{ const W = crea(ESCENA.tam, ESCENA.op), p = toca(W, 26 * PPM, 16 * PPM - 5); ok(p[2] > .8 && Math.abs(p[1] - 16) < .5, 'tocar una fachada da su altura: ' + p); const t0 = performance.now(), S = tanda(W, 'ametralladora', ESCENA.desde.ligera, ESCENA.blancos[1], { modo: 'larga', semilla: 2 }); for (let i = 0; i < 20; i++) pinta(W.d.slice(), W, [{ sim: S, t: i / 20 }], { variante: 'dron', noche: true }); console.log('escena de noche: ' + ((performance.now() - t0) / 20).toFixed(1) + ' ms por fotograma'); }
if (process.argv[2] === 'fotos') { const { png } = await import('../fortificaciones/png.mjs'), dir = process.argv[3], w = 96, h = 72;
  for (const noche of [0, 1]) for (const a of ['ametralladora', 'canon', 'carro', 'cohete']) { const vs = Object.keys(VARIANTES), D = new Uint8ClampedArray(w * 8 * h * vs.length * 4).fill(255);
    vs.forEach((v, j) => MATS.forEach((s, i) => { const W = muestra(s), M = MUESTRAS[s], S = tanda(W, a, M.de, M.a, { semilla: 4 }), d = W.d.slice(); const e = S.sucesos.findLast(q => q.sup === s) || S.sucesos[0]; pinta(d, W, [{ sim: S, t: e.t + .045 }], { variante: v, noche: !!noche, cuadro: 1 / 60 }); for (let y = 0; y < h; y++) D.set(d.subarray(y * w * 4, (y + 1) * w * 4), ((j * h + y) * w * 8 + i * w) * 4); }));
    png(dir + '/' + a + (noche ? '-noche' : '') + '.png', w * 8, h * vs.length, D, 2); }
  const W = crea(ESCENA.tam, ESCENA.op); png(dir + '/escena.png', W.w, W.h, W.d, 4); }
console.log(mal ? mal + ' fallos de ' + n : 'Todo bien: ' + n + ' comprobaciones'); process.exit(mal ? 1 : 0);
