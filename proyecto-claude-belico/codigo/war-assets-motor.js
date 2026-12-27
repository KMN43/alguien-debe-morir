// War Assets: un vehículo o una trinchera en su trozo de terreno, y lo que les pasa al tocarlos. No sabe de pantalla: da píxeles.
// Todo sale del tiempo t (segundos desde el toque) y de las semillas, así que se puede parar, rebobinar o grabar.
import { CLASES, DANOS, ESTADOS, vale } from './vehiculos-recetas.js';
import { escena } from './vehiculos-escena.js';
import { cuerpoFuego, brilloFuego } from './vehiculos-fuego.js';
import { receta } from './explosiones-recetas.js';
import { pintaCuerpo, pintaNoche, pintaBrillo, hash } from './explosiones-pintor.js';
import { PIEZAS, pieza } from './fortificaciones-recetas.js';
import { relieve, ventana } from './fortificaciones-relieve.js';
import { pinta, suelo as campo } from './fortificaciones-pintor.js';
import { TEMAS, tine, tineNoche, cubre } from './war-assets-temas.js';
export { CLASES, DANOS, ESTADOS, vale, TEMAS };
export const PPM = 4;   // píxeles por metro
export const SUELOS = { caliza: 'Caliza', arcilla: 'Arcilla', negra: 'Tierra negra' };
// escala: las explosiones van reducidas, para que dejen ver el vehículo. ritmo: su reloj corre más deprisa
export const IMPACTOS = { dron: { nombre: 'Dron', escala: 1, ritmo: 1.2 }, mortero: { nombre: 'Mortero', escala: .9, ritmo: 1.1 }, artilleria: { nombre: 'Artillería', escala: .5, ritmo: 1.7 }, pesada: { nombre: 'Artillería pesada', escala: .42, ritmo: 2.2 }, bomba: { nombre: 'Bomba aérea', escala: .36, ritmo: 2.6 }, municion: { nombre: 'Estalla por dentro', escala: .4, ritmo: 1.7 } };
const GOLPE = .1, VUELO = 1.5, FUNDE = 1.4;   // cuándo cambia el casco (lo tapa el destello), cuánto vuela la torreta y cuánto tarda en pasar de un estado a otro
const LARGA = [['alcanzado', 0], ['ardiendo', 6], ['negro', 16], ['rescoldo', 28], ['frio', 38]], CORTA = [['frio', 0]];   // los que casi no arden se quedan como caen
const elige = (l, a) => l[Math.floor(a * l.length) % l.length];
export const danosDe = clase => Object.keys(DANOS).filter(d => vale(clase, d));

function funde(d, a, b, w, f) { for (let i = 0; i < a.length; i += 4) { const p = i >> 2, s = hash(p % w, p / w | 0) < f ? b : a; d[i] = s[i]; d[i + 1] = s[i + 1]; d[i + 2] = s[i + 2]; d[i + 3] = 255; } }

// ---- vehículos ----  o: { w, h (píxeles), suelo, tema, ang, molde }
export function vehiculo(clase, o) { const S = { tipo: 'vehiculo', clase, o, w: o.w, h: o.h, golpe: null }; S.base = hace(S, 'intacto', 1, 'frio'); return S; }
const hace = (S, dano, semilla, estado, marcos) => escena(S.clase, dano, semilla, { tam: [S.w / PPM, S.h / PPM], x: S.w / PPM / 2, y: S.h / PPM * .56, suelo: S.o.suelo, ang: S.o.ang, molde: S.o.molde, sal: 5, estado, marcos, cubre: (d, w, h) => cubre(d, w, h, S.o.tema) });
// op: { dano, impacto, semilla }; sin dano o sin impacto, al azar entre los que valen
export function ataca(S, op) { const s = op.semilla, dano = op.dano && vale(S.clase, op.dano) ? op.dano : elige(danosDe(S.clase), hash(s, 11)), dentro = dano === 'torreta' || dano === 'abierto', impacto = op.impacto || elige(['dron', 'mortero', 'artilleria', 'pesada'], hash(s, 23));
  const lanza = (tipo, t0) => ({ rec: receta(tipo, 'tierra', s + tipo.length), t0, ...IMPACTOS[tipo] }), G = S.golpe = { dano, impacto, semilla: s, fases: DANOS[dano].calor < .5 ? CORTA : LARGA, hechas: [], golpes: [lanza(impacto, 0)], torre: null };
  if (dentro && impacto !== 'municion') G.golpes.push(lanza('municion', .12));   // la torreta y las chapas las arranca lo de dentro
  if (dano === 'torreta') { G.torre = torreta(S); G.sin = hace(S, dano, s, 'alcanzado', f => !f.torre); const f = fase(S, 0).V.marcos.find(q => q.torre); G.cae = { x: f.x * PPM, y: f.y * PPM }; } return G; }
export const repara = S => { S.golpe = null; };
const fase = (S, k) => S.golpe.hechas[k] ||= hace(S, S.golpe.dano, S.golpe.semilla, S.golpe.fases[k][0]);
export const faseEn = (S, t) => S.golpe.fases.findLastIndex(f => t >= f[1]);
export const estadoEn = (S, t) => S.golpe ? S.golpe.fases[faseEn(S, t)][0] : null;
export const finDe = S => S.golpe ? Math.max(S.golpe.fases.at(-1)[1] + 14, ...S.golpe.golpes.map(g => g.t0 + g.rec.fin / g.ritmo + .5)) : 0;   // desde aquí ya no cambia nada

// la torreta suelta: se monta sola sobre un suelo magenta y se queda con lo que no es magenta
function torreta(S) { const E = hace(S, 'intacto', 1, 'frio', f => f.torre), d = new Uint8ClampedArray(S.w * S.h * 4); for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 2] = d[i + 3] = 255; } E.R.pisoteo.fill(0); E.R.polvo.fill(0); for (let i = 0; i < E.R.mat.length; i++) if (E.R.mat[i] < 32) { E.R.mat[i] = 0; E.R.hoyo[i] = 0; E.R.z[i] = 0; } pinta(d, E.R, { estilo: 'altura' });
  const f = E.V.marcos[0], px = []; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const i = (y * S.w + x) * 4; if (d[i + 1] > 4) px.push([x, y, d[i], d[i + 1], d[i + 2]]); } let cx = f.x * PPM, cy = f.y * PPM - 6; return { cx, cy, px: new Map(px.map(p => [p[1] * S.w + p[0], p])), R: Math.ceil(Math.max(0, ...px.map(p => Math.hypot(p[0] - cx, p[1] - cy)))) }; }
function vuela(d, S, t) { const { torre: T, cae, semilla } = S.golpe, u = (t - GOLPE) / VUELO, a = u * (hash(semilla, 5) < .5 ? -1 : 1) * (7 + hash(semilla, 6) * 5), H = 4 * 11 * u * (1 - u) * PPM * .8, gx = T.cx + (cae.x - T.cx) * u, gy = T.cy + (cae.y - T.cy) * u, c = Math.cos(a), s = Math.sin(a), { w, h } = S;
  const gira = (X, Y, pon) => { for (let y = -T.R; y <= T.R; y++) for (let x = -T.R; x <= T.R; x++) { const p = T.px.get(Math.round(T.cy + -x * s + y * c) * w + Math.round(T.cx + x * c + y * s)), px = Math.round(X + x), py = Math.round(Y + y); if (p && px >= 0 && py >= 0 && px < w && py < h) pon((py * w + px) * 4, p); } };
  gira(gx + H * .6, gy + 6 + H * .4, i => { d[i] *= .55; d[i + 1] *= .58; d[i + 2] *= .64; }); gira(gx, gy - H, (i, p) => { d[i] = p[2]; d[i + 1] = p[3]; d[i + 2] = p[4]; }); }

// o: { noche, tema, viento: [x, y] m/s }
export function pintaVehiculo(d, S, t, o) { const { w, h, golpe: G } = S, X = S.base.x, Y = S.base.y; if (!G || t < GOLPE) d.set(S.base.d);
  const op = { ppm: PPM, estilo: 'altura', suelo: S.o.suelo, viento: o.viento, noche: o.noche, llamas: 'ratos' }; if (!G) { tine(d, o.tema); if (o.noche) { pintaNoche(d, w, h, []); tineNoche(d, o.tema); } return; }
  const k = faseEn(S, t), [, desde] = G.fases[k], vuelo = G.torre && t >= GOLPE && t < GOLPE + VUELO;
  if (vuelo) d.set(G.sin.d); else if (t >= GOLPE) { const f = (t - desde) / FUNDE; if (k && f < 1) funde(d, fase(S, k - 1).d, fase(S, k).d, w, f); else d.set(fase(S, k).d); }
  if (vuelo) vuela(d, S, t);
  const vs = []; for (let i = Math.max(0, k - 1); i <= k; i++) vs.push({ V: fase(S, i).V, x: X, y: Y, desde: G.fases[i][1] + (i ? 0 : .3), hasta: G.fases[i + 1]?.[1] });
  const F = cuerpoFuego(d, w, h, vs, t, { ...op }), luces = [...F.luces], ex = [];
  for (const g of G.golpes) { const te = (t - g.t0) * (t - g.t0 < .5 ? 1 : g.ritmo) - (t - g.t0 < .5 ? 0 : .5 * (g.ritmo - 1)); if (te < 0) continue; const l = [{ rec: g.rec, x: X, y: Y - 4, t: te }], oe = { ...op, ppm: PPM * g.escala, viento: o.viento.map(v => v / g.escala / g.ritmo) }, r = pintaCuerpo(d, w, h, l, oe); luces.push(...r.luces); ex.push([l, r.calientes, oe]); }
  tine(d, o.tema); if (o.noche) { pintaNoche(d, w, h, luces); tineNoche(d, o.tema); } brilloFuego(d, w, h, F); for (const e of ex) pintaBrillo(d, w, h, ...e); }
export const sacudida = (S, t) => { const G = S.golpe; if (!G || t > .7) return [0, 0]; const a = (.7 - t) * { dron: 2, mortero: 3, artilleria: 6, pesada: 9, bomba: 12, municion: 7 }[G.impacto], n = Math.floor(t * 30); return [Math.round((hash(n, 1) - .5) * a), Math.round((hash(n, 2) - .5) * a)]; };

// ---- trincheras ----  o: { w, h, suelo, tema, agua, semilla }
export const TRINCHERAS = Object.fromEntries(Object.entries(PIEZAS).filter(([k]) => k !== 'hundido'));   // «hundido» es lo que deja un impacto
export const PASA = { envejece: { nombre: 'Envejece', dura: 9, pasos: 14 }, cava: { nombre: 'Se cava', dura: 8, pasos: 11 } };
export function trinchera(id, o) { return { tipo: 'trinchera', id, o, w: o.w, h: o.h, hechas: new Map(), accion: null }; }
export const metros = id => Math.max(...(PIEZAS[id].tam || [24, 20])) > 24 ? 30 : 24;   // lo que tiene que caber
// lo que sale del cuadro de la pieza se alarga: aquí se ve más terreno que en su casilla
function alarga(P) { const [a, b] = P.tam; for (const [l, m] of [[P.zanjas, 0], [P.rodadas, 2]]) for (const Z of l) for (const i of [0, Z.pts.length - 1]) { const p = Z.pts[i], q = Z.pts[i ? i - 1 : 1]; if (p[0] >= m && p[1] >= m && p[0] <= a - m && p[1] <= b - m) continue; const L = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, n = [p[0] + (p[0] - q[0]) / L * 45, p[1] + (p[1] - q[1]) / L * 45]; if (i) Z.pts.push(n); else Z.pts.unshift(n); } return P; }
// accion y paso (0 a pasos): envejece va de recién cavada a abandonada; cava, del campo liso a la posición equipada
function vista(S, accion, paso) { const n = PASA[accion].pasos; if (accion === 'cava' && paso === n) { accion = 'envejece'; paso = 0; } const clave = accion + paso; if (S.hechas.has(clave)) return S.hechas.get(clave);
  const { o, w, h } = S, P = alarga(pieza(S.id, o.semilla, { suelo: o.suelo, agua: o.agua, fase: 4, uso: .7, edad: accion === 'envejece' ? paso / n : 0 })), [a, b] = P.tam;
  if (accion === 'cava') { const k = Math.min(1, paso / (n - 2)); for (const Z of [...P.zanjas, ...P.pozos]) Z.prof *= k; for (const Z of P.zanjas) Z.arriba = Z.abajo + (Z.arriba - Z.abajo) * k; if (paso < n - 1) { P.techos = []; P.manchas = []; } P.objetos = []; P.redes = []; P.derrumbes = []; if (!paso) { P.zanjas = []; P.pozos = []; P.rodadas = []; P.aspilleras = []; } }
  const x0 = (a - w / PPM) / 2, y0 = (b - h / PPM) / 2, R = relieve(ventana(P, x0, y0, x0 + w / PPM, y0 + h / PPM, 1 / PPM), 1 / PPM), d = cubre(campo(w, h, o.suelo, 5), w, h, o.tema); pinta(d, R, { estilo: 'altura' }); S.hechas.set(clave, d); return d; }
export function pintaTrinchera(d, S, t, o) { const A = S.accion; if (!A) d.set(vista(S, 'envejece', 0)); else { const { dura, pasos } = PASA[A], q = Math.min(pasos, Math.max(0, t / dura * pasos)), k = Math.floor(q); if (k >= pasos) d.set(vista(S, A, pasos)); else funde(d, vista(S, A, k), vista(S, A, k + 1), S.w, q - k); } tine(d, o.tema); if (o.noche) { pintaNoche(d, S.w, S.h, []); tineNoche(d, o.tema); } }
export const edadEn = (S, t) => { const u = S.accion ? Math.min(1, t / PASA[S.accion].dura) : 0; return S.accion === 'cava' ? (u < .8 ? 'Cavando' : u < 1 ? 'Equipando' : 'Recién cavada') : u === 0 ? 'Recién cavada' : u < .45 ? 'Semanas' : u < .95 ? 'Meses' : 'Abandonada'; };
