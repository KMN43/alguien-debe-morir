// node prueba.mjs: reglas del sistema de explosiones (sin pantalla)
import { receta, TIPOS, SUPERFICIES, SUELOS } from './recetas.js';
import { pinta, pintaMarca, pintaCaido } from './pintor.js';
let mal = 0, n = 0; const ok = (c, t) => { n++; if (!c) { mal++; if (mal < 15) console.log('FALLO', t); } };
const N = 200, media = {}, cuenta = {};
for (const tipo of Object.keys(TIPOS)) for (const sup of Object.keys(SUPERFICIES)) { const T = TIPOS[tipo], firmas = new Set(), moldes = new Set(), q = tipo + '/' + sup;
  for (let s = 1; s <= N; s++) { const r = receta(tipo, sup, s), j = JSON.stringify(r); firmas.add(j); moldes.add(r.molde);
    if (s <= 20) ok(j === JSON.stringify(receta(tipo, sup, s)), q + ': misma semilla, misma receta');
    ok(!/null/.test(j.replace(/"(onda|crater)":null/g, '')), q + ': números válidos');
    if (sup === 'edificio') { ok(!r.crater, q + ': en edificio no hay cráter de tierra'); ok(r.cae === r.derrumbe > 0, q + ': solo hay escombro en el suelo si cae'); ok(r.cae ? T.cae > 0 : true, q); }
    if (sup === 'agua') ok(!r.crater && !r.quemadura && !r.derrumbe, q + ': el agua no guarda marca');
    if (sup === 'tierra') { ok(!!r.crater === !!T.crater, q + ': cráter según el tipo'); ok(r.material === 'tierra', q + ': levanta tierra'); }
    if (tipo === 'mortero') ok(!r.bolas.some(b => b.penacho), q + ': el mortero no deja penacho');
    if (tipo === 'fosforo') ok(!r.onda && r.brasas.length > 20, q + ': fósforo sin onda y con brasas');
    if (tipo === 'municion' && sup !== 'agua') ok(r.bolas.some(b => b.fuego), q + ': la munición siempre hace bola de fuego');
    if (tipo === 'bomba') ok(!!r.onda, q + ': la bomba siempre tiene onda');
    if (sup === 'edificio') cuenta[tipo] = (cuenta[tipo] || 0) + (r.cae ? 1 : 0); }
  ok(firmas.size === N, q + ': no hay dos iguales'); ok(moldes.size === 6, q + ': salen los seis moldes'); }
for (const t of Object.keys(TIPOS)) ok(Math.abs(cuenta[t] / N - TIPOS[t].cae) < 0.12, t + ': derrumbes ' + cuenta[t] / N);
ok(receta('bomba', 'edificio', 3, { cae: false }).cae === false && receta('artilleria', 'edificio', 3, { cae: true }).derrumbe > 0, 'manda lo que decida el motor');
// pintar: cambia algo mientras dura, nada después, y no depende de lo pintado antes
const w = 120, h = 120, base = new Uint8ClampedArray(w * h * 4).fill(120), dif = (a, b) => { let k = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) k++; return k; };
for (const estilo of ['cenital', 'altura']) for (const tipo of Object.keys(TIPOS)) for (const suelo of Object.keys(SUELOS)) { const r = receta(tipo, 'tierra', 5), o = { ppm: 1, estilo, suelo, viento: [2, -1] }, foto = t => { const d = base.slice(); pinta(d, w, h, [{ rec: r, x: 60, y: 60, t }], o); return d; };
  const a = foto(0.6); ok(dif(a, base) > 50, tipo + ' se ve'); foto(3); ok(dif(a, foto(0.6)) === 0, tipo + ' es igual al rebobinar');
  const c = base.slice(); pintaCaido(c, w, h, r, 60, 60, Infinity, o); ok(dif(foto(r.fin + 1), c) === 0, tipo + ' acaba solo con lo caído');
  const m = base.slice(); pintaMarca(m, w, h, r, 60, 60, o); ok(dif(m, base) > 0 === !!(r.crater || r.quemadura), tipo + ' marca'); }
// de noche la luz no cruza un edificio
{ const r = receta('artilleria', 'calle', 5), edif = (x, y) => x >= 75 && x < 85, d = base.slice(), o = { ppm: 1, estilo: 'cenital', noche: true, edif }; pinta(d, w, h, [{ rec: r, x: 60, y: 60, t: 0.02 }], o);
  const v = x => d[(60 * w + x) * 4], libre = base.slice(); pinta(libre, w, h, [{ rec: r, x: 60, y: 60, t: 0.02 }], { ...o, edif: null });
  ok(libre[(60 * w + 92) * 4] > v(92) * 1.5 && v(80) < 40, 'la luz se corta en el edificio y no sube al tejado'); }
console.log(mal ? mal + ' fallos de ' + n : 'Todo bien: ' + n + ' comprobaciones'); process.exit(mal ? 1 : 0);
