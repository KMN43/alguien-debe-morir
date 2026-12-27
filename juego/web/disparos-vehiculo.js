// Disparos sobre un vehículo en volumen (vehiculos-3d.js): contra qué triángulo choca la bala, desde dónde se tira para dar donde se ha tocado, y lo que queda
// pegado a la chapa. No mira la tarjeta gráfica: el choque se calcula con las mallas, así que da igual cómo esté girado, volcado o caído. Las reglas, en disparos-dano.js.
import * as T from './three.module.min.js';
import { RAMPAS } from './vehiculos-volumen.js';
import { vehiculo as recetaV, DANOS } from './vehiculos-recetas.js';
import { SUBE } from './fortificaciones-pintor.js';
import { ARMAS, azar } from './disparos-recetas.js';
import { tanda, altura } from './disparos-recorrido.js';
import { cuerpo as pintaCuerpo, brillo as pintaBrillo, pintaMarcas } from './disparos-pintor.js';
import { zona, cara, juzga, ZONAS, CARAS } from './disparos-dano.js';
export { ARMAS };
export const vale = modelo => modelo in zona;   // de momento, solo el T-90
const LEJOS = 70, GOLPE = .1, ASPECTO = 'dron', SUP = { goma: 'goma', vidrio: 'vidrio', metal: 'metal', hueco: 'metal' }, NOM = Object.keys(RAMPAS), deMat = k => k === 31 ? 'blindaje' : SUP[NOM[k]] || 'blindaje';

// ---- la forma ----  cada malla en sus propios ejes, con la caja de cada triángulo para descartar deprisa
const hechas = new WeakMap();
function malla(g) { if (hechas.has(g)) return hechas.get(g); const p = g.attributes.position.array, k = g.attributes.mt.array, n = p.length / 9, c = new Float32Array(n * 6), t = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], sup = [];
  for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { const a = p[i * 9 + e], b = p[i * 9 + 3 + e], d = p[i * 9 + 6 + e]; c[i * 6 + e] = Math.min(a, b, d) - 1e-4; c[i * 6 + 3 + e] = Math.max(a, b, d) + 1e-4; t[e] = Math.min(t[e], c[i * 6 + e]); t[e + 3] = Math.max(t[e + 3], c[i * 6 + 3 + e]); } sup.push(deMat(k[i * 6])); }
  const r = { p, c, t, sup, n }; hechas.set(g, r); return r; }
const partes = S => [['casco', S.m.casco], ['torre', S.m.torre], ['atras', S.m.atras], ...S.m.resto.map((m, i) => ['resto' + i, m])].filter(q => q[1]);
// una foto del vehículo tal como está: aunque luego se mueva, la bala ya ha salido
export function forma(S) { return partes(S).map(([parte, m]) => { m.updateMatrixWorld(true); return { parte, M: malla(m.geometry), sale: m.matrixWorld.clone(), entra: m.matrixWorld.clone().invert() }; }); }
const A = new T.Vector3(), B = new T.Vector3(), N = new T.Vector3(), gira = (v, m) => N.set(...v).transformDirection(m).toArray();
// lo primero que hay entre dos puntos del mundo (x al este, y al sur, z arriba)
export function toque(F, ax, ay, az, bx, by, bz) { let f = 1, q = null;
  for (const P of F) { A.set(ax, -ay, az).applyMatrix4(P.entra); B.set(bx, -by, bz).applyMatrix4(P.entra); const { p, c, t, n } = P.M, x0 = Math.min(A.x, B.x), x1 = Math.max(A.x, B.x), y0 = Math.min(A.y, B.y), y1 = Math.max(A.y, B.y), z0 = Math.min(A.z, B.z), z1 = Math.max(A.z, B.z); if (x0 > t[3] || x1 < t[0] || y0 > t[4] || y1 < t[1] || z0 > t[5] || z1 < t[2]) continue;
    const ox = A.x, oy = A.y, oz = A.z, dx = B.x - ox, dy = B.y - oy, dz = B.z - oz;
    for (let i = 0; i < n; i++) { const j = i * 6; if (x0 > c[j + 3] || x1 < c[j] || y0 > c[j + 4] || y1 < c[j + 1] || z0 > c[j + 5] || z1 < c[j + 2]) continue;
      const k = i * 9, X = p[k], Y = p[k + 1], Z = p[k + 2], ex = p[k + 3] - X, ey = p[k + 4] - Y, ez = p[k + 5] - Z, gx = p[k + 6] - X, gy = p[k + 7] - Y, gz = p[k + 8] - Z, hx = dy * gz - dz * gy, hy = dz * gx - dx * gz, hz = dx * gy - dy * gx, det = ex * hx + ey * hy + ez * hz; if (Math.abs(det) < 1e-10) continue;
      const sx = ox - X, sy = oy - Y, sz = oz - Z, u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue; const s = (gx * qx + gy * qy + gz * qz) / det; if (s < 0 || s >= f) continue;
      f = s; const nx = ey * gz - ez * gy, ny = ez * gx - ex * gz, nz = ex * gy - ey * gx, l = Math.hypot(nx, ny, nz) * (nx * dx + ny * dy + nz * dz > 0 ? -1 : 1); q = { P, i, l: [ox + dx * s, oy + dy * s, oz + dz * s], nl: [nx / l, ny / l, nz / l], dl: [dx, dy, dz] }; } }
  if (!q) return null; const n = gira(q.nl, q.P.sale), L = Math.hypot(...q.dl), sup = q.P.M.sup[q.i]; return { f, p: [ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f], n: [n[0], -n[1], n[2]], sup, cuerpo: { parte: q.P.parte, l: q.l, nl: q.nl, dl: q.dl.map(v => v / L), sup } }; }

// ---- apuntar ----  qué hay bajo un píxel: se mira por él, de arriba abajo, con la misma proyección del dibujo (lo que sube, sube en pantalla)
export function senala(F, W, px, py, ppm) { const mira = (X, Y) => toque(F, X, Y + 12 * SUBE, 12, X, Y - .5 * SUBE, -.5), x = px / ppm, y = py / ppm; for (const [i, j] of [[0, 0], [0, .12], [0, -.12], [.12, 0], [-.12, 0]]) { const q = mira(x + i, y + j); if (q) return q; }
  for (let z = 1.5; z > -2; z -= .02) { const h = altura(W, x, y + z * SUBE); if (h >= z) return { p: [x, y + h * SUBE, h], n: [0, 0, 1], sup: 'tierra' }; } return { p: [x, y, 0], n: [0, 0, 1], sup: 'tierra' }; }
const ALTURAS = [3, 8, 16, 28, 42, 60, 78], sitio = (p, g, e) => { const a = g * Math.PI / 180, b = e * Math.PI / 180; return [p[0] + Math.sin(a) * Math.cos(b) * LEJOS, p[1] - Math.cos(a) * Math.cos(b) * LEJOS, p[2] + Math.sin(b) * LEJOS]; };
// el sitio más bajo desde el que se ve lo tocado. rumbo: grados desde el norte, o null para cualquiera. Si desde ese rumbo no se ve, tira igual y da en lo que haya delante
export function desdeDonde(F, q, rumbo, semilla, W) { const r = azar(semilla), libre = u => { for (let s = .2; s < 9; s += .2) if (q.p[2] + u[2] * s < altura(W, q.p[0] + u[0] * s, q.p[1] + u[1] * s) + .01) return false; return true; }, giros = rumbo == null ? Array.from({ length: 24 }, (_, i) => i * 15 + r() * 10) : [0, -12, 12, -25, 25].map(v => rumbo + v);
  for (const e of ALTURAS) { const van = giros.map(g => sitio(q.p, g, e)).filter(o => { const u = o.map((v, i) => (v - q.p[i]) / LEJOS); if (u[0] * q.n[0] + u[1] * q.n[1] + u[2] * q.n[2] < .12 && q.cuerpo) return false; if (W && !libre(u)) return false; const h = toque(F, ...o, ...q.p.map((v, i) => v - u[i] * .05)); return q.cuerpo ? h && Math.hypot(...h.p.map((v, i) => v - q.p[i])) < .08 : !h; }); if (van.length) return rumbo == null ? van[Math.floor(r() * van.length)] : van[0]; }
  return sitio(q.p, giros[0], ALTURAS[0]); }

// ---- lo que se guarda con la escena (S.capa) ----  todo con su segundo t, así que se puede parar y rebobinar
class Capa { constructor(S) { this.S = S; this.sims = []; this.toques = []; this.golpes = S.golpe ? [{ golpe: S.golpe, desde: 0, salta: 0 }] : []; }
  golpeEn(t) { return this.golpes.findLast(g => t >= g.desde); }
  // pone en la escena el daño que toca a esa hora y da su reloj
  reloj(t) { const S = this.S, q = this.golpeEn(t), g = q?.golpe || null; if (g !== S.golpe) { S.golpe = g; S.armada = -1; if (!g) S.arma(S.base.V); } return q ? t - q.desde + q.salta : t; }
  golpea(golpe, desde) { this.golpes.push({ golpe, desde, salta: this.golpes.length ? GOLPE : 0 }); }   // sobre otro daño, sin pasar otra vez por intacto
  mundo() { const S = this.S, { w, h, ppm, suelo } = S.o, W = this.W ||= { w, h, mpp: 1 / ppm, suelo, mat: new Uint8Array(w * h), llano: Float32Array.from({ length: w * h }, (_, i) => i / w | 0), alto: new Float32Array(w * h) }; W.z = (S.puesto || S.base).R.z; return W; }
  // antes del vehículo, lo que queda en el suelo; después, lo que queda en la chapa, allí donde esté ahora
  enSuelo(d, o) { const W = this.mundo(), t = this.t; W.fy = W.llano; for (const { sim, t0 } of this.sims) if (t >= t0) pintaMarcas(d, W, { sucesos: sim.sucesos.filter(s => !s.cuerpo) }, t - t0, o); }
  enChapa(d) { const S = this.S, { w, ppm } = S.o, V = S.vista, W = this.mundo(), t = this.t, K = SUBE * ppm, G = this.golpeEn(t), tizna = G && DANOS[G.golpe.dano].calor > .5 ? 1 - .8 * Math.min(1, Math.max(0, t - G.desde) / 4) : 1, donde = Object.fromEntries(partes(S)); W.fy = W.alto; if (V.alt) for (let i = 0; i < W.alto.length; i++) W.alto[i] = W.llano[i] + (V.mat[i] ? V.alt[i] * K : 0); else W.alto.set(W.llano); for (const m of Object.values(donde)) m.updateMatrixWorld(true);
    const sucesos = []; for (const { sim, t0 } of this.sims) for (const s of sim.sucesos) { const c = s.cuerpo, m = c && donde[c.parte]; if (!m || t < t0 + s.t || !s.receta.marca) continue; const n = gira(c.nl, m.matrixWorld); if (n[2] - n[1] * SUBE < .08) continue;
      A.set(...c.l).applyMatrix4(m.matrixWorld); const x = A.x, y = -A.y, z = A.z, i = Math.floor((y - z * SUBE) * ppm) * w + Math.floor(x * ppm); if (V.alt && (!V.mat[i] || Math.abs(V.alt[i] - z) > .4)) continue;   // algo lo tapa
      const u = gira(c.dl, m.matrixWorld); sucesos.push({ t: 0, x, y, z, n: [n[0], -n[1], n[2]], receta: { k: s.receta.k, marca: { ...s.receta.marca, a: Math.atan2(-u[1], u[0]), fuerza: G && t0 + s.t <= G.desde + 1e-6 ? tizna : 1 } } }); }
    pintaMarcas(d, W, { sucesos }, Infinity, { solo: V.alt ? (x, y) => V.mat[y * w + x] : () => true }); }
  op(o) { return { variante: ASPECTO, noche: o.noche, viento: o.viento, traza: o.traza, cuadro: this.cuadro, marcas: false }; }
  cuerpo(d, o) { const W = this.mundo(); this.vivos = this.sims.filter(q => this.t >= q.t0 && this.t < q.t0 + q.sim.fin + 4).map(q => ({ sim: q.sim, t: this.t - q.t0 })); return this.pintado = pintaCuerpo(d, W, this.vivos, this.op(o)); }
  brillo(d, o) { pintaBrillo(d, this.mundo(), this.vivos, this.op(o), this.pintado); }
  pinta(d, t, o) { this.t = t; this.cuadro = o.cuadro || 0; this.S.pinta(d, this.reloj(t), o); }
  fin() { const S = this.S, q = this.golpes.at(-1), a = S.golpe; let f = 0; if (q) { S.golpe = q.golpe; f = S.fin() + q.desde - q.salta; S.golpe = a; } return Math.max(f, ...this.sims.map(q => q.t0 + q.sim.fin + 4)); }
  ultimo(t) { return this.sims.findLast(q => t >= q.t0); }
  sacudida(t) { let a = 0; for (const { sim, t0 } of this.sims) for (const s of sim.sucesos) { const e = t - t0 - s.t; if (e >= 0 && e < .35) a = Math.max(a, ({ carro: 5, carroHE: 7, cohete: 5 }[sim.arma] || 0) * (1 - e / .35)); } for (const { golpe, desde } of this.golpes) { const e = t - desde; if (e >= 0 && e < .7 && DANOS[golpe.dano].calor > .5) a = Math.max(a, 7 * (.7 - e)); } const n = Math.floor(t * 30), q = i => Math.round((azar(n * 2 + i)() - .5) * a); return [q(1), q(2)]; }
  // la misma historia en otra escena (otro suelo, otro tema)
  pasa(S) { const C = S.capa = new Capa(S); C.sims = this.sims; C.toques = this.toques; for (const { golpe: g, desde, salta } of this.golpes) { S.ataca(g); C.golpes.push({ golpe: S.golpe, desde, salta }); } S.golpe = null; S.armada = -1; return C; } }
export const capa = S => S.capa ||= new Capa(S);

// que se le caiga la oruga del lado donde ha dado
function deEseLado(S, dano, b, semilla) { if (dano !== 'oruga') return semilla; for (let i = 0; i < 40; i++) { let q; const { M, o } = S; recetaV(M.clase, dano, semilla + i, { ang: o.ang, molde: o.molde, modelo: (r, op) => { q = op; return { L: M.L, W: M.W, aro: M.aro, casco: op.orugas || [], torre: [{ t: 'marca' }] }; } }); const lado = q.orugas?.find(k => k.lado)?.lado; if (lado && -lado === Math.sign(b)) return semilla + i; } return semilla; }
// Un toque en la pantalla. px, py: píxeles de la escena; t: a qué hora. op: { modo, semilla, rumbo, dano: false para que solo marque }
export function dispara(S, arma, px, py, t, op = {}) { const C = capa(S), semilla = op.semilla || 1, ppm = S.o.ppm, W0 = C.mundo(); C.sims = C.sims.filter(q => q.t0 <= t).slice(-60); C.toques = C.toques.filter(q => q.t <= t); C.golpes = C.golpes.filter(q => q.desde <= t); S.coloca(C.reloj(t));   // lo que venía después, si se ha rebobinado, ya no pasa
  const F = forma(S), q = senala(F, W0, px, py, ppm), W = { ...W0, choca: (...p) => toque(F, ...p) }; let de, sim;
  for (let i = 0; i < 5; i++) { de = desdeDonde(F, q, op.rumbo ?? null, semilla + i * 997, W0); sim = tanda(W, arma, de, q.p, { modo: op.modo, semilla, clava: 1 }); const e = sim.tiros[0].sucesos[0]; if (e && Math.hypot(e.x - q.p[0], e.y - q.p[1], e.z - q.p[2]) < .4) break; }   // la bala cae un poco por el camino: si roza algo antes, desde otro sitio
  const nuevo = { sim, t0: t, punto: q, de }; C.sims.push(nuevo);
  for (const s of sim.sucesos) { if (!s.cuerpo) { nuevo.primero ||= { arma, sup: s.sup, rebota: s.rebota }; continue; } const k = { t: t + s.t, arma, zona: zona[S.o.modelo](s.cuerpo), cara: cara(s.cuerpo), rebota: !!s.rebota }, ya = C.golpes.at(-1)?.golpe.dano, j = op.dano === false ? null : juzga(C.toques, k, ya); C.toques.push(k); if (!nuevo.primero?.zona) nuevo.primero = k; if (j) nuevo.juicio = j;
    if (j?.dano) { const a = S.golpe; S.ataca({ dano: j.dano, impacto: 'disparo', semilla: deEseLado(S, j.dano, s.cuerpo.l[0], semilla) }); C.golpea(S.golpe, k.t); S.golpe = a; S.armada = -1; } }
  C.reloj(t); return nuevo; }
// una línea para la pantalla
export function cuenta({ sim, primero: p, juicio: j }) { const A = ARMAS[sim.arma].nombre; if (!p) return `${A}: no toca nada.`; if (!p.zona) return `${A}: da en el suelo${p.rebota ? ' y rebota' : ''}.`;
  return `${A}: en ${ZONAS[p.zona]}, ${CARAS[p.cara]}. ${j?.dano ? DANOS[j.dano].nombre : j ? `Aguanta: ${j.van} de ${j.de}` : p.rebota ? 'Rebota' : 'Aguanta'}.`; }
