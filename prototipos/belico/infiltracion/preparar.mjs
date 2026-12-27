// node preparar.mjs: calcula sobre el terreno real de Pastriz las rutas y quién te ve en cada una → tabla.js
// Las rutas (Dijkstra que huye de la vista) y la exposición son las de ../terreno/movimiento.html, con vista de noche.
import fs from 'node:fs';
import { cargarTerreno, visibilidad } from '../terreno/vision.js';
import { LUGARES, IDS, PUESTOS, VECINOS, lejos } from './lugares.js';
const dir = new URL('../terreno/datos/41-6204-0-7843/', import.meta.url);
const T = await cargarTerreno(async (n, bin) => { const b = fs.readFileSync(new URL(n, dir)); return bin ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b.toString('utf8'); });
const { W, H, mpp } = T, N = W * H;
const VEL = { rapido: 1.4, cubierto: .3 }, ALTO = { rapido: 1.7, cubierto: .4 }, LLAMA = { rapido: 1, cubierto: .1 }, PESO = { rapido: 0, cubierto: 25 };
const NOCHE = { patrulla: 90, puesto: 200 };   // metros a los que la vista vale la mitad: de noche se ve mucho menos; los puestos llevan térmica
const anda = i => isFinite(T.coste_pie[i]) && T.edificio[i] < 0;
function libre(p) { for (let r = 0; r < 30; r++) for (let a = 0; a < 24; a++) { const x = Math.round(p.x + r * Math.cos(a * .2618)), y = Math.round(p.y + r * Math.sin(a * .2618)); if (x >= 0 && y >= 0 && x < W && y < H && anda(y * W + x)) return { x, y }; } throw new Error('sin sitio'); }
const SITIO = Object.fromEntries(IDS.map(k => [k, libre(LUGARES[k])]));
const OBS = [...IDS.map(k => ({ ...SITIO[k], h: 1.7, ref: NOCHE.patrulla })), ...PUESTOS.map(p => ({ ...p, ref: NOCHE.puesto }))];
const EXP = {};
for (const modo of ['rapido', 'cubierto']) EXP[modo] = OBS.map(o => { const { vis } = visibilidad(T, o.x, o.y, o.h, ALTO[modo]), e = new Float32Array(N); for (let i = 0; i < N; i++) if (vis[i] > 0) e[i] = vis[i] * LLAMA[modo] / (1 + (Math.hypot(i % W - o.x, (i / W | 0) - o.y) * mpp / o.ref) ** 2); return e; });
const seg = (i, m) => anda(i) ? mpp * T.coste_pie[i] / VEL[m] : Infinity;
function ruta(a, b, m) {
  const fijo = i => { let v = 0; for (let k = IDS.length; k < OBS.length; k++) v += EXP[m][k][i]; return v; }, w = i => seg(i, m) * (1 + PESO[m] * fijo(i));
  const s = a.y * W + a.x, fin = b.y * W + b.x, D = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), hecho = new Uint8Array(N), M = [[0, s]]; D[s] = 0;
  const mete = v => { M.push(v); let k = M.length - 1; while (k) { const p = k - 1 >> 1; if (M[p][0] <= M[k][0]) break; [M[p], M[k]] = [M[k], M[p]]; k = p; } };
  const saca = () => { const r = M[0], u = M.pop(); if (M.length) { M[0] = u; let k = 0; for (;;) { const l = 2 * k + 1; let q = k; if (l < M.length && M[l][0] < M[q][0]) q = l; if (l + 1 < M.length && M[l + 1][0] < M[q][0]) q = l + 1; if (q === k) break; [M[k], M[q]] = [M[q], M[k]]; k = q; } } return r; };
  while (M.length) { const [d, u] = saca(); if (hecho[u]) continue; hecho[u] = 1; if (u === fin) break; const x = u % W, y = u / W | 0, pu = w(u);
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy, v = Y * W + X; if ((!dx && !dy) || X < 0 || Y < 0 || X >= W || Y >= H || !anda(v)) continue; const nd = d + (pu + w(v)) / 2 * Math.hypot(dx, dy); if (nd < D[v]) { D[v] = nd; prev[v] = u; mete([nd, v]); } } }
  if (!isFinite(D[fin])) return null;
  const c = []; for (let u = fin; u >= 0; u = prev[u]) c.push(u); c.reverse();
  const visto = OBS.map(() => 0); let s0 = 0; const p = [], e = [];
  c.forEach((u, k) => { const t = seg(u, m) * (k ? Math.hypot(u % W - c[k - 1] % W, (u / W | 0) - (c[k - 1] / W | 0)) : 0); s0 += t; OBS.forEach((_, o) => { visto[o] += t * EXP[m][o][u]; }); if (k % 4 === 0 || k === c.length - 1) { p.push(u % W, u / W | 0); e.push(Math.round(Math.min(.99, fijo(u) / LLAMA[m]) * 9)); } });
  return { min: Math.round(s0 / 60), v: visto.map(x => +x.toFixed(1)), p, e: e.join('') };
}
const rutas = {};
for (const a of IDS) for (const b of IDS) { if (a === b) continue; for (const m of ['rapido', 'cubierto']) if (m === 'rapido' ? lejos(a, b) <= 2 : VECINOS[a].includes(b)) { const r = ruta(SITIO[a], SITIO[b], m); if (!r) throw new Error(`sin ruta ${a} ${b}`); rutas[`${a}>${b}:${m}`] = r; } }
// Qué lugares ve el dron (50 m de alto, 400 m de alcance) si vuela sobre cada uno
const dron = {};
for (const a of IDS) { const o = SITIO[a], { vis } = visibilidad(T, o.x, o.y, 50, 1.7, { alcance: 400 }); dron[a] = IDS.filter(b => { const q = SITIO[b]; let m = 0; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) m = Math.max(m, vis[(q.y + y) * W + q.x + x] || 0); return m > .25; }); }
fs.writeFileSync(new URL('tabla.js', import.meta.url), '// Generado por preparar.mjs: no lo edites a mano.\nexport default ' + JSON.stringify({ sitio: SITIO, rutas, dron }) + ';\n');
for (const [k, r] of Object.entries(rutas)) if (/^(mejanas|movera|plaza|medico|pilar)/.test(k)) console.log(k.padEnd(28), `${r.min} min`.padEnd(8), 'puestos', r.v.slice(IDS.length).join(' / ').padEnd(22), 'patrullas', r.v.slice(0, IDS.length).join(' '));
console.log(dron);
