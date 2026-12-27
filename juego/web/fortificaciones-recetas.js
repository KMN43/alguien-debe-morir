// Recetas de fortificaciones: tipo + semilla → plano en metros (zanjas, pozos, techos, objetos). No dibuja ni calcula alturas.
// El plano se piensa siempre con el enemigo arriba (norte) y al final se gira entero con `frente` (grados, 0 = norte, 90 = este).

import { viste } from './fortificaciones-detalles.js';
export const SUELOS = {   // esponja: cuánto crece la tierra al sacarla; talud: ancho del montón ÷ altura
  caliza: { nombre: 'Caliza (Pastriz)', esponja: 1.4, talud: 5 },
  arcilla: { nombre: 'Arcilla (ref-2)', esponja: 1.3, talud: 4.4 },
  negra: { nombre: 'Tierra negra (Avdiivka)', esponja: 1.27, talud: 5.4 },
};
export const PERDIDA = 0.1;   // tierra que se esparce, se pisa o va a sacos
export const BERMA = 0.45;    // repisa limpia entre la zanja y el montón (manual: 45 cm)

export const ZANJAS = {   // sección en metros: ancho arriba, ancho del fondo, profundidad
  combate: { arriba: 1.2, abajo: 0.7, prof: 1.4 },
  comunicacion: { arriba: 1, abajo: 0.6, prof: 1.2 },
  puesto: { arriba: 0.95, abajo: 0.7, prof: 1.05 },
  antitanque: { arriba: 4.5, abajo: 1.6, prof: 2.2, reparto: 0.12 },   // la única que echa la tierra a un lado: el propio
};
export const FORMAS = {   // cómo queda la tierra echada
  montones: { nombre: 'Amontonado', nota: 'A paladas: montones de 3-4 m, un lado más alto que el otro a ratos (ref-2, ref-3).' },
  continuo: { nombre: 'Continuo', nota: 'Dos cordones parejos y perfilados.' },
  tendido: { nombre: 'Tendido', nota: 'Rastrillado: más ancho y bajo, para que se vea menos.' },
};
export const FASES = ['', 'Pozos de tirador', 'Zanja somera', 'Zanja completa', 'Equipada'];

// ---- azar con semilla ----
export function azar(s) { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const PI = Math.PI;
export function suaviza(p, n = 2) { for (; n; n--) { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(p.at(-1)); p = o; } return p; }
export function largo(p) { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }
export function punto(p, t) { for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dy); if (t <= l || i === p.length - 1) { const f = l ? Math.min(1, t / l) : 0; return { x: p[i - 1][0] + dx * f, y: p[i - 1][1] + dy * f, tx: dx / (l || 1), ty: dy / (l || 1) }; } t -= l; } }
// grieta: tramos de 4-7 m que doblan a un lado y a otro, sin ritmo fijo
function grieta(a, b, r, amp = 1.1) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, p = [a]; let t = 3 + r() * 3, s = r() < .5 ? 1 : -1;
  while (t < L - 2.5) { const o = s * amp * (.45 + r() * .75); p.push([a[0] + ux * t - uy * o, a[1] + uy * t + ux * o]); t += 3.6 + r() * 3.4; if (r() < .8) s = -s; } p.push(b); return suaviza(p); }

// ---- el plano ----
export function plano(tam, r, o) {
  const P = { tam, zanjas: [], pozos: [], techos: [], aspilleras: [], objetos: [], redes: [], crateres: [], derrumbes: [], rodadas: [], manchas: [], focos: [] }, F = o.fase;
  const zanja = (clase, pts, m = {}) => { const z = { ...ZANJAS[clase], clase, pts, ...m }; if (F === 2 && clase !== 'antitanque') z.prof *= .5; P.zanjas.push(z); return z; };
  const objeto = (t, x, y, ang = 0, m = {}) => P.objetos.push({ t, x, y, ang, ...m });   // ang: hacia dónde mira (0 = norte)
  const dir = a => [Math.sin(a), -Math.cos(a)];
  const foco = (t, x, y, ang, radio) => P.focos.push({ t, x, y, ang, radio }), rodada = (tipo, pts, pasadas = 1) => P.rodadas.push({ tipo, pts, pasadas, sal: r() * 999 | 0 });
  const K = { P, r, F, zanja, objeto, dir, rodada,
    // puesto de tiro: un entrante hacia el enemigo, metido en el terraplén, con una aspillera delante
    puesto(x, y, ang) { const [ux, uy] = dir(ang), l = 1.9; foco('puesto', x, y, ang, 1.2); if (F === 1) P.pozos.push({ forma: 'rect', x: x + ux * .7, y: y + uy * .7, ang, ancho: 1.5, fondo: .8, prof: 1, pesos: [1.3, 1, .5] }); else zanja('puesto', [[x, y], [x + ux * l, y + uy * l]]);
      P.aspilleras.push({ x: x + ux * (l + 1.5), y: y + uy * (l + 1.5), ang, ancho: .7, largo: 3.4 });
      if (F >= 4) for (const s of [-1, 1]) K.sacos([[x + ux * (l - .6) - uy * s * .85, y + uy * (l - .6) + ux * s * .85], [x + ux * (l + .75) - uy * s * .7, y + uy * (l + .75) + ux * s * .7]]); },
    sacos(pts, alto = .3) { const L = largo(pts); for (let t = .25; t < L; t += .5) { const q = punto(pts, t); objeto('saco', q.x, q.y, Math.atan2(q.ty, q.tx) + PI / 2, { alto: alto + (r() - .5) * .08, tono: r() }); } },
    nido(x, y, ang) { const [ux, uy] = dir(ang); foco('nido', x, y, ang, 1.4); P.pozos.push({ forma: 'rect', x, y, ang, ancho: 2.6, fondo: 1.7, prof: F === 2 ? .7 : 1.1, pesos: [1.3, 1.1, .7] }); P.aspilleras.push({ x: x + ux * 2.4, y: y + uy * 2.4, ang, ancho: 1.3, largo: 3.4, abre: .5 });
      if (F >= 3) objeto('ametralladora', x + ux * .75, y + uy * .75, ang);
      if (F >= 4) { const g = (a, b) => [x + ux * a - uy * b, y + uy * a + ux * b]; K.sacos([g(1.15, .6), g(1.15, 1.65), g(-.5, 1.65)]); K.sacos([g(1.15, -.6), g(1.15, -1.65), g(-.5, -1.65)]); P.techos.push({ x: x - ux * .55, y: y - uy * .55, ang, ancho: 3.4, fondo: 1.1, alto: .3, ligero: true }); } },
    // refugio: pozo tapado con troncos y tierra; `ang` es hacia donde da la boca
    refugio(x, y, ang, m = {}) { const { ancho = 3, fondo = 2.4 } = m, [ux, uy] = dir(ang); foco('refugio', x, y, ang, 1.8); P.pozos.push({ forma: 'rect', x, y, ang, ancho, fondo, prof: F < 3 ? 1 : 1.8, pesos: [.6, 1, 1], techado: F >= 3 });
      if (F >= 3) P.techos.push({ x: x - ux * .5, y: y - uy * .5, ang, ancho: ancho + 2, fondo: fondo + 1.5, alto: .85, boca: 1.8 }); },
    mortero(x, y, ang) { const [ux, uy] = dir(ang); foco('mortero', x, y, ang, 1.9); P.pozos.push({ forma: 'circ', x, y, ang, radio: 1.45, prof: F < 3 ? .6 : 1.1, pesos: [1, 1, 1] }); P.pozos.push({ forma: 'rect', x: x - uy * 1.75, y: y + ux * 1.75, ang, ancho: 1.1, fondo: .9, prof: .7, pesos: [1, 1, 1] }); if (F >= 3) objeto('mortero', x, y, ang); if (F >= 4) for (let i = 0; i < 4; i++) objeto('caja', x - uy * (1.8 + (i & 1) * .3), y + ux * 1.8 + (i >> 1) * .35 - .2, ang); },
    canon(x, y, ang) { foco('canon', x, y, ang, 4.6); const [ux, uy] = dir(ang), g = (a, b) => [x + ux * a - uy * b, y + uy * a + ux * b]; P.pozos.push({ forma: 'circ', x, y, ang, radio: 4.2, prof: F === 1 ? .15 : F === 2 ? .35 : .6, pesos: F === 1 ? [.4, .4, .4] : [.85, 1.1, 1.1], hueco: { ang: PI, ancho: .42 } }); objeto('canon', ...g(-.6, 0), ang);
      zanja('comunicacion', [g(-4.1, 1.7), g(-5.6, 2.6)], { rampa: [1.3, 0] });
      if (F >= 2) for (const s of [-1, 1]) { const q = g(-3.4, s * 6.6); P.pozos.push({ forma: 'rect', x: q[0], y: q[1], ang: ang - s * PI / 2, ancho: 1.9, fondo: 1.5, prof: 1, pesos: [.5, 1, 1], techado: F >= 4 }); if (F >= 4) P.techos.push({ x: q[0], y: q[1], ang: ang - s * PI / 2, ancho: 3.1, fondo: 2.5, alto: .5, boca: 1.1 }); else for (let i = 0; i < 3; i++) objeto('caja', q[0] + (i - 1) * .4, q[1], ang); }
      rodada('camion', suaviza([g(-3.8, .3), g(-8, .9), g(-14, 0)]), 2); },
    vehiculo(x, y, ang, t = 'autopropulsado', sale = true) { const [ux, uy] = dir(ang); foco('vehiculo', x, y, ang, 5); P.pozos.push({ forma: 'rect', x: x - ux * 1.8, y: y - uy * 1.8, ang, ancho: 4.4, fondo: 12, prof: F === 2 ? .7 : 1.4, rampa: 5.5, pesos: [1.2, 1, 0] }); objeto(t, x, y, ang); if (sale) rodada('oruga', suaviza([[x - ux * 5, y - uy * 5], [x - ux * 10 + .5, y - uy * 10], [x - ux * 17, y - uy * 17]]), 3); },
    red(x, y, radio) { if (F >= 4) P.redes.push({ x, y, radio, sal: r() * 99 | 0 }); },
  }; return K; }
function gira(P, a) { if (!a) return P; const c = Math.cos(a), s = Math.sin(a), X = P.tam[0] / 2, Y = P.tam[1] / 2, g = (x, y) => [X + (x - X) * c - (y - Y) * s, Y + (x - X) * s + (y - Y) * c];
  for (const z of [...P.zanjas, ...P.rodadas]) z.pts = z.pts.map(p => g(...p));
  for (const l of [P.pozos, P.techos, P.aspilleras, P.objetos, P.redes, P.crateres, P.derrumbes, P.manchas, P.focos]) for (const q of l) { [q.x, q.y] = g(q.x, q.y); if (q.ang !== undefined) q.ang += a; } return P; }

// ---- catálogo de piezas sueltas (C = centro de la casilla de 24 × 20 m) ----
const C = [12, 10], linea = (K, m) => K.zanja('combate', grieta([-3, 10], [27, 10], K.r), m);
const puestosEn = (K, z, ini, fin, paso) => { for (let t = ini; t < fin; t += paso * (.85 + K.r() * .3)) { const q = punto(z.pts, t); K.puesto(q.x, q.y, (K.r() - .5) * .5); } };
export const PIEZAS = {
  tramo: { nombre: 'Tramo', de: 'ref-2, ref-4', nota: 'Una grieta que ondea, con tierra a los dos lados.', haz: K => linea(K) },
  quiebro: { nombre: 'Quiebro', de: 'ref-2', nota: 'Dobla redondeado, nunca a escuadra. Corta la onda y el tiro de enfilada.', haz: K => K.zanja('combate', suaviza([[-3, 6], [4, 6.6], [9, 5.6], [12.5, 7], [13, 11.5], [16, 13.6], [21, 13], [27, 14]])) },
  cruce: { nombre: 'Cruce en T', de: 'ref-4', nota: 'La comunicación entra por detrás. Donde se juntan no hay tierra: se corta sola.', haz: K => { linea(K); const q = punto(K.P.zanjas[0].pts, 15); K.zanja('comunicacion', grieta([q.x, q.y], [13, 23], K.r, .7)); } },
  isla: { nombre: 'Cruce con isla', de: 'ref-3', nota: 'La zanja rodea un macizo de tierra: si cae algo en un ramal, el otro sigue.', haz: K => { K.zanja('combate', suaviza([[-3, 11], [5, 10.4], [8.2, 8.6], [11, 7.2], [14, 7.8], [16.6, 10], [21, 10.6], [27, 10]])); K.zanja('comunicacion', suaviza([[8, 8.8], [8.6, 11.4], [11.6, 13.4], [15, 12.4], [16.4, 10]])); K.zanja('comunicacion', suaviza([[11.6, 13.3], [11, 17], [12, 23]])); } },
  final: { nombre: 'Final y rampa', de: 'ref-3, ref-4', nota: 'A la izquierda, salida en rampa; a la derecha, fondo ciego con tierra alrededor.', haz: K => { K.zanja('combate', grieta([1.5, 7], [11.5, 6], K.r, .7), { rampa: [3, 0] }); K.zanja('combate', grieta([10, 15], [27, 14], K.r, .8)); } },
  comunicacion: { nombre: 'Comunicación', de: 'ref-4', nota: 'Más estrecha y menos honda; para moverse, no para tirar.', haz: K => K.zanja('comunicacion', grieta([-3, 14], [27, 6], K.r, 1.3)) },
  puestos: { nombre: 'Posiciones de tiro', de: 'ref-4', nota: 'Entrantes hacia el enemigo con una aspillera abierta en el terraplén.', fases: true, haz: K => { const l = grieta([-3, 10.5], [27, 10.5], K.r, .8); if (K.F > 1) K.zanja('combate', l); puestosEn(K, { pts: l }, 7, 26, 6.6); } },
  nido: { nombre: 'Nido de ametralladora', de: 'manual', nota: 'Pozo ancho, sacos en U, media cubierta y boca abierta en abanico.', haz: K => { K.nido(12, 7, 0); K.zanja('combate', grieta([-3, 14], [27, 13.4], K.r, .7)); K.zanja('comunicacion', [[12, 7.4], [11.4, 10.5], [12, 13.6]]); } },
  refugio: { nombre: 'Refugio', de: 'ref-2', nota: 'Montículo de troncos y tierra con una boca negra hacia la trinchera.', haz: K => { K.zanja('combate', grieta([-3, 5.6], [27, 6], K.r, .7)); K.refugio(12, 12.2, 0); K.zanja('comunicacion', [[12, 11], [12.3, 8.6], [12, 6]]); } },
  cubierto: { nombre: 'Tramo cubierto', de: 'trinchera-dentro', nota: 'Troncos y tierra sobre la zanja, contra drones y metralla.', haz: K => { const z = linea(K); for (const t of [12, 20]) { const q = punto(z.pts, t); if (K.F >= 3) K.P.techos.push({ x: q.x, y: q.y, ang: Math.atan2(q.ty, q.tx), ancho: 5, fondo: 3, alto: .4, troncos: true }); } } },
  mortero: { nombre: 'Pozo de mortero', de: 'manual', nota: 'Redondo, anillo bajo de tierra y un nicho de munición al lado.', haz: K => { K.mortero(12, 9, 0); K.zanja('comunicacion', grieta([12, 10], [10, 23], K.r, .6)); K.red(12, 9, 0); } },
  canon: { nombre: 'Cañón remolcado', de: 'manual', nota: 'Pozo ancho y poco hondo, para poder sacarlo; anillo de tierra abierto por detrás.', tam: [32, 28], haz: K => K.canon(16, 12.5, 0) },
  autopropulsado: { nombre: 'Autopropulsado', de: 'manual', nota: 'Caja con rampa. La tierra, en U: delante y a los lados.', tam: [32, 28], haz: K => K.vehiculo(16, 11, 0) },
  antitanque: { nombre: 'Zanja antitanque', de: 'reglas.md', nota: 'La excepción: a máquina, casi toda la tierra va al lado propio.', haz: K => K.zanja('antitanque', suaviza([[-3, 8.4], [9, 8.8], [27, 9.2]], 1)) },
  hundido: { nombre: 'Tramo hundido', de: 'ref-3, ref-4', nota: 'El impacto tapa la zanja y se lleva el terraplén. Se rodea o se vuelve a cavar.', haz: K => { linea(K); const q = punto(K.P.zanjas[0].pts, 15); K.P.crateres.push({ x: q.x + .6, y: q.y - .5, radio: 2.6 }, { x: 5, y: 4, radio: 1.2 }); } },
};
const orden = o => ({ suelo: 'caliza', forma: 'montones', fase: 3, frente: 0, reparto: .5, edad: 0, agua: false, uso: .6, ...o });
// una rodada que sale del cuadro se alarga, para que al girar no se corte antes del borde
const alarga = P => { for (const Q of P.rodadas) for (const [i, k] of [[0, 1], [Q.pts.length - 1, Q.pts.length - 2]]) { const a = Q.pts[i], b = Q.pts[k]; if (a[0] < 0 || a[1] < 0 || a[0] > P.tam[0] || a[1] > P.tam[1]) { const L = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, p = [a[0] + (a[0] - b[0]) / L * 45, a[1] + (a[1] - b[1]) / L * 45]; if (i) Q.pts.push(p); else Q.pts.unshift(p); } } return P; };
const acaba = (K, o, semilla) => ({ ...gira(viste(alarga(K.P), o.uso, azar(semilla * 389 + 71)), o.frente * PI / 180), ...o, semilla });   // los detalles llevan su propio azar: no mueven las zanjas
export function pieza(id, semilla, op = {}) { const T = PIEZAS[id], o = orden(op), K = plano(T.tam || [24, 20], azar(semilla * 131 + id.length * 17), o); T.haz(K); return acaba(K, o, semilla); }

// ---- conjuntos: las piezas encajadas ----
export function posicion(semilla, op = {}) {   // punto fuerte de 120 × 88 m
  const o = orden(op), K = plano([120, 88], azar(semilla * 977 + 5), o), { r, F, P } = K;
  const l = grieta([18, 34 + r() * 4], [102, 32 + r() * 6], r, 1.9), L = largo(l); if (F > 1) K.zanja('combate', l);
  for (let t = 5; t < L - 4; t += 7 + r() * 3.5) { const q = punto(l, t); K.puesto(q.x, q.y, (r() - .5) * .6); }
  for (const [t, s] of [[0, -1], [L, 1]]) { const q = punto(l, t), n = [q.x + s * 5.5, q.y - 6 - r() * 2]; K.nido(n[0], n[1], s * -.35); if (F > 1) K.zanja('comunicacion', suaviza([[q.x, q.y], [q.x + s * 3.4, q.y - 1.6], [n[0], n[1] + .3]])); K.red(n[0], n[1] - .5, 3.4); }
  const nr = 3; for (let i = 0; i < nr; i++) { const t = L * (i + .5) / nr + (r() - .5) * 8, q = punto(l, t), x = q.x + (r() - .5) * 3, y = q.y + 6 + r() * 2; K.refugio(x, y, (r() - .5) * .4); if (F > 1) K.zanja('comunicacion', suaviza([[q.x, q.y], [(q.x + x) / 2 + r() - .5, q.y + 2.6], [x, y - .9]])); if (i === 1) K.red(x, y, 3.6); }
  // comunicación hacia atrás, con isla en el arranque, y el pozo de mortero colgado de ella
  const q = punto(l, L * .36), a = [q.x, q.y], c = [q.x + 5 * (r() < .5 ? 1 : -1), 58 + r() * 4], j = [q.x + .5, q.y + 8.5];
  if (F > 1) { const q2 = punto(l, L * .36 + 6.5); K.zanja('comunicacion', suaviza([a, [a[0] - 1.6, a[1] + 4], j])); K.zanja('comunicacion', suaviza([[q2.x, q2.y], [q2.x - .4, q2.y + 5], j])); K.zanja('comunicacion', grieta(j, c, r, 1.4)); K.zanja('comunicacion', grieta(c, [c[0] - 4, 75], r, 1.5), { rampa: [0, 4] }); }
  const mx = c[0] + 13; K.mortero(mx, c[1] + 2, 0); if (F > 1) K.zanja('comunicacion', grieta(c, [mx - 1, c[1] + 2.4], r, .8)); K.red(mx + 4.5, c[1] + 5, 2.6);
  const bx = c[0] - 4;   // el camión llega por detrás, descarga donde sale la comunicación y da la vuelta (el bucle de ref-5)
  K.rodada('camion', suaviza([[122, 74], [96, 71], [72, 75], [bx + 16, 76], [bx + 7, 77], [bx + 2, 80], [bx + 3, 84.5], [bx + 9, 85.5], [bx + 14, 81], [bx + 22, 77], [74, 75.5], [96, 72], [122, 75]], 3), 2); K.rodada('coche', suaviza([[-2, 70 + r() * 8], [bx - 20, 78], [bx + 4, 82], [60, 90]], 3), 1);
  K.rodada('oruga', suaviza([[-2, 10 + r() * 14], [30, 12 + r() * 8], [70, 8 + r() * 10], [122, 16 + r() * 8]], 3), r() < .5 ? 1 : 2);
  for (let i = 0; i < (o.impactos ?? 0); i++) { const cerca = i % 3 === 0, w = punto(l, r() * L); P.crateres.push({ x: cerca ? w.x + (r() - .5) * 3 : 4 + r() * 112, y: cerca ? w.y + (r() - .5) * 3 : 4 + r() * 78, radio: r() < .7 ? .9 + r() * .7 : 1.8 + r() * 1.4 }); }
  return acaba(K, o, semilla); }
export function bateria(semilla, op = {}) {   // tres piezas de artillería; en la realidad, mucho más separadas y detrás
  const o = orden(op), K = plano([120, 88], azar(semilla * 613 + 9), o), { r, F, P } = K, g = [[24, 40], [60, 30], [97, 38]].map(([x, y]) => [x + (r() - .5) * 6, y + (r() - .5) * 6]);
  g.forEach(([x, y], i) => { const a = (r() - .5) * .3; if (i === 2) K.vehiculo(x, y, a, undefined, false); else K.canon(x, y, a); if (i === 1) K.red(x - 6.6, y + 3.4, 2.8); });
  const c = [44 + r() * 4, 60]; K.refugio(c[0], c[1], 0, { ancho: 4, fondo: 2.6 }); if (F > 1) { K.zanja('comunicacion', grieta([g[0][0] + 2.6, g[0][1] + 5.6], [c[0] - .5, c[1] - 1.2], r, 1.2)); K.zanja('comunicacion', grieta([g[1][0] + 2.6, g[1][1] + 5.6], [c[0] + .5, c[1] - 1.2], r, 1.2)); }
  K.rodada('camion', suaviza([[-2, 74], [30, 70], [70, 72], [122, 68]], 3), 4); K.rodada('oruga', suaviza([[g[2][0], g[2][1] + 5], [g[2][0], g[2][1] + 14], [g[2][0] - 3, 62], [84, 70], [60, 74], [-2, 78]], 3), 2); for (const q of [g[0], g[1]]) K.rodada('camion', suaviza([[q[0], q[1] + 13], [q[0] + 2, 60], [q[0] + 14, 69], [q[0] + 30, 71]], 3), 1);
  for (let i = 0; i < (o.impactos ?? 0); i++) P.crateres.push({ x: 4 + r() * 112, y: 4 + r() * 78, radio: 1 + r() * r() * 2.4 });
  return acaba(K, o, semilla); }
