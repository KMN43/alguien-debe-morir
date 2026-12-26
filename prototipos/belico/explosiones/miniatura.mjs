// La usa para-web.py: pinta los fotogramas de la miniatura, de noche. Los últimos se funden con el primero para que el bucle no salte.
import { readFileSync, writeFileSync } from 'node:fs'; import { receta } from './recetas.js'; import { pinta, pintaMarca } from './pintor.js';
const [dir, ...n] = process.argv.slice(2), [W, H, X, Y, A, B, N] = n.map(Number), dia = readFileSync(dir + '/dia'), pl = readFileSync(dir + '/plano');
const edif = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const i = (y * W + x) * 4, t = pl[i] + pl[i + 1] * 256; return t === 1 || t > 2; };
const o = { ppm: 4.2 / 3.9345, estilo: 'altura', suelo: 'caliza', edif, viento: [2.2, 1.2] };
o.noche = true;
const L = [['artilleria', 52, 40, .2], ['municion', 150, 72, 1.1], ['fosforo', 100, 48, 2.2], ['pesada', 62, 84, 3.3], ['bomba', 140, 40, 4.3]].map(([t, x, y, a], i) => { x += X; y += Y; return { rec: receta(t, edif(x, y) ? 'edificio' : 'tierra', 31 + i * 17), x, y, a }; });
const sale = Buffer.alloc(A * B * 4 * N), FUNDE = 8;
for (let f = 0; f < N; f++) { const d = new Uint8ClampedArray(dia), l = L.map(q => ({ ...q, t: f / 10 - q.a })).filter(q => q.t >= 0);
  for (const q of l) if (q.t > .15) pintaMarca(d, W, H, q.rec, q.x, q.y, o); pinta(d, W, H, l.filter(q => q.t < q.rec.fin), o);
  for (let y = 0; y < B; y++) sale.set(d.subarray(((Y + y) * W + X) * 4, ((Y + y) * W + X + A) * 4), (f * B + y) * A * 4); }
for (let k = 1; k <= FUNDE; k++) for (let i = 0, b = (N - FUNDE + k - 1) * A * B * 4; i < A * B * 4; i++) sale[b + i] += (sale[i] - sale[b + i]) * k / (FUNDE + 1);
writeFileSync(dir + '/sale', sale);
