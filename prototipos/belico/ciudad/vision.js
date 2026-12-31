// Qué alumbra cada fuego: solo lo que ve. Como en Explosiones Demo (desde la calle no se alumbran tejados ni lo que hay detrás de un edificio), pero con la altura de verdad de cada muro.
// Alrededor de cada luz, por ángulo y por distancia, se guarda la pendiente mayor de los muros que hay antes; un punto está tapado si se ve con menos pendiente que esa.
import * as T from '../../../juego/web/three.module.min.js';
export const ANGULOS = 512, PASOS = 48, CAPAS = 16;
// W: muros, de cinco en cinco [x, y, dx, dy, altura absoluta]. La luz, en [x, y, z] y con R metros de alcance
export function horizonte(W, [x, y, z], R, H = new Float32Array(ANGULOS * PASOS)) {
  H.fill(-1e4); const G = Math.PI * 2 / ANGULOS;
  for (let i = 0; i < W.length; i += 5) { const ax = W[i] - x, ay = W[i + 1] - y, ex = W[i + 2], ey = W[i + 3], l2 = ex * ex + ey * ey || 1, c = Math.max(0, Math.min(1, -(ax * ex + ay * ey) / l2)); if (Math.hypot(ax + ex * c, ay + ey * c) > R) continue;
    const a0 = Math.atan2(ay, ax); let da = Math.atan2(ay + ey, ax + ex) - a0; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; const k0 = Math.ceil(Math.min(a0, a0 + da) / G - .5), k1 = Math.floor(Math.max(a0, a0 + da) / G + .5);
    const hasta = a => { const u = Math.cos(a), v = Math.sin(a), den = u * ey - v * ex; if (Math.abs(den) < 1e-6) return -1; const s = (ax * ey - ay * ex) / den, t = (ax * v - ay * u) / den; return t < -.02 || t > 1.02 ? -1 : s; };
    for (let k = k0; k <= k1; k++) { const s = hasta(k * G); if (s < .25 || s > R) continue; const lejos = Math.max(s, hasta((k - .8) * G), hasta((k + .8) * G)), b = Math.floor(Math.min(lejos, s * 1.5 + 2) / R * PASOS) + 1; if (b >= PASOS) continue; const q = b * ANGULOS + (k % ANGULOS + ANGULOS) % ANGULOS, p = (W[i + 4] - z) / s; if (H[q] < p) H[q] = p; } }
  for (let b = 1; b < PASOS; b++) for (let k = 0; k < ANGULOS; k++) { const q = b * ANGULOS + k; if (H[q] < H[q - ANGULOS]) H[q] = H[q - ANGULOS]; }
  return H;
}
export const ve = (H, [x, y, z], R, [px, py, pz]) => { const d = Math.hypot(px - x, py - y), b = Math.min(PASOS - 1, Math.floor(d / R * PASOS)), k = Math.round(Math.atan2(py - y, px - x) / (Math.PI * 2) * ANGULOS); return (pz - z) / Math.max(d, .1) >= H[b * ANGULOS + (k + ANGULOS) % ANGULOS] - .02; };
// Guarda los horizontes de las últimas luces en una textura por capas: una luz quieta se calcula una sola vez. muros(x, y, R) da los de alrededor; version() cambia cuando se hunde un edificio
export function vistas(muros, version) {
  const datos = new Float32Array(ANGULOS * PASOS * CAPAS), textura = new T.DataArrayTexture(datos, ANGULOS, PASOS, CAPAS); textura.format = T.RedFormat; textura.type = T.FloatType; textura.needsUpdate = true; const L = Array.from({ length: CAPAS }, () => null); let turno = 0, hechas = 0;
  return { textura, get hechas() { return hechas; }, otra() { turno++; },
    // [capa, x, y, z, R] para esa luz
    busca([x, y, z, r]) { const v = version(); let k = L.findIndex(q => q && q.v === v && r <= q.R && Math.hypot(q.x - x, q.y - y) < 1.5 && Math.abs(q.z - z) < 1.5); if (k < 0) { k = 0; for (let i = 0; i < CAPAS; i++) { if (!L[i]) { k = i; break; } if (L[i].usa < L[k].usa) k = i; } const R = r * 1.25; horizonte(muros(x, y, R), [x, y, z], R, datos.subarray(k * ANGULOS * PASOS, (k + 1) * ANGULOS * PASOS)); L[k] = { x, y, z, R, v }; textura.addLayerUpdate(k); textura.needsUpdate = true; hechas++; }
      const q = L[k]; q.usa = turno; return [k, q.x, q.y, q.z, q.R]; } };
}
