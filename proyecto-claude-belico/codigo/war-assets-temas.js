// Temas. Óxido: luz naranja de tormenta de polvo. Ceniza: cae y lo cubre todo como una nevada. El fuego conserva su color.
import { ruido, hash } from './fortificaciones-relieve.js';
export const TEMAS = { normal: 'Normal', ceniza: 'Ceniza', oxido: 'Óxido' };
const OXIDO = [[0, 18, 8, 12], [60, 74, 28, 24], [120, 152, 70, 32], [180, 222, 126, 56], [255, 255, 208, 134]];
const RAMPA = new Uint8Array(768); for (let v = 0; v < 256; v++) { let k = 1; while (OXIDO[k][0] < v) k++; const a = OXIDO[k - 1], b = OXIDO[k], f = (v - a[0]) / (b[0] - a[0]); for (let c = 0; c < 3; c++) RAMPA[v * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f; }
// el manto, sobre el campo aún sin pintar: así las sombras y las pisadas caen encima
export function cubre(d, w, h, tema) { if (tema !== 'ceniza') return d;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x / 4, Y = y / 4, i = (y * w + x) * 4, a = ruido(X / 9 + 31, Y / 9) * .6 + ruido(X / 2.3, Y / 2.3 + 17) * .4, g = hash(x + 5, y), f = a > .4 ? .94 : a > .32 ? (g < .55 ? .94 : .45) : .3, t = 212 + (ruido(X / 5 + 9, Y / 5) > .52 ? 10 : 0) - (g < .05 ? 20 : 0); d[i] += (t - d[i]) * f; d[i + 1] += (t + 2 - d[i + 1]) * f; d[i + 2] += (t + 7 - d[i + 2]) * f; }
  return d; }
function uno(d, i, gris) { const r = d[i], g = d[i + 1], b = d[i + 2], q = r > 190 ? Math.max(0, Math.min(1, (r - b - 110) / 40)) : 0; if (q === 1) return; const L = r * .3 + g * .59 + b * .11, p = (gris ? .84 : .86) * (1 - q), l = (L | 0) * 3;   // q: lo que arde
  if (gris) { const G = L * .94 + Math.max(0, L - 130) * .12; d[i] = r + (G - r) * p; d[i + 1] = g + (G + 1 - g) * p; d[i + 2] = b + (G + 5 - b) * p; } else { d[i] = r + (RAMPA[l] - r) * p; d[i + 1] = g + (RAMPA[l + 1] - g) * p; d[i + 2] = b + (RAMPA[l + 2] - b) * p; } }
export function tine(d, tema) { if (tema === 'ceniza' || tema === 'oxido') for (let i = 0; i < d.length; i += 4) uno(d, i, tema === 'ceniza'); return d; }
// de noche, con óxido, lo poco que se ve también es rojizo
export function tineNoche(d, tema) { if (tema === 'oxido') for (let i = 0; i < d.length; i += 4) { d[i] *= 1.45; d[i + 1] *= .95; d[i + 2] *= .6; } return d; }
// lo mismo, color a color, para el pintor de explosiones (o.tono)
const tono = gris => c => { const d = new Uint8ClampedArray(c); uno(d, 0, gris); return [...d]; };
export const TONOS = { normal: null, ceniza: tono(true), oxido: tono(false) };

// ---- lo que hay en el aire, en una hoja transparente por encima: copos de ceniza, o luz rasante y polvo ----
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
export function luzDe(w, h, tema, noche) { const d = new Uint8ClampedArray(w * h * 4); if (tema !== 'oxido') return d; const D = Math.hypot(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, u = Math.hypot(x + w * .1, y + h * .1) / D, haz = ruido((x * .75 - y) / D * 14 + 40, 3), v = Math.max(0, 1 - u * 1.25) * .75 + Math.max(0, haz - .5) * (1.15 - u) * 1.1, s = Math.max(0, u - .62) * 1.5, tr = BAYER[(y & 3) * 4 + (x & 3)], n = Math.floor(v * 6 + tr) / 6, m = Math.floor(s * 6 + tr) / 6;
    if (n >= m) { d[i] = 255; d[i + 1] = 158; d[i + 2] = 62; d[i + 3] = Math.min(1, n) * (noche ? 60 : 120); } else { d[i] = 58; d[i + 1] = 12; d[i + 2] = 14; d[i + 3] = Math.min(1, m) * 130; } }
  return d; }
// g: contexto 2D de la hoja (w × h píxeles gordos); viento: px/s
export function particulas(g, w, h, t, tema, noche, viento) { const ceniza = tema === 'ceniza', n = Math.min(420, w * h / (ceniza ? 95 : 190) | 0), mod = (a, b) => (a % b + b) % b;
  for (let i = 0; i < n; i++) { const a = hash(i, 71), b = hash(i, 72), c = hash(i, 73), cerca = c > .8 ? 2 : 1, cae = (ceniza ? 9 + c * 15 : 2 + c * 4) * (cerca > 1 ? 1.5 : 1), x = mod(a * w + viento * (.5 + c) * t + Math.sin(t * (.6 + b) + i) * (ceniza ? 3 : 5), w), y = mod(b * h + cae * t, h);
    g.fillStyle = ceniza ? (noche ? ['#59606b', '#7c838e'] : ['#f6f7fa', '#a9abb0'])[hash(i, 74) < .75 ? 0 : 1] : (noche ? ['#b0561f', '#7a3418'] : ['#ffd08a', '#e0802f'])[hash(i, 74) < .6 ? 0 : 1]; g.globalAlpha = ceniza ? .9 : .35 + .5 * hash(i, Math.floor(t * 2 + a * 9)); g.fillRect(x | 0, y | 0, cerca, cerca); }
  g.globalAlpha = 1; }
