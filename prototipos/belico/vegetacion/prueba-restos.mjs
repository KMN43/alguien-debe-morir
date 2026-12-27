// Comprueba los restos sin pantalla: node prueba-restos.mjs [val|yesos|soto]
import { Terreno, AMBIENTES } from '../../../juego/web/escena-terreno.js'; import { relieve } from '../../../juego/web/fortificaciones-relieve.js';
import { siembra, lejos, PAISAJES, W, H, PPM } from './siembra.js';
const id = process.argv[2] || 'val', q = PAISAJES[id], ter = new Terreno(AMBIENTES.find(a => a.id === 'normal-dia')), R = relieve(ter.P, .25), D = lejos(R); let n = 0, mal = 0; const ok = (c, t) => { n++; if (!c) { mal++; console.log('MAL', t); } };
const A = siembra(q, 7, ter, R, D), B = siembra(q, 7, ter, R, D), C = siembra({ ...q, vehiculos: 0, cascotes: 0, municion: 0, basura: 0 }, 7, ter, R, D), r = A.restos;
ok(JSON.stringify(r) === JSON.stringify(B.restos) && A.suelo.every((v, i) => v === B.suelo[i]), 'misma semilla, distintos restos');
ok(r.vehiculos.length === q.vehiculos, `vehículos ${r.vehiculos.length} de ${q.vehiculos}`); ok(r.cascotes.length === q.cascotes, `cascotes ${r.cascotes.length} de ${q.cascotes}`); ok(r.tiros.length > 5 && r.basura.length > 60, `poca munición o basura: ${r.tiros.length}, ${r.basura.length}`);
ok(!C.restos.vehiculos.length && !C.restos.tiros.length && !C.restos.basura.length && !C.restos.cascotes.length, 'a cero quedan restos');
const P = siembra({ ...q, piedras: .05, matas: .1 }, 7, ter, R, D).restos.vehiculos; ok(JSON.stringify(P) === JSON.stringify(r.vehiculos), 'piedras y matas mueven los vehículos');
let pisa = 0; for (let i = 0; i < W * H; i++) if (R.mat[i]) for (let c = 0; c < 3; c++) if (A.suelo[i * 4 + c] !== C.suelo[i * 4 + c]) pisa++; ok(!pisa, `${pisa} valores cambiados dentro de la obra`);
const en = (v, p, m) => { const X = p.x - v.x, Y = p.y - v.y; return Math.abs(X * Math.sin(v.ang) - Y * Math.cos(v.ang)) < v.largo / 2 + m && Math.abs(X * Math.cos(v.ang) + Y * Math.sin(v.ang)) < v.ancho / 2 + m; };
for (const v of r.vehiculos) { ok(D[(v.y * PPM | 0) * W + (v.x * PPM | 0)] >= 9, `${v.modelo} encima de la trinchera`); ok(![...A.arboles, ...A.matas].some(p => en(v, p, .5)), `planta dentro de ${v.modelo}`); }
const clave = p => p.x.toFixed(3) + ',' + p.y.toFixed(3), antes = new Set(C.arboles.map(clave)); ok(A.arboles.every(p => antes.has(clave(p))), 'los restos mueven árboles'); ok(A.arboles.length > C.arboles.length * .97, 'los restos quitan demasiados árboles');
console.log(id, r.vehiculos.map(v => `${v.modelo}/${v.dano} a ${D[(v.y * PPM | 0) * W + (v.x * PPM | 0)].toFixed(0)} m`).join(', '), '|', r.cascotes.length, 'cascotes', r.tiros.length, 'puestos', r.basura.length, 'basuras'); console.log(`${n} comprobaciones, ${mal} mal`); process.exit(mal ? 1 : 0);
