// Pintor: mundo + tandas + tiempo → píxeles. No guarda estado: se puede parar, rebobinar o grabar.
import { ARMAS } from './disparos-recetas.js';
import { lugar } from './disparos-recorrido.js';
import { SUBE } from './fortificaciones-pintor.js';
import { receta as explosion } from './explosiones-recetas.js';
import * as EX from './explosiones-pintor.js';
const PPM = 4, ALZA = PPM * SUBE, hash = EX.hash;
// polvo y dura: tamaño y duración del polvo. expo: segundos de trazo de la trazadora (como el obturador). brillo: destellos y luz. chispas: cuántas. cuadro: s por fotograma del polvo
export const VARIANTES = {
  sobrio:  { nombre: 'A · Sobrio', nota: 'Lo que se vería a simple vista: trazo corto, polvo suave, chispas contadas.', expo: 1 / 110, brillo: .65, chispas: .6, polvo: .85, dura: 1, cuadro: 0, tonos: 24 },
  dron:    { nombre: 'B · Cámara de dron', nota: 'Como el vídeo del Bradley: trazo largo de un píxel, destello que quema la imagen y chispas con ramas.', expo: 1 / 45, brillo: 1.5, chispas: 1.4, polvo: 1.55, dura: 1.8, cuadro: 0, tonos: 14, quema: 1 },
  marcado: { nombre: 'C · Pixel marcado', nota: 'Pocos tonos, borde duro y polvo a 12 fotogramas, como las piezas de PixelLab.', expo: 1 / 80, brillo: 1, chispas: 1, polvo: 1.1, dura: 1.1, cuadro: 1 / 12, tonos: 46, duro: 1 },
};
const POLVO = { caliza: [226, 210, 178], arcilla: [186, 140, 104], negra: [122, 112, 104] }, TONO = { gris: [172, 168, 160], claro: [232, 224, 206], teja: [188, 122, 92], hoja: [110, 128, 66], humo: [168, 170, 172], agua: [226, 236, 236], goma: [58, 55, 52] };
const FUEGO = [[255, 252, 232], [255, 226, 128], [247, 164, 52], [205, 86, 32]], TRAZA = { rojo: [[255, 232, 214], [240, 96, 64]], verde: [[232, 255, 220], [104, 220, 108]] };
const dither = (x, y) => ((((x & 1) * 2 + (y & 1) * 3) % 4) * 4 + (((x >> 1 & 1) * 2 + (y >> 1 & 1) * 3) % 4) + .5) / 16;
const pon = (d, w, h, x, y, c, a) => { if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return; const i = (y * w + x) * 4; if (a > 1) a = 1; d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a; };
const ve = (W, x, y, my) => x >= 0 && y >= 0 && x < W.w && y < W.h && W.fy[y * W.w + x] <= my * PPM + 3;   // ¿lo tapa algo más al sur?
const SUP = { muro: 'edificio', tejado: 'edificio', calle: 'calle', agua: 'agua' };
const opEx = (W, o) => ({ ppm: PPM, estilo: 'altura', suelo: W.suelo, viento: o.viento || [2, -1], noche: o.noche });
const recs = new WeakMap(), recEx = s => { if (!recs.has(s)) recs.set(s, explosion(s.explosion, s.cuerpo ? 'calle' : SUP[s.sup] || 'tierra', s.receta.marca?.semilla || 7, { cae: false, arde: false })); return recs.get(s); };

// lo que queda: se pinta sobre el fondo. Una cara que no se ve (norte, este, oeste) no enseña su agujero. o.solo(x, y): en qué píxeles puede pintar
// (entonces quien llama ya ha mirado si la cara se ve); marca.fuerza: cuánto se nota
export function pintaMarcas(d, W, sim, t = Infinity, o = {}) { const { w, h } = W; let fuerza = 1; const pone = pon; { const pon = (d, w, h, x, y, c, a) => pone(d, w, h, x, y, c, a * fuerza);
  for (const s of sim.sucesos) { if (s.t > t || !s.receta.marca) continue; const m = s.receta.marca, lado = Math.abs(s.n[2]) < .5; if (lado && !o.solo && s.n[1] < .3) continue; fuerza = m.fuerza ?? 1;
    const X = s.x * PPM, Y = s.y * PPM - s.z * ALZA; if (s.explosion) { if (s.sup === 'tierra' || s.sup === 'calle' || s.sup === 'tejado') { EX.pintaMarca(d, w, h, recEx(s), Math.round(X), Math.round(Y), opEx(W, o)); continue; } }
    const R = Math.max(.5, m.r * PPM), ca = Math.cos(m.a), sa = Math.sin(m.a), B = Math.ceil(R * 2.6 * m.largo) + 1;
    for (let y = Math.floor(Y - B); y <= Y + B; y++) for (let x = Math.floor(X - B); x <= X + B; x++) { if (!ve(W, x, y, s.y + .5) || (o.solo && !o.solo(x, y))) continue; const dx = x + .5 - X, dy = (y + .5 - Y) / (lado ? 1 : .85), a = lado ? dx : (dx * ca + dy * sa) / m.largo, b = lado ? dy : -dx * sa + dy * ca, q = Math.hypot(a, b) / R + (hash(x + m.semilla, y) - .5) * .5;
      const cerca = Math.floor(X) === x && Math.floor(Y) === y, j = (y * w + x) * 4, C = q => [d[j] * q, d[j + 1] * q, d[j + 2] * q];
      if (m.tipo === 'hoyo') { if (cerca || q < 1) pon(d, w, h, x, y, C(.5), .9); else if (q < 2.2 && hash(x, y + m.semilla) < .55) pon(d, w, h, x, y, POLVO[W.suelo], .45); }
      else if (m.tipo === 'picado') { if (cerca || q < .9) pon(d, w, h, x, y, [84, 80, 76], .8); else if (q < 1.7) pon(d, w, h, x, y, [184, 180, 170], .6); }
      else if (m.tipo === 'desconchado') { if (cerca || q < .6) pon(d, w, h, x, y, [58, 48, 42], .9); else if (q < 1.5) pon(d, w, h, x, y, [204, 186, 158], .75); }
      else if (m.tipo === 'teja') { if (cerca || q < .8) pon(d, w, h, x, y, [48, 34, 30], .9); else if (q < 1.6 && hash(x, y) < .5) pon(d, w, h, x, y, [204, 132, 100], .7); }
      else if (m.tipo === 'roto') { if (cerca || q < .8) pon(d, w, h, x, y, [70, 62, 46], .85); }
      else if (m.tipo === 'estrella') { if (cerca || q < .6) pon(d, w, h, x, y, [22, 24, 28], .9); else if (q < 1.6 && hash(x, y + m.semilla) < .6) pon(d, w, h, x, y, [206, 220, 222], .75); }
      else if (cerca || q < .7) pon(d, w, h, x, y, [196, 194, 184], .8); else if (q < 1.6 && s.receta.k > 1.6) pon(d, w, h, x, y, [40, 38, 38], .55); } } } }

function bola(d, W, x, y, z, r, c, a, V, my, sombra) { const { w, h } = W, X = x * PPM, Y = y * PPM - z * ALZA, R = Math.max(.7, r * PPM);
  if (sombra) { const sx = X + z * PPM * 1.3, sy = y * PPM + z * PPM * .9; for (let j = Math.floor(sy - R * .7); j <= sy + R * .7; j++) for (let i = Math.floor(sx - R); i <= sx + R; i++) { const q = ((i + .5 - sx) / R) ** 2 + ((j + .5 - sy) / R / .7) ** 2; if (q < 1 && i >= 0 && j >= 0 && i < w && j < h) { const k = (j * w + i) * 4, f = 1 - .1 * a * (1 - q); d[k] *= f; d[k + 1] *= f; d[k + 2] *= f; } } }
  for (let j = Math.floor(Y - R); j <= Y + R; j++) for (let i = Math.floor(X - R); i <= X + R; i++) { const dx = (i + .5 - X) / R, dy = (j + .5 - Y) / R, q = dx * dx + dy * dy; if (q > 1 || !ve(W, i, j, my)) continue; const op = V.duro ? (q > .55 && a < .5 ? 0 : a > .22 ? 1 : 0) : a * (1 - q * .7); if (V.duro ? op === 0 : dither(i, j) > op * 1.25) continue;
    const luz = .8 + .26 * (-dx * .6 - dy * .7) + .06, f = v => Math.round(v * luz / V.tonos) * V.tonos; pon(d, w, h, i, j, [f(c[0]), f(c[1]), f(c[2])], V.duro ? .95 : .55 + .4 * a); } }

// o: { variante, noche, viento: [x, y] m/s, traza: 'rojo'|'verde', cuadro: s entre fotogramas (el trazo no puede ser más corto) }
export function pinta(d, W, sims, o = {}) {   // sims: [{ sim, t }]
  const C = cuerpo(d, W, sims, o); if (o.noche) EX.pintaNoche(d, W.w, W.h, C.luces); brillo(d, W, sims, o, C); return C.luces; }
// En dos partes, para quien tenga su propia noche y sus temas: cuerpo() es lo que se oscurece y devuelve las luces; brillo(), lo que va encima.
// o.marcas === false: las marcas las pone quien llama
export function cuerpo(d, W, sims, o = {}) {
  const { w, h } = W, V = VARIANTES[o.variante || 'sobrio'], vi = o.viento || [2, -1], luces = [], ex = [], T = tono => tono === 'tierra' ? POLVO[W.suelo] : TONO[tono];
  if (o.marcas !== false) for (const { sim, t } of sims) pintaMarcas(d, W, sim, t, o);
  for (const { sim, t } of sims) for (const s of sim.sucesos) if (s.explosion && t >= s.t) { const rec = recEx(s); if (t - s.t < rec.fin) ex.push({ rec, x: Math.round(s.x * PPM), y: Math.round(s.y * PPM - s.z * ALZA), t: t - s.t }); }
  const oe = opEx(W, o); let ce = null; if (ex.length) { ce = EX.pintaCuerpo(d, w, h, ex, oe); luces.push(...ce.luces); }
  // 1. cuerpos: humo de la boca, estela del cohete, polvo, trozos, agua
  for (const { sim, t } of sims) { const tq = V.cuadro ? Math.floor(t / V.cuadro) * V.cuadro : t;
    for (const T0 of sim.tiros) { const [x, y, z] = T0.de, u = T0.dir; const e = tq - T0.t0; if (e > 0) for (const q of T0.boca.humo) { const k = e / q.vida; if (k >= 1) continue; bola(d, W, x + u[0] * q.s - u[1] * q.lado + vi[0] * e * .4, y + u[1] * q.s + u[0] * q.lado + vi[1] * e * .4, z * (T0.boca.atras && q.s < 0 ? .5 : 1) + e * .4, q.r0 + (q.r1 - q.r0) * Math.sqrt(k), TONO.humo, (1 - k) * .75, V, 1e9, 1); }
      if (ARMAS[sim.arma].cohete) for (const p of T0.puntos) { const e2 = tq - p[0], k = e2 / 1.6; if (e2 < 0 || k >= 1 || Math.hypot(p[1] - x, p[2] - y) < 11) continue; const g = hash(Math.round(p[1] * 9), Math.round(p[2] * 9)) - .5; bola(d, W, p[1] + vi[0] * e2 * .5 + g * k, p[2] + vi[1] * e2 * .5 - g * k, p[3] + e2 * .2, .14 + .4 * k, TONO.humo, (1 - k) * .6, V, p[2] + .5, 0); } }
    for (const s of sim.sucesos) { const e = tq - s.t, R = s.receta; if (e < 0) continue; if (s.explosion) continue;
      for (const p of R.polvo) { const q = e - p.t0, k = q / p.vida / V.dura; if (q < 0 || k >= 1) continue; const f = (1 - Math.exp(-5 * q)) / 5; bola(d, W, s.x + p.v[0] * f * 2 + vi[0] * q * .3, s.y + p.v[1] * f * 2 + vi[1] * q * .3, Math.max(.05, s.z + p.v[2] * f * 2), (p.r0 + (p.r1 - p.r0) * (1 - (1 - k) ** 2)) * V.polvo, T(p.tono), (1 - k) ** .8 * .95, V, s.y + .6, 1); }
      for (const p of R.trozos) { const z0 = s.z, tc = (p.v[2] + Math.sqrt(p.v[2] ** 2 + 2 * p.cae * z0)) / p.cae, q = Math.min(e, tc), fin = e > tc ? 1 - (e - tc) / 1.2 : 1; if (fin <= 0) continue; const freno = p.cae < 5 ? .5 : 1, x = s.x + p.v[0] * q * freno, y = s.y + p.v[1] * q * freno, z = z0 + p.v[2] * q - p.cae * q * q / 2, X = Math.floor(x * PPM), Y = Math.floor(y * PPM - z * ALZA), c = T(p.tono), g = .6 + p.claro * .5; if (ve(W, X, Y, y + .3)) pon(d, w, h, X, Y, c.map(v => v * g), fin); }
      if (R.hilo && e < R.hilo.dura) for (let k = 0, m = Math.round(s.z * ALZA); k <= m; k++) if (hash(k, Math.floor(e * 14)) < .7) pon(d, w, h, Math.floor(s.x * PPM), Math.floor(s.y * PPM - s.z * ALZA) + k, POLVO[W.suelo], .8 * (1 - e / R.hilo.dura));
      if (R.surtidor) { const S = R.surtidor, k = e / S.dura, X = s.x * PPM, Y = s.y * PPM; if (k < 1) { const H = S.alto * Math.sin(Math.min(1, k * 1.15) * Math.PI * .87) * ALZA; for (let q = 0; q <= H; q++) { const an = S.ancho * PPM * (1.25 - q / H * .8); for (let x = -Math.ceil(an); x <= an; x++) if (hash(Math.floor(X) + x, q + Math.floor(e * 18) * 3) < 1.1 - k * .8) pon(d, w, h, Math.floor(X + x), Math.floor(Y - q), TONO.agua, .9 - .4 * k); } }
        for (const g of S.gotas) { const z = g[2] * e - 4.9 * e * e; if (z > 0) pon(d, w, h, Math.floor(X + g[0] * e * PPM), Math.floor(Y + g[1] * e * PPM - z * ALZA), TONO.agua, .9); }
        const ka = e / (S.dura * 2.2); if (ka < 1) for (const f of [1, .55]) { const Ra = S.anillo * PPM * ka * f + .8; for (let a = 0; a < 40; a++) { const A = a / 40 * Math.PI * 2; if (hash(a, Math.floor(e * 9)) < .8) pon(d, w, h, Math.floor(X + Math.cos(A) * Ra), Math.floor(Y + Math.sin(A) * Ra * .8), TONO.agua, .5 * (1 - ka)); } } } } }
  // 2. luces: primero se juntan, luego cae la noche, y lo que brilla se pinta encima sin oscurecer
  const brillan = [];
  for (const { sim, t } of sims) { for (const T0 of sim.tiros) { const e = t - T0.t0, B = T0.boca, dura = Math.max(B.dura, o.cuadro || 0), k = e / dura; if (k >= 0 && k < 1) { const [x, y, z] = T0.de; luces.push([x * PPM, y * PPM - z * ALZA, (4 + B.R * 5) * PPM * V.brillo ** .5, .9 * (1 - k * .6)]); brillan.push(() => fuego(x, y, z, T0.dir, B.R * (1 - k * .5), B.atras)); } const p = T0.traz || ARMAS[sim.arma].cohete ? lugar(T0, t) : null; if (p) luces.push([p[0] * PPM, p[1] * PPM - p[2] * ALZA, 9 * V.brillo ** .5, .3]); }
    for (const s of sim.sucesos) { const D = s.receta.destello, e = t - s.t; if (!D || e < 0 || s.explosion) continue; const dura = Math.max(D.dura, o.cuadro || 0), k = e / dura; if (k < 1) { const X = s.x * PPM, Y = s.y * PPM - s.z * ALZA, R = D.R * PPM * (.7 + .5 * V.brillo) * (1 - k * .4); luces.push([X, Y, R * 7, 1.1 * V.brillo * (1 - k)]); brillan.push(() => { if (V.quema) resplandor(X, Y, R * 5, (1 - k) * .55); disco(X, Y, R, k, s.y + 1); }); } } }
  return { luces, brillan, ex, ce, oe };
  function resplandor(X, Y, R, a) { for (let y = Math.floor(Y - R); y <= Y + R; y++) for (let x = Math.floor(X - R); x <= X + R; x++) { const q = ((x - X) ** 2 + (y - Y) ** 2) / (R * R); if (q < 1 && dither(x, y) < (1 - q) * 1.4) pon(d, w, h, x, y, FUEGO[1], a * (1 - q) ** 2); } }
  function disco(X, Y, R, k, my) { for (let y = Math.floor(Y - R * 1.6); y <= Y + R * 1.6; y++) for (let x = Math.floor(X - R * 1.6); x <= X + R * 1.6; x++) { if (!ve(W, x, y, my)) continue; const dx = Math.abs(x + .5 - X) / R, dy = Math.abs(y + .5 - Y) / R, q = V.duro ? Math.min(Math.max(dx * .62, dy * 2.4), Math.max(dy * .62, dx * 2.4), Math.hypot(dx, dy) * 1.25) : Math.hypot(dx, dy) + (hash(x, y) - .5) * .5; if (q < 1) pon(d, w, h, x, y, FUEGO[Math.max(0, Math.min(3, Math.floor(q * 2.6 + k * 1.2)))], 1); } }
  function fuego(x, y, z, u, R, atras) { const X = x * PPM, Y = y * PPM - z * ALZA, L = R * PPM * 1.5, an = Math.max(.5, R * PPM * .42), ux = u[0], uy = u[1] - u[2] * SUBE; for (let s = 0; s <= L; s += .5) for (let l = -an; l <= an; l += .5) { const q = s / L, b = Math.sin(Math.min(1, q * 1.2 + .2) * Math.PI * .82) * an; if (Math.abs(l) > b) continue; pon(d, w, h, Math.floor(X + ux * s - uy * l), Math.floor(Y + uy * s + ux * l), FUEGO[Math.min(3, Math.floor(q * 2 + Math.abs(l) / an * 1.4))], .95); }
    if (atras) for (let s = 0; s < 2.2 * PPM; s++) pon(d, w, h, Math.floor(X - ux * s), Math.floor(Y - uy * s), FUEGO[1 + Math.floor(s / 4)] || FUEGO[3], .9); }
}
export function brillo(d, W, sims, o, { brillan, ex, ce, oe }) { const { w, h } = W, V = VARIANTES[o.variante || 'sobrio'];
  for (const f of brillan) f(); if (ce) EX.pintaBrillo(d, w, h, ex, ce.calientes, oe);
  for (const { sim, t } of sims) {
    for (const s of sim.sucesos) { const e = t - s.t; if (e < 0 || s.explosion) continue; const n = Math.round(s.receta.chispas.length * Math.min(1, V.chispas / 1.4));
      for (const c of s.receta.chispas.slice(0, n)) { const k = e / c.T; if (k >= 1) continue; for (let j = 0; j < (V.duro ? 1 : 3); j++) { const q = e - j * .008; if (q < 0) break; const f = (1 - Math.exp(-6 * q)) / 6, z = s.z + c.v[2] * f - 4.9 * q * q, x = s.x + c.v[0] * f, y = s.y + c.v[1] * f; if (z < 0) continue; const X = Math.floor(x * PPM), Y = Math.floor(y * PPM - z * ALZA); if (!ve(W, X, Y, y + 1)) continue; pon(d, w, h, X, Y, FUEGO[Math.min(3, Math.floor(k * 3) + (j ? 1 : 0))], 1 - j * .3); if (V.quema && c.rama && k > .4 && !j) { pon(d, w, h, X + 1, Y - 1, FUEGO[2], .7); pon(d, w, h, X - 1, Y - 1, FUEGO[2], .5); } } } }
    for (const T0 of sim.tiros) { const coh = ARMAS[sim.arma].cohete; if (!T0.traz && !coh) continue; const expo = Math.max(coh ? .012 : V.expo, o.cuadro || 0), C = TRAZA[o.traza || 'rojo']; let ant = null; const N = 90;
      // de más viejo a más nuevo: trazo de un píxel, la cola se apaga y la cabeza es casi blanca
      for (let i = 0; i <= N; i++) { const q = lugar(T0, t - expo * (1 - i / N)); if (!q || Math.hypot(q[0] - T0.de[0], q[1] - T0.de[1]) < (coh ? ARMAS.cohete.prende : 13)) { ant = null; continue; } const X = q[0] * PPM, Y = q[1] * PPM - q[2] * ALZA, a = V.duro ? 1 : .15 + .85 * (i / N) ** 1.2; if (ant) { const m = Math.max(1, Math.ceil(Math.max(Math.abs(X - ant[0]), Math.abs(Y - ant[1])))); if (m < 60) for (let j = 1; j <= m; j++) { const x = Math.floor(ant[0] + (X - ant[0]) * j / m), y = Math.floor(ant[1] + (Y - ant[1]) * j / m); if (x === ant[2] && y === ant[3]) continue; ant[2] = x; ant[3] = y; if (V.duro && i < N * .7 && (x + y) % 5 === 0) continue; if (ve(W, x, y, q[1] + .5)) pon(d, w, h, x, y, coh ? FUEGO[i > N * .7 ? 0 : 1] : i > N * .72 ? C[0] : C[1], a * (o.noche ? 1 : .85)); } } ant = [X, Y, ant?.[2], ant?.[3]]; } } } }
