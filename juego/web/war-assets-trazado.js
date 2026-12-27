// Del trazo a mano al plano: ondula la zanja, le pone puestos, refugios, nidos y ramales, y engancha las posiciones que se colocan.
// No sabe de pantalla. Metros; ángulos en radianes, 0 = norte. Un trazo que crece no cambia lo que ya tenía detrás.
import { plano, suaviza, largo, punto, azar } from './fortificaciones-recetas.js';
import { viste } from './fortificaciones-detalles.js';
import { relieve, ventana } from './fortificaciones-relieve.js';
import { pinta } from './fortificaciones-pintor.js';
import { receta } from './explosiones-recetas.js';
import { pintaMarca, pintaCaido } from './explosiones-pintor.js';
import { tine, TONOS } from './war-assets-temas.js';
export const TAM = [200, 150], PPM = 4, LADO = 25, MARGEN = 7, NX = TAM[0] / LADO, NY = TAM[1] / LADO;   // el terreno se cuece en cuadros de LADO metros
export const LINEAS = { combate: 'Trinchera', comunicacion: 'Comunicación', antitanque: 'Antitanque' };
export const POSICIONES = { puesto: 'Puesto de tiro', nido: 'Nido', refugio: 'Refugio', cubierta: 'Cubierta', mortero: 'Mortero', canon: 'Cañón', autopropulsado: 'Autopropulsado' };
const LEJOS = 16, ENTRE = 34;   // metros: más allá, lo que se coloca se queda aislado y dos líneas no se unen
const recetas = new Map(); export function explosion(tipo, semilla) { const k = tipo + semilla; if (!recetas.has(k)) { const r = receta(tipo, 'tierra', semilla); r.llega = Math.max(4, r.quemadura * 2, ...r.eyecta.map(p => p.D), ...r.picado.map(p => Math.hypot(p.x, p.y)), ...r.brasas.map(b => b.D)) + 1; recetas.set(k, r); } return recetas.get(k); }
const PI = Math.PI, dir = a => [Math.sin(a), -Math.cos(a)], rumbo = (x, y) => Math.atan2(x, -y), VACIO = ['zanjas', 'pozos', 'techos', 'aspilleras', 'objetos', 'redes', 'crateres', 'derrumbes', 'rodadas', 'manchas', 'focos'];

function camino(raw, paso) { const o = [raw[0]]; let falta = paso; for (let i = 1; i < raw.length; i++) { let [ax, ay] = raw[i - 1]; const [bx, by] = raw[i]; let L = Math.hypot(bx - ax, by - ay); while (L >= falta) { const f = falta / L; ax += (bx - ax) * f; ay += (by - ay) * f; o.push([ax, ay]); L -= falta; falta = paso; } falta -= L; } if (falta < paso * .75) o.push(raw.at(-1)); return o; }
// el temblor de la mano fuera; luego, tramos de 4-7 m que doblan a un lado y a otro
export function ondula(raw, clase, semilla) { let p = camino(raw, 2); if (p.length < 2) p = [raw[0], raw.at(-1)]; for (let n = 0; n < 2; n++) p = p.map((q, i) => i && i < p.length - 1 ? [(p[i - 1][0] + q[0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + q[1] * 2 + p[i + 1][1]) / 4] : q); if (clase === 'antitanque') return suaviza(p.filter((_, i) => i % 5 === 0 || i === p.length - 1), 1);
  const r = azar(semilla * 31 + 7), L = largo(p), amp = clase === 'combate' ? 1.05 : .85, o = [p[0]]; let t = 3 + r() * 3, s = r() < .5 ? 1 : -1; while (t < L - 2.5) { const q = punto(p, t), a = s * amp * (.45 + r() * .75); o.push([q.x - q.ty * a, q.y + q.tx * a]); t += 3.6 + r() * 3.2; if (r() < .8) s = -s; } o.push(p.at(-1)); return suaviza(o); }
export function cerca(lineas, x, y) { let b = null, bd = 1e9; for (const l of lineas) { let s = 0; for (let i = 1; i < l.pts.length; i++) { const [ax, ay] = l.pts[i - 1], dx = l.pts[i][0] - ax, dy = l.pts[i][1] - ay, L = Math.hypot(dx, dy) || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (L * L))), X = ax + dx * t, Y = ay + dy * t, d = Math.hypot(X - x, Y - y); if (d < bd) { bd = d; b = { x: X, y: Y, d, tx: dx / L, ty: dy / L, s: s + t * L, l }; } s += L; } } return b; }

// elementos: { id, t: 'linea', clase, raw } o { id, t: 'pieza', tipo, x, y } o { id, t: 'impacto', tipo, x, y, semilla }
// op: { frente (grados), auto, suelo, agua, vivo (id del trazo a medias), aire (ids de los impactos cuya tierra aún no ha caído) }
export function construye(elementos, op) {
  const o = { suelo: op.suelo || 'caliza', forma: 'montones', fase: 4, frente: 0, reparto: .5, edad: 0, agua: !!op.agua, uso: .7 }, f = (op.frente || 0) * PI / 180, [fx, fy] = dir(f), T = { ...Object.fromEntries(VACIO.map(k => [k, []])), ...o, tam: TAM, semilla: 5, ajuste: 1, restos: [] };
  const lineas = [], ocupa = [], libre = (x, y, R, m) => x > 5 && y > 5 && x < TAM[0] - 5 && y < TAM[1] - 5 && !ocupa.some(q => Math.hypot(q[0] - x, q[1] - y) < R + q[2]) && !(cerca(lineas, x, y)?.d < m);
  // 1. los trazos; las puntas se enganchan a lo que tengan al lado
  for (const e of elementos) if (e.t === 'linea') { const raw = e.raw.slice(), suelta = [true, true]; if (e.clase !== 'antitanque') for (const [k, i] of [[0, 0], [1, raw.length - 1]]) { const q = cerca(lineas.filter(l => l.e.clase !== 'antitanque'), ...raw[i]); if (q && q.d < 4.5) { raw[i] = [q.x, q.y]; suelta[k] = false; } else if (k && Math.hypot(raw[i][0] - raw[0][0], raw[i][1] - raw[0][1]) < 4.5 && largo(raw) > 18) { raw[i] = raw[0]; suelta[0] = suelta[1] = false; } } lineas.push({ e, pts: ondula(raw, e.clase, e.id), suelta }); }
  const zanjas = lineas.filter(l => l.e.clase !== 'antitanque');
  // cada elemento tiene su azar y sus números: lo que se añade a uno no mueve a los demás
  const taller = (e, haz) => { const K = plano([0, 0], azar(e.id * 977 + 31), o), P = K.P; let nz = 0, np = 0; const marca = k => { let j = 0; while (nz < P.zanjas.length) P.zanjas[nz++].id = e.id * 4000 + k * 4 + j++; while (np < P.pozos.length) P.pozos[np++].id = e.id * 4000 + k * 4 + j++; }; haz(K, marca); marca(999); if (e.id !== op.vivo) viste(P, o.uso, azar(e.id * 389 + 71)); for (const q of P.objetos) q.de = e.id; for (const k of VACIO) T[k].push(...P[k]); };
  const ramal = (K, a, b, n, m) => K.zanja('comunicacion', Math.hypot(b[0] - a[0], b[1] - a[1]) < 9 ? suaviza([a, [(a[0] + b[0]) / 2 + (n % 2 - .5) * .8, (a[1] + b[1]) / 2 + .3], b]) : ondula([a, b], 'comunicacion', n), m);
  const cara = q => { const nx = -q.ty, ny = q.tx, s = nx * fx + ny * fy < 0 ? -1 : 1; return { n: [nx * s, ny * s], de: Math.abs(nx * fx + ny * fy) }; };   // hacia el enemigo; de: 1 si la zanja le da la cara, 0 si va hacia él
  // 2. lo colocado a mano manda sobre lo automático
  for (const e of elementos) if (e.t === 'pieza') taller(e, K => { const { x, y } = e, r = azar(e.id * 53 + 9), a = f + (r() - .5) * .25, q = cerca(zanjas, x, y), g = (u, v, [ux, uy] = dir(a)) => [x + ux * u - uy * v, y + uy * u + ux * v], une = p => { const c = cerca(zanjas, ...p); if (c && c.d > 1.5 && q.d < LEJOS) ramal(K, p, [c.x, c.y], e.id); };
    if (e.tipo === 'cubierta') { if (q && q.d < 8) { K.P.techos.push({ x: q.x, y: q.y, ang: Math.atan2(q.ty, q.tx), ancho: 5, fondo: 3, alto: .4, troncos: true }); ocupa.push([q.x, q.y, 2.5]); } return; }
    if (e.tipo === 'puesto') { if (q && q.d < 5) { const c = cara(q); K.puesto(q.x, q.y, rumbo(...c.n)); ocupa.push([q.x, q.y, 2]); return; } K.puesto(x, y, a); une([x, y]); ocupa.push([x, y, 3]); return; }
    const hacia = q && q.d > .1 && q.d < LEJOS + 3 ? [(q.x - x) / q.d, (q.y - y) / q.d] : [-fx, -fy];
    if (e.tipo === 'nido') { K.nido(x, y, a); une([x + hacia[0] * .7, y + hacia[1] * .5]); ocupa.push([x, y, 3.5]); }
    if (e.tipo === 'refugio') { K.refugio(x, y, rumbo(...hacia)); une([x + hacia[0] * .9, y + hacia[1] * .9]); ocupa.push([x, y, 3.5]); }
    if (e.tipo === 'mortero') { K.mortero(x, y, a); une([x + hacia[0], y + hacia[1]]); ocupa.push([x, y, 3.5]); }
    if (e.tipo === 'canon') { K.canon(x, y, a); une(g(-5.6, 2.6)); ocupa.push([x, y, 8]); }
    if (e.tipo === 'autopropulsado') { K.vehiculo(x, y, a); ocupa.push([...g(-2, 0), 8]); } });
  // 3. cada trazo, con su entramado
  for (const l of lineas) taller(l.e, (K, marca) => { const { e, pts, suelta } = l, L = largo(pts), vivo = e.id === op.vivo; K.zanja(e.clase, pts); marca(0); if (!op.auto || e.clase !== 'combate') return; const otras = zanjas.filter(q => q !== l);
    const rp = azar(e.id * 211 + 3); for (let t = 4, i = 0; t < L - 3; t += 7 + rp() * 3, i++) { const q = punto(pts, t), c = cara(q), g = (rp() - .5) * .4; if (c.de < .45 || ocupa.some(z => Math.hypot(z[0] - q.x, z[1] - q.y) < z[2] + 1.2) || cerca(otras, q.x + c.n[0] * 2, q.y + c.n[1] * 2)?.d < 3.6) continue; K.puesto(q.x, q.y, rumbo(...c.n) + g); marca(10 + i); }
    const rr = azar(e.id * 401 + 5); for (let t = 12, i = 0; t < L - 6; t += 24 + rr() * 8, i++) { const q = punto(pts, t), c = cara(q), d = 6.6 + rr() * 1.6, x = q.x - c.n[0] * d, y = q.y - c.n[1] * d; if (!libre(x, y, 3, 5)) continue; K.refugio(x, y, rumbo(q.x - x, q.y - y)); ramal(K, [q.x, q.y], [x + c.n[0] * .9, y + c.n[1] * .9], i); ocupa.push([x, y, 3]); marca(200 + i); }
    if (vivo) return;   // las puntas y la salida, cuando se levanta el dedo
    if (L > 22) for (const [k, t, s] of [[0, 0, -1], [1, L, 1]]) { if (!suelta[k]) continue; const q = punto(pts, t), c = cara(q), x = q.x + q.tx * s * 4.5 + c.n[0] * 5, y = q.y + q.ty * s * 4.5 + c.n[1] * 5; if (!libre(x, y, 3, 4)) continue; K.nido(x, y, rumbo(...c.n) + s * -.2); K.zanja('comunicacion', suaviza([[q.x, q.y], [q.x + q.tx * s * 3, q.y + q.ty * s * 3 + .2], [x, y]])); ocupa.push([x, y, 3]); marca(400 + k); }
    // hacia atrás: hasta la línea de detrás si la hay; si no, una sola salida en rampa con un mortero al lado
    const rc = azar(e.id * 607 + 11); let sola = false; for (let t = L * .4, i = 0; L > 34 && i < 6 && t < L - 8; t += 42, i++) for (const des of [0, 6, -6, 11]) { const q = punto(pts, Math.max(4, Math.min(L - 4, t + des))), [bx, by] = cara(q).n.map(v => -v); let hasta = null, d = 3, choca = false; for (; d < ENTRE && !hasta && !choca; d += 1.5) { const x = q.x + bx * d, y = q.y + by * d; if (x < 4 || y < 4 || x > TAM[0] - 4 || y > TAM[1] - 4) break; choca = ocupa.some(z => Math.hypot(z[0] - x, z[1] - y) < z[2] + 1.2) || d > 8 && cerca([l], x, y).d < 3; const c = cerca(otras, x, y); if (c && c.d < 2.5) hasta = c; }
      if (hasta && d < 7) break; if (hasta && !choca) { ramal(K, [q.x, q.y], [hasta.x, hasta.y], e.id + i); marca(500 + i); break; } if (sola) break;
      const m = Math.min(d - 4, 21 + rc() * 6); if (m < 14) continue; const z = [q.x + bx * m, q.y + by * m]; ramal(K, [q.x, q.y], z, e.id + i, { rampa: [0, 4] }); marca(500 + i); sola = true; const p = [q.x + bx * m * .62, q.y + by * m * .62], w = cerca([{ pts: K.P.zanjas.at(-1).pts }], ...p), M = [w.x + q.tx * 7.5, w.y + q.ty * 7.5]; if (libre(...M, 3, 5)) { K.mortero(...M, f); ramal(K, [w.x, w.y], [M[0] - q.tx, M[1] - q.ty], i); ocupa.push([...M, 3.5]); marca(600 + i); } break; } });
  // 4. impactos: hoyo de verdad, que además se lleva las armas y cajas que hubiera antes
  for (const e of elementos) if (e.t === 'impacto') { const r = explosion(e.tipo, e.semilla); if (r.crater) taller(e, K => { K.P.crateres.push({ x: e.x, y: e.y, radio: r.crater.R, de: e.id }); }); T.restos.push({ x: e.x, y: e.y, tipo: e.tipo, semilla: e.semilla, radio: r.llega, caido: !op.aire?.has(e.id) }); }
  if (T.crateres.length) T.objetos = T.objetos.filter(q => !T.crateres.some(c => c.de > q.de && Math.hypot(c.x - q.x, c.y - q.y) < c.radio * .95));
  T.lineas = lineas; return T; }
// ¿qué hay aquí? El último que se puso, si hay varios
export function tocado(elementos, T, x, y, radio = 3) { let b = null, bd = 1e9; for (const e of elementos) { const d = e.t === 'impacto' ? Math.max(0, Math.hypot(e.x - x, e.y - y) - (explosion(e.tipo, e.semilla).crater?.R || 2)) : e.t === 'pieza' ? Math.max(0, Math.hypot(e.x - x, e.y - y) - (e.tipo === 'canon' || e.tipo === 'autopropulsado' ? 5 : 2)) : cerca(T.lineas.filter(l => l.e.id === e.id), x, y)?.d ?? 1e9; if (d <= radio && d <= bd) { b = e; bd = d; } } return b; }

// ---- qué cuadros hay que volver a cocer ----
const n2 = v => typeof v === 'number' ? Math.round(v * 100) : v;
export function rasgos(T) { const m = new Map(), pon = (k, x, y, R) => m.set(k, [x, y, R + 3]);   // + 3: sombras y alturas
  for (const Z of T.zanjas) for (let i = 1; i < Z.pts.length; i++) { const a = Z.pts[i - 1], b = Z.pts[i]; pon([Z.clase, Z.id, Z.rampa ? 'r' : '', ...a.map(n2), ...b.map(n2)].join(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 + 6.5 + Z.arriba); }
  for (const Q of T.rodadas) for (let i = 1; i < Q.pts.length; i++) { const a = Q.pts[i - 1], b = Q.pts[i]; pon(['rod', Q.sal, ...a.map(n2), ...b.map(n2)].join(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 + 5); }
  for (const [k, R] of [['pozos', q => Math.max(q.radio || 0, q.ancho / 2 || 0, q.fondo / 2 || 0) * 1.4 + 9.8], ['techos', q => Math.hypot(q.ancho, q.fondo) / 2 + 1], ['aspilleras', q => q.largo], ['crateres', q => q.radio * 2.4], ['objetos', q => ({ autopropulsado: 7, canon: 6 })[q.t] || 3], ['derrumbes', q => q.radio * 1.4], ['manchas', q => q.radio * 1.4], ['redes', q => q.radio * 1.3]]) for (const q of T[k]) pon(k + [q.t, n2(q.x), n2(q.y), n2(q.ang), n2(q.ancho), n2(q.radio), n2(q.alto)].join(), q.x, q.y, R(q));
  for (const q of T.restos) pon(['resto', q.tipo, q.semilla, q.x, q.y, q.caido].join(), q.x, q.y, q.radio);
  return m; }
export function cuadros(antes, ahora) { const s = new Set(), pon = ([x, y, R]) => { for (let b = Math.max(0, Math.floor((y - R) / LADO)); b <= Math.min(NY - 1, (y + R) / LADO); b++) for (let a = Math.max(0, Math.floor((x - R) / LADO)); a <= Math.min(NX - 1, (x + R) / LADO); a++) s.add(b * NX + a); }; for (const [k, v] of ahora) if (!antes.has(k)) pon(v); for (const [k, v] of antes) if (!ahora.has(k)) pon(v); return s; }

// ---- un cuadro: se encarga aquí y se cuece donde sea (obrero o página) ----
export function encargo(T, k, suelo, tema) { const a = k % NX, b = Math.floor(k / NX), x0 = Math.max(0, a * LADO - MARGEN), y0 = Math.max(0, b * LADO - MARGEN), x1 = Math.min(TAM[0], (a + 1) * LADO + MARGEN), y1 = Math.min(TAM[1], (b + 1) * LADO + MARGEN), w = (x1 - x0) * PPM, h = (y1 - y0) * PPM, W = TAM[0] * PPM, d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) { const i = ((y0 * PPM + y) * W + x0 * PPM) * 4; d.set(suelo.subarray(i, i + w * 4), y * w * 4); }
  const { lineas, ...P } = T, V = ventana(P, x0, y0, x1, y1, 1 / PPM); V.restos = T.restos.filter(q => q.x + q.radio > x0 && q.x - q.radio < x1 && q.y + q.radio > y0 && q.y - q.radio < y1).map(q => ({ ...q, x: (q.x - x0) * PPM, y: (q.y - y0) * PPM })); V.pozos = V.pozos.filter(q => q.x > x0 - 20 && q.x < x1 + 20 && q.y > y0 - 20 && q.y < y1 + 20); return { k, P: V, d, w, h, dx: a * LADO * PPM - x0 * PPM, dy: b * LADO * PPM - y0 * PPM, tema }; }
export function cuece({ k, P, d, w, h, dx, dy, tema }) { if (P.zanjas.length || P.pozos.length || P.rodadas.length || P.objetos.length || P.techos.length || P.manchas.length || P.crateres.length) pinta(d, relieve(P, 1 / PPM), { estilo: 'altura' }); tine(d, tema); for (const q of P.restos) { const r = explosion(q.tipo, q.semilla), o = { ppm: PPM, suelo: P.suelo, tono: TONOS[tema] }; if (r.quemadura) pintaMarca(d, w, h, { ...r, crater: null }, q.x, q.y, o); if (q.caido) pintaCaido(d, w, h, r, q.x, q.y, Infinity, o); } const n = LADO * PPM, o = new Uint8ClampedArray(n * n * 4); for (let y = 0; y < n; y++) { const i = ((y + dy) * w + dx) * 4; o.set(d.subarray(i, i + n * 4), y * n * 4); } return { k, o }; }
