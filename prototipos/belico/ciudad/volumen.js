// Geometría de la ciudad, sin pantalla. Datos: x al este, y al norte. Escena: x al este, y arriba, z al sur.
import { ShapeUtils, Vector2 } from '../../../juego/web/three.module.min.js';

export const alto = (plantas, d) => d.bajo + d.planta * (plantas - 1);

// Triángulos sueltos con la normal de cada cara: aristas limpias y una sola tanda para toda la ciudad
export function edificios(d, techos = true) { // sin techos cuando los pone tejados.mjs
  const pos = [], nor = [];
  const tri = (a, b, c, n) => { pos.push(...a, ...b, ...c); nor.push(...n, ...n, ...n); };
  for (const e of d.edificios) for (const { p, r } of e.partes) {
    const h = e.suelo + alto(p, d), pie = e.pie, v = r.map(q => q.map(([x, y]) => new Vector2(x, y))), todos = v.flat();
    if (techos) for (const [i, j, k] of ShapeUtils.triangulateShape(v[0], v.slice(1))) {
      const [a, b, c] = [todos[i], todos[j], todos[k]], gira = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0;
      const P = q => [q.x, h, -q.y]; tri(P(a), P(gira ? c : b), P(gira ? b : c), [0, 1, 0]);
    }
    for (const q of r) q.forEach(([x0, y0], i) => { // exterior antihorario y patios al revés: la calle queda siempre a la derecha
      const [x1, y1] = q[(i + 1) % q.length], l = Math.hypot(x1 - x0, y1 - y0), n = [(y1 - y0) / l, 0, (x1 - x0) / l];
      const A = [x0, pie, -y0], B = [x1, pie, -y1], C = [x1, h, -y1], D = [x0, h, -y0];
      tri(A, B, C, n); tri(A, C, D, n);
    });
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor) };
}

// s.fino (verde.py): casillas que llevan su propio relieve a 1 m, seis por seis alturas; sus bordes siguen la recta de la casilla de al lado
export function suelo({ suelo: s }) {
  const gruesos = s.nx * s.ny, pos = new Float32Array((gruesos + (s.fino?.size || 0) * 36) * 3), idx = []; let n = gruesos;
  for (let j = 0; j < s.ny; j++) for (let i = 0; i < s.nx; i++) {
    const k = j * s.nx + i; pos.set([s.x + i * s.paso, s.z[k], -(s.y + j * s.paso)], k * 3);
    const f = s.fino?.get(k); if (f) { for (let b = 0; b < 6; b++) for (let a = 0; a < 6; a++) { const q = n + b * 6 + a; pos.set([s.x + i * s.paso + a, f[b * 6 + a], -(s.y + j * s.paso + b)], q * 3); if (a < 5 && b < 5) idx.push(q, q + 1, q + 6, q + 1, q + 7, q + 6); } n += 36; } else if (i < s.nx - 1 && j < s.ny - 1) idx.push(k, k + 1, k + s.nx, k + 1, k + s.nx + 1, k + s.nx);
  }
  return { pos, idx: new Uint32Array(idx) };
}

const enFino = (f, u, v, malla) => { const i = Math.min(4, u | 0), j = Math.min(4, v | 0), a = u - i, b = v - j, k = j * 6 + i, p = f[k], q = f[k + 1], r = f[k + 6], t = f[k + 7]; return !malla ? (p * (1 - a) + q * a) * (1 - b) + (r * (1 - a) + t * a) * b : a + b < 1 ? p + (q - p) * a + (r - p) * b : t + (r - t) * (1 - a) + (q - t) * (1 - b); };
// Como cota, pero sobre los triángulos que se dibujan (suelo): para lo que tiene que casar con la malla
export function cotaMalla({ suelo: s }, x, y) { const u = Math.min(s.nx - 1.001, Math.max(0, (x - s.x) / s.paso)), v = Math.min(s.ny - 1.001, Math.max(0, (y - s.y) / s.paso)), i = u | 0, j = v | 0, a = u - i, b = v - j, z = (m, n) => s.z[n * s.nx + m], f = s.fino?.get(j * s.nx + i); if (f) return enFino(f, a * 5, b * 5, true); return a + b < 1 ? z(i, j) + (z(i + 1, j) - z(i, j)) * a + (z(i, j + 1) - z(i, j)) * b : z(i + 1, j + 1) + (z(i, j + 1) - z(i + 1, j + 1)) * (1 - a) + (z(i + 1, j) - z(i + 1, j + 1)) * (1 - b); }
export function cota({ suelo: s }, x, y) {
  const u = Math.min(s.nx - 1.001, Math.max(0, (x - s.x) / s.paso)), v = Math.min(s.ny - 1.001, Math.max(0, (y - s.y) / s.paso)), i = u | 0, j = v | 0, a = u - i, b = v - j, z = (m, n) => s.z[n * s.nx + m], f = s.fino?.get(j * s.nx + i); if (f) return enFino(f, a * 5, b * 5, false);
  return (z(i, j) * (1 - a) + z(i + 1, j) * a) * (1 - b) + (z(i, j + 1) * (1 - a) + z(i + 1, j + 1) * a) * b;
}
