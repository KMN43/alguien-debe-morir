// Fuego y humo de un vehículo. Todo sale del tiempo t y la semilla, sin estado: se puede parar o rebobinar.
// El humo, los chispazos y los estallidos son «recetas» para ../explosiones/pintor.js; aquí solo se dibujan las llamas y las brasas.
import { pintaCuerpo, pintaNoche, pintaBrillo, hash } from './explosiones-pintor.js';
import { ESTADOS } from './vehiculos-recetas.js';
export const FUEGO = [[255, 252, 232], [255, 226, 128], [247, 164, 52], [205, 86, 32], [112, 46, 34]];   // el de las explosiones (lo vigila prueba.mjs)
export const LLAMAS = {
  ninguna: { nombre: '1 · Sin llamas', nota: 'La norma del mapa: humo, brasas y resplandor.' },
  ratos: { nombre: '2 · A ratos', nota: 'Lenguas pequeñas que se avivan y se apagan, como los incendios de trincheras.' },
  vivas: { nombre: '3 · Vivas', nota: 'Siempre encendidas y más altas.' } };
const HUMO = {   // cada: segundos entre bocanadas; r: radio final (m); sube: m/s; negro: hollín
  alcanzado: { cada: .28, vida: 7, r: [1.4, 2.6], sube: 3.4, negro: .45, fam: 'gris', op: .85 },
  ardiendo: { cada: .3, vida: 9, r: [1.7, 3], sube: 3, negro: .85, fam: 'humo', op: .95 },
  negro: { cada: .24, vida: 12, r: [2, 3.8], sube: 3.2, negro: 1.25, fam: 'humo', op: 1 },
  rescoldo: { cada: .4, vida: 9, r: [.7, 1.4], sube: 1.5, negro: 0, fam: 'humo', op: .5, penacho: 1 } };
// el pintor trama hollín con humo claro; acercar los dos tonos evita el ajedrez y da a cada estado su color. Un humo, una función: el pintor las recuerda
const hacia = (m, k) => c => c.map((v, i) => v + (m[i] - v) * k), TONO = { alcanzado: hacia([128, 126, 122], .45), ardiendo: hacia([72, 69, 69], .62), negro: hacia([48, 45, 46], .68), rescoldo: hacia([150, 148, 144], .3) };
const azarDe = (s, k) => n => hash(k * 131 + n * 17 + 5, s * 7 + n);
// lo que está en el aire en el segundo t
export function receta(V, t, viento = [2, -1]) {
  const H = HUMO[V.estado], R = { tipo: 'vehiculo', superficie: 'tierra', material: 'tierra', semilla: V.semilla, molde: 0, rasgo: 'normal', aire: 0, ancho: 4, destellos: [], onda: null, eyecta: [], bolas: [], chispas: [], brasas: [], picado: [] }; if (!H || !V.focos.length) return R;
  const v = Math.hypot(...viento), tumba = 1 / (1 + v * .07), e = Math.sqrt(V.fuego), s = V.semilla % 9973, X = V.x, Y = V.y;   // con viento, la columna se tumba y se estira
  const cada = H.cada / (.75 + .25 * V.focos.length), k0 = Math.ceil((t - H.vida) / cada), k1 = Math.floor(t / cada);
  for (let k = k0; k <= k1; k++) { const a = azarDe(s, k), f = V.focos[Math.floor(a(1) * a(1) * V.focos.length)], t0 = k * cada; R.bolas.push({ x: f.x - X + (a(2) - .5) * f.R, y: f.y - Y + (a(3) - .5) * f.R, vx: 0, vy: 0, h: f.h, sube: H.sube * tumba * (.8 + a(4) * .5) * e, r0: .35 * e, r1: (H.r[0] + a(5) * (H.r[1] - H.r[0])) * e, crece: H.vida * .55, t0, vida: H.vida * (.75 + a(6) * .25), op: H.op, negro: H.negro * (.8 + a(7) * .4), viento: .75 + a(8) * .4, fam: H.fam, penacho: H.penacho }); }
  if (V.estado === 'alcanzado') { const m = V.municion, paso = .55, hasta = Math.floor(t / paso);   // munición que salta: a golpes, sin ritmo
    for (let k = hasta - 5; k <= hasta; k++) { const a = azarDe(s + 77, k); if (a(1) > .2 + .55 * Math.min(1, m)) continue; const f = V.focos[0], t0 = k * paso + a(2) * .4, x = f.x - X + (a(3) - .5) * f.R, y = f.y - Y + (a(4) - .5) * f.R, gordo = a(5) < .3 * m; R.destellos.push({ t: t0, x, y: y - f.h * .85, R: gordo ? 1.9 : .8 + a(6) * .5, dura: .13 });
      for (let q = 0, n = (gordo ? 9 : 4) * Math.max(.4, Math.min(1.2, m)); q < n; q++) { const b = azarDe(s + 300 + q, k); R.chispas.push({ a: b(1) * 6.283, D: 3 + b(2) * (gordo ? 13 : 7), H: 1 + b(3) * 6, T: .5 + b(4) * .8, t0, x, y }); }
      if (gordo) for (let q = 0; q < 3; q++) { const b = azarDe(s + 500 + q, k); R.bolas.push({ x, y, vx: (b(1) - .5) * 3, vy: (b(2) - .5) * 3, h: f.h, sube: 5, r0: .4, r1: 1.4 + b(3), crece: .5, t0, vida: 1.6, op: 1, negro: 1, viento: 1, fam: 'humo', fuego: .45 + b(4) * .3 }); } } }
  return R; }
// de 0 a 1: se aviva y se apaga (la misma idea que en trincheras)
export const avivado = (f, t, modo) => modo === 'vivas' ? .8 + .2 * Math.sin(t * 2.1 + f.ph) : Math.max(0, .5 + .5 * Math.sin(t * .75 + f.ph) * Math.sin(t * 1.9 + f.ph * 2) + .12 * Math.sin(t * 5 + f.ph));
const FUERZA = { alcanzado: 1, ardiendo: 1, negro: .55, rescoldo: 0, frio: 0 };
function llamas(d, w, h, V, X, Y, t, o, modo) { const e = o.ppm, q = Math.floor(t * 10), v = o.viento || [2, -1]; if (modo === 'ninguna') return;
  for (const f of V.focos) { const chorro = V.estado === 'alcanzado' && f.t === 'chorro' && V.municion > .4, a = (chorro ? .75 + .25 * Math.sin(t * 9 + f.ph) : avivado(f, t, modo)) * FUERZA[V.estado]; if (a < .3) continue;
    const x0 = X + (f.x - V.x) * e, y0 = Y + (f.y - V.y - f.h * .85) * e, an = f.R * e * (chorro ? .45 : .55) * (.6 + .4 * a), al = (chorro ? 5.2 : (modo === 'vivas' ? 3.6 : 2.5)) * a * e * Math.sqrt(V.fuego), n = Math.max(1, Math.round(an / 1.6));
    for (let k = -n; k <= n; k++) { const m = hash(k + 50 + (f.ph | 0), q >> 1), g = hash(k * 7 + (f.ph | 0), q), alto = al * (1 - (k / (n + .8)) ** 2) * (.45 + .75 * m), xb = x0 + k * an / n;   // lenguas de un par de píxeles
      for (let y = 0; y <= alto; y++) { const u = y / (alto || 1), gr = Math.max(.6, (1 - u) * 1.7), x = xb + v[0] * u * u * .22 * e * .5 + Math.sin(u * 4 + g * 6) * .6, yy = y0 - y + v[1] * u * u * .1 * e * .5; const calor = u * 3 + Math.abs(k) / (n + 1) * 1.6 + (g - .5) * .8 - a * .4;
        for (let i = 0; i < gr; i++) { const px = Math.round(x + i - gr / 2), py = Math.round(yy); if (px < 0 || py < 0 || px >= w || py >= h) continue; const c = FUEGO[Math.max(chorro ? 0 : 1, Math.min(4, Math.round(calor)))], j = (py * w + px) * 4; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; } } } } }
function brasas(d, w, h, V, X, Y, t, o) { if (!ESTADOS[V.estado].arde) return; const e = o.ppm; for (const f of V.focos) for (let k = 0; k < (V.estado === 'rescoldo' ? 9 : 4); k++) { const a = azarDe(V.semilla % 991 + k, f.ph | 0), p = .5 + .5 * Math.sin(t * (1 + a(1) * 1.5) + a(2) * 6.28); if (p < .35) continue; const x = Math.round(X + (f.x - V.x + (a(3) - .5) * f.R * 1.6) * e), y = Math.round(Y + (f.y - V.y - f.h * .85 + (a(4) - .5) * f.R * 1.2) * e); if (x < 0 || y < 0 || x >= w || y >= h) continue; const c = FUEGO[p > .85 ? 2 : 3], j = (y * w + x) * 4; for (let n = 0; n < 3; n++) d[j + n] += (c[n] - d[j + n]) * .85; } }
// lo que nació fuera de [desde, hasta) no sale: así un estado releva a otro sin que el humo dé un salto
function corta(R, desde = -1e9, hasta = 1e9) { for (const [k, c] of [['bolas', 't0'], ['chispas', 't0'], ['destellos', 't']]) R[k] = R[k].filter(q => q[c] >= desde && q[c] < hasta); return R; }
const vivo = (q, t) => t >= (q.desde ?? -1e9) && t < (q.hasta ?? 1e9);
// vs: [{ V, x, y, desde, hasta }] en píxeles y segundos (desde y hasta, si el estado va a cambiar); o: { ppm, viento [x, y] m/s, noche, suelo, llamas }. El vehículo ya está en el suelo pintado
export function pintaFuego(d, w, h, vs, t, o) { const F = cuerpoFuego(d, w, h, vs, t, o); if (o.noche) pintaNoche(d, w, h, F.luces); brilloFuego(d, w, h, F); return F.luces; }
// en dos pasos, para quien tenga su propia noche: el humo y su sombra; luego, ya oscurecido, lo que brilla
export function cuerpoFuego(d, w, h, vs, t, o) {
  o = { estilo: 'altura', suelo: 'caliza', ...o }; const modo = o.llamas || 'ratos', lista = vs.map(q => ({ rec: corta(receta(q.V, t, o.viento), q.desde, q.hasta), x: q.x, y: q.y, t }));
  o.alza = .85; const luces = [], calientes = []; for (const q of [...lista].sort((a, b) => a.y - b.y)) { const c = pintaCuerpo(d, w, h, [q], { ...o, tono: TONO[vs[lista.indexOf(q)].V.estado] }); luces.push(...c.luces); calientes.push(...c.calientes); }
  for (const { V, x, y } of vs.filter(q => vivo(q, t))) for (const f of V.focos) { const F = FUERZA[V.estado], a = avivado(f, t, modo), tit = .85 + .15 * Math.sin(t * 23 + f.ph) * Math.sin(t * 37 + f.ph * 2), I = V.estado === 'rescoldo' ? .16 : F * (.35 + .6 * a); if (I > .02) luces.push([x + (f.x - V.x) * o.ppm, y + (f.y - V.y) * o.ppm, (V.estado === 'rescoldo' ? 3 : 7 + 6 * a) * o.ppm * Math.sqrt(V.fuego), I * tit]); }
  return { vs, t, o, modo, lista, luces, calientes }; }
export function brilloFuego(d, w, h, { vs, t, o, modo, lista, calientes }) {
  for (const q of vs) if (vivo(q, t)) { brasas(d, w, h, q.V, q.x, q.y, t, o); llamas(d, w, h, q.V, q.x, q.y, t, o, modo); }
  pintaBrillo(d, w, h, lista, calientes, o); }
