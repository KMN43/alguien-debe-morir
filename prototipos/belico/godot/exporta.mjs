// Saca de los módulos de la web (sin tocarlos) lo que necesita la prueba de Godot: relieve, materiales, ruidos, paletas, malla del T-90, explosiones y recorridos de referencia.
// node exporta.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
const aqui = dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1')).replaceAll('%20', ' '), WEB = resolve(aqui, '../../../juego/web'), de = f => import(pathToFileURL(resolve(WEB, f)).href);
const sale = (n, a) => writeFileSync(resolve(aqui, 'datos', n), typeof a === 'string' ? a : Buffer.from(a.buffer, a.byteOffset, a.byteLength)); mkdirSync(resolve(aqui, 'datos'), { recursive: true }); mkdirSync(resolve(aqui, 'ref'), { recursive: true });
const T = await de('escena-terreno.js'), F = await de('fortificaciones-relieve.js'), MA = await de('escena-marcha.js'), X = await de('explosiones-recetas.js'), { MODELOS, Pieza } = await de('vehiculos-modelos3d.js'), { RAMPAS } = await de('vehiculos-volumen.js'), { vehiculo } = await de('vehiculos-recetas.js'), V3 = await de('vehiculos-3d.js'), E3 = await de('explosiones-pintor.js'), { default: MAPAS } = await de('vehiculos-texturas3d.js');
// las paletas del pintor no se exportan: se carga una copia en memoria que sí
const abre = f => import('data:text/javascript;base64,' + Buffer.from(readFileSync(resolve(WEB, f), 'utf8').replace(/from '\.\/([^']+)'/g, (_, m) => `from '${pathToFileURL(resolve(WEB, m)).href}'`) + '\nexport { MAT as _MAT, PARED as _PARED, RED as _RED, PAPELES as _PAPELES };').toString('base64'));
const PF = await abre('fortificaciones-pintor.js');
const { W, H, PPM, AMBIENTES } = T, n = W * H, amb = AMBIENTES.find(a => a.id === 'normal-dia'), ter = new T.Terreno(amb), R = F.relieve(ter.P, 1 / PPM), lim = v => Math.max(0, Math.min(255, Math.round(v)));
const A = new Uint8Array(n * 4), B = new Uint8Array(n * 4), G = new Uint8Array(n * 4), N1 = new Uint8Array(n * 4), N2 = new Uint8Array(n * 4), { hash, ruido } = F;
let ceniza = 0, tonoMin = 9, tonoMax = -9, hoyoMax = 0, distMin = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, j = i * 4, Xm = x / PPM, Ym = y / PPM, cX = (x + .5) / PPM, cY = (y + .5) / PPM; ceniza += R.ceniza[i] > 0; tonoMin = Math.min(tonoMin, R.tono[i]); tonoMax = Math.max(tonoMax, R.tono[i]); hoyoMax = Math.max(hoyoMax, R.hoyo[i]); distMin = Math.min(distMin, R.dist[i]);
  A.set([R.mat[i] * 8, lim((R.tono[i] + 1) / 3 * 255), lim(R.pisoteo[i] * 255), lim(R.polvo[i] * 255)], j);
  B.set([R.red[i] * 40, lim(R.hoyo[i] / 4 * 255), lim(-R.dist[i] / 4 * 255), ((R.vuela[i] ? 1 : 0) + (R.cuenco[i] ? 2 : 0) + (R.tierra[i] > .07 ? 4 : 0)) * 16], j);
  G.set([lim(hash(x + R.semilla, y) * 255), lim(hash((x >> 1) + 7, (y >> 1) + R.semilla) * 255), lim(E3.hash(x >> 1, y >> 1) * 255), lim(ruido(cX * 1.3 + 5, cY * 1.3 + 9) * 255)], j);
  N1.set([ruido(Xm * 1.6, Ym * 1.6 + 60), ruido(Xm * 2.7, Ym * 2.7 + 11), ruido(Xm * 1.9 + 40, Ym * 1.9), ruido(Xm * .5 + 17, Ym * .5)].map(v => lim(v * 255)), j);
  N2.set([lim(ruido(cX * 2, cY * 2) * 255), 0, 0, 255], j); }
const z = Float32Array.from(R.z); sale('z.bin', z); sale('a.bin', A); sale('b.bin', B); sale('campo.bin', new Uint8Array(ter.campo)); sale('g.bin', G); sale('n1.bin', N1); sale('n2.bin', N2);
// paletas: una fila por rampa, 8 tonos
const P = new Uint8Array(8 * 64 * 4), fila = (k, r) => { for (let i = 0; i < 8; i++) P.set([...(r[Math.min(i, r.length - 1)]).map(lim), r.length], (k * 8 + i) * 4); };
for (const [m, r] of Object.entries(PF._MAT)) fila(+m, r); fila(20, PF.TIERRA[amb.suelo]); fila(21, PF._PARED[amb.suelo]); fila(22, PF._RED); PF._PAPELES.forEach((p, i) => P.set([...p, 255], ((23 + (i >> 3)) * 8 + (i & 7)) * 4)); Object.values(RAMPAS).forEach((r, i) => fila(28 + i, r)); sale('paleta.bin', P);
// malla del T-90, con el mismo sorteo que Escena.arma()
const M = MODELOS.t90, al = X.azar(1 * 71 + 5), op = { sinOruga: 0, vacio: false, abiertas: false }; const pieza = g => { if (g instanceof Pieza) g = g.geometria(); if (g.index) g = g.toNonIndexed(); const a = g.attributes; return { pos: a.position.array, nor: a.normal.array, mt: a.mt.array, n: a.position.count }; };
const malla = {}; for (const [k, f] of [['casco', () => M.casco(op, al)], ['torre', () => M.torre(op)]]) { const g = pieza(f()), v = new Float32Array(g.n * 8); for (let i = 0; i < g.n; i++) v.set([g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2], g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2], g.mt[i * 2], g.mt[i * 2 + 1]], i * 8); sale(`t90-${k}.bin`, v); malla[k] = g.n; }
const V = vehiculo('carro', 'intacto', 1, { x: 0, y: 0, ang: 0, estado: 'frio', pintura: 'oliva', molde: 1, modelo: () => ({ L: M.L, W: M.W, aro: M.aro, za: M.za, fino: true }) });
const marcos = V.marcos.map(f => ({ x: f.x, y: f.y, z: f.z, ang: f.ang, torre: !!f.torre }));
const mapa = {}; for (const k of ['casco1', 'torre1']) { const q = MAPAS[k]; sale(`mapa-${k}.bin`, Uint8Array.from(Buffer.from(q.d, 'base64'))); mapa[k] = { w: q.w, h: q.h, a0: q.a0, b0: q.b0, ppm: q.ppm }; }
// recorridos: misma marcha de la web, sin obstáculos
const rutas = [[20, 20, 90, 80, 20], [20, 20, 270, 80, 40], [50, 50, 0, 50, 90], [30, 30, 45, 36, 31], [100, 100, 200, 40, 30]].map(([x, y, ang, X1, Y1]) => { const S = MA.nueva(x, y, ang); MA.ordena(S, X1, Y1); const l = []; let fin = null, k = 0; while (!fin && k < 6000) { fin = MA.paso(S); if (k % 30 === 0) l.push([S.x, S.y, S.ang, S.iz, S.de]); k++; } return { orden: [x, y, ang, X1, Y1], pasos: k, fin, final: [S.x, S.y, S.ang, S.siz, S.sde], cada30: l }; });
const explosiones = {}; for (const t of ['mortero', 'artilleria', 'pesada', 'bomba']) explosiones[t] = [31, 62, 93].map(s => X.receta(t, 'tierra', s));
sale('datos.json', JSON.stringify({ W, H, PPM, edad: R.edad, malla, marcos, mapa, rampas: Object.keys(RAMPAS), tramos: ter.tramos.map(q => [q.x, q.y]), rutas, explosiones }));
// la imagen de la web, para comparar el suelo
sale('../ref/terreno-web.rgba', new Uint8Array(ter.d));
console.log({ W, H, ceniza, tonoMin, tonoMax, hoyoMax, distMin, edad: R.edad, malla, marcos, rutas: rutas.map(r => [r.pasos, r.fin]), exp: Object.entries(explosiones).map(([k, l]) => l.map(r => `${k} b${r.bolas.length} e${r.eyecta.length} br${r.brasas.length} c${r.chispas.length} d${r.destellos.length} R${r.crater?.R} fin${r.fin}`)[0]) }, JSON.stringify(explosiones.artilleria[0]).length, Object.keys(explosiones.artilleria[0]).join());
// lo que cada explosión deja en el suelo: se pinta sobre negro y sobre blanco, y de ahí salen el color que añade y cuánto suelo queda
const LD = 400, calco = (rec, n) => { const lado = c => { const d = new Uint8ClampedArray(LD * LD * 4).fill(c), o = { ppm: PPM, suelo: amb.suelo }, r = { ...rec, crater: null }; E3.pintaMarca(d, LD, LD, r, LD / 2, LD / 2, o); E3.pintaCaido(d, LD, LD, r, LD / 2, LD / 2, Infinity, o); return d; }, ne = lado(0), bl = lado(255), o = new Uint8Array(LD * LD * 4); for (let i = 0; i < o.length; i += 4) { const q = (bl[i] + bl[i + 1] + bl[i + 2] - ne[i] - ne[i + 1] - ne[i + 2]) / 3; o.set([ne[i], ne[i + 1], ne[i + 2], 255 - lim(q)], i); } sale(n, o); };
for (const [t, l] of Object.entries(explosiones)) l.forEach((r, i) => calco(r, `calco-${t}-${i}.bin`));
