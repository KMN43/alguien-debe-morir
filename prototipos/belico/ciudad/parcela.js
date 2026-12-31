// Unas pocas manzanas en vez de la zona entera (?parcela, o ?parcela=80292,81291). Sin pantalla. Recorta los datos ya leídos: lo de fuera no se levanta ni se guarda.
import { leeTejados } from './piel.js';
// Las cuatro de partida rodean un cruce: la calle de en medio mide unos 180 m, larga para un tiro de carro, y la 80292 es la de los ejemplos de daños
export const PARCELA = ['80282', '80286', '80292', '81291'], MARGEN = 22;
export const lista = q => q ? q.split(',').map(s => s.trim()).filter(Boolean) : PARCELA;

export function recorta({ d, cub, tej, cal, fac }, manzanas = PARCELA) {
  const M = new Set(manzanas), dentro = ref => M.has(ref.slice(0, 5)), vol = new Set(), s = d.suelo; let k = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const e of d.edificios) for (const p of e.partes) { if (dentro(e.ref)) { vol.add(k); for (const [x, y] of p.r[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } k++; } // k: número del volumen, el mismo que usan tejados y fachadas
  if (!vol.size) throw Error(`Ninguna manzana se llama ${manzanas.join(', ')}: son los cinco primeros caracteres de la referencia catastral.`);
  // el suelo, con su misma rejilla, hasta la acera de enfrente
  const i0 = Math.max(0, Math.floor((x0 - MARGEN - s.x) / s.paso)), i1 = Math.min(s.nx - 1, Math.ceil((x1 + MARGEN - s.x) / s.paso)), j0 = Math.max(0, Math.floor((y0 - MARGEN - s.y) / s.paso)), j1 = Math.min(s.ny - 1, Math.ceil((y1 + MARGEN - s.y) / s.paso)), nx = i1 - i0 + 1, ny = j1 - j0 + 1, z = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) z.push(s.z[j * s.nx + i]);
  const suelo = { ...s, x: s.x + i0 * s.paso, y: s.y + j0 * s.paso, nx, ny, z }, X1 = suelo.x + (nx - 1) * s.paso, Y1 = suelo.y + (ny - 1) * s.paso, cabe = ([x, y]) => x > suelo.x && x < X1 && y > suelo.y && y < Y1;
  // el dibujo de la calle: ancho par, porque se guarda en dos mitades
  const pi = Math.round((suelo.x - cal.x) / cal.mpp), pj = Math.round((cal.y - Y1) / cal.mpp), recorte = [pi, pj], calle = { ...cal, x: cal.x + pi * cal.mpp, y: cal.y - pj * cal.mpp, ancho: Math.ceil((X1 - suelo.x) / cal.mpp / 2) * 2, alto: Math.ceil((Y1 - suelo.y) / cal.mpp), entero: cal.ancho, recorte, objetos: Object.fromEntries(Object.entries(cal.objetos).map(([n, l]) => [n, l.filter(q => cabe(q) && (q[5] === undefined || vol.has(q[5])))])) };
  const t = leeTejados(tej), van = []; for (let i = 0; i < t.n; i++) if (vol.has(t.col[i])) van.push(i);
  const n = van.length, b = new ArrayBuffer(4 + n * 39), pos = new Float32Array(b, 4, n * 9), col = new Uint16Array(b, 4 + n * 36, n), mat = new Uint8Array(b, 4 + n * 38, n); new Uint32Array(b, 0, 1)[0] = n;
  van.forEach((i, m) => { pos.set(t.pos.subarray(i * 9, i * 9 + 9), m * 9); col[m] = t.col[i]; mat[m] = t.mat[i]; });
  return { manzanas: [...M], centro: [(x0 + x1) / 2, (y0 + y1) / 2], d: { ...d, suelo, edificios: d.edificios.filter(e => dentro(e.ref)) }, cub, tej: b, cal: calle, fac: fac && { ...fac, muros: fac.muros.filter(m => dentro(fac.edificios[m.e].ref)) } };
}
