// Comprobaciones de la visibilidad sobre el terreno generado. Antes: python terreno.py
//   node prueba.mjs [mapa]     (por defecto, Pastriz: 41-6204-0-7843)
import { readFile } from 'node:fs/promises';
import { cargarTerreno, visibilidad, ALTURAS } from './vision.js';

const mapa = process.argv[2] || '41-6204-0-7843';
const dir = new URL(`./datos/${mapa}/`, import.meta.url);
console.log(`Mapa ${mapa}`);
const T = await cargarTerreno(async (n, bin) => bin ? (await readFile(new URL(n, dir))).buffer.slice(0) : readFile(new URL(n, dir), 'utf8'));
const { W, H, mpp } = T, ID = Object.fromEntries(T.meta.suelos.map((s, i) => [s.clave, i]));
let fallos = 0;
const exige = (c, t) => { console.log((c ? '  ✔ ' : '  ✘ ') + t); if (!c) fallos++; };
let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const celda = f => { for (;;) { const i = Math.floor(azar() * W * H); if (f(i)) return i; } };
const xy = i => [i % W, (i / W) | 0];

// 1. Velocidad
let t0 = performance.now();
const campo = celda(i => T.tipo[i] === ID.campo && T.escalon[i] === 0);
visibilidad(T, ...xy(campo), ALTURAS.de_pie, ALTURAS.de_pie);
const ms = performance.now() - t0;
exige(ms < 1500, `una vista entera tarda ${ms.toFixed(0)} ms`);

// 2. Un dron a 150 m ve casi todo el campo abierto cerca; lejos, mirando de lado, los árboles y casas le tapan más
const dron = visibilidad(T, W / 2, H / 2, ALTURAS.dron_150, ALTURAS.de_pie).vis;
// celdas a menos de 30 m de un edificio (en ciudad, los bloques tapan aunque el dron mire casi en vertical)
const cerca30 = new Uint8Array(W * H), R30 = Math.round(30 / mpp);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (T.alto_solido[y * W + x] > 0)
  for (let dy = -R30; dy <= R30; dy += 2) for (let dx = -R30; dx <= R30; dx += 2) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) cerca30[Y * W + X] = 1; }
const anillo = (r0, r1) => { let a = 0, v = 0; for (let i = 0; i < W * H; i++) { if (T.tipo[i] !== ID.campo || cerca30[i]) continue;
  const d = Math.hypot(i % W - W / 2, ((i / W) | 0) - H / 2) * mpp; if (d >= r0 && d < r1) { a++; if (dron[i] > 0.9) v++; } } return v / a; };
const cerca = anillo(0, 200), lejos = anillo(1000, 2000);
exige(cerca > 0.97, `un dron a 150 m ve el ${(100 * cerca).toFixed(1)} % del campo abierto a menos de 200 m y sin edificios a 30 m`);
exige(lejos < cerca, `a 1-2 km ve menos (${(100 * lejos).toFixed(1)} %): mira de lado y los árboles tapan`);

// 3. Bajo los árboles, el dron ve poco
let bajo = 0, nb = 0;
for (let i = 0; i < W * H; i++) if (T.tipo[i] === ID.arbolado) { nb++; bajo += dron[i]; }
exige(nb === 0 || bajo / nb < 0.3, `bajo los árboles el dron ve de media ${(bajo / Math.max(1, nb)).toFixed(2)}`);

// 4. Detrás de un edificio grande no se ve a ras de suelo
let tapados = 0, casos = 0;
for (let n = 0; n < 40; n++) {
  const e = celda(i => T.alto_solido[i] >= 6);
  const [ex, ey] = xy(e);
  // observador a 60 m de un lado, objetivo justo al otro lado, en línea
  const a = azar() * Math.PI * 2, dO = 60 / mpp;
  const ox = Math.round(ex + Math.cos(a) * dO), oy = Math.round(ey + Math.sin(a) * dO);
  if (ox < 0 || oy < 0 || ox >= W || oy >= H || T.alto_solido[oy * W + ox] > 0) continue;
  let tx = ex, ty = ey, k = 0;
  while (k++ < 40 && T.alto_solido[ty * W + tx] > 0) { tx = Math.round(ex - Math.cos(a) * k); ty = Math.round(ey - Math.sin(a) * k); }
  if (tx < 0 || ty < 0 || tx >= W || ty >= H || T.alto_solido[ty * W + tx] > 0) continue;
  const v = visibilidad(T, ox, oy, ALTURAS.de_pie, ALTURAS.de_pie, { alcance: 400 });
  casos++; if (v.vis[ty * W + tx] === 0) tapados++;
}
exige(casos >= 15 && tapados / casos > 0.85, `detrás de un edificio no te ven a ras de suelo (${tapados} de ${casos})`);

// 5. Simetría: si A ve a B de pie, B ve a A de pie (con terreno y edificios; la vegetación aparte)
let sim = 0, ns = 0;
for (let n = 0; n < 30; n++) {
  const a = celda(i => T.tipo[i] === ID.campo || T.tipo[i] === ID.camino), b = celda(i => T.tipo[i] === ID.campo || T.tipo[i] === ID.camino);
  const vab = visibilidad(T, ...xy(a), ALTURAS.de_pie, ALTURAS.de_pie).vis[b] > 0;
  const vba = visibilidad(T, ...xy(b), ALTURAS.de_pie, ALTURAS.de_pie).vis[a] > 0;
  ns++; if (vab === vba) sim++;
}
exige(sim / ns >= 0.9, `la vista es recíproca en ${sim} de ${ns} parejas`);

// 6. Un escalón de 1 m tapa a alguien tumbado, no a alguien de pie (observador lejano en el bancal de arriba)
let tumbadoOculto = 0, dePieVisto = 0, ne = 0;
for (let n = 0; n < 400 && ne < 25; n++) {
  const e = celda(i => T.escalon[i] >= 0.8 && T.escalon[i] <= 1.5 && T.tipo[i] === ID.campo);
  const [ex, ey] = xy(e), r = T.escalon_rumbo[e] * Math.PI / 180;
  const dO = 150 / mpp, ox = Math.round(ex + Math.sin(r) * dO), oy = Math.round(ey - Math.cos(r) * dO);
  if (ox < 0 || oy < 0 || ox >= W || oy >= H || T.alto_solido[oy * W + ox] > 0 || T.alto_vegetacion[oy * W + ox] > 0) continue;
  const pie = visibilidad(T, ox, oy, ALTURAS.de_pie, ALTURAS.de_pie, { alcance: 200 }).vis[e];
  if (pie === 0) continue;   // lo tapa otra cosa: no sirve para la prueba
  ne++; dePieVisto++;
  if (visibilidad(T, ox, oy, ALTURAS.de_pie, ALTURAS.tumbado, { alcance: 200 }).vis[e] === 0) tumbadoOculto++;
}
if (ne < 10) console.log(`  · escalones: solo ${ne} casos limpios, no se comprueba`); else exige(tumbadoOculto / ne >= 0.6, `a pie de un escalón de ~1 m, tumbado no te ven a 150 m (${tumbadoOculto} de ${ne}; de pie sí)`);

// 7. Desde una ventana del primer piso se ve la calle de delante (el propio edificio no tapa)
let ventanas = 0, nv = 0;
for (let n = 0; n < 2000 && nv < 20; n++) {
  const e = celda(i => T.alto_solido[i] >= 6);
  const [ex, ey] = xy(e);
  const calle = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (ey + b) * W + ex + a).find(j => T.tipo[j] === ID.calle);
  if (calle === undefined) continue;
  nv++; if (visibilidad(T, ex, ey, ALTURAS.ventana_1, ALTURAS.de_pie, { alcance: 50 }).vis[calle] > 0) ventanas++;
}
exige(nv >= 10 && ventanas === nv, `desde una ventana del primer piso se ve la calle de delante (${ventanas} de ${nv})`);

console.log(fallos ? `\n${fallos} comprobaciones fallan` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
