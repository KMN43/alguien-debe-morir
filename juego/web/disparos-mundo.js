// Trozos de terreno para el prototipo: un campo de alturas con su material y su dibujo de día. El carro y la trinchera son los de
// verdad (../vehiculos y ../fortificaciones): se lee su relieve, no se tocan.
import { MATS } from './disparos-recorrido.js';
import { escena, planoVacio } from './vehiculos-escena.js';
import { pieza } from './fortificaciones-recetas.js';
import { relieve, ruido, hash } from './fortificaciones-relieve.js';
import { pinta, suelo as campo, capaMapa, ponCapa } from './fortificaciones-pintor.js';
export const PPM = 4, SUBE = .8, SOL = Math.tan(28 * Math.PI / 180);
const COD = Object.fromEntries(MATS.map((k, i) => [k, i]));
export const COL = { pared: [206, 192, 166], teja: [156, 86, 62], hoja: [84, 100, 54], saco: [168, 158, 124], calle: [126, 124, 120], agua: [66, 92, 100] };
export function crea(tam, op = {}) {
  const w = tam[0] * PPM, h = tam[1] * PPM, n = w * h, W = { w, h, mpp: 1 / PPM, tam, suelo: op.suelo || 'caliza', z: new Float32Array(n), mat: new Uint8Array(n), mio: new Uint8Array(n), fy: new Float32Array(n) };
  if (op.carro) { const E = escena(op.carro.clase || 'carro', 'intacto', 1, { tam, x: op.carro.x, y: op.carro.y, ang: op.carro.ang ?? 90, estado: 'frio', suelo: W.suelo, sal: op.sal || 5 }); W.d = new Uint8ClampedArray(E.d); for (let i = 0; i < n; i++) { W.z[i] = Math.max(0, E.R.z[i]); if (E.R.mat[i] >= 32 && E.R.z[i] > .3) W.mat[i] = COD.blindaje; } }
  else W.d = campo(w, h, W.suelo, op.sal || 5);
  for (const p of op.piezas || []) { const P = pieza(p.id, p.semilla || 1, { suelo: W.suelo }), R = relieve(P), x0 = p.x * PPM, y0 = p.y * PPM; ponCapa(W.d, w, h, capaMapa(R, .25), x0, y0); for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) { const X = x + x0, Y = y + y0; if (X >= 0 && Y >= 0 && X < w && Y < h) W.z[Y * w + X] = Math.max(-2, R.z[y * R.w + x] - (R.hoyo[y * R.w + x] || 0)); } }
  const pon = (x, y, z, m) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; W.z[i] = z; W.mat[i] = COD[m]; W.mio[i] = 1; }, rect = ([x, y, a, b], f) => { for (let j = Math.round(y * PPM); j < (y + b) * PPM; j++) for (let i = Math.round(x * PPM); i < (x + a) * PPM; i++) f(i, j); };
  const llano = (m, c) => (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x, g = m === 'agua' ? .94 + .1 * ruido(x / 9, y / 3) + (hash(x >> 2, y) < .02 ? .12 : 0) : .93 + hash(x, y) * .1 + (ruido(x / 14, y / 14) - .5) * .12; W.mat[i] = COD[m]; for (let k = 0; k < 3; k++) W.d[i * 4 + k] = c[k] * g; };
  for (const q of op.calles || []) rect(q, llano('calle', COL.calle));
  for (const [cx, cy, a, b] of op.charcas || []) rect([cx - a, cy - b, 2 * a, 2 * b], (x, y) => { if (Math.hypot((x / PPM - cx) / a, (y / PPM - cy) / b) + (ruido(x / 11, y / 11) - .5) * .25 < .95) llano('agua', COL.agua)(x, y); });
  for (const q of op.casas || []) rect(q, (x, y) => pon(x, y, q[4], 'tejado'));
  for (const q of op.tapias || []) rect(q, (x, y) => pon(x, y, q[4], 'muro'));
  for (const q of op.sacos || []) rect(q, (x, y) => pon(x, y, q[4] - (hash(x >> 2, y >> 1) < .15 ? .12 : 0), 'sacos'));
  for (const [cx, cy, R, alto] of op.matas || []) rect([cx - R, cy - R, 2 * R, 2 * R], (x, y) => { const q = Math.hypot(x / PPM - cx, y / PPM - cy) / R + (ruido(x / 3, y / 3) - .5) * .5; if (q < .9) pon(x, y, alto * Math.sqrt(1 - q * q * .9) * (.85 + hash(x, y) * .25), 'hojas'); });
  dibuja(W); return W; }
// lo que sube, sube en pantalla; de norte a sur, para que lo de delante tape. fy: qué fila del mundo se ve en cada píxel
function dibuja(W) { const { w, h, z, mat, mio, d, fy } = W, alza = SUBE * PPM;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; fy[i] = y; let s = 0; for (let k = 1; k < 48 && !s; k++) { const X = x - k, Y = y - k; if (X < 0 || Y < 0) break; const j = Y * w + X; if (mio[j] && z[j] - z[i] > k * 1.414 / PPM * SOL) s = 1; } if (s && !mio[i]) { d[i * 4] *= .56; d[i * 4 + 1] *= .59; d[i * 4 + 2] *= .67; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = z[i]; if (a <= .3) continue; const sur = y + 1 < h ? Math.max(0, z[i + w]) : 0, y1 = Math.round(y - a * alza), y2 = Math.max(y1, Math.min(y, Math.round(y - Math.min(a, sur) * alza))); const m = MATS[mat[i]], g = hash(x, y);
    for (let Y = Math.max(0, y1); Y <= y2; Y++) { const j = Y * w + x; fy[j] = y; if (!mio[i]) continue; const arriba = Y === y1, alt = (y - Y) / alza; let c, f;
      if (m === 'tejado') { if (arriba) { const borde = z[i - w] < a - 1 || z[i - 1] < a - 1; c = COL.teja; f = (y % 3 === 0 ? .82 : 1) * (.9 + g * .16) * (borde ? 1.15 : 1); } else { c = COL.pared; const hueco = alt > 1 && alt < 2.2 && x % 22 > 8 && x % 22 < 13; f = hueco ? .24 : (.68 + hash(x >> 1, Y) * .06) * (alt < .4 ? .82 : 1); } }
      else if (m === 'muro') { c = COL.pared; f = arriba ? 1.04 + g * .08 : .66 + hash(x >> 1, Y) * .08; }
      else if (m === 'sacos') { c = COL.saco; const junta = (x + (Math.floor(Y / 2) % 2) * 2) % 4 === 0; f = arriba ? (junta ? .86 : 1.12) : junta ? .5 : .74; }
      else { c = COL.hoja; const luz = z[i] - (z[i - w - 1] || 0); f = .72 + g * .3 + Math.max(-.2, Math.min(.35, luz * .35)); }
      for (let k = 0; k < 3; k++) d[j * 4 + k] = c[k] * f; } } }
export function toca(W, px, py) { const x = Math.max(0, Math.min(W.w - 1, Math.floor(px))), y = Math.max(0, Math.min(W.h - 1, Math.floor(py))), f = W.fy[y * W.w + x]; return [(x + .5) / PPM, (f + .5) / PPM, Math.max(0, (f - y) / (SUBE * PPM))]; }

// una muestra de 24 × 18 m por superficie: el mundo, a dónde se apunta y desde dónde (siempre del suroeste, para ver la cara que recibe)
export const MUESTRAS = {
  tierra:   { op: {}, a: [12, 9, 0], de: [-22, 44, 6] },
  calle:    { op: { calles: [[0, 4, 24, 10]] }, a: [12, 9, 0], de: [-22, 44, 6] },
  agua:     { op: { charcas: [[12, 9, 10.5, 7.5]] }, a: [12, 9, 0], de: [-22, 44, 8] },
  muro:     { op: { casas: [[3, 3, 18, 7, 4]] }, a: [12, 10, 1.7], de: [-14, 50, 1.6] },
  tejado:   { op: { casas: [[4, 6, 16, 8, 3.5]] }, a: [12, 10, 3.5], de: [-18, 48, 34] },
  hojas:    { op: { matas: [[9, 11, 2.6, 2.4], [13, 8.5, 3, 3], [16.5, 11, 2, 1.8]] }, a: [12.5, 9.5, 1.3], de: [-18, 46, 1.6] },
  sacos:    { op: { sacos: [[7, 9, 10, .75, 1.1], [7, 6, .75, 3, 1.1], [16.25, 6, .75, 3, 1.1]] }, a: [12, 9.8, .6], de: [-18, 46, 1.5] },
  blindaje: { op: { carro: { x: 12, y: 10, ang: 80 } }, a: [12, 10.5, 1.3], de: [-18, 48, 2] } };
export const muestra = sup => crea([24, 18], MUESTRAS[sup].op);
export const ESCENA = { tam: [80, 50], op: { sal: 9, carro: { x: 63, y: 17, ang: 250 }, piezas: [{ id: 'nido', x: 3, y: 27, semilla: 3 }], calles: [[37, 0, 6, 50]], casas: [[20, 8, 13, 8, 5], [47, 35, 11, 7, 3.5]], tapias: [[46, 24, 15, .25, 2]], sacos: [[62, 31, 7, .75, 1.1]], charcas: [[70, 41, 7, 5]], matas: [[48, 10, 2.6, 2.6], [51.5, 12, 2, 2], [30, 25, 2.4, 2.2], [75, 28, 2.2, 2.4]] },
  desde: { ligera: [15, 36, 1.2], pesada: [30, 45, 2.2] }, blancos: [[63, 18.5, 1.3], [53, 24.3, 1.3], [52, 42, 1.6], [65, 31.8, .7], [70, 41, 0], [28, 16, 1.6], [48, 11, 1.4], [57, 30, 0], [40, 12, 0]] };
