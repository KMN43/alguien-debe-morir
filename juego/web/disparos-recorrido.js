// De dónde a dónde va cada proyectil y qué encuentra. Solo necesita un mundo con { w, h, mpp, z, mat } (z: altura en metros de lo
// que haya en cada celda; mat: nombre de superficie por índice en MATS). Si además hay algo con forma propia (un vehículo en volumen), el mundo lleva
// choca(ax, ay, az, bx, by, bz) → null o { f: parte del tramo, p, n, sup, ...cuerpo }: lo que se toca primero entre dos puntos. Fuera del mundo, suelo llano y vacío.
import { ARMAS, SUPERFICIES, superficie, impacto, fogonazo, azar } from './disparos-recetas.js';
export const MATS = Object.keys(SUPERFICIES), G = 9.8, PASO = .2;
const HOJAS = MATS.indexOf('hojas'), TEJADO = MATS.indexOf('tejado');
const celda = (W, x, y) => { const i = Math.floor(x / W.mpp), j = Math.floor(y / W.mpp); return i < 0 || j < 0 || i >= W.w || j >= W.h ? -1 : j * W.w + i; };
export const altura = (W, x, y) => { const c = celda(W, x, y); return c < 0 ? 0 : W.z[c]; };
const norma = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); }, pto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// la cara que se toca: de lado, hacia donde no hay obstáculo a esa altura; por arriba, según la cuesta
function cara(W, x, y, z, lado) { const m = W.mpp, h = (i, j) => altura(W, x + i * m, y + j * m);
  if (!lado) { const q = 2, n = [(h(-q, 0) - h(q, 0)) / (2 * q * m), (h(0, -q) - h(0, q)) / (2 * q * m), 1]; return norma([Math.abs(n[0]) > 1 ? 0 : n[0], Math.abs(n[1]) > 1 ? 0 : n[1], 1]); }
  let nx = 0, ny = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (h(i, j) > z) { nx -= i; ny -= j; } return nx || ny ? norma([nx, ny, 0]) : null; }

// Un proyectil. Devuelve puntos [t, x, y, z, v] y sucesos en orden. Quien lleve las reglas lee los sucesos; aquí nadie resulta herido.
export function vuela(W, arma, o, dir, semilla, t0 = 0) {
  const A = ARMAS[arma], r = azar(semilla), puntos = [], sucesos = []; let [x, y, z] = o, d = norma(dir), v = A.v0 * (.98 + r() * .04), t = t0, s = 0, rebotes = 0, fin = 'lejos';
  const anota = () => puntos.push([t, x, y, z, v]), suceso = (q, mas) => sucesos.push({ t, tipo: q, x, y, z, v, arma, ...mas }); anota();
  for (let n = 0; n < 6000; n++) {
    const dt = PASO / v, hx = altura(W, x, y), ax = x, ay = y, az = z; d[2] -= G * dt / v; x += d[0] * PASO; y += d[1] * PASO; z += d[2] * PASO; t += dt; s += PASO;
    if (A.cohete) v = s < A.prende ? A.v0 : Math.min(A.vmax, v + 420 * dt); else v *= Math.exp(-A.roce * PASO);
    if (rebotes) v *= Math.exp(-.012 * PASO);   // la bala rebotada va dando vueltas y frena mucho más
    const q0 = W.choca?.(ax, ay, az, x, y, z), c = celda(W, x, y), h = c < 0 ? 0 : W.z[c], m = c < 0 ? 0 : W.mat[c];
    if (n % 8 === 7 && !q0) anota();
    if (!q0) {
    if (c < 0 && s > 2 && ((x < 0 && d[0] <= 0) || (y < 0 && d[1] <= 0) || (x >= W.w * W.mpp && d[0] >= 0) || (y >= W.h * W.mpp && d[1] >= 0))) { fin = 'sale'; break; }
    if (z > h) { if (v < 30 && !A.cohete) { fin = 'cae'; break; } continue; }
    if (m === HOJAS) { if (!A.estalla) { if (r() < 1.1 * PASO) { suceso('impacto', { sup: 'hojas', ang: 90, d: [...d], n: [0, 0, 1], receta: impacto(arma, 'hojas', { d, n: [0, 0, 1], v }, Math.floor(r() * 1e9)) }); } if (z > .05) continue; } }
    }
    const lado = q0 ? 0 : h - hx > .35 && az > hx, n0 = q0?.n || cara(W, x, y, z, lado) || [-d[0], -d[1], 0]; let sup = q0?.sup || MATS[m]; if (sup === 'hojas' && z <= .05) sup = 'tierra'; if (!q0 && m === TEJADO && lado) sup = 'muro';
    const seno = Math.min(1, Math.max(.001, -pto(d, n0))), ang = Math.asin(seno) * 180 / Math.PI, S = superficie(sup), critico = S.critico * (q0 && A.muerde || 1), sem = Math.floor(r() * 1e9);
    if (q0) { [x, y, z] = q0.p.map((c2, i) => c2 + n0[i] * .02); t -= dt * (1 - q0.f); } else { x = ax; y = ay; z = lado ? z : Math.max(z, h); }
    const g = { d: [...d], n: n0, v, ...(q0 && { cuerpo: q0.cuerpo }) };   // el punto de contacto, justo fuera
    if (A.estalla) { suceso('impacto', { sup, ang, ...g, fin: 1, explosion: A.estalla, receta: impacto(arma, sup, g, sem) }); fin = 'estalla'; break; }
    if (!A.revienta && ang < critico && rebotes < 2 && r() < 1 - (ang / critico) ** 2) {
      suceso('impacto', { sup, ang, ...g, rebota: 1, receta: impacto(arma, sup, { ...g, rebota: 1 }, sem) }); const q = pto(d, n0) * (1.4 + r() * 1.4); d = norma(d.map((c2, i) => c2 - q * n0[i] + (r() - .5) * .12)); if (pto(d, n0) < .02) d = norma(d.map((c2, i) => c2 + n0[i] * .05));
      v *= S.guarda[0] + r() * (S.guarda[1] - S.guarda[0]); x += n0[0] * .15; y += n0[1] * .15; z += n0[2] * .05; rebotes++; anota(); continue; }
    // ¿lo atraviesa? grosor a lo largo de la trayectoria. Un edificio son sus paredes: cuenta como hueco
    let e = 0, X = x, Y = y, Z = z; do { X += d[0] * PASO; Y += d[1] * PASO; Z += d[2] * PASO; e += PASO; } while (e < 40 && Z > 0 && altura(W, X, Y) >= Z);
    const casa = !q0 && m === TEJADO, pasa = !q0 && Z > 0 && (casa ? A.perfora.casa && e < 25 : lado && e <= (A.perfora[sup] || 0) + PASO);
    suceso('impacto', { sup, ang, ...g, fin: pasa ? 0 : 1, perfora: pasa ? 1 : 0, casa, receta: impacto(arma, sup, g, sem) }); anota();
    if (!pasa) { fin = casa ? 'dentro' : 'para'; break; }
    t += e / v; x = X; y = Y; z = Z; v *= casa ? .7 : 1 - .5 * e / (A.perfora[sup] + PASO); const n1 = [d[0], d[1], 0];   // sale por el otro lado, empujando el polvo hacia delante
    suceso('impacto', { sup, ang, d: [...d], n: n1, v, salida: 1, receta: impacto(arma, sup, { d, n: n1, v }, sem + 1) }); puntos.push([t, x, y, z, v, 1]);
  }
  anota(); return { t0, puntos, sucesos, fin, hasta: t };
}

// cuánto cae a los D metros, sin nada en medio: para apuntar justo a un punto
function caida(A, D) { let v = A.v0, dz = 0, z = 0; for (let s = PASO; s <= D; s += PASO) { const dt = PASO / v; dz += G * dt / v; z += dz * PASO; if (A.cohete) v = s < A.prende ? A.v0 : Math.min(A.vmax, v + 420 * dt); else v *= Math.exp(-A.roce * PASO); } return z; }
// Una tanda: tiro a tiro o ráfaga, de un punto a otro ([x, y, z] en metros). op: { modo, semilla, abre (multiplica la dispersión), clava (el primero va justo al punto y los demás se reparten alrededor) }
export function tanda(W, arma, de, a, op = {}) {
  const A = ARMAS[arma], semilla = op.semilla || 1, r = azar(semilla), modo = A.modos[op.modo] ? op.modo : Object.keys(A.modos)[0], q = A.modos[modo], n = q.n[0] + Math.floor(r() * (q.n[1] - q.n[0] + 1)), cinta = 4 + (r() < .5 ? 1 : 0), fase = Math.floor(r() * cinta), tiros = []; let t = 0;
  const v = [a[0] - de[0], a[1] - de[1], a[2] - de[2]], D = Math.hypot(...v), tv = A.cohete ? D / 230 : (Math.exp(A.roce * D) - 1) / (A.roce * A.v0), normal = () => (r() + r() + r() - 1.5) * 1.15, baja = op.clava ? caida(A, D) : G * tv * tv / 2;
  for (let i = 0; i < n; i++) { const e = A.disp / 1000 * D * (op.abre || 1) * (1 + (modo === 'larga' ? i * .06 : 0)) * (op.clava && !i ? 0 : 1), l = Math.hypot(v[0], v[1]) || 1, u = normal() * e, w = normal() * e * .7, dir = [v[0] - v[1] / l * u, v[1] + v[0] / l * u, v[2] + w + baja];
    const T = vuela(W, arma, de, dir, semilla * 31 + i * 7919, t); T.traz = A.traz === 'cinta' ? (i + fase) % cinta === 0 : r() < A.traz; T.boca = fogonazo(arma, semilla * 17 + i); T.dir = norma(dir); T.de = de; tiros.push(T); t += q.cada[0] + r() * (q.cada[1] - q.cada[0]); }
  return { arma, modo, semilla, tiros, sucesos: tiros.flatMap(T => T.sucesos).sort((p, k) => p.t - k.t), fin: Math.max(...tiros.map(T => T.hasta)) + (A.estalla ? 5 : 3) }; }

export function lugar(T, t) {   // dónde va el proyectil en el instante t; null si aún no ha salido o ya ha terminado
  const P = T.puntos; if (t < P[0][0] || t > P.at(-1)[0]) return null; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m][0] <= t) a = m; else b = m; }
  const p = P[a], q = P[b], f = (t - p[0]) / Math.max(1e-9, q[0] - p[0]); return [1, 2, 3, 4].map(i => p[i] + (q[i] - p[i]) * f); }
