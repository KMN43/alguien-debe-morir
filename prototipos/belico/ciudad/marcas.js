// Marcas sobre el muro, sin pantalla: un mapa por muro a 0,25 m por píxel, continuo de una celda a otra. Dos bytes por píxel:
// [hollín 0-255, capa * 16 + calcinado 0-15]. La capa dice qué se ve: el muro tiene revoco, ladrillo y nada detrás, y cada golpe descubre la siguiente.
import { largo } from './danos.js';
export const CAPA = { NADA: 0, LADRILLO: 1, POLVO: 2, CRATER: 3, DESCONCHE: 4, LABIO: 5, ROTURA: 13, FORJADO: 14, AIRE: 15 };
const PX = .25, C = CAPA;
export const ruido = (a, b, c = 0) => { let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const suave = (x, y, c) => { const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j); return (ruido(i, j, c) * (1 - u) + ruido(i + 1, j, c) * u) * (1 - v) + (ruido(i, j + 1, c) * (1 - u) + ruido(i + 1, j + 1, c) * u) * v; };
const azar = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const orden = m => { const L = largo(m); return m.a[0] * (m.b[0] - m.a[0]) / L + m.a[1] * (m.b[1] - m.a[1]) / L; };
// Rejilla del muro: la misma que usa el sombreador, así que las marcas caen en píxeles enteros
export const rejilla = m => { const o = orden(m), x0 = Math.floor(o / PX) - 1, y0 = Math.floor((m.pie - m.suelo) / PX) - 1; return { o, x0, y0, w: Math.ceil((o + largo(m)) / PX) - x0 + 6, h: Math.ceil((m.h - m.suelo) / PX) - y0 + 6 }; };

// Muros del mismo plano: una ráfaga no se corta donde el Catastro parte la fachada. Devuelve [muro, desplazamiento]
export function plano(p, [x, y], alcance = 12) {
  let M, mejor = alcance, U = 0; const eje = m => { const L = largo(m); return [(m.b[0] - m.a[0]) / L, (m.b[1] - m.a[1]) / L, L]; };
  for (const m of p.muros) { if (!m.celdas.length || m.tipo === 'luces') continue; const [tx, ty, L] = eje(m), u = Math.min(L, Math.max(0, (x - m.a[0]) * tx + (y - m.a[1]) * ty)), d = Math.hypot(m.a[0] + tx * u - x, m.a[1] + ty * u - y); if (d < mejor) { mejor = d; M = m; U = u; } }
  if (!M) return []; const [tx, ty] = eje(M), X = M.a[0] + tx * U, Y = M.a[1] + ty * U;
  return p.muros.flatMap(m => { const [a, b, L] = eje(m); if (!m.celdas.length || a * tx + b * ty < .95) return []; const u = (X - m.a[0]) * a + (Y - m.a[1]) * b, f = Math.abs((Y - m.a[1]) * a - (X - m.a[0]) * b); return f < 1 && u > -14 && u < L + 14 ? [[m, u]] : []; });
}
// Una marca: rafaga { ang, n, paso } o metralla { r }. z, metros sobre la calle
export function marca(p, danos, sitio, z, que) { danos.marcas ??= new Map(); const T = new Set(); for (const [m, u] of plano(p, sitio)) { if (que.t === 'bala' && (u < -.4 || u > largo(m) + .4)) continue; if (!danos.marcas.has(m)) danos.marcas.set(m, []); danos.marcas.get(m).push({ ...que, u, z }); T.add(m); } return T; }
// La onda de una explosión en [x, y, z] (z absoluta) rompe cristales hasta «lejos» metros, solo en las ventanas que la ven: ni a la vuelta de la esquina ni detrás de otro edificio
// esq: hasta dónde llegan las esquirlas, que pican y manchan la pared sin abrirla
export function onda(p, danos, [x, y, z], lejos, esq = 0) { const T = new Set(); if (lejos < 1) return T; danos.marcas ??= new Map();
  const cerca = p.muros.filter(m => Math.min(m.a[0], m.b[0]) < x + lejos && Math.max(m.a[0], m.b[0]) > x - lejos && Math.min(m.a[1], m.b[1]) < y + lejos && Math.max(m.a[1], m.b[1]) > y - lejos), lado = (a, b, X, Y) => (b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0]);
  const tapan = cerca.filter(m => m.h > z); // un muro más bajo que la explosión no tapa
  for (const m of cerca) { if (!m.celdas.length || m.tipo === 'luces') continue; const L = largo(m), tx = (m.b[0] - m.a[0]) / L, ty = (m.b[1] - m.a[1]) / L, f = (x - m.a[0]) * ty - (y - m.a[1]) * tx, u = (x - m.a[0]) * tx + (y - m.a[1]) * ty; if (f < .05 || f > lejos) continue;
    const ve = new Uint8Array(m.n); let hay = false; for (let c = 0; c < m.n; c++) { const s = (c + .5) * L / m.n; if (Math.hypot(s - u, f) > lejos) continue; const X = m.a[0] + tx * s + ty * .3, Y = m.a[1] + ty * s - tx * .3, A = [x, y], B = [X, Y]; if (!tapan.some(o => o !== m && lado(A, B, ...o.a) * lado(A, B, ...o.b) < 0 && lado(o.a, o.b, x, y) * lado(o.a, o.b, X, Y) < 0)) { ve[c] = 1; hay = true; } }
    if (!hay) continue; if (!danos.marcas.has(m)) danos.marcas.set(m, []); danos.marcas.get(m).push({ t: 'onda', u, z: z - m.suelo, f, lejos, ve, ...(esq > f && { esq }) }); T.add(m); }
  return T; }
// Un incendio: nace en una planta, sube y se abre. Los huecos que ardieron quedan rotos y con su fuerza en danos.fuego
export function incendia(p, danos, sitio, ancho, desde, semilla = 1) {
  danos.fuego ??= new Map(); const T = new Set();
  for (const [m, u] of plano(p, sitio)) { const W = largo(m) / m.n; m.celdas.forEach((c, i) => { if (c.f < desde || c.z === 'P') return; const d = Math.abs((c.c + .5) * W - u) / (ancho / 2 + (c.f - desde) * .7), F = 1.12 - d * d * .75 - ruido(c.c, c.f, semilla) * .35; if (d > 1.15 || F < .3) return;
    if (!danos.fuego.has(m)) danos.fuego.set(m, new Uint8Array(m.celdas.length)); danos.fuego.get(m)[i] = Math.max(danos.fuego.get(m)[i], Math.min(255, F * 255)); if (!danos.has(m)) danos.set(m, new Uint8Array(m.celdas.length)); danos.get(m)[i] ||= 1; T.add(m); }); }
  return T;
}
// hueco de cada pieza dentro de su celda, en píxeles: medio ancho, abajo y arriba
const VANO = { V: [3, 4, 10], v: [2, 5, 9], B: [4, 0, 9], T: [4, 0, 9], M: [5, 3, 10], G: [6, 3, 11], R: [3, 5, 12], D: [3, 0, 11], C: [5, 0, 11], E: [5, 0, 11], J: [5, 0, 11] };

export function pinta(p, m, danos, viento = .18) {
  const { o, x0, y0, w, h } = rejilla(m), S = new Float32Array(w * h), K = new Uint8Array(w * h), Q = new Float32Array(w * h), est = danos.get(m), fue = danos.fuego?.get(m), W = largo(m) / m.n, s0 = (m.k * 131 + m.e * 17) | 0, X = u => (o + u) / PX - x0, Y = z => z / PX - y0, piso = f => f ? p.bajo + p.planta * (f - 1) : 0, dentro = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const pon = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (dentro(x, y) && K[y * w + x] < 13) K[y * w + x] = c; }, hay = new Map(m.celdas.map((c, i) => [c.c * 100 + c.f, i])), es = (c, f) => est?.[hay.get(c * 100 + f)] || 0, xs = c => X(c * W);
  // 1. Metralla: núcleo sin revoco y picaduras alargadas que se alejan del estallido, más juntas cerca
  for (const [k, q] of (danos.marcas?.get(m) || []).entries()) { const r = azar(s0 + k * 977 + Math.round(q.z * 31)), cx = X(q.u), cy = Y(q.z);
    if (q.t === 'metralla') { const R = q.r / PX; for (let y = Math.floor(cy - R); y < cy + R; y++) for (let x = Math.floor(cx - R); x < cx + R; x++) { const d = Math.hypot(x - cx, y - cy) / R, a = Math.atan2(y - cy, x - cx); if (d < .3 + .22 * suave(a * 2.2 + 9, 1, s0 + k) + .12 * ruido(x, y, k)) pon(x, y, C.LADRILLO); }
      for (let i = 0; i < R * 9; i++) { const a = r() * 6.283, d = R * (.3 + 1.1 * r() ** 1.7), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, g = r(); pon(x, y, C.CRATER); if (g < .55) pon(x + Math.cos(a), y + Math.sin(a), g < .25 ? C.CRATER : C.DESCONCHE); if (g > .5) pon(x - Math.cos(a), y - Math.sin(a), C.POLVO); } }
    // 2. Ráfaga: puntos en línea que se abren hacia el final, con el arma subiendo; cada bala, cráter oscuro y polvo claro al lado
    const bala = (px, py) => { const g = r(); pon(px, py, C.CRATER); if (g < .8) pon(px - 1, py, C.POLVO); if (g < .5) pon(px, py + 1, C.POLVO); if (g > .45) pon(px + 1, py, C.DESCONCHE); if (g > .65) pon(px, py - 1, C.CRATER); if (g > .85) pon(px + 1, py - 1, C.LADRILLO); };
    if (q.t === 'rociada') for (let i = 0; i < q.n; i++) { const a = r() * 6.283, d = q.r / PX * (r() + r()) / 2 * 1.4; bala(cx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d); } // fuego sostenido contra una ventana: nube de impactos
    if (q.t === 'bala') q.sola ? pon(cx, cy, C.CRATER) : bala(cx, cy); // sola: lo de alrededor lo pone su rosa (rosas.js)
    if (q.t === 'rafaga') { let x = cx, y = cy, a = q.ang; for (let i = 0; i < q.n; i++) { const abre = .5 + i / q.n * 1.8, px = x + (r() - .5) * 2 * abre, py = y + (r() - .5) * 2 * abre; bala(px, py); a += .03 * (r() - .35); x += Math.cos(a) * q.paso / PX; y += Math.sin(a) * q.paso / PX; } }
  }
  // 2 bis. Esquirlas de una explosión cercana: picaduras de tamaños distintos que se estiran al alejarse, revoco saltado donde más pega y suciedad a chorros. Nunca abre hueco
  for (const [k, q] of (danos.marcas?.get(m) || []).entries()) if (q.esq) { const s = s0 + k * 613 + Math.round(q.u * 17), cx = X(q.u), cy = Y(q.z), F = q.f / PX, R = q.esq / PX, H = Math.sqrt(Math.max(0, R * R - F * F)), poco = z => z * z * (3 - 2 * z);
    for (let y = Math.max(0, Math.floor(cy - H)); y < Math.min(h, cy + H); y++) for (let x = Math.max(0, Math.floor(cx - H)); x < Math.min(w, cx + H); x++) { const c = Math.floor((x + .5 - xs(0)) * PX / W); if (!q.ve[Math.max(0, Math.min(m.n - 1, c))]) continue; const dx = x - cx, dy = y - cy, D = Math.hypot(dx, dy, F); if (D >= R) continue;
      const e = 1 - D / R, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, roce = .45 + .55 * F / D, a = Math.atan2(dy, dx), g = ruido(x, y, s), corro = suave(x / 7, y / 6, s + 3), i = y * w + x;
      const chorro = suave(a * 6 + 40, d / 22, s + 1), nube = suave(x / 6 + 9, y / 5, s + 2), sucio = Math.min(.62, 1.15 * poco(e) * (.25 + .75 * chorro) * (.35 + .9 * nube) * (.75 + .5 * ruido(x, y, s + 6))) + (y - Y(0) < 7 && nube > .4 ? .2 * e : 0); if (sucio > .05) S[i] = 1 - (1 - S[i]) * (1 - sucio);
      if (g < .2 * e ** 1.35 * roce * (.3 + 1.5 * corro)) { const t = ruido(x, y, s + 4); pon(x, y, C.CRATER); if (t < .35 + e * .4) pon(x + ux, y + uy, C.CRATER); if (e > .4 && t < .4) { pon(x + ux * 2, y + uy * 2, C.DESCONCHE); pon(x - uy, y + ux, C.CRATER); } if (t > .45) pon(x - ux, y - uy, C.POLVO); if (t > .7) pon(x + uy, y - ux, C.DESCONCHE); }
      else if (e > .42 && corro > .98 - .55 * (e - .3) && K[i] === 0) K[i] = C.LADRILLO; } }
  // 3. Donde se juntan muchos impactos, el revoco se cae entero
  if (danos.marcas?.has(m)) { const N = K.slice(); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) n += N[(y + j) * w + x + i] === C.CRATER; if (n >= 5 && N[y * w + x] !== C.CRATER && ruido(x, y, 8) < .8) K[y * w + x] = C.LADRILLO; } }
  // 4. Fuego: de cada vano sale una lengua que se ensancha, se inclina con el viento y se deshace; encima mismo del dintel, donde más calor hubo, el hollín se quema y queda claro
  if (fue) m.celdas.forEach((c, i) => { const F = fue[i] / 255; if (!F) return; const [mw, ya, yb] = VANO[c.z] || VANO.V, cx = xs(c.c + .5), base = Y(piso(c.f) + (c.f ? 0 : c.base || 0)), y1 = base + yb, H = 9 + 34 * F * (.7 + .6 * ruido(c.s, c.f, 3)), sesgo = viento + (ruido(c.s, 5, s0) - .5) * .12;
    for (let y = Math.floor(base + ya - 14); y < y1 + H; y++) for (let x = Math.floor(cx - mw - 14); x < cx + mw + 16; x++) { if (!dentro(x, y)) continue; const t = (y - y1) / H, k = y * w + x; let d = 0;
      if (t >= 0) { const dx = Math.abs(x + .5 - cx - sesgo * (y - y1)), hw = mw * (1.1 + .75 * t) * Math.sqrt(Math.max(0, 1 - t ** 2.6)) + (suave(y / 3, x > cx ? 1 : 2, c.s) - .5) * 3.4; if (dx < hw) d = F * (1.5 - .95 * t) * (1 - .5 * (dx / hw) ** 3) * (.72 + .42 * suave(x / 1.6, y / 9, s0)); if (F > .62 && y - y1 < 1 + 5 * (F - .5) && dx < mw * .8) Q[k] = Math.max(Q[k], (F - .5) * 1.7 * (1 - (y - y1) / 6)); }
      else if (y < base + ya) { const l = 3 + 11 * ruido(x, c.s, 6); if (Math.abs(x + .5 - cx) < mw && ruido(x, c.s, 4) < .45) d = .42 * F * (1 - (base + ya - y) / l); }
      const hx = Math.max(0, Math.abs(x + .5 - cx) - mw), hy = Math.max(0, y - y1, base + ya - y), halo = F * .62 * Math.exp(-(hx * hx + hy * hy * .5) / 9); d = Math.max(d, halo); if (d > 0) S[k] = 1 - (1 - S[k]) * (1 - Math.min(.99, d));
      if (F > .55 && t > -.35 && t < .5 && suave(x / 4 + 30, y / 3, s0 + 5) > .86 - .12 * F && K[k] === 0) K[k] = C.LADRILLO; } });
  // 5. Huecos: la distancia al borde manda, no la celda. El borde sigue de una celda a otra; quedan el canto de los forjados y el de algún tabique
  if (est) m.celdas.forEach((c, i) => { if (est[i] !== 2) return; const xa = xs(c.c), xb = xs(c.c + 1), ya = Y(piso(c.f)), yb = Y(piso(c.f + 1)), v = (a, b) => es(c.c + a, c.f + b) === 2, cima = !hay.has(c.c * 100 + c.f + 1);
    for (let y = Math.floor(ya); y < yb; y++) for (let x = Math.floor(xa); x < xb; x++) { if (!dentro(x, y)) continue; const px = x + .5, py = y + .5; let d = 99; const L = px - xa, R = xb - px, B = py - ya, A = yb - py; if (!v(-1, 0)) d = Math.min(d, L); if (!v(1, 0)) d = Math.min(d, R); if (!v(0, -1)) d = Math.min(d, B); if (!v(0, 1) && !(cima && danos.abreTecho)) d = Math.min(d, A);
      for (const [a, b, e, f] of [[-1, -1, L, B], [1, -1, R, B], [-1, 1, L, A], [1, 1, R, A]]) if (!v(a, b) && !(b > 0 && cima)) d = Math.min(d, Math.hypot(e, f)); const n = suave(x / 3.2 + 50, y / 3.2, s0) * 4.6 - .9 + ruido(x, y, 2) * .9, k = y * w + x;
      if (d < n - 1) K[k] = K[k] || (ruido(x, y, 12) < .7 ? C.LADRILLO : 0); else if (d < n + .3) K[k] = C.ROTURA; else K[k] = v(0, -1) && y === Math.floor(ya) ? C.FORJADO : v(-1, 0) && x === Math.floor(xa) && suave(y / 2, c.c, s0) > .3 ? C.ROTURA : C.AIRE; } });
  // 5 bis. Lo que se han llevado las esferas o el derrumbe (derribo.js), con el canto del muro partido
  const vol = danos.vol?.get(m.k);
  if (vol?.alcanza(m)) { const falta = vol.corteDe(m), L = largo(m); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + x0 + .5) * PX - o, z = (y + y0 + .5) * PX + m.suelo; if (z < m.h + .5 && falta(Math.min(L, Math.max(0, u)), z)) K[y * w + x] = C.AIRE; }
    const N = K.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; if (N[k] < 13 && (N[k - 1] === C.AIRE || N[k + 1] === C.AIRE || N[k - w] === C.AIRE || N[k + w] === C.AIRE) && ruido(x, y, 21) < .85) K[k] = C.ROTURA; } }
  // 6. Alrededor de un hueco se ha soltado el revoco, a jirones
  if (est) { const N = K.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (N[y * w + x]) continue; const R = 1.2 + 5.5 * suave(x / 4 + 80, y / 4, s0 + 9); let cerca = false; for (let j = -6; j <= 6 && !cerca; j++) for (let i = -6; i <= 6; i++) if (dentro(x + i, y + j) && N[(y + j) * w + x + i] >= 13 && Math.hypot(i, j) < R) { cerca = true; break; } if (cerca) K[y * w + x] = C.LADRILLO; } }
  // 7. Grosor del revoco: sombra bajo el labio de arriba de cada calva
  { const N = K.slice(); for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) if (N[y * w + x] === C.LADRILLO && (N[(y + 1) * w + x] === 0 || N[(y + 1) * w + x] === C.POLVO)) K[y * w + x] = C.LABIO; }
  // 8. Cristales: cada ventana aguanta lo suyo. Cerca no queda ni la persiana; lejos, falta algún paño y quedan picos en el marco. Se suma a la capa: 6 a 11, lo mismo sin cristal; 12, sin cristal ni persiana
  const ondas = (danos.marcas?.get(m) || []).filter(q => q.t === 'onda'); if (ondas.length) m.celdas.forEach(c => { const cy = piso(c.f) + 1.6, cu = (c.c + .5) * W; let e = 0; for (const q of ondas) if (q.ve[c.c]) e = Math.max(e, 1 - Math.hypot(cu - q.u, cy - q.z, q.f) / q.lejos); const g = ruido(c.c * 7 + c.f, c.s, s0 + 13); if (e <= 0 || g > e * 2.1 + .06) return;
    const xa = Math.round(xs(c.c)), xb = Math.round(xs(c.c + 1)), ya = Math.round(Y(piso(c.f))), yb = Math.round(Y(piso(c.f + 1))), todo = e > .45 || g < e * .8, medio = (xa + xb) / 2, parte = ruido(c.s, c.f, 14) < .5; for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { if (!dentro(x, y)) continue; const k = y * w + x; if (K[k] > 5) continue; if (!todo && (x < medio) === parte) continue; // solo una hoja
      if (ruido(x, y, 15) < (todo ? .1 : .3)) continue; K[k] = e > .62 && K[k] === 0 && suave(x / 2.5, y / 1.5, s0 + 16) < .3 + e * .4 ? 12 : K[k] + 6; } });
  const D = new Uint8Array(w * h * 2); for (let k = 0; k < w * h; k++) { D[k * 2] = Math.min(255, S[k] * 255); D[k * 2 + 1] = K[k] * 16 + Math.min(15, Math.round(Math.max(0, Q[k]) * 15)); }
  return D;
}
