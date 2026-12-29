// node prueba.mjs: que la geometría levantada diga lo mismo que los datos. Son partes independientes: volumen, fachadas y la geometría de cada variante; sin nada, todas a la vez
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync } from 'node:fs'; import { edificios, suelo, alto, cota } from './volumen.js'; import { HUECOS, plan, calzadas } from './fachadas.mjs'; import { lee, leeBin } from './tejados.mjs'; import { construye, abre as leePlan, empaca, atlas, VARIANTES, PIEZA, N_PIEZAS, ANCHO, ALTO, MAT } from './kit.js';
const d = JSON.parse(readFileSync(new URL('./datos/avenida.json', import.meta.url))); let mal = 0; const parte = process.argv[2];
if (!parte) { const c = await Promise.all(['volumen', 'fachadas', ...Object.keys(VARIANTES)].map(q => new Promise(r => { let t = ''; const h = spawn(process.execPath, [fileURLToPath(import.meta.url), q]); h.stdout.on('data', x => t += x); h.stderr.on('data', x => t += x); h.on('close', n => { console.log(`· ${q}\n${t.trimEnd()}`); r(n); }); }))); process.exit(c.some(Boolean) ? 1 : 0); }
const ok = (t, b, v = '') => { console.log(b ? 'bien ' : 'FALLO', t, v); if (!b) mal++; };
const area = q => q.reduce((s, [x, y], i) => { const [a, b] = q[(i + 1) % q.length]; return s + x * b - a * y; }, 0) / 2, per = q => q.reduce((s, [x, y], i) => { const [a, b] = q[(i + 1) % q.length]; return s + Math.hypot(a - x, b - y); }, 0);
const cruz = (P, i) => { const [a, b, c] = [0, 3, 6].map(k => P.subarray(i + k, i + k + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
const V = d.edificios.flatMap(e => e.partes.map(p => ({ e, p })));
if (parte === 'volumen') {
let peor = 0, giradas = 0, mide = 0, espera = 0, sube = 0; const tejado = {};
for (const e of d.edificios) for (const p of e.partes) {
  const g = edificios({ ...d, edificios: [{ ...e, partes: [p] }] }); let techo = 0, muro = 0, h = -1e9;
  for (let i = 0; i < g.pos.length; i += 9) { const c = cruz(g.pos, i), n = g.nor.subarray(i, i + 3), s = Math.hypot(...c) / 2; if (s > .01 && c[0] * n[0] + c[1] * n[1] + c[2] * n[2] <= 0) giradas++; if (n[1]) techo += s; else muro += s; h = Math.max(h, g.pos[i + 1], g.pos[i + 7]); }
  const a = p.r.reduce((s, q) => s + area(q), 0), m = p.r.reduce((s, q) => s + per(q), 0) * (e.suelo + alto(p.p, d) - e.pie);
  peor = Math.max(peor, Math.abs(techo - a) - .01 * a, Math.abs(muro - m) - .01 * m); sube = Math.max(sube, Math.abs(h - e.suelo - alto(p.p, d))); mide += techo; espera += a;
}
ok('techos y muros miden lo que dice el Catastro (1 % + 1 m²)', peor < 1, `techos ${Math.round(mide)} de ${Math.round(espera)} m²`);
ok('todas las caras miran hacia fuera', giradas === 0, giradas); ok('cada volumen llega a la altura de sus plantas', sube < .01);
const s = suelo(d); ok('suelo completo y con la cara hacia arriba', s.pos.length / 3 === d.suelo.nx * d.suelo.ny && cruz(Float32Array.from([0, 1, 2].flatMap(k => [...s.pos.subarray(s.idx[k] * 3, s.idx[k] * 3 + 3)])), 0)[1] > 0);
const hueco = d.edificios.filter(e => e.partes.some(p => p.r[0].some(([x, y]) => cota(d, x, y) < e.pie))).length; ok('ningún edificio flota', hueco === 0, hueco);
// tejados: los que se han guardado, no otros
const b = readFileSync(new URL('./datos/tejados.bin', import.meta.url)), n = b.readUInt32LE(0), P = new Float32Array(b.buffer.slice(b.byteOffset + 4, b.byteOffset + 4 + n * 36)), K = new Uint16Array(b.buffer.slice(b.byteOffset + 4 + n * 36, b.byteOffset + 4 + n * 38)), Q = b.subarray(4 + n * 38), cub = JSON.parse(readFileSync(new URL('./datos/cubiertas.json', import.meta.url)));
const planta = new Float64Array(V.length); let caida = 0, raras = 0, bajo = 0, sobre = 0;
for (let i = 0; i < n; i++) { const c = cruz(P, i * 9), s = Math.hypot(...c) / 2, { e, p } = V[K[i]], h = e.suelo + alto(p.p, d); for (let k = 1; k < 9; k += 3) { bajo = Math.max(bajo, h - P[i * 9 + k]); sobre = Math.max(sobre, P[i * 9 + k] - h); } if (Q[i] === 3) continue; planta[K[i]] += Math.abs(c[1]) / 2; if (c[1] < 0 && s > .02) caida += s; if (Q[i] === 1 && s > .3 && Math.hypot(c[0], c[2]) / Math.abs(c[1]) > .31) raras += s; }
const falta = V.filter(({ p }, i) => { const a = p.r.reduce((s, q) => s + area(q), 0); return Math.abs(planta[i] - a) > .02 * a + .5; }).length;
ok('una cubierta por volumen', cub.mat.length === V.length, V.length); ok('cada cubierta tapa justo su volumen (2 % + 0,5 m²)', falta === 0, falta); ok('ninguna cubierta mira hacia abajo', caida < 1, caida.toFixed(2)); ok('la teja respeta el 30 % de pendiente salvo quiebros (menos del 1 %)', raras < 2455, `${raras.toFixed(0)} m²`); ok('entre el alero y 2,6 m por encima', bajo < .01 && sobre < 2.6, sobre.toFixed(2));
// calle: nada plantado en la calzada ni dentro de un edificio lo comprueba calle.py al colocarlo; aquí, que haya de todo y en su sitio
const cal = JSON.parse(readFileSync(new URL('./datos/calle.json', import.meta.url))), cajas = V.map(({ p }) => { const X = p.r[0].map(q => q[0]), Y = p.r[0].map(q => q[1]); return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; }), dentro = (x, y) => V.some(({ p }, i) => x >= cajas[i][0] && x <= cajas[i][1] && y >= cajas[i][2] && y <= cajas[i][3] && p.r.reduce((s, q) => { q.forEach(([ax, ay], i) => { const [bx, by] = q[(i + 1) % q.length]; if (ay > y !== by > y && x < ax + (y - ay) / (by - ay) * (bx - ax)) s = !s; }); return s; }, false));
for (const [k, l] of Object.entries(cal.objetos)) { const m = l.filter(([x, y]) => dentro(x, y)).length; ok(`${k}: fuera de los edificios`, l.length > 50 && m <= l.length * .01, `${l.length}, ${m} dentro`); }
const t = performance.now(), g = edificios(d); console.log(`${g.pos.length / 9} triángulos en ${Math.round(performance.now() - t)} ms`);
} else {
// fachadas de toda la zona: se contrasta con el Catastro punto a punto, sin la rejilla con la que se decidieron
const F = leePlan(JSON.parse(readFileSync(new URL('./datos/fachadas.json', import.meta.url)))), en = (r, x, y) => r.reduce((s, q) => { q.forEach(([ax, ay], i) => { const [bx, by] = q[(i + 1) % q.length]; if (ay > y !== by > y && x < ax + (y - ay) / (by - ay) * (bx - ax)) s = !s; }); return s; }, false);
const suyos = V.map((v, k) => ({ ...v, k })).filter(({ e }) => e.ref.startsWith(F.manzana)), caja = new Map(), hayEn = (x, y) => (caja.get(Math.floor(x / 10) * 1e4 + Math.floor(y / 10)) || []).find(({ p }) => en(p.r, x, y)), techoDe = v => v.e.suelo + alto(v.p.p, d), largo = m => Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), z = (m, f) => m.suelo + (f ? alto(f, d) : 0);
const frente = (m, u, f) => { const l = largo(m), tx = (m.b[0] - m.a[0]) / l, ty = (m.b[1] - m.a[1]) / l; return [m.a[0] + tx * u + ty * f, m.a[1] + ty * u - tx * f]; };
for (const v of suyos) { const X = v.p.r[0].map(q => Math.floor(q[0] / 10)), Y = v.p.r[0].map(q => Math.floor(q[1] / 10)); for (let i = Math.min(...X); i <= Math.max(...X); i++) for (let j = Math.min(...Y); j <= Math.max(...Y); j++) { const q = i * 1e4 + j; caja.has(q) ? caja.get(q).push(v) : caja.set(q, [v]); } }
if (parte === 'fachadas') {
const mide = new Map(); for (const m of F.muros) mide.set(m.k, (mide.get(m.k) || 0) + largo(m));
ok('está vestida toda la zona', F.edificios.length === d.edificios.length && F.edificios.every((e, i) => e.ref === d.edificios[i].ref), `${F.edificios.length} edificios`);
{ const f = new URL('./fuentes/fichas.json', import.meta.url), p = plan(d, lee('cubiertas'), leeBin(), '', existsSync(f) ? lee('../fuentes/fichas') : {}, calzadas()); ok('datos/fachadas.json está al día con las reglas', JSON.stringify(empaca(p)) === JSON.stringify(empaca(F))); }
ok('los muros vestidos son todos', suyos.every(({ p, k }) => Math.abs((mide.get(k) || 0) - p.r.reduce((s, q) => s + per(q), 0)) < .1 + .02 * p.r.flat().length), `${F.muros.length} tramos`);
const conHueco = F.muros.flatMap(m => m.celdas.filter(x => HUECOS.includes(x.z)).map(x => ({ m, x, W: largo(m) / m.n })));
ok('medianeras y muros tapados, ciegos', F.muros.every(m => m.tipo !== 'medianera' && m.tipo !== 'oculto' || !m.celdas.length), `${F.muros.filter(m => m.tipo === 'medianera').length} medianeras`);
let ajenas = 0, tapadas = 0, chocan = 0;
for (const { m, x, W } of conHueco) { const v = hayEn(...frente(m, (x.c + .5) * W, .45)); if (v && v.e.ref !== F.edificios[m.e].ref) ajenas++; if (v && techoDe(v) > z(m, x.f) + .35) tapadas++; if (x.sale) for (const u of [.1, W / 2, W - .1]) for (const f of [.5, 1.1]) { const w = hayEn(...frente(m, x.c * W + u, f)); if (w && techoDe(w) > z(m, x.f) - .3) { chocan++; break; } } }
ok('ningún hueco da a la parcela de otro edificio', ajenas === 0, ajenas); ok('ningún hueco queda detrás de un volumen', tapadas === 0, tapadas); ok('lo que sale del muro no se mete en otro volumen', chocan === 0, `${chocan} de ${conHueco.filter(q => q.x.sale).length}`);
ok('cada tramo visto llega a su última planta y no se salta ninguna', F.muros.every(m => !m.celdas.length || [...Array(m.n).keys()].every(c => { const f = m.celdas.filter(x => x.c === c).map(x => x.f), p = V[m.k].p.p; return f.length === p - m.f0 && f.every((v, i) => v === m.f0 + i); })));
const de = F.edificios.map(() => []); for (const m of F.muros) de[m.e].push(m);
const portales = de.map(l => l.flatMap(m => m.celdas).filter(x => x.z === 'D').length), debe = de.map(l => l.some(m => m.tipo === 'calle' && m.f0 === 0 && largo(m) / m.n >= 2.1));
ok('un portal en cada edificio con un tramo de calle donde quepa', portales.every((n, i) => n === +debe[i]), `${debe.filter(v => !v).length} edificios no dan a la calle`);
{ const calz = calzadas(), malos = conHueco.filter(({ m, x, W }) => 'CE'.includes(x.z) && ![...Array(3).keys()].some(q => { for (let f = .5; f < 30; f += .5) if (calz(...frente(m, largo(m) * [.2, .5, .8][q], f)) !== false) return true; })); ok('todo local tiene una calzada enfrente', malos.length === 0, `${malos.length} de ${conHueco.filter(q => 'CE'.includes(q.x.z)).length}`); }
ok('colegios, naves y comercios, sin balcones, galerías ni ropa', conHueco.every(({ m, x }) => F.edificios[m.e].clase === 'vivienda' || !'BTGM'.includes(x.z) && x.mas !== 'ropa')); ok('colegios y naves, sin locales', conHueco.every(({ m, x }) => !['publico', 'nave'].includes(F.edificios[m.e].clase) || !'CE'.includes(x.z)));
} else {
const A = atlas(), cajaDe = i => { let a = 99, b = -1, c = 99, e = -1; for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) if (A[y * ANCHO * N_PIEZAS + i * ANCHO + x]) { a = Math.min(a, x); b = Math.max(b, x + 1); c = Math.min(c, y); e = Math.max(e, y + 1); } return [a, b, c, e]; }, cajas = Array.from({ length: N_PIEZAS }, (_, i) => cajaDe(i)), abre = new Set(Object.entries(PIEZA).filter(([k]) => /^(ventana|salon|ventanuco|puerta|balconPlano|terrazaPlana|reja|portal|cierre|escaparate|garaje)/.test(k)).map(([, i]) => i));
for (const n of [parte]) {
  const g = construye(F, n), o = g.solido; let fuera = 0, vistos = 0, vueltas = 0, pisos = 0;
  for (let i = 0; i < o.dato.length / 4; i += 4) {
    const [pz, mt] = o.dato.subarray(i * 4, i * 4 + 2), U = [0, 1, 2, 3].map(j => o.uv[(i + j) * 2]), Y = [0, 1, 2, 3].map(j => o.uv[(i + j) * 2 + 1]), N = o.nor.subarray(i * 4, i * 4 + 3), c = cruz(Float32Array.from(o.pos.subarray(i * 3, i * 3 + 9)), 0); if (c[0] * N[0] + c[1] * N[1] + c[2] * N[2] <= 0) vueltas++;
    if (mt === MAT.CALADO || !abre.has(pz)) continue; vistos++; const [a, b, e, f] = cajas[pz], u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...Y), v1 = Math.max(...Y), E = .05;
    if (a > 0 && a < u0 - E || b < ANCHO && b > u1 + E || e < v0 - E && e > 0 || f > v1 + E) fuera++;
  }
  // altura de planta: medida en la geometría, muro a muro
  for (const m of F.muros.filter(m => m.celdas.length && !(VARIANTES[n].ligera && m.tipo === 'luces'))) { const q = construye({ ...F, muros: [{ ...m, celdas: m.celdas.map(x => ({ ...x, z: 'P', mas: undefined, rotulo: 0 })), alero: 0 }] }, n).solido.pos, ys = [...new Set([...q].filter((_, i) => i % 3 === 1).map(v => v.toFixed(2)))].map(Number).sort((a, b) => a - b), quiere = [...new Set([m.pie, ...Array.from({ length: V[m.k].p.p - m.f0 + 1 }, (_, i) => z(m, m.f0 + i))].map(v => v.toFixed(2)))].map(Number).sort((a, b) => a - b); if (ys.length !== quiere.length || ys.some((v, i) => Math.abs(v - quiere[i]) > .02)) pisos++; }
  ok(`${n}: huecos enteros dentro de su paño`, fuera === 0, `${fuera} de ${vistos}`); ok(`${n}: caras hacia fuera`, vueltas === 0, vueltas); ok(`${n}: bajo de ${d.bajo} m y plantas de ${d.planta} m`, pisos === 0, pisos); const tope = { lejos: 280000, lejosGastada: 280000, plana: 500000, relieve: 1100000, gastada: 1100000 }[n]; ok(`${n}: menos de ${tope / 1000}.000 triángulos en toda la zona`, g.info.triangulos < tope, g.info.triangulos);
}
}
}
process.exit(mal ? 1 : 0);
