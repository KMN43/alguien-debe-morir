// Artillería remolcada y mortero, en posición de tiro. Receta propia: no llevan motor ni dotación dentro, así que se rompen de otra manera que un vehículo.
// Ejes: a = hacia donde apunta, b = derecha, z = altura; la parte que se eleva (tubo, cuna, escudo) va en «torre», con el origen en los muñones.
import { Pieza } from './vehiculos-t90m.js';
import { ESTADOS } from './vehiculos-recetas.js';
import { azar, suaviza } from './fortificaciones-recetas.js';
import { relieve } from './fortificaciones-relieve.js';
import { pinta, suelo as campo } from './fortificaciones-pintor.js';
import { suma } from './vehiculos-recetas.js';
import { planoVacio, tizna } from './vehiculos-escena.js';
import { monta } from './vehiculos-volumen.js';
const L2 = f => [-1, 1].forEach(f), lado = (s, a, b) => s > 0 ? [a, b] : [-b, -a], PI = Math.PI;
export const DANOS_PIEZA = {   // calor < .5: no arde
  torreta: { nombre: 'Tubo arrancado de la cureña', calor: .6, chatarra: 9 }, tubo: { nombre: 'Tubo reventado', calor: .3, chatarra: 7 }, quemado: { nombre: 'Arde la munición', calor: .95, chatarra: 6 },
  oruga: { nombre: 'Abandonada', calor: .05, chatarra: 2 }, volcado: { nombre: 'Volcada', calor: .2, chatarra: 5 }, hoyo: { nombre: 'Caída en un cráter', calor: .25, chatarra: 4 } };
// eje del tubo: t metros a lo largo de la elevación e
const eje = e => (t, b = 0, n = 0) => [t * Math.cos(e) - n * Math.sin(e), b, t * Math.sin(e) + n * Math.cos(e)];
const cano = (P, q, t0, t1, r0, r1, m = 'chapa', tono = 0, b = 0, n = 0, c = 10) => P.tubo(q(t0, b, n), q(t1, b, n), r0, m, tono, r1, c);
// el tubo entero, o abierto como una flor si ha reventado
function tubo(P, q, o, t0, t1, r0, r1, freno) { const fin = o.reventado ? t0 + (t1 - t0) * .52 : t1; cano(P, q, t0, fin, r0, r1, 'chapa', .15);
  if (o.reventado) { cano(P, q, fin - .03, fin + .02, r1 * .8, r1 * .8, 'hueco'); for (let i = 0; i < 6; i++) { const w = i / 6 * 2 * PI + .3, k = r1 * (3 + (i % 3)); P.tubo(q(fin - .15, Math.cos(w) * r1, Math.sin(w) * r1), q(fin + .5 - (i % 2) * .2, Math.cos(w) * k, Math.sin(w) * k), r1 * .55, 'metal', .8, .02, 4); } }
  else { const [a, b, r] = freno; cano(P, q, a, b, r, r, 'metal', .2); cano(P, q, (a + b) / 2 - .07, (a + b) / 2 + .07, r * 1.02, r * 1.02, 'hueco'); cano(P, q, b, b + .02, r1 * .7, r1 * .7, 'hueco'); } }
const rueda = (P, a, b, z, R, g) => { const s = Math.sign(b); P.tubo([a, b - s * g / 2, z], [a, b + s * g / 2, z], R, 'goma', .3, R, 16).tubo([a, b + s * g * .3, z], [a, b + s * (g / 2 + .04), z], R * .6, 'chapa', .5, R * .6, 10).tubo([a, b, z], [a, b + s * (g / 2 + .08), z], R * .2, 'metal', 0, R * .2, 6); };

function msta(o) { const P = new Pieza(); P.caja(-.75, .55, -.6, .6, .5, .82, 'chapa', -.1).tubo([0, -1.0, .62], [0, 1.0, .62], .13, 'metal', 0).tubo([.75, 0, 0], [.75, 0, .1], .6, 'metal', .3, .55, 14).tubo([.75, 0, .1], [.6, 0, .7], .14, 'metal', 0);
  P.tubo([-.1, 0, .82], [-.1, 0, 1.0], .55, 'chapa', .2, .48, 14); L2(s => { if (o.sinRueda === s) P.tubo([0, s * .9, .55], [0, s * 1.1, .55], .22, 'metal', 0, .22, 8); else rueda(P, 0, s * 1.15, .62, .62, .36);
    P.tubo([-.5, s * .48, .62], [-5.5, s * 2.35, .3], .19, 'chapa', .25, .15, 4).tubo([-1.6, s * .89, .55], [-2.9, s * 1.38, .47], .22, 'chapa', .6, .2, 4).tubo([-4.7, s * 2.05, .28], [-4.62, s * 2.32, .28], .27, 'goma', .3, .27, 10); P.tubo([-5.65, s * 2.0, .2], [-5.4, s * 2.72, .2], .24, 'metal', .3, .24, 4).tubo([-5.5, s * 2.35, .35], [-5.95, s * 2.5, .75], .05, 'metal', .3, .05, 5); }); return P; }
function tuboMsta(o) { const P = new Pieza(), q = eje(o.canonCaido ? -.05 : .3); P.poliedro([...[-.2, .2].flatMap(b => [q(-1.0, b, -.28), q(2.5, b, -.28), q(2.3, b, -.05), q(-1.0, b, .05)])], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], 'chapa', -.2);
  tubo(P, q, o, -1.0, 6.5, .19, .12, [6.4, 7.1, .2]); cano(P, q, -1.5, -.9, .28, .28, 'metal', .3, 0, 0, 4); cano(P, q, -.7, 1.9, .1, .1, 'chapa', .5, .14, .27, 8); cano(P, q, -.7, 1.9, .1, .1, 'chapa', .5, -.14, .27, 8);
  L2(s => { P.poliedro([[.35, s * .25, -.3], [.35, s * 1.0, -.25], [.1, s * .9, .72], [.1, s * .25, .85], [.42, s * .25, -.3], [.42, s * 1.0, -.25], [.17, s * .9, .72], [.17, s * .25, .85]], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], 'chapa', .4).tubo([.25, s * .38, -.15], [.6, s * .38, .75], .09, 'metal', .3, .09, 8); }); P.caja(-.35, -.1, -.62, -.45, .1, .5, 'metal', .2); return P; }

function d30(o) { const P = new Pieza(); P.tubo([0, 0, 0], [0, 0, .28], .5, 'metal', .2, .42, 14).tubo([0, 0, .28], [0, 0, .5], .62, 'chapa', .1, .55, 14); for (const g of [60, 180, 300]) { const c = Math.cos(g * PI / 180), s = Math.sin(g * PI / 180); P.tubo([c * .35, s * .35, .4], [c * 3.2, s * 3.2, .14], .17, 'chapa', .3, .11, 4).tubo([c * 3.0, s * 3.0, .1], [c * 3.45, s * 3.45, .12], .24, 'metal', .3, .16, 4).tubo([c * 3.25, s * 3.25, 0], [c * 3.25, s * 3.25, .5], .05, 'metal', .4, .05, 5); }   // tres patas a 120°, clavadas
  P.caja(-.35, .3, -.55, .55, .5, .8, 'chapa', 0); L2(s => { P.tubo([-.1, s * .5, .7], [-.35, s * .95, .95], .08, 'metal', 0, .08, 6); if (o.sinRueda !== s) rueda(P, -.35, s * 1.0, .98, .47, .26); }); return P; }   // en tiro, las ruedas van levantadas
function tuboD30(o) { const P = new Pieza(), q = eje(o.canonCaido ? -.04 : .33); tubo(P, q, o, -.9, 3.75, .15, .1, [3.65, 4.3, .17]); cano(P, q, -1.3, -.8, .23, .23, 'metal', .3, 0, 0, 4); cano(P, q, -.5, 2.1, .16, .15, 'chapa', .5, 0, .27, 8); cano(P, q, 1.95, 2.12, .2, .2, 'metal', .2, 0, .15, 8); cano(P, q, -.8, 1.7, .2, .18, 'chapa', -.3, 0, -.12, 4);
  L2(s => P.poliedro([[.55, s * .2, -.2], [.4, s * .8, -.2], [.2, s * .72, .5], [.35, s * .2, .62], [.62, s * .2, -.2], [.47, s * .8, -.2], [.27, s * .72, .5], [.42, s * .2, .62]], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], 'chapa', .35)); return P; }

function mortero(o) { const P = new Pieza(); P.tubo([-.55, 0, 0], [-.55, 0, .1], .5, 'metal', .8, .46, 14).tubo([-.55, 0, .1], [-.55, 0, .16], .16, 'metal', 0); L2(s => P.tubo([-.1, s * .07, 1.12], [.55, s * (o.sinRueda === s ? .2 : .55), .05], .085, 'metal', .7, .08, 5)); P.tubo([.24, -.32, .55], [.24, .32, .55], .06, 'metal', .3, .06, 4).tubo([-.12, -.26, 1.18], [-.12, .26, 1.18], .08, 'metal', .3, .08, 5); return P; }
function tuboMortero(o) { const P = new Pieza(), q = eje(o.canonCaido ? .2 : 1.2); tubo(P, q, { ...o }, 0, 1.86, .15, .135, [1.72, 1.86, .16]); cano(P, q, -.08, .1, .17, .17, 'metal', .3); cano(P, q, .95, 1.08, .18, .18, 'metal', .8); return P; }

const militar = ['oliva', 'verde', 'arena'];
export const PIEZAS3D = {
  msta: { nombre: 'Msta-B, 152 mm', pieza: true, clase: 'canon', L: 7.5, W: 2.5, R: .62, aro: [0, 0, .5], za: 1.25, casco: msta, torre: tuboMsta, pinturas: militar, vieja: 'canon', pozo: ['canon', 16, 11.9, 1.4], fuego: .8, municion: 1, lejos: 5 },
  d30: { nombre: 'D-30, 122 mm', pieza: true, clase: 'canon', L: 5.4, W: 1.95, R: .47, aro: [0, 0, .5], za: .98, casco: d30, torre: tuboD30, pinturas: militar, vieja: 'canon', pozo: ['canon', 16, 12.5, 1], fuego: .75, municion: .9, lejos: 4 },
  mortero: { nombre: 'Mortero de 120 mm', pieza: true, clase: 'mortero', L: 1.9, W: 1.2, R: 0, aro: [-.55, 0, .2], za: .15, casco: mortero, torre: tuboMortero, pinturas: militar, vieja: 'mortero', pozo: ['mortero', 12, 9, 1], fuego: .5, municion: .6, lejos: 2.5 } };

export function recetaPieza(M, dano, semilla, op = {}) { const D = DANOS_PIEZA[dano] || { calor: 0, chatarra: 0 }, intacto = dano === 'intacto', r = azar(semilla * 6151 + dano.length * 31 + M.nombre.length * 101), E = ESTADOS[op.estado || 'frio'], ang = (op.ang || 0) * PI / 180, s = r() < .5 ? -1 : 1, chico = M.clase === 'mortero';
  const V = { clase: M.clase, dano, semilla, estado: op.estado || 'frio', x: op.x, y: op.y, ang, marcos: [], focos: [], plan: { rodadas: [], objetos: [], crateres: [], manchas: [] }, fuego: M.fuego, municion: M.municion, pintura: op.pintura, L: M.L, W: M.W, calor: 0, quemadura: 0, op: { abiertas: false, sinRueda: dano === 'oruga' ? s : 0, vacio: false, reventado: dano === 'tubo' } }, P = V.plan;
  const mundo = (a, b, g = ang) => [V.x + Math.sin(g) * a + Math.cos(g) * b, V.y - Math.cos(g) * a + Math.sin(g) * b], marco = (a, b, giro, solidos, m = {}) => { const [x, y] = mundo(a, b), f = { x, y, ang: ang + giro, z: 0, ia: 0, ib: 0, solidos, ...m }; V.marcos.push(f); return f; }, foco = (a, b, h, R, t = 'fuego') => { const [x, y] = mundo(a, b); V.focos.push({ x, y, h, R, t, ph: r() * 100 }); }, cosa = (t, a, b, g = r() * 6.28) => { const [x, y] = mundo(a, b); P.objetos.push({ t, x, y, ang: g, tono: r(), abierto: r() < .4 }); };
  const base = marco(0, 0, 0, [], dano === 'oruga' ? { ib: s * (chico ? .05 : .13) } : dano === 'hoyo' ? { ia: -.22 - r() * .1, ib: s * (.08 + r() * .14), z: chico ? -.05 : -.25 } : dano === 'volcado' ? { volcado: 'panza', espejo: s } : {}), marca = [{ t: 'marca' }], [a0, b0] = M.aro;
  if (dano === 'torreta') { const d = M.L * .35 + 1 + r() * M.lejos, w = s * (.7 + r() * 1.6); marco(Math.cos(w) * d, Math.sin(w) * d, r() * 6.28, marca, { torre: true, ia: 0, ib: (r() - .5) * .8 }); } else marco(a0, b0, dano === 'hoyo' || dano === 'oruga' ? (r() - .5) * .3 : 0, marca, { torre: true });
  // la munición, detrás y a un lado: es lo que arde
  const mb = s * (chico ? 1.5 : M.W * .5 + 1.5), ma = chico ? -.7 : -1.8; if (!intacto) for (let i = 0; i < (chico ? 3 : 5); i++) cosa(dano === 'quemado' ? 'basura' : 'cajon', ma + (r() - .5) * 1.4, mb + (r() - .5) * 1.1, ang + (r() - .5) * .8);
  if (dano === 'quemado') { foco(ma, mb, .4, chico ? .8 : 1.3, 'chorro'); foco(-.4, 0, chico ? .3 : .9, .8); } else if (dano === 'torreta') { foco(0, 0, chico ? .3 : .8, .9, 'chorro'); foco(ma, mb, .3, .8); }
  if (dano === 'hoyo') { const [x, y] = mundo(M.L * .3, s * .5); P.crateres.push({ x, y, radio: chico ? 1.5 : 2.9 + r() * .7 }); } if (dano === 'volcado') P.manchas.push({ t: 'pisoteo', x: V.x, y: V.y, radio: M.L * .5 });
  if (dano === 'oruga' && M.R) marco(-.8 + r() * 1.6, s * (M.W / 2 + .9 + r()), 0, [{ t: 'disco', a: 0, b: 0, r: M.R, z: .34, m: 'goma', tono: .3 }, { t: 'disco', a: 0, b: 0, r: M.R * .55, z: .38, m: 'chapa', tono: .5 }]);
  if (dano === 'tubo') marco(M.L * .55 + 1 + r() * 2, (r() - .5) * 5, r() * 6.28, [{ t: 'tubo', p: [-M.L * .16, 0, .14], q: [M.L * .16, 0, .2], g: chico ? .2 : .26, m: 'chapa', tono: .2 }], { suelto: true });
  const n = Math.round(D.chatarra * (.7 + r() * .6) * (chico ? .5 : 1)); for (let i = 0; i < n; i++) { const w = r() * 6.283, d = M.L * .35 + .5 + r() * r() * M.lejos, a = Math.cos(w) * d, b = Math.sin(w) * d; if (r() < .7) cosa('metralla', a, b); else marco(a, b, r() * 6.28, [{ t: 'caja', a: 0, b: 0, la: .3 + r() * .6, lb: .25 + r() * .35, z: .12 + r() * .25, m: 'chapa', yb: (r() - .5) * .6 }], { suelto: true }); }
  if (!chico) { const pts = [], cv = (azar((op.molde || 1) * 97)() - .5) * 18; for (let k = 5; k >= 0; k--) pts.push(mundo(-3.5 - k / 5 * 32, cv * (k / 5) ** 2)); P.rodadas.push({ tipo: 'camion', pts: suaviza(pts, 2), pasadas: 1, sal: 7 }); }   // la dejó un camión
  V.calor = Math.max(D.calor, E.arde && D.calor >= .5 && V.estado !== 'rescoldo' ? .5 : 0); V.quemadura = D.calor > .5 ? (chico ? 1.7 : 3.4) * (.6 + D.calor * .4) : 0; return V; }

// como escena() de vehiculos-escena.js, con esta receta. sin3d: pone el objeto plano que ya existía, para comparar
export function escenaPieza(M, dano, semilla, op) { const V = recetaPieza(M, dano, semilla, op), P = suma(op.plano || planoVacio(op.tam, { suelo: op.suelo, semilla: op.sal }), V), mpp = op.mpp; if (op.sin3d && dano === 'intacto') P.objetos.push({ t: M.vieja, x: V.x, y: V.y, ang: V.ang, tono: .5 }); const R = monta(relieve(P, mpp), { ...V, marcos: [] }, op), d = campo(R.w, R.h, P.suelo, op.sal % 89, mpp);
  op.cubre?.(d, R.w, R.h); tizna(d, R.w, R.h, V, V.x / mpp, V.y / mpp, { ppm: 1 / mpp, suelo: P.suelo }); pinta(d, R, { estilo: 'altura' }); return { d, w: R.w, h: R.h, R, V }; }
