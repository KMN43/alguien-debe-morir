// Quién ve qué, sin pantalla. Un observador es un ojo [x, y, z] y una clase de MIRADA; la visibilidad de un punto va de 0 (nada) a 1 (claro).
// Muros, huecos, tabiques y objetos salen de ../a-pie/mundo.js; los tejados, de las casillas del tejado pintado. El dibujo (mirada-pinta.js) usa los mismos números.
// Metros: x al este, y al norte, z arriba. Humo, copas e interiores oscuros, que tapan poco a poco, están en turbio.js.
import { ENSERES, enser } from './enseres.js';
export const MIRADA = { // claro: hasta dónde se ve del todo; lejos: donde ya no se ve nada. hojas, humo y penumbra: lo que le quita cada metro (turbio.js); el dron mira en térmica, así que el humo apenas le tapa, la oscuridad nada y las copas a medias. Números de juego, por ajustar
  persona: { nombre: 'Persona', claro: 45, lejos: 170, hojas: .5, humo: 1, penumbra: .8, color: [.95, .75, .34] },
  dron: { nombre: 'Dron', claro: 140, lejos: 350, hojas: .18, humo: .05, penumbra: 0, color: [1, 1, 1], altura: 60, abre: 32 } }; // mira recto hacia abajo en un cono; abre: grados a cada lado del centro, hasta 42; altura: metros sobre la calle
// A cuántos metros entra en el cono del dron quien mira desde c en la dirección v (unitaria), o null si no lo cruza. El cono baja de ojo hasta suelo. Lo de antes de ese punto está entre la cámara y el cono
export function entraCono(c, v, ojo, abre, suelo) { const k = Math.cos(abre * Math.PI / 180) ** 2, o = c.map((q, i) => q - ojo[i]), vv = v[2] * v[2] - k, b = v[2] * o[2] - k * (v[0] * o[0] + v[1] * o[1] + v[2] * o[2]), d = b * b - vv * (o[2] * o[2] - k * (o[0] ** 2 + o[1] ** 2 + o[2] ** 2)), L = [0, (suelo - c[2]) / v[2]]; if (d > 0) L.push((-b - Math.sqrt(d)) / vv, (-b + Math.sqrt(d)) / vv);
  return L.filter(t => t >= 0 && Number.isFinite(t)).sort((p, q) => p - q).find(t => { const r = o.map((q, i) => q + v[i] * (t + .03)); return r[2] < 0 && r[2] > suelo - ojo[2] - .1 && -r[2] >= Math.sqrt(k) * Math.hypot(...r); }) ?? null; }
// Si un punto cae en el cono de quien mira (la persona no tiene: ve todo alrededor)
export const enCono = ({ abre }, ojo, p) => !abre || ojo[2] - p[2] >= Math.cos(abre * Math.PI / 180) * Math.hypot(...p.map((v, i) => v - ojo[i]));
// MARGEN: la vista es generosa. Un sitio se ve si se vería algo de ese tamaño puesto ahí o al lado (metros; 0, lo estricto)
export const AMABLE = { margen: 1 }, LADO = .6; // LADO: cuánto del margen vale hacia los lados
export const UMBRAL = .06, OJOS = 1.65, ASOMA = .35, DESPEGA = .12; // UMBRAL: por debajo no cuenta como visto. ASOMA: lo que sale el ojo de la fachada en una ventana. DESPEGA: lo que se separa un punto de su superficie para no taparse a sí mismo
// Lo que tapa de la calle y las azoteas, como cajas para mundo(), y dentro de cada caja la forma de verdad (.forma), la misma que se pinta: por debajo de una lona o junto a una torreta se ve.
// No tapan lo fino (antenas, postes), las redes (se ve a través), las copas (esas tapan a medias, en turbio.js), los troncos ni lo colgado de las fachadas
export const CALADO = ['red', 'redrota', 'arbol'], formas = new Map();
const forma = k => { if (!formas.has(k)) { const P = enser(k).pos, I = enser(k).idx, c = [1e9, -1e9, 1e9, -1e9, 0]; for (let i = 0; i < P.length; i += 3) { c[0] = Math.min(c[0], P[i]); c[1] = Math.max(c[1], P[i]); c[2] = Math.min(c[2], P[i + 2]); c[3] = Math.max(c[3], P[i + 2]); c[4] = Math.max(c[4], P[i + 1]); }
  // rayo contra triángulos, en las medidas de la pieza: O y V van [a lo largo, a lo ancho, a lo alto]
  const toca = (O, V, a, b) => { const ox = O[0] / a, oy = O[2], oz = O[1] / b, dx = V[0] / a, dy = V[2], dz = V[1] / b; let m = null; for (let i = 0; i < I.length; i += 3) { const A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3, x = P[A], y = P[A + 1], z = P[A + 2], ex = P[B] - x, ey = P[B + 1] - y, ez = P[B + 2] - z, fx = P[C] - x, fy = P[C + 1] - y, fz = P[C + 2] - z, px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (Math.abs(det) < 1e-12) continue; const sx = ox - x, sy = oy - y, sz = oz - z, u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue; const t = (fx * qx + fy * qy + fz * qz) / det; if (t > .05 && (m === null || t < m)) m = t; } return m; };
  formas.set(k, { c, toca }); } return formas.get(k); };
export const pieza = (k, x, y, a, z, largo = 1, hondo = 1) => { const { c, toca } = forma(k); return { k, x, y, a, z, c: [c[0] * largo, c[1] * largo, c[2] * hondo, c[3] * hondo, c[4]], forma: (O, V) => toca(O, V, largo, hondo) }; };
// Lo destruido ya no tapa (su matriz está a cero) y lo apilado (sube) tapa a su altura
export const deCosas = cosas => cosas.flatMap(({ name, userData: q, instanceMatrix: I }) => { const k = q.clase || name; return q.sitios && ENSERES[k] && !ENSERES[k].muro && !q.fina && !CALADO.includes(k) && ENSERES[k].sombra !== false ? q.sitios.flatMap((s, i) => { const [x, y, a = 0, , z, , , largo = 1, hondo = 1] = s; return I && !I.array[i * 16 + 15] ? [] : [Object.assign(pieza(k, x, y, a * Math.PI / 180, z, largo, hondo), { sube: s.sube || 0 })]; }) : []; });
export const lejania = ({ claro, lejos }, d) => { const k = Math.max(0, Math.min(1, (d - claro) / Math.max(.01, lejos - claro))); return 1 - k * k * (3 - 2 * k); };
// Un punto sobre una superficie, separado por su normal: más cuanto más lejos, como en el dibujo
export const despega = (ojo, p, n) => { const s = DESPEGA + Math.hypot(...p.map((v, i) => v - ojo[i])) * .004; return p.map((v, i) => v + n[i] * s); };
// Los puntos que se miran para dar por visto un sitio: él, uno delante y cuatro a los lados
export const tanteo = (p, n, m = AMABLE.margen) => { if (!m) return [p]; const l = Math.hypot(n[0], n[1]) || 1, u = Math.abs(n[2]) > .7 ? [1, 0, 0] : [-n[1] / l, n[0] / l, 0], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], k = m * LADO; return [[n, m], [u, k], [u, -k], [w, k], [w, -k]].reduce((L, [v, s]) => (L.push(p.map((q, i) => q + v[i] * s)), L), [p]); };
// Dónde queda quien se coloca en lo señalado. que: 'suelo', 'tejado' o 'muro'; hueco: [x, y, z del antepecho] de la ventana; n: normal de la fachada
export function sitio(que, p, hueco, n) { if (que !== 'muro') return { en: que, pies: [...p], ojo: [p[0], p[1], p[2] + OJOS] }; const l = Math.hypot(n[0], n[1]) || 1, a = n[0] / l, b = n[1] / l;
  return { en: 'ventana', pies: [hueco[0], hueco[1], hueco[2] - 1], ojo: [hueco[0] + a * ASOMA, hueco[1] + b * ASOMA, hueco[2] + .55], mira: Math.atan2(b, a) }; }
// M: mundo(). techo(o, d, max): metros hasta el tejado que corta ese rayo, o null
// pasa(clase, ojo, p, n): lo que dejan pasar humo, copas y penumbra, de 0 a 1
export function mirada(M, techo = () => null, pasa = () => 1) {
  const libre = (ojo, p) => { const v = p.map((q, i) => q - ojo[i]), l = Math.hypot(...v); if (l < .05) return true; const d = v.map(q => q / l), r = M.rayo(ojo, d, l, false, true); if (r && r.t < l - .05) return false; const t = techo(ojo, d, l); return t === null || t > l - .05; };
  const ve = (clase, ojo, p) => { const k = lejania(MIRADA[clase], Math.hypot(...p.map((q, i) => q - ojo[i]))); return k > 0 && libre(ojo, p) ? k : 0; }, veC = (clase, ojo, p) => enCono(MIRADA[clase], ojo, p) ? ve(clase, ojo, p) * pasa(clase, ojo, p) : 0;
  // ve: un punto exacto. sitio: un trozo de suelo, muro o tejado con su normal, con el margen generoso; es lo que rodea el contorno
  return { libre, ve: veC, sitio: (clase, ojo, p, n) => { const s = n.reduce((t, v, i) => t + v * (p[i] - ojo[i]), 0); if (s > AMABLE.margen || !enCono(MIRADA[clase], ojo, p)) return 0; let m = 0; for (const [i, q] of tanteo(p, n).entries()) if (i || s < 0) m = Math.max(m, ve(clase, ojo, despega(ojo, q, n))); return m && m * pasa(clase, ojo, p, n); } };
}
