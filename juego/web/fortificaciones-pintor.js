// Pintor: relieve → píxeles, sobre un suelo ya pintado. Quien añada volúmenes con colores propios usa materiales de 32 en adelante y R.rampas (../vehiculos). No guarda estado. La luz se calcula, así que la pieza puede mirar a cualquier lado.
import { M, hash, ruido } from './fortificaciones-relieve.js';
export const ESTILOS = {
  satelite: { nombre: 'A · Satélite', nota: 'Tonos continuos y grano. Lo más parecido a la foto.' },
  marcado: { nombre: 'B · Pixel marcado', nota: 'Pocos tonos y corte duro entre ellos, como las piezas de PixelLab.' },
  altura: { nombre: 'C · Con altura', nota: 'Como B, pero lo que sube, sube en pantalla (el estilo elegido para las explosiones).' },
};
// tierra removida, de sombra a sol. Mismos colores que SUBSUELO en ../explosiones/pintor.js (lo vigila prueba.mjs)
export const TIERRA = {
  caliza: [[78, 60, 44], [132, 110, 82], [172, 148, 112], [208, 184, 146], [232, 214, 178], [236, 220, 186]],
  arcilla: [[64, 38, 28], [104, 64, 42], [146, 92, 58], [182, 124, 82], [208, 158, 116], [204, 128, 76]],
  negra: [[24, 20, 20], [52, 46, 44], [82, 74, 70], [116, 107, 100], [150, 141, 132], [74, 64, 58]] };
const PARED = { caliza: [[34, 25, 20], [62, 47, 36], [104, 82, 60], [160, 134, 100]], arcilla: [[26, 16, 14], [54, 32, 24], [104, 62, 40], [150, 98, 62]], negra: [[12, 10, 12], [28, 24, 24], [54, 47, 44], [88, 79, 74]] };
const MAT = { [M.MADERA]: [[44, 32, 24], [84, 62, 44], [124, 96, 68], [160, 130, 96]], [M.SACO]: [[44, 48, 40], [90, 96, 78], [146, 150, 126], [208, 208, 188]], [M.METAL]: [[18, 18, 22], [40, 42, 46], [66, 70, 74], [104, 108, 110]], [M.OLIVA]: [[30, 34, 24], [58, 64, 42], [86, 94, 60], [122, 128, 86]], [M.CAJA]: [[40, 40, 26], [80, 78, 48], [116, 112, 70], [150, 146, 98]], [M.AGUA]: [[30, 36, 40], [52, 64, 70], [96, 112, 118], [150, 164, 168]] };
Object.assign(MAT, { [M.OSCURO]: [[16, 14, 14], [26, 22, 20]], [M.LONA]: [[44, 50, 54], [78, 88, 94], [112, 122, 126], [158, 168, 168]], [M.VAINA]: [[84, 62, 28], [150, 116, 50], [204, 168, 84], [236, 210, 130]], [M.RAMA]: [[70, 60, 50], [120, 106, 88], [168, 154, 130], [206, 194, 170]], [M.OXIDO]: [[48, 26, 20], [96, 50, 32], [140, 78, 46], [176, 110, 68]] });
const PAPELES = [[226, 222, 210], [206, 200, 186], [232, 228, 218], [214, 210, 200], [186, 186, 180], [92, 136, 128], [196, 192, 178], [222, 218, 206], [176, 170, 156], [112, 122, 142], [158, 132, 84]];   // casi todo blanco; algo turquesa, como en ref-3
const RED = [[58, 62, 38], [82, 86, 50], [104, 104, 64]];
const lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mezcla = (r, t) => { t = lim(t) * (r.length - 1); const k = Math.min(r.length - 2, Math.floor(t)), f = t - k; return [0, 1, 2].map(c => r[k][c] + (r[k + 1][c] - r[k][c]) * f); };

export const SOL = { alto: 28, exagera: 1.35 };   // grados sobre el horizonte, desde el noroeste
export function luz(R) {   // 1 = suelo llano al sol; menos, sombra; más, ladera que mira al sol
  const { w, h, z, mpp, dist } = R, n = w * h, el = SOL.alto * Math.PI / 180, L = new Float32Array(n), H = new Float32Array(n), ce = Math.cos(el) * Math.SQRT1_2, se = Math.sin(el), cae = Math.SQRT2 * mpp * Math.tan(el), sol = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let s = -9; if (x && y) { s = Math.max(H[i - w - 1], z[i - w - 1]) - cae; } H[i] = s; const x0 = x ? i - 1 : i, x1 = x < w - 1 ? i + 1 : i, y0 = y ? i - w : i, y1 = y < h - 1 ? i + w : i, llano = z[i] >= 0 ? 0 : -99, v = k => Math.max(z[k], llano),   // al borde de la zanja el suelo sigue llano
      gx = (v(x1) - v(x0)) / 2 / mpp * SOL.exagera, gy = (v(y1) - v(y0)) / 2 / mpp * SOL.exagera;
    const nl = (gx * ce + gy * ce + se) / Math.sqrt(1 + gx * gx + gy * gy) / se, sombra = s > z[i] + .03; sol[i] = sombra ? 0 : 1; L[i] = (sombra ? .5 : .5 + .5 * lim(nl, 0, 2.2)) * (z[i] < 0 ? Math.exp(z[i] * 1.1 / (.35 + Math.max(0, -dist[i]))) : 1); }
  return { L, sol }; }

function alisa(L, w, h) { const o = L.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; o[i] = (L[i] * 2 + L[i - 1] + L[i + 1] + L[i - w] + L[i + w] + (L[i - w - 1] + L[i + w + 1]) / 2) / 7; } return o; }   // manchas limpias en vez de grano
function colores(d, R, estilo) {   // color de cada casilla; el suelo de debajo sale de d
  const { w, h, z, mat, tono, polvo, pisoteo, ceniza, red, hoyo, cx = 0, cy = 0 } = R, n = w * h, { L, sol } = luz(R), duro = estilo !== 'satelite', T = TIERRA[R.suelo], P = PARED[R.suelo], LS = duro ? alisa(L, w, h) : L, e = R.edad, o = new Uint8ClampedArray(n * 4), rampa = T.slice(0, 5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = i * 4, ax = x + cx, ay = y + cy, g = hash(ax + R.semilla, ay), g2 = hash((ax >> 1) + 7, (ay >> 1) + R.semilla), m = mat[i], b = L[i], base = [d[j], d[j + 1], d[j + 2]]; let c;
    if (pisoteo[i]) { const f = duro ? (g2 < pisoteo[i] * 1.25 ? .5 : .14) : pisoteo[i] * .8; for (let k = 0; k < 3; k++) base[k] += (T[2][k] * .92 - base[k]) * f * (1 - e * .6); }   // la hierba se va donde se pisa
    if (ceniza[i]) { const f = ceniza[i] > .25 + g2 * .6 ? .8 : 0; for (let k = 0; k < 3; k++) base[k] += ((g2 < .2 ? 60 : 206) - base[k]) * f; }
    const suelo = () => { const f = duro ? (b < .62 ? .56 : b < .9 ? .82 : b < 1.12 ? 1 : 1.1) : .22 + .78 * Math.min(b, 1.25); return [base[0] * f * (f < 1 ? .97 : 1), base[1] * f, base[2] * f * (f < 1 ? 1.05 : 1)]; };
    if (m === M.SUELO) { c = suelo(); if (g2 < polvo[i] * (duro ? .34 : .5) * (1 - e * .8)) { const t = mezcla(rampa, duro ? (sol[i] ? .72 : .3) : .1 + b * .55); c = c.map((v, k) => v + (t[k] - v) * (duro ? .75 : .5)); } }
    else if (m === M.PISADO) { const s = tono[i] > .7 ? .74 : .6; c = suelo().map((v, k) => v * s + P[2][k] * .24); }
    else if (m === M.BASURA) { const p = PAPELES[tono[i] * 97 % PAPELES.length | 0]; c = p.map(v => v * (sol[i] ? 1 : .62)); }
    else if (m === M.TIERRA) { let t; if (duro) { const v = LS[i] - tono[i] * .5; t = v < .5 ? 0 : v < .74 ? .25 : v < 1.02 ? .5 : v < 1.3 ? .75 : 1; } else t = -.12 + b * .66 + (g - .5) * .2 + (g2 - .5) * .12 - tono[i] * .35;
      c = mezcla(rampa, t); if (!duro) c = c.map((v, k) => v + (base[k] - v) * .14);
      if (e) { const hierba = lim(e * 1.5 - .35 + (ruido(ax * R.mpp * .8, ay * R.mpp * .8 + 5) - .5) * 1.1); const v = duro ? (hierba > g2 * .9 + .05 ? .8 : 0) : hierba * .8; if (v) { const s = suelo(); c = c.map((q, k) => q + (s[k] * .92 - q) * v); } } }
    else if (m === M.PARED || m === M.FONDO) { const t = lim((b - .12) / .85); c = mezcla(P, duro ? Math.round(t * 3) / 3 : t); if (g < .08) c = c.map(v => v * 1.25 + 4); if (e) c = c.map((v, k) => v + (base[k] * .4 - v) * e * .3); }
    else { const r = MAT[m] || R.rampas[m - 32]; let t = .1 + b * .55 + (tono[i] - .5) * .25; if (m === M.AGUA) t = b * .8 + (g < .1 ? .3 : 0); const pasos = R.pasos && m >= 32 ? R.pasos : 4; c = mezcla(r, duro ? Math.round(lim(t) * pasos) / pasos : t); }
    if (red[i]) { const v = (ax * 2 + ay) % 5 < 4 && g > .12; if (v) { const r = RED[red[i] - 1] || RED[0], f = sol[i] ? 1.05 : .8; c = r.map(q => q * f); } else c = c.map(v => v * .6); }
    if (duro && hoyo[i] < .06 && m !== M.METAL && m !== M.OLIVA && m < 32 && !red[i] && y > 0 && x > 0) { // labio de la zanja: un píxel claro donde le da el sol
      if (m <= M.TIERRA && sol[i] && (hoyo[i + 1] > .3 || (i + w < n && hoyo[i + w] > .3))) c = c.map((v, k) => v + (T[4][k] - v) * .55 * (1 - e * .7)); }
    o[j] = c[0]; o[j + 1] = c[1]; o[j + 2] = c[2]; o[j + 3] = 255; }
  return o; }

export const SUBE = .8;   // en C, metros de pantalla por metro de altura
export function pinta(d, R, { estilo = 'marcado' } = {}) {
  const { w, h, z, mpp, mat, vuela, cuenco } = R, o = colores(d, R, estilo), PA = PARED[R.suelo]; if (estilo !== 'altura') { d.set(o); return; }
  const K = SUBE / mpp;   // cada columna, de sur a norte: lo que queda detrás de algo alto no se ve
  for (let x = 0; x < w; x++) { let hor = h; for (let y = h - 1; y >= 0; y--) { const i = y * w + x, sy = Math.max(0, Math.round(y - z[i] * K)); if (sy >= hor) continue; const alto = hor - sy > 2 && mat[i] !== 0, pared = y < h - 1 && z[i + w] < -.25 && z[i] - z[i + w] > .15 && mat[i] <= M.FONDO && !cuenco[i + w];
    if (vuela[i]) { for (let q = sy; q < hor; q++) { const j = (q * w + x) * 4, b = q > sy + 1 && hor < h ? (hor * w + x) * 4 : -1; for (let k = 0; k < 3; k++) d[j + k] = b < 0 ? o[i * 4 + k] : d[b + k]; } hor = sy; continue; }
    for (let q = sy; q < hor; q++) { const j = (q * w + x) * 4, f = alto && q > sy + 1 ? .7 : 1, c = pared && q > sy ? PA[q - sy <= 1 ? 1 : 0] : R.bajos && mat[i] >= 32 && q > sy && y - q < R.bajos * K ? R.rodaje[y - q < 1 ? 0 : (x + R.cx) % 3 ? 1 : 2] : null; for (let k = 0; k < 3; k++) d[j + k] = c ? c[k] : o[i * 4 + k] * f; } hor = sy; } } }

// a escala de mapa: n × n casillas del relieve hacen un píxel. La zanja se exagera: si no, a 3,38 m por píxel desaparece
// La capa sale suelta (color ya multiplicado y cuánto queda del mapa), para guardarla. `borde`: píxeles de margen que se tiran. `llano`: el suelo del mapa, casilla a casilla; sin él, gris.
export function capaMapa(R, escala, borde = 0, llano = new Uint8ClampedArray(R.w * R.h * 4).fill(150)) { const s = escala / R.mpp, B = borde, W = Math.ceil(R.w / s - 1e-6) - 2 * B, H = Math.ceil(R.h / s - 1e-6) - 2 * B, c = colores(llano, R, 'satelite'), o = new Float32Array(W * H * 4), T = PARED[R.suelo][0];
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { let a = [0, 0, 0], b = 0, hoy = 0, tie = 0, nn = 0;   // a: color de lo que se pone; b: cuánta luz le queda al suelo de alrededor
    for (let y = Math.floor((Y + B) * s); y < Math.min(R.h, (Y + B + 1) * s); y++) for (let x = Math.floor((X + B) * s); x < Math.min(R.w, (X + B + 1) * s); x++) { const i = y * R.w + x; nn++; if (R.hoyo[i] > .3 && R.z[i] < -.2) { hoy++; continue; } if (R.mat[i] === 0) { b += Math.min(1, c[i * 4 + 1] / (llano[i * 4 + 1] || 1)); continue; } tie++; for (let k = 0; k < 3; k++) a[k] += c[i * 4 + k]; }
    const j = (Y * W + X) * 4, q = nn - hoy || 1, f = lim(tie / q * 1.15), osc = lim(hoy / nn * 2.1, 0, .88), l = q > tie ? b / (q - tie) : 1; for (let k = 0; k < 3; k++) o[j + k] = lim(a[k] / (tie || 1) * 1.04, 0, 255) * f * (1 - osc) + T[k] * osc; o[j + 3] = (1 - f) * (1 - osc) * l; }
  return { w: W, h: H, c: o }; }
export function ponCapa(d, w, h, C, x0, y0, salta) { for (let Y = 0; Y < C.h; Y++) for (let X = 0; X < C.w; X++) { const px = X + x0, py = Y + y0, i = (Y * C.w + X) * 4, q = C.c[i + 3]; if (q > .999 || px < 0 || py < 0 || px >= w || py >= h || salta?.(px, py)) continue; const j = (py * w + px) * 4; for (let k = 0; k < 3; k++) d[j + k] = d[j + k] * q + C.c[i + k]; } }
export function pintaMapa(d, w, h, R, x0, y0, escala) { ponCapa(d, w, h, capaMapa(R, escala), x0, y0); }

export function suelo(w, h, tipo, sal = 0, mpp = .25) {   // campo inventado para el visor
  const C = { caliza: [204, 184, 144], arcilla: [134, 122, 78], negra: [150, 154, 156] }[tipo], d = new Uint8ClampedArray(w * h * 4), hier = { caliza: [168, 160, 108], arcilla: [104, 106, 62], negra: [124, 124, 116] }[tipo];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x * mpp, Y = y * mpp, j = (y * w + x) * 4, a = ruido(X / 7 + sal, Y / 7), b = ruido(X / 1.6, Y / 1.6 + sal), g = hash(x + sal, y), g2 = hash(x >> 1, (y >> 1) + sal), v = a * .7 + b * .3 > .56 ? .55 : 0, u = g < .06 ? .88 : g > .95 ? 1.06 : g2 < .16 ? .95 : 1; for (let k = 0; k < 3; k++) d[j + k] = (C[k] + (hier[k] - C[k]) * v) * u; d[j + 3] = 255; } return d; }
