// El terreno común: un campo de 320 × 210 m con su trinchera en medio. Se calcula entero al cambiar de ambiente y, después, solo por trozos: cuando un vehículo
// deja rodadas o la aplasta y cuando un disparo la desgasta. Usa los motores de fortificaciones sin tocarlos. No necesita pantalla.
import { plano, azar, punto, largo, suaviza } from './fortificaciones-recetas.js';
import { viste } from './fortificaciones-detalles.js';
import { relieve, ventana, ruido, hash, M } from './fortificaciones-relieve.js';
import { pinta, suelo as campo } from './fortificaciones-pintor.js';
import { planoVacio, tizna } from './vehiculos-escena.js';
import { pintaMarca, pintaCaido } from './explosiones-pintor.js';
import { pintaMarcas } from './disparos-pintor.js';
import { cubre } from './war-assets-temas.js';
import { TRAMO, MARCHA, fuera, ejes, corto } from './escena-reglas.js';
export const TAM = [320, 210], CENTRO = [80, 52], PPM = 4, W = TAM[0] * PPM, H = TAM[1] * PPM;
export const AMBIENTES = [['normal', 'Normal', 'caliza'], ['ceniza', 'Ceniza', 'negra'], ['oxido', 'Óxido', 'arcilla']].flatMap(([tema, nombre, suelo]) => [false, true].map(noche => ({ id: `${tema}-${noche ? 'noche' : 'dia'}`, tema, suelo, noche, nombre: `${nombre}, ${noche ? 'noche' : 'día'}` })));
const SAL = 5, PAD = 14, lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

// la trinchera con la que empieza: una línea de combate con puestos y un nido, y un ramal hacia atrás
export function trinchera(suelo) { const r = azar(11), K = plano(TAM, r, { fase: 4 }), P = K.P;
  const linea = suaviza([[34, 66], [41, 64.5], [46, 60.5], [53, 61.5], [58, 58], [65, 58.5], [70, 55.5], [77, 57], [82, 54], [89, 55.5], [94, 52.5], [101, 53.5], [106, 49.5], [113, 50], [119, 46.5]].map(([x, y]) => [x + CENTRO[0], y + CENTRO[1]]));
  const Z = K.zanja('combate', linea, { rampa: [2.5, 2.5] }), L = largo(linea);
  for (const f of [.1, .27, .41, .72, .88]) { const q = punto(linea, L * f); K.puesto(q.x, q.y, (r() - .5) * .4); }
  const n = punto(linea, L * .57); K.nido(n.x, n.y - 1.2, .05);
  const s = punto(linea, L * .35); K.zanja('comunicacion', suaviza([[s.x, s.y], [s.x + 1.5, s.y + 5], [s.x - 1, s.y + 10], [s.x + 1.8, s.y + 15], [s.x + .5, s.y + 20]]), { rampa: [0, 2.5] });
  const O = { ...planoVacio(TAM, { suelo, semilla: SAL, uso: .5, fase: 4 }), ...P }; return viste(O, .5, r, [Z]); }
// tramos de unos 3 m a lo largo de las zanjas: cada uno, con su desgaste
export function tramosDe(P) { const T = []; P.zanjas.forEach((Z, zanja) => { if (Z.clase === 'puesto') return; const L = largo(Z.pts), n = Math.round(L / TRAMO.largo); for (let i = 0; i < n; i++) { const q = punto(Z.pts, (i + .5) * L / n); T.push({ x: q.x, y: q.y, zanja, dano: 0 }); } }); return T; }

const corre = (V, dx, dy) => { const o = {}, mueve = q => ({ ...q, ...(q.x != null && { x: q.x + dx, y: q.y + dy }), ...(q.pts && { pts: q.pts.map(p => [p[0] + dx, p[1] + dy]) }) }); for (const k of ['rodadas', 'objetos', 'crateres', 'manchas']) o[k] = V.plan[k].map(mueve); return o; };

export class Terreno {
  constructor(amb) { this.tramos = null; this.huellas = []; this.puestos = new Map(); this.marcas = []; this.hoyos = []; this.fundidos = []; this.fijas = []; this.sueltos = []; this.surco = new Uint8Array(W * H); this.paso = new Uint8Array(W * H); this.roce = new Float32Array(W * H); this.rodado = false; this.z = new Float32Array(W * H); this.d = new Uint8ClampedArray(W * H * 4); this.ambiente(amb); }
  ambiente(amb) { this.amb = amb; this.P = trinchera(amb.suelo); this.tramos ||= tramosDe(this.P); const G = Terreno.limpios, virgen = !this.rodado && !this.fijas.length && !this.puestos.size && !this.huellas.length && !this.marcas.length && !this.tramos.some(T => T.dano), q = virgen && G?.get(amb.id); if (q) { this.campo = q.campo; this.P.ajuste = q.ajuste; this.z.set(q.z); this.d.set(q.d); this.fundidos = []; return; }
    this.campo = cubre(campo(W, H, amb.suelo, SAL, 1 / PPM), W, H, amb.tema); this.P.ajuste = relieve(this.P, 1 / PPM).cuentas.ajuste; this.rehaz([0, 0, W, H]); if (virgen) G?.set(amb.id, { campo: this.campo, ajuste: this.P.ajuste, z: this.z.slice(), d: this.d.slice() }); }
  // como recién empezado: sin rodadas, marcas ni cráteres, y con la trinchera entera
  limpia() { Object.assign(this, { tramos: null, huellas: [], marcas: [], hoyos: [], fundidos: [], fijas: [], sueltos: [], rodado: false }); this.puestos.clear(); for (const a of [this.surco, this.paso, this.roce]) a.fill(0); this.ambiente(this.amb); }
  static limpios = null;   // un Map aquí guarda el terreno sin tocar de cada ambiente: lo usan las pruebas; en el juego sería memoria de más

  // lo que un vehículo deja en el suelo: su receta V (en ejes de su ventana, que empieza en x0, y0 metros). null: ya no está
  pon(id, V, x0, y0) { if (V) this.puestos.set(id, { plan: corre(V, x0, y0), V, x: V.x + x0, y: V.y + y0 }); else this.puestos.delete(id); }
  // r: el rectángulo que ocupa. Aplana lo que pisa de la trinchera y da por hundidos sus tramos
  aplasta(r) { const cae = this.tramos.filter(T => fuera(r, T.x, T.y) < .8); const pisa = cae.length || this.toca(r); if (!pisa) return null; if (!this.huellas.some(q => Math.hypot(q.x - r.x, q.y - r.y) < .3 && Math.abs(corto(q.ang - r.ang)) < 5)) this.huellas.push({ ...r }); for (const T of cae) T.dano = TRAMO.aguante; return cae; }
  toca(r) { const D = Math.hypot(r.L, r.W) / 2; for (const Z of this.P.zanjas) for (let i = 1; i < Z.pts.length; i++) { const [a, b] = [Z.pts[i - 1], Z.pts[i]]; for (let f = 0; f <= 1; f += .25) { const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; if (Math.hypot(x - r.x, y - r.y) < D + 3.2 && fuera(r, x, y) < 2.8) return true; } } return false; }

  // ---- rodadas que nacen al pasar ---- surco: 1 y 2, huella con sus tacos; 3, tierra revuelta; 4, el reborde. paso: suelo pisado entre las dos. roce: metros que se ha arrastrado de lado la oruga
  // S: la marcha (marcha.js); w: su giro en radianes por segundo; dt: segundos. Marca lo que pisan ahora las dos orugas y devuelve la caja, en píxeles. El dibujo no cambia hasta rehaz()
  rueda(S, w, dt) { this.rodado = true; const [ux, uy] = ejes(S.ang), K = MARCHA, A = K.apoyo / 2, V = K.via / 2, F = K.huella / 2, ax = Math.abs(ux), ay = Math.abs(uy), B = V + F + .5, X = (ax * A + ay * B) * PPM + 1, Y = (ay * A + ax * B) * PPM + 1, cx = S.x * PPM, cy = S.y * PPM, x0 = Math.max(0, Math.floor(cx - X)), y0 = Math.max(0, Math.floor(cy - Y)), x1 = Math.min(W, Math.ceil(cx + X)), y1 = Math.min(H, Math.ceil(cy + Y));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const dx = (x + .5) / PPM - S.x, dy = (y + .5) / PPM - S.y, a = dx * ux + dy * uy, b = -dx * uy + dy * ux; if (Math.abs(a) > A || Math.abs(b) > B) continue; const i = y * W + x, l = Math.abs(Math.abs(b) - V) - F; this.paso[i] = 1;
      if (l > 0) { if (l < .3 && !this.surco[i]) this.surco[i] = 4; continue; } const r = this.roce[i] += Math.abs(w * a) * dt; if (this.surco[i] === 3 || r > .55 + .7 * ruido(x / PPM * 1.6, y / PPM * 1.6 + 60)) this.surco[i] = 3; else this.surco[i] = 1 + (Math.floor(((b < 0 ? S.siz : S.sde) + a) / .5) & 1); }
    return [x0, y0, x1, y1]; }
  // un cráter se lleva las rodadas que hubiera
  borraSurcos(x, y, r) { for (let j = Math.max(0, Math.floor((y - r) * PPM)); j < Math.min(H, (y + r) * PPM); j++) for (let i = Math.max(0, Math.floor((x - r) * PPM)); i < Math.min(W, (x + r) * PPM); i++) if (Math.hypot((i + .5) / PPM - x, (j + .5) / PPM - y) < r) { const k = j * W + i; this.surco[k] = this.paso[k] = this.roce[k] = 0; } }
  // los surcos, sobre el relieve ya hecho: hundidos con su reborde, con la misma hondura por suelo que las rodadas del motor
  surca(R) { if (!this.rodado) return; const { w, h, z, mat, tono, pisoteo } = R, k = this.amb.suelo === 'negra' ? 1.4 : 1, hondo = .14 * k; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const I = (y + R.cy) * W + x + R.cx, i = y * w + x, s = this.surco[I]; if (!this.paso[I] || z[i] < -.35) continue; pisoteo[i] = Math.max(pisoteo[i], .32); if (!s) continue; const X = (x + R.cx) / PPM, Y = (y + R.cy) / PPM;
      if (s === 4) { if (mat[i] === M.SUELO) z[i] = Math.max(z[i], hondo * .55); } else if (s === 3) { z[i] = (-.12 + .3 * ruido(X * 2.7, Y * 2.7 + 11)) * k; mat[i] = M.TIERRA; tono[i] = .1 + .5 * ruido(X * 1.9 + 40, Y * 1.9); } else { z[i] = Math.min(z[i], -hondo * (.6 + .6 * ruido(X * .5 + 17, Y * .5))); mat[i] = M.PISADO; tono[i] = s === 2 ? .9 : .5; } } }

  // la trinchera, hundida: pared que se desmorona y fondo que sube, a manchas; del todo, queda un surco de tierra
  hunde(R) { const { w, h, z, mat, tono, hoyo, tierra, vuela, red } = R, x0 = R.cx / PPM, y0 = R.cy / PPM, F = new Float32Array(w * h), zona = (x, y, r, f) => { for (let j = Math.max(0, Math.floor((y - r - y0) * PPM)); j < Math.min(h, (y + r - y0) * PPM); j++) for (let i = Math.max(0, Math.floor((x - r - x0) * PPM)); i < Math.min(w, (x + r - x0) * PPM); i++) f(j * w + i, x0 + (i + .5) / PPM, y0 + (j + .5) / PPM); };
    for (const T of this.tramos) if (T.dano) zona(T.x, T.y, 3.6, (i, X, Y) => { const q = Math.hypot(X - T.x, Y - T.y), f = T.dano / TRAMO.aguante * lim((3.5 - q) / 1.7); if (f > F[i]) F[i] = f; });
    for (let i = 0; i < F.length; i++) { const f = F[i]; if (!f || !(hoyo[i] > .06 || tierra[i] > .07)) continue; const X = x0 + (i % w) / PPM, Y = y0 + (i / w | 0) / PPM, n = ruido(X * 1.1 + 9, Y * 1.1), v = lim((f * 1.25 - n) * 3), dentro = hoyo[i] > .06; if (v < .04) continue;
      const meta = dentro ? -.3 + .22 * ruido(X * 2.4, Y * 2.4 + 30) : z[i] > 0 ? Math.min(z[i], .12 + .1 * n) : z[i]; z[i] += (meta - z[i]) * v; if (dentro) hoyo[i] = Math.max(.05, Math.min(hoyo[i], -z[i])); if (v > .3 && mat[i] !== M.SUELO) { mat[i] = M.TIERRA; tono[i] = dentro ? .45 * v : .15; vuela[i] = 0; if (v > .6) red[i] = 0; } }
    for (const r of this.huellas) zona(r.x, r.y, Math.hypot(r.L, r.W) / 2 + 1, (i, X, Y) => { if (!(hoyo[i] > .05 || tierra[i] > .07)) return; const v = lim(1 - (fuera(r, X, Y) - .15) / .7); if (!v) return; z[i] += (-.04 + .06 * (ruido(X * 2, Y * 2) - .5) - z[i]) * v; if (hoyo[i] > .05) hoyo[i] = Math.max(0, -z[i]); if (v > .4) { mat[i] = M.TIERRA; tono[i] = .25; vuela[i] = 0; red[i] = 0; } });
    return R; }

  // vuelve a calcular un trozo [x0, y0, x1, y1] en píxeles. t y dura: si se dan, el cambio entra a manchas en ese tiempo
  rehaz(caja, t = 0, dura = 0) { const x0 = Math.max(0, Math.floor(caja[0])), y0 = Math.max(0, Math.floor(caja[1])), x1 = Math.min(W, Math.ceil(caja[2])), y1 = Math.min(H, Math.ceil(caja[3])); if (x1 <= x0 || y1 <= y0) return null; this.acaba([x0, y0, x1, y1]);
    const a0 = Math.max(0, x0 - PAD), b0 = Math.max(0, y0 - PAD), a1 = Math.min(W, x1 + PAD), b1 = Math.min(H, y1 + PAD), w = a1 - a0, h = b1 - b0, P = { ...this.P }; for (const k of ['rodadas', 'objetos', 'crateres', 'manchas']) P[k] = [...P[k], ...[...this.puestos.values()].flatMap(q => q.plan[k]), ...(k === 'crateres' ? this.hoyos : k === 'rodadas' ? this.fijas : [])];
    const R = this.hunde(relieve(ventana(P, a0 / PPM, b0 / PPM, a1 / PPM, b1 / PPM), 1 / PPM)), d = new Uint8ClampedArray(w * h * 4); this.surca(R); for (let y = 0; y < h; y++) d.set(this.campo.subarray(((y + b0) * W + a0) * 4, ((y + b0) * W + a1) * 4), y * w * 4);
    for (const q of this.puestos.values()) tizna(d, w, h, q.V, q.x * PPM - a0, q.y * PPM - b0, { ppm: PPM, suelo: this.amb.suelo }); pinta(d, R, { estilo: 'altura' });
    for (let y = y0; y < y1; y++) this.z.set(R.z.subarray((y - b0) * w + x0 - a0, (y - b0) * w + x1 - a0), y * W + x0);
    // las marcas van en el dibujo entero, para que el grano no cambie según el trozo; luego se copia solo lo que toca
    const cerca = this.marcas.filter(s => { const X = s.x * PPM, Y = s.y * PPM, r = s.rec ? s.r : s.explosion ? 60 : 12; return X > x0 - r && X < x1 + r && Y > y0 - r && Y < y1 + r; }), lienzo = dura || cerca.length ? this.d.slice() : this.d; for (let y = y0; y < y1; y++) lienzo.set(d.subarray(((y - b0) * w + x0 - a0) * 4, ((y - b0) * w + x1 - a0) * 4), (y * W + x0) * 4); if (cerca.length) this.marca(cerca, lienzo); if (lienzo === this.d) return [x0, y0, x1, y1];
    const F = { x0, y0, x1, y1, d: lienzo, t0: t, dura }; if (dura) { this.fundidos.push(F); this.vuelca(F, 0); } else this.vuelca(F, 1); return [x0, y0, x1, y1]; }
  // da por terminados los cambios a medio entrar que tocan una caja; sus trozos los devuelve funde() la próxima vez
  acaba(c) { this.fundidos = this.fundidos.filter(F => { if (c && (F.x1 <= c[0] || F.x0 >= c[2] || F.y1 <= c[1] || F.y0 >= c[3])) return true; this.vuelca(F, 1); this.sueltos.push([F.x0, F.y0, F.x1, F.y1]); return false; }); }
  // pasa al dibujo los cambios que están entrando; devuelve los trozos tocados
  funde(t) { const cajas = this.sueltos; this.sueltos = []; this.fundidos = this.fundidos.filter(F => { const f = F.dura ? (t - F.t0) / F.dura : 1; this.vuelca(F, f); cajas.push([F.x0, F.y0, F.x1, F.y1]); return f < 1; }); return cajas; }
  vuelca(F, f) { for (let y = F.y0; y < F.y1; y++) { if (f >= 1) { this.d.set(F.d.subarray((y * W + F.x0) * 4, (y * W + F.x1) * 4), (y * W + F.x0) * 4); continue; } for (let x = F.x0; x < F.x1; x++) if (hash(x, y) < f) { const i = (y * W + x) * 4; this.d[i] = F.d[i]; this.d[i + 1] = F.d[i + 1]; this.d[i + 2] = F.d[i + 2]; } } }
  mundo() { return this.W ||= { w: W, h: H, mpp: 1 / PPM, z: this.z, mat: new Uint8Array(W * H), fy: Float32Array.from({ length: W * H }, (_, i) => i / W | 0) }; }
  marca(sucesos, d = this.d) { const Q = this.mundo(); Q.suelo = this.amb.suelo; for (const s of sucesos) if (s.rec) { const o = { ppm: PPM, suelo: this.amb.suelo }; pintaMarca(d, W, H, s.rec, s.x * PPM, s.y * PPM, o); pintaCaido(d, W, H, s.rec, s.x * PPM, s.y * PPM, Infinity, o); } pintaMarcas(d, Q, { sucesos: sucesos.filter(s => !s.rec).map(s => ({ ...s, t: 0 })) }, Infinity, {}); }
  // un impacto en el suelo deja su marca para siempre (las 400 últimas)
  impacta(s) { this.acaba(); this.marcas.push(s); if (this.marcas.length > 400) this.marcas.shift(); this.marca([s]); const X = s.x * PPM, Y = s.y * PPM, r = s.explosion ? 60 : 12; return [X - r, Y - r, X + r, Y + r]; }
  // una explosión: cráter con relieve (los 60 últimos) y lo que tizna o cae alrededor. Devuelve el trozo tocado
  revienta(rec, x, y, t, tocados) { const lejos = Math.max(rec.crater ? rec.crater.R * 2.5 : 0, (rec.quemadura || 0) * 2, 6), cae = Math.max(lejos, ...(rec.eyecta || []).map(e => (e.D || 0) * 1.15), rec.picado?.length ? 28 : 0); if (rec.crater) { this.hoyos.push({ x, y, radio: rec.crater.R }); if (this.rodado) this.borraSurcos(x, y, rec.crater.R * 1.5); if (this.hoyos.length > 60) this.hoyos.shift(); }
    const s = { rec: { ...rec, crater: null }, x, y, r: cae * PPM }; this.acaba(); this.marcas.push(s); if (this.marcas.length > 400) this.marcas.shift(); this.marca([s]); const l = [cajaDe([{ x, y }], cae)]; if (rec.crater || tocados.length) l.push(this.rehaz(cajaDe([{ x, y, }, ...tocados], Math.max(lejos, 3.8)), t, .25)); return l; }
  // alturas de un trozo, para apoyar un vehículo y recoger su sombra; fuera del terreno, llano
  trozo(x0, y0, w, h) { const z = new Float32Array(w * h); for (let y = Math.max(0, -y0); y < Math.min(h, H - y0); y++) { const a = Math.max(0, -x0), b = Math.min(w, W - x0); if (b > a) z.set(this.z.subarray((y + y0) * W + x0 + a, (y + y0) * W + x0 + b), y * w + a); } return { w, h, z }; } }
export const cajaDe = (l, r) => [Math.min(...l.map(T => T.x - r)), Math.min(...l.map(T => T.y - r)), Math.max(...l.map(T => T.x + r)), Math.max(...l.map(T => T.y + r))].map(v => v * PPM);
