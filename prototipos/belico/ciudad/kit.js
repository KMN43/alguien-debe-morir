// Kit de fachadas, sin pantalla: las piezas dibujadas a 0,25 m por píxel (12 x 12; 12 x 16 en el bajo) y la geometría de una manzana.
// Cada píxel guarda un PAPEL (marco, vidrio, persiana...), no un color: el color lo ponen el edificio y el ambiente.
export const PX = .25, ANCHO = 12, ALTO = 16;
export const PAPEL = { MURO: 0, MARCO: 1, VIDRIO: 2, REFLEJO: 3, TONO: 4, TONO_OSC: 5, TONO_CLARO: 6, SOMBRA: 7, LUZ: 8, HIERRO: 9, MADERA: 10, METAL: 11, METAL_OSC: 12, NEGRO: 13, BLANCO: 14, ROPA: 15, FORJADO: 16, PINTADA: 17, AIRE: 18, ROTO: 19, ROTO_OSC: 20 }; // AIRE: no hay muro, se ve lo de detrás
export const MAT = { REVOCO: 0, LADRILLO: 1, MEDIANERA: 2, LISO: 3, CALADO: 4, DENTRO: 6 }; // CALADO: sin muro detrás y repetido a lo largo (barandillas, ropa, toldos)
// Qué se ve en cada variante. «cierra»: cuánto se bajan las persianas
export const VARIANTES = { plana: { relieve: 0, gasto: 0, lejos: 'lejos' }, relieve: { relieve: 1, gasto: 0, lejos: 'lejos' }, gastada: { relieve: 1, gasto: 1, lejos: 'lejosGastada' },
  lejos: { relieve: 0, gasto: 0, ligera: 1 }, lejosGastada: { relieve: 0, gasto: 1, ligera: 1 } }; // ligeras: lo pintado en el muro, sin añadidos ni patios de luces; para cuando un balcón son uno o dos píxeles
// Aspecto de los daños (los estados, en danos.js). fondo: metros de habitación que se ven por un hueco (0: el agujero va pintado). quema: parte de lo dañado que además ardió, con hollín hacia arriba. techo: un hueco en la última planta se lleva su trozo de tejado y los forjados cuelgan
export const ASPECTOS = { metralla: { fondo: 0, quema: .4, escombro: 0, techo: 0 }, boquete: { fondo: 3, quema: .3, escombro: 1, techo: 0 }, derrumbe: { fondo: 5, quema: .3, escombro: 1.8, techo: 1 },
  guerra: { fondo: 5, quema: 0, escombro: 1.8, techo: 1, marcas: 1 } }; // marcas: balas, metralla, hollín y borde de los huecos salen del mapa de cada muro (marcas.js)
export const BAN = { IMPACTOS: 16, PINTADO: 64 }, HOLLIN = [0, 32, 128, 160]; // hollín: nada, dos plantas por encima, una, el propio hueco
export const LOCAL = ['#2f5f9c', '#4f8f3c', '#a8352c', '#2d2b2c', '#c9a03a', '#6d6a68', '#3d7f86', '#e0dbcf'];

// El plan en disco: un muro son diez números y una tira de 5 letras por celda (pieza, persiana y saliente, semilla, añadido); los bajos llevan además su lista
const TIPOS = ['calle', 'patio', 'luces', 'medianera', 'oculto'], MAS = { '-': undefined, a: 'aire', t: 'toldo', r: 'ropa' }, DE_MAS = { aire: 'a', toldo: 't', ropa: 'r' };
export const empaca = p => ({ ...p, muros: p.muros.map(m => { const bajo = m.celdas.filter(x => !x.f); return [[m.e, m.k, m.p, TIPOS.indexOf(m.tipo) + (m.frente ? 8 : 0), m.n, m.f0, ...[...m.a, ...m.b].map(v => +v.toFixed(3))], m.celdas.map(x => x.z + (x.per + 4 * (x.sale === undefined ? 0 : 1 + x.sale)).toString(36) + x.s.toString(36).padStart(2, '0') + (DE_MAS[x.mas] || '-')).join(''), ...bajo.length ? [bajo.map(x => x.rotulo ? [x.base * 4, x.local, LOCAL.indexOf(x.color), x.pinta] : x.base * 4)] : []]; }) });
export const abre = j => ({ ...j, muros: j.muros.map(([[e, k, p, t, n, f0, ax, ay, bx, by], tira, bajo]) => {
  const { pie, suelo } = j.edificios[e], m = { e, k, p, a: [ax, ay], b: [bx, by], pie, suelo, h: suelo + j.bajo + j.planta * (p - 1), n, f0, celdas: [], tipo: TIPOS[t & 7] }, alto = p - f0; if (t & 8) m.frente = true;
  for (let i = 0; i < tira.length / 5; i++) { const s = tira.substr(i * 5, 5), c = Math.floor(i / alto), f = f0 + i % alto, v = parseInt(s[1], 36), x = { c, f, s: parseInt(s.slice(2, 4), 36), z: s[0], per: v % 4 }; if (v > 3) x.sale = (v >> 2) - 1; if (s[4] !== '-') x.mas = MAS[s[4]];
    if (!f) { const b = bajo[c]; if (Array.isArray(b)) Object.assign(x, { base: b[0] / 4, local: b[1], color: LOCAL[b[2]], pinta: b[3], rotulo: 1 }); else x.base = b / 4; } m.celdas.push(x); }
  return m; }) });

const P = PAPEL, piezas = [], de = {};
const pieza = (nombre, dibuja) => { const t = new Uint8Array(ANCHO * ALTO), R = (x0, y0, x1, y1, r) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (typeof r === 'function') { const v = r(x, y); if (v !== undefined) t[y * ANCHO + x] = v; } else t[y * ANCHO + x] = r; }; dibuja(R); de[nombre] = piezas.length; piezas.push(t); };
// hueco con marco, vidrio y la persiana bajada «n» de 0 a 3
const hueco = (R, x0, y0, x1, y1, n, parte = (x0 + x1) >> 1) => {
  R(x0, y0, x1, y1, P.MARCO); R(x0 + 1, y0 + (y0 ? 0 : 1), x1 - 1, y1, (x, y) => x === parte && x1 - x0 > 4 ? P.MARCO : y === y1 || x === x0 + 1 ? P.NEGRO : (x + y) % 5 === 0 ? P.REFLEJO : P.VIDRIO);
  const baja = [0, .34, .67, 1][n] * (y1 - y0 + 1); R(x0 + 1, Math.round(y1 + 1 - baja), x1 - 1, y1, (x, y) => (y1 - y) % 2 ? P.TONO : P.TONO_OSC);
  if (y0) R(x0 - 1, y0 - 1, x1 + 1, y0 - 1, P.LUZ); if (y0 > 1) R(x0, y0 - 2, x1, y0 - 2, P.SOMBRA);
};
const barrotes = (R, y0, y1, x0 = 0, x1 = 11) => { R(x0, y0, x1, y1, (x, y) => y === y1 || y === y0 || x % 2 === 0 ? P.HIERRO : undefined); };
pieza('ciego', () => {});
for (let n = 0; n < 4; n++) {
  pieza('ventana' + n, R => hueco(R, 3, 4, 8, 9, n)); pieza('salon' + n, R => hueco(R, 2, 4, 9, 9, n)); pieza('ventanuco' + n, R => hueco(R, 4, 5, 7, 8, Math.min(n, 2)));
  pieza('puerta' + n, R => hueco(R, 2, 0, 9, 8, n)); // la que sale al balcón o a la terraza
  pieza('balconPlano' + n, R => { hueco(R, 2, 0, 9, 8, n); barrotes(R, 0, 4, 1, 10); R(1, 0, 10, 0, P.FORJADO); });
  pieza('terrazaPlana' + n, R => { R(0, 0, 11, 10, P.SOMBRA); hueco(R, 2, 1, 9, 8, n); R(0, 9, 11, 10, P.NEGRO); R(0, 0, 11, 4, P.TONO_CLARO); R(0, 4, 11, 4, P.FORJADO); R(0, 0, 11, 0, P.FORJADO); });
  pieza('reja' + n, R => { hueco(R, 3, 5, 8, 11, n); R(3, 5, 8, 11, (x, y) => x % 2 || y === 8 ? P.HIERRO : undefined); });
}
pieza('galeria', R => R(0, 0, 11, 10, (x, y) => y <= 3 ? (y === 3 || x % 4 === 0 ? P.MARCO : P.FORJADO) : y === 10 || x % 4 === 0 || y === 7 ? P.MARCO : (x * 3 + y) % 7 === 0 ? P.REFLEJO : P.VIDRIO));
pieza('galeriaPlana', R => { R(0, 0, 11, 10, (x, y) => y <= 3 ? (y === 3 || x % 4 === 0 ? P.MARCO : P.FORJADO) : y === 10 || x % 4 === 0 || y === 7 ? P.MARCO : (x * 3 + y) % 7 === 0 ? P.REFLEJO : P.VIDRIO); R(0, 11, 11, 11, P.SOMBRA); });
pieza('portal', R => { R(2, 0, 9, 11, P.FORJADO); R(3, 0, 8, 10, (x, y) => y === 10 ? P.NEGRO : x === 3 || x === 8 || x === 6 || y === 8 ? P.HIERRO : y < 2 ? P.MADERA : P.VIDRIO); R(2, 12, 9, 12, P.LUZ); });
for (const n of [0, 1]) pieza('cierre' + n, R => { R(1, 0, 10, 10, (x, y) => y === 10 ? P.METAL_OSC : y % 2 ? P.METAL : P.METAL_OSC); if (n) R(2, 1, 9, 5, (x, y) => 'x..xx.x.x.x..xxx.xx.x..xx.x.x.xx.xx.x..x'[(y - 1) * 8 + x - 2] === 'x' ? P.PINTADA : undefined); });
pieza('escaparate', R => R(1, 0, 10, 10, (x, y) => y < 2 ? P.TONO_OSC : x === 1 || x === 10 || x === 7 || y === 10 ? P.MARCO : y === 9 ? P.NEGRO : (x + y * 2) % 6 === 0 ? P.REFLEJO : x < 7 && y === 2 ? P.BLANCO : P.VIDRIO));
pieza('garaje', R => { R(0, 0, 11, 11, P.FORJADO); R(1, 0, 10, 10, (x, y) => y === 10 ? P.NEGRO : y % 3 === 0 ? P.METAL_OSC : P.METAL); });
for (let n = 0; n < 3; n++) pieza('rotulo' + n, R => R(0, 0, 11, 3, (x, y) => y === 0 ? P.TONO_OSC : y === 3 ? P.TONO_CLARO : (x * 7 + n * 5 + (y === 2 ? 3 : 0)) % 11 < 5 && x > 0 && x < 11 ? P.BLANCO : P.TONO)); // letras que no se leen
pieza('barandilla', R => { barrotes(R, 0, 4); }); pieza('barandaVidrio', R => R(0, 0, 11, 4, (x, y) => y === 4 ? P.MARCO : x % 6 === 5 ? P.HIERRO : P.REFLEJO));
pieza('ropa0', R => { R(0, 6, 11, 6, P.HIERRO); R(0, 2, 11, 5, (x, y) => x % 4 === 3 || y < 2 + (x >> 2) % 3 ? undefined : P.ROPA); });
pieza('toldo', R => R(0, 0, 11, 15, x => x % 4 < 2 ? P.TONO : P.TONO_CLARO)); pieza('toldoLiso', R => R(0, 0, 11, 15, (x, y) => y === 0 ? P.TONO_OSC : P.TONO));
pieza('aire', R => { R(0, 0, 11, 15, P.BLANCO); R(5, 1, 6, 2, P.METAL_OSC); });
pieza('airePlano', () => {}); // se pinta como caja también en la variante plana
pieza('forjado', R => R(0, 0, 11, 15, P.FORJADO)); pieza('peto', R => R(0, 3, 11, 3, P.LUZ));
// --- Daños: van detrás para que las piezas enteras conserven su número
const ruido = (a, b, c = 0) => { let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// La misma pieza, rota: sin cristales salvo esquirlas, persiana descolgada, chapa agujereada. El muro picado lo pone el sombreador, para que no se repita
const ROMPIBLES = /^(ventana|salon|ventanuco|puerta|balconPlano|terrazaPlana|reja|galeria|portal|cierre|escaparate|garaje)/;
for (const [nombre, i] of Object.entries(de).filter(([k]) => ROMPIBLES.test(k))) { const t = piezas[i], cuelga = i % 2 ? 1 : -1; pieza('rota:' + nombre, R => R(0, 0, 11, 15, (x, y) => {
  const r = t[y * ANCHO + x], n = ruido(x, y, i);
  if (r === P.VIDRIO || r === P.REFLEJO) return P.NEGRO; if (r === P.MARCO) return n < .15 ? P.NEGRO : r;
  if (r === P.TONO || r === P.TONO_OSC) return /galeria|cierre|garaje|escaparate/.test(nombre) || y > 6 + cuelga * (x - 5.5) * .55 ? r : P.NEGRO;
  if (r === P.METAL || r === P.METAL_OSC || r === P.PINTADA || r === P.MADERA) return ruido(x >> 1, y >> 1, i) < .3 ? P.NEGRO : r; if (r === P.HIERRO) return n < .35 ? undefined : r; return r; })); }
// Boquete: qué lados siguen abiertos en la celda vecina (1 izquierda, 2 derecha, 4 arriba, 8 abajo). Ocupa la celda entera; abajo queda el canto del forjado y a la izquierda el del tabique
const boquete = (nombre, alto, bits, s) => pieza(nombre, R => {
  const izq = y => bits & 1 ? 0 : 1 + Math.floor(ruido(y >> 1, 1, s) * 2.6), der = y => bits & 2 ? 0 : 1 + Math.floor(ruido(y >> 1, 2, s) * 2.6), sube = x => bits & 4 ? 0 : 1 + Math.floor(ruido(x >> 1, 3, s) * 2.6), baja = x => bits & 8 ? 0 : 1 + Math.floor(ruido(x >> 1, 4, s) * 2.2);
  const abierto = (x, y) => x >= izq(y) && x < 12 - der(y) && y >= baja(x) && y < alto - sube(x), dentro = (x, y) => x < 0 ? bits & 1 : x > 11 ? bits & 2 : y < 0 ? bits & 8 : y >= alto ? bits & 4 : abierto(x, y);
  R(0, 0, 11, alto - 1, (x, y) => {
    if (!abierto(x, y)) return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => dentro(x + a, y + b)) ? (dentro(x, y - 1) ? P.ROTO_OSC : P.ROTO) : ruido(x, y, s) < .12 ? P.ROTO : undefined;
    if (bits & 8 && y === 0) return P.FORJADO; if (bits & 1 && x === 0) return ruido(y, 9, s) < .75 ? P.ROTO : P.AIRE; if (bits & 4 && y === alto - 1 && ruido(x, 5, s) < .25) return P.HIERRO; return P.AIRE; });
});
for (let s = 0; s < 2; s++) { for (let b = 0; b < 16; b++) boquete(`boquete${b}${'ab'[s]}`, 12, b, s * 40 + b); for (let b = 0; b < 8; b++) boquete(`boqueteBajo${b}${'ab'[s]}`, 16, b, s * 40 + b + 20); }
pieza('barandillaRota', R => R(0, 0, 11, 4, (x, y) => ruido(x >> 1, y >> 1, 5) < .35 ? undefined : y === 4 || y === 0 || x % 2 === 0 ? P.HIERRO : undefined));
pieza('barandaVidrioRota', R => R(0, 0, 11, 4, (x, y) => y === 4 ? P.MARCO : x % 6 === 5 ? P.HIERRO : y < 3 * ruido(x, 1, 8) ? P.REFLEJO : undefined));
pieza('toldoRoto', R => R(0, 0, 11, 15, (x, y) => y < 1 + 6 * ruido(x >> 1, 1, 6) || ruido(x >> 1, y >> 1, 6) < .22 ? undefined : x % 4 < 2 ? P.TONO : P.TONO_CLARO));
pieza('fondo0', R => { R(7, 0, 9, 7, P.MADERA); R(2, 5, 4, 7, P.SOMBRA); }); pieza('fondo1', R => { R(1, 0, 3, 7, P.NEGRO); R(6, 1, 10, 3, P.SOMBRA); }); pieza('fondo2', R => R(0, 0, 11, 5, (x, y) => (x + y) % 2 ? P.LUZ : undefined)); // puerta y cuadro; paso y mueble; azulejo
pieza('escombro', R => R(0, 0, 11, 15, (x, y) => { const n = ruido(x, y, 4); return n < .16 ? P.SOMBRA : n < .22 ? P.ROTO : n < .5 ? P.FORJADO : n < .62 ? P.LUZ : undefined; }));
pieza('canto', R => R(0, 0, 11, 15, (x, y) => { const n = ruido(x, y, 31); return n < .16 ? P.SOMBRA : n < .22 ? P.HIERRO : n < .34 ? P.LUZ : undefined; })); // forjado partido: hormigón, sombra y armadura
export const PIEZA = de, N_PIEZAS = piezas.length;
export const atlas = () => { const a = new Uint8Array(ANCHO * N_PIEZAS * ALTO); piezas.forEach((t, i) => { for (let y = 0; y < ALTO; y++) a.set(t.subarray(y * ANCHO, (y + 1) * ANCHO), y * ANCHO * N_PIEZAS + i * ANCHO); }); return a; };

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), calma = (h, k = .2) => { const c = rgb(h), g = c[0] * .3 + c[1] * .6 + c[2] * .1; return c.map(v => Math.round(v + (g - v) * k)); }; // el sol ya satura: el muro va un punto más apagado que en la foto
const PERSIANA = ['#ddd6c4', '#cfc4a8', '#b9a88a', '#8a6a4c', '#e8e4da'], TOLDO = ['#4f6f52', '#a8694a', '#4d6580', '#a08a5a', '#84504a'];

const INTERIOR = ['#cfc09c', '#a7b79e', '#c0a49a', '#9cb0be', '#d4cfc3'], SOLADO = ['#8a6f52', '#9a8f80', '#7d6a5c'], CALCINADO = '#3a3330', CASCOTE = [176, 170, 160];

// Geometría con índices. Por vértice: sitio, normal, uv (en píxeles de la pieza), sitio en el muro (m), color de muro, tono y [pieza, material, semilla, banderas]
// «danos»: Map de muro a un estado por celda (danos.js); sin él sale la ciudad entera
export function construye(...q) { const g = construyeA(...q); for (;;) { const r = g.next(); if (r.done) return r.value; } }
// Lo mismo a trozos: se para entre muro y muro, para repartirlo entre cuadros
export function* construyeA(p, variante = 'relieve', danos = null, aspecto = 'derrumbe') {
  const V = VARIANTES[variante], Q = ASPECTOS[aspecto], mordiscos = [], salas = [], tiznes = [], mapas = danos && Q.marcas ? danos.mapas : null, B = { solido: tanda(), calado: tanda() }, info = { celdas: 0, huecos: 0, relieves: 0 };
  const cara = (T, q, n, uv, ab, muro, tono, pz, mat, s, ban = 0, mk = null) => { if (mapas) for (let j = 0; j < 4; j++) mk ? T.marca.push(mk.dx, mk.dy, mk.w, 1) : T.marca.push(0, 0, 0, 0); const i = T.pos.length / 3; q.forEach((c, j) => { T.pos.push(...c); T.nor.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); T.uv.push(...uv[j]); T.ab.push(...ab[j]); T.muro.push(...muro, 255); T.tono.push(...tono, 255); T.dato.push(pz, mat, s, ban); }); T.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  // cuánto se puede entrar detrás de un muro, entre u0 y u1 y a la altura z, sin asomar por otro muro
  const cabe = (m, t, u0, u1, z) => { let d = Q.fondo; const X = m.a[0], Y = m.a[1], R = u1 + d;
    for (const o of p.muros) { if (o === m || o.pie > z || o.h < z || o.a[0] > X + R && o.b[0] > X + R || o.a[0] < X - R && o.b[0] < X - R || o.a[1] > Y + R && o.b[1] > Y + R || o.a[1] < Y - R && o.b[1] < Y - R) continue; const au = (o.a[0] - X) * t[0] + (o.a[1] - Y) * t[1], bu = (o.b[0] - X) * t[0] + (o.b[1] - Y) * t[1], af = -(o.a[0] - X) * t[1] + (o.a[1] - Y) * t[0], bf = -(o.b[0] - X) * t[1] + (o.b[1] - Y) * t[0];
      if (Math.max(af, bf) < .05 || Math.min(af, bf) > d || Math.max(au, bu) < u0 + .01 || Math.min(au, bu) > u1 - .01) continue;
      for (const [u, f] of [[au, af], [bu, bf]]) if (u > u0 + .01 && u < u1 - .01 && f > .05) d = Math.min(d, f); for (const u of [u0 + .01, u1 - .01]) if ((au - u) * (bu - u) < 0) { const f = af + (bf - af) * (u - au) / (bu - au); if (f > 0) d = Math.min(d, f); } }
    return d - .05; };
  for (const m of p.muros) { yield;
    const C = p.edificios[m.e], L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), t = [(m.b[0] - m.a[0]) / L, (m.b[1] - m.a[1]) / L], W = L / m.n, fuera = [t[1], 0, t[0]], dcha = [t[0], 0, -t[1]];
    const en = (u, z, f = 0) => [m.a[0] + t[0] * u + t[1] * f, z, -(m.a[1] + t[1] * u - t[0] * f)], mc = MAT[C.mat.toUpperCase()], sm = (m.k * 37 + 11) % 251, orden = m.a[0] * t[0] + m.a[1] * t[1]; // el ladrillo sigue de un volumen al siguiente
    const mk = mapas?.get(m) || null, corre = (u, z) => mk && { ...mk, dx: mk.dx + Math.round(u / PX), dy: mk.dy + Math.round(z / PX) }; // el trozo de mapa de este muro; corre: para las caras que no van a lo largo de él
    const tope = mapas && danos.vol?.get(m.k)?.hundido ? m.suelo + 6 : 1e9; // de un edificio hundido, solo el tocón
    const pared = (u0, u1, z0, z1, muro, mat, pz = 'ciego', tono = muro, s = sm, ban = 0, base = z0, encaja = 0) => { if (z0 > tope) return; if (!encaja) z1 = Math.min(z1, tope); const c = (u0 + u1) / 2, A = [[u0, z0], [u1, z0], [u1, z1], [u0, z1]]; cara(B.solido, A.map(([u, z]) => en(u, z)), fuera, A.map(([u, z]) => encaja ? [(u - u0) / (u1 - u0) * ANCHO, (z - base) / (z1 - base) * encaja] : [(u - c) / PX + ANCHO / 2, (z - base) / PX]), A.map(([u, z]) => [orden + u, z - m.suelo]), muro, tono, de[pz], mat, s, ban, mk); }; // encaja: estira la pieza a la celda, en tantas filas
    // caja pegada al muro: frente, costados, tapa y suelo
    const caja = (T, u0, u1, z0, z1, f0, f1, muro, mat, o = {}) => {
      const s = o.s ?? sm, tono = o.tono || muro, pf = de[o.frente || 'ciego'], pl = de[o.lado || 'ciego'], c = (u0 + u1) / 2, cal = mat === MAT.CALADO, una = (q, n, uv, ab, pz, mk2 = mk) => cara(T, q, n, uv, ab, muro, tono, pz, mat, s, 0, mk2); info.relieves++;
      const F = [[u0, z0], [u1, z0], [u1, z1], [u0, z1]]; una(F.map(([u, z]) => en(u, z, f1)), fuera, F.map(([u, z]) => [cal ? (u - u0) / PX : (u - c) / PX + ANCHO / 2, (z - z0) / PX]), F.map(([u, z]) => [orden + u, z - m.suelo]), pf);
      for (const [u, d] of [[u0, -1], [u1, 1]]) { const Q = d < 0 ? [[f0, z0], [f1, z0], [f1, z1], [f0, z1]] : [[f1, z0], [f0, z0], [f0, z1], [f1, z1]]; una(Q.map(([f, z]) => en(u, z, f)), dcha.map(v => v * d), Q.map(([f, z]) => [f / PX, (z - z0) / PX]), Q.map(([f, z]) => [orden + f, z - m.suelo]), pl, corre(u, 0)); }
      if (o.sinTapas) return;
      for (const [z, d] of [[z1, 1], [z0, -1]]) { const Q = d > 0 ? [[u0, f1], [u1, f1], [u1, f0], [u0, f0]] : [[u0, f0], [u1, f0], [u1, f1], [u0, f1]]; una(Q.map(([u, f]) => en(u, z, f)), [0, d, 0], Q.map(([u, f]) => [u / PX, f / PX]), Q.map(([u, f]) => [orden + u, f]), de[o.tapa || 'forjado'], corre(0, z - m.suelo)); }
    };
    // la habitación detrás de un hueco: fondo, dos tabiques, suelo y techo, cada vez más oscuros hacia dentro
    const habitacion = (u0, u1, z0, z1, D, s, quemada, abierta) => { const zf = z1 + (abierta && p.teja?.has(m.k) ? .25 * D : 0), tinte = (h, k) => calma(quemada ? CALCINADO : h, .4).map(v => v * k * .82), pinta = INTERIOR[s % 5], una = (q, n, uv, color, pz = 'ciego') => cara(B.solido, q.map(([u, z, f]) => en(u, z, f)), n, uv, q.map(([u, z, f]) => [orden + u + f, z - m.suelo]), color, color, de[pz], MAT.LISO, s, 0), w = (u1 - u0) / PX, h = (z1 - z0) / PX, r = [[0, 0], [w, 0], [w, h], [0, h]];
      una([[u0, z0, -D], [u1, z0, -D], [u1, zf, -D], [u0, zf, -D]], fuera, r, tinte(pinta, .6), quemada ? 'ciego' : 'fondo' + s % 3); una([[u0, z0, 0], [u0, z0, -D], [u0, z1, -D], [u0, z1, 0]], dcha, r, tinte(pinta, .78)); una([[u1, z0, -D], [u1, z0, 0], [u1, z1, 0], [u1, z1, -D]], dcha.map(v => -v), r, tinte(pinta, .78));
      una([[u0, z0, 0], [u1, z0, 0], [u1, z0, -D], [u0, z0, -D]], [0, 1, 0], r, tinte(SOLADO[s % 3], .9)); if (!abierta) una([[u0, z1, -D], [u1, z1, -D], [u1, z1, 0], [u0, z1, 0]], [0, -1, 0], r, tinte(pinta, .5)); };
    const vol = mapas ? danos.vol?.get(m.k) : null, falta = vol?.corteDe(m), perdido = (c, z0, z1) => { if (!vol) return 0; let n = 0; for (const a of [.1, .37, .63, .9]) for (const b of [.12, .5, .88]) n += falta((c + a) * L / m.n, z0 + (z1 - z0) * b); return n / 12; };
    const estados = danos?.get(m), est = new Map(estados ? m.celdas.map((x, i) => [x.c * 100 + x.f, estados[i]]) : []), esta = (c, f) => est.get(c * 100 + f) || 0, fuego = Q.marcas && danos?.fuego?.get(m), arde = new Map(fuego ? m.celdas.map((x, i) => [x.c * 100 + x.f, fuego[i]]) : []), ardio = (c, f) => Q.marcas ? arde.get(c * 100 + f) > 110 : esta(c, f) > 0 && ruido(m.k, c >> 1, f >> 1) < Q.quema;
    const med = calma(C.medianera), colorM = m.tipo === 'calle' ? calma(C.color) : calma(C.patio), mat = m.tipo === 'calle' ? mc : MAT.REVOCO, anteM = calma(C.ante);
    if (V.ligera && m.tipo === 'oculto') continue;
    if (V.ligera && m.tipo === 'luces') { pared(0, L, m.pie, m.h, colorM, mat); continue; }
    if (m.tipo === 'oculto' || m.tipo === 'medianera') { pared(0, L, m.pie, m.h, med, MAT.MEDIANERA); continue; }
    const suelo = f => m.suelo + (f ? p.bajo + p.planta * (f - 1) : 0), z00 = suelo(m.f0); // detrás de lo que tapa el vecino, y el zócalo hasta el pie
    if (z00 > m.pie + .01) pared(0, L, m.pie, z00, m.f0 ? med : calma(C.bajo), m.f0 ? MAT.MEDIANERA : MAT.LISO);
    const arriba = Math.max(...m.celdas.map(x => x.f)), hay = new Map(m.celdas.map(x => [x.c * 100 + x.f, x]));
    const cimaArde = x => Q.marcas && x.f === arriba && m.tipo !== 'luces' && Math.abs(m.h - suelo(x.f + 1)) < .01 && arde.get(x.c * 100 + x.f) > 150; // el fuego de la última planta tizna el tejado
    for (const x of m.celdas) {
      const ido = perdido(x.c, suelo(x.f), suelo(x.f + 1)), dano = esta(x.c, x.f) || (ido ? 1 : 0), hollin = !estados || Q.marcas ? 0 : ardio(x.c, x.f) ? dano + 1 : ardio(x.c, x.f - 1) ? 2 : ardio(x.c, x.f - 2) ? 1 : 0, tizna = c => hollin ? c.map(v => v * [1, .75, .45, .35][hollin]) : c, color = tizna(colorM), ante = tizna(anteM);
      const z0 = suelo(x.f), z1 = suelo(x.f + 1), u0 = x.c * W, u1 = u0 + W, c = (u0 + u1) / 2, R = V.relieve && x.sale, per = rgb(PERSIANA[(x.s + (C.familia === 'barrio' ? 0 : C.i)) % 7 < 5 ? PERSIANA.indexOf(C.persiana) : x.s % 5]);
      const n = V.gasto && x.s % 10 < 6 ? Math.min(3, x.per + 2) : x.per; let pz = 'ciego', tono = per, muro = colorM, mt = mat, ban = x.f && C.imposta && m.tipo === 'calle' ? 1 : 0, base = z0; info.celdas++; if (x.z !== 'P') info.huecos++;
      if (x.z === 'V') pz = (x.s % 5 === 0 && W > 2.6 ? 'salon' : 'ventana') + n; else if (x.z === 'v') pz = 'ventanuco' + n; else if (x.z === 'R') pz = 'reja' + n;
      else if (x.z === 'B') pz = (R ? 'puerta' : 'balconPlano') + n; else if (x.z === 'T') pz = (R ? 'puerta' : 'terrazaPlana') + n; else if (x.z === 'G') pz = R ? 'ciego' : 'galeriaPlana'; else if (x.z === 'M') pz = R ? 'ciego' : 'salon' + n;
      else if (x.z === 'D') pz = 'portal'; else if (x.z === 'J') pz = 'garaje'; else if (x.z === 'C') pz = 'cierre' + (V.gasto ? +(x.s % 3 > 0) : +(x.s % 5 === 0)); else if (x.z === 'E') pz = V.gasto && x.s % 3 ? 'cierre1' : 'escaparate';
      if (x.z === 'T' && !R) { tono = ante; ban |= 8; } // aquí el tono es el del antepecho if (x.f && R && x.z === 'T') ban |= 4; // el fondo de una terraza queda en sombra
      if (!x.f && m.tipo === 'calle') { mt = C.comercio ? MAT.LISO : MAT.REVOCO; muro = calma(x.pinta ? x.color : C.bajo); if (x.color) tono = calma(x.color); ban |= 2; base = z0 + (x.base || 0); }
      ban |= HOLLIN[hollin];
      if (dano === 2) { // sin muro, sin ventana y sin nada de lo que colgaba: solo queda el arranque del balcón
        const b0 = x.f ? z0 : base, cima = Q.techo && m.tipo !== 'luces' && x.f === arriba && Math.abs(m.h - z1) < .01, D = Q.fondo && W > .5 && (V.relieve || cima) ? cabe(m, t, u0, u1, (b0 + z1) / 2) : 0, bits = (esta(x.c - 1, x.f) === 2 ? 1 : 0) + (esta(x.c + 1, x.f) === 2 ? 2 : 0) + (esta(x.c, x.f + 1) === 2 || cima && D >= .3 ? 4 : 0) + (x.f && esta(x.c, x.f - 1) === 2 ? 8 : 0);
        pared(u0, u1, z0, z1, muro, mt, mk ? 'ciego' : (x.f ? 'boquete' : 'boqueteBajo') + bits + 'ab'[x.s % 2], muro, x.s, ban & ~1 | (D < .3 ? BAN.PINTADO : 0), b0, x.f ? 12 : 16);
        if (D >= .3) salas.push([m, u0, u1, D]); if (D >= .3) habitacion(u0, u1, x.f ? z0 + PX : b0, z1, D, x.s, Q.marcas ? ardio(x.c, x.f) : hollin === 3, cima); if (cima && D >= .3) mordiscos.push([[u0, .6], [u1, .6], [u1, -D], [u0, -D]].map(([u, f]) => { const q = en(u, 0, f); return [q[0], -q[2]]; }));
        if (V.relieve && Q.techo && D > 1.5 && bits & 8 && x.s % 3) { const l = 1.1 + x.s % 4 * .3, a = u0 + (x.s % 2 ? .1 : W * .35), b = a + W * .55, cae = .5 + x.s % 5 * .2, k = Math.hypot(l, cae), q = [[a, z0 - cae, l - 1], [b, z0 - cae, l - 1], [b, z0 + .2, -1], [a, z0 + .2, -1]]; cara(B.calado, q.map(([u, z, f]) => en(u, z, f)), [fuera[0] * cae / k, l / k, fuera[2] * cae / k], [[0, 0], [8, 0], [8, 6], [0, 6]], q.map(([u, z, f]) => [orden + u, z - m.suelo + f]), CASCOTE, CASCOTE, de.forjado, MAT.LISO, x.s); info.relieves++; } // forjado que cuelga
        if (R) caja(B.solido, c - Math.min(W, 2.5) / 2 + .1, c + Math.min(W, 2.5) / 2 - .3 * (1 + x.s % 3), z0 - .2, z0, 0, .3, color, MAT.LISO, { frente: 'forjado', lado: 'forjado' });
        continue;
      }
      if (cimaArde(x)) { const q = [[u0, .6], [u1, .6], [u1, -5.5], [u0, -5.5]].map(([u, f]) => { const g = en(u, 0, f); return [g[0], -g[2]]; }); tiznes.push(q); }
      if (dano === 1) { if (!Q.marcas) ban |= BAN.IMPACTOS; if (de['rota:' + pz] !== undefined) pz = 'rota:' + pz; }
      pared(u0, u1, z0, z1, muro, mt, pz, tono, x.s, ban, base); if (ido > .3) continue; // no queda dónde colgar un balcón
      const vecina = q => { const y = hay.get((x.c + q) * 100 + x.f); return y && y.z === x.z && y.sale && esta(x.c + q, x.f) !== 2; };
      if (R && 'BT'.includes(x.z)) {
        const F = x.z === 'B' ? .75 : 1.15, corre = x.z === 'T', cae = dano && !corre ? 1.2 : 0, a = corre ? (vecina(-1) ? u0 : u0 + .1) : c - 1.25 + (x.s % 2 ? cae : 0), b = corre ? (vecina(1) ? u1 : u1 - .1) : c + 1.25 - (x.s % 2 ? 0 : cae); // roto, medio balcón se ha caído
        caja(B.solido, a, b, z0 - .2, z0, 0, F, color, MAT.LISO, { frente: 'forjado', lado: 'forjado' });
        const macizo = corre && (C.mat === 'ladrillo' || C.ano >= 1975); if (macizo) { const parte = dano ? a + (b - a) * (.3 + .4 * (x.s % 7) / 6) : b, pinta = C.ante === C.color ? mc : MAT.LADRILLO; caja(B.solido, a, parte, z0, z0 + 1, F - .15, F, ante, pinta, { frente: 'peto' }); if (dano) caja(B.solido, parte, b, z0, z0 + .3, F - .15, F, ante, pinta); }
        else caja(B.calado, a, b, z0, z0 + 1.25, 0, F, color, MAT.CALADO, { frente: (C.ano >= 1995 ? 'barandaVidrio' : 'barandilla') + (dano ? 'Rota' : ''), lado: C.ano >= 1995 ? 'barandaVidrio' : 'barandilla', sinTapas: true });
        if (macizo) for (const [u, q] of [[a, -1], [b, 1]]) if (!vecina(q)) caja(B.solido, q < 0 ? u : u - .15, q < 0 ? u + .15 : u, z0, z0 + 1, 0, F - .15, ante, C.ante === C.color ? mc : MAT.LADRILLO);
      } else if (R && x.z === 'G') caja(B.solido, c - Math.min(W, 3) / 2, c + Math.min(W, 3) / 2, z0 - .2, z0 + 2.75, 0, .95, color, MAT.LISO, { frente: (dano ? 'rota:' : '') + 'galeria', lado: (dano ? 'rota:' : '') + 'galeria' });
      else if (R && x.z === 'M') caja(B.solido, u0 + .15, u1 - .15, z0 - .2, z0 + 2.8, 0, .8, color, mc, { frente: (dano ? 'rota:' : '') + 'salon' + n, tono: per, s: x.s });
      if (V.ligera) { if (x.rotulo) { const z = Math.min(base + 2.9, z1 - .85), A = [[u0, z], [u1, z], [u1, z + .8], [u0, z + .8]]; cara(B.solido, A.map(([u, q]) => en(u, q, .06)), fuera, A.map(([u, q]) => [(u - c) / PX + ANCHO / 2, (q - z) / PX]), A.map(([u, q]) => [orden + u, q - m.suelo]), tono, tono, de['rotulo' + x.s % 3], MAT.LISO, x.s); } continue; }
      if (x.mas === 'aire' && !(dano && x.s % 2)) { const f = x.z === 'M' && R ? .8 : 0, u = c + (x.s % 2 ? 1 : -1) * Math.min(.9, W / 2 - .5); caja(B.solido, u - .45, u + .45, z0 + .1, z0 + .75, f, f + (V.relieve ? .4 : .06), [214, 212, 204], MAT.LISO, { frente: 'aire', lado: 'aire', tapa: 'aire' }); }
      if (x.mas === 'ropa' && !dano && !(V.gasto && x.s % 3)) { const f = V.relieve ? .45 : .06, Q = [[c - 1.1, z0 - .5], [c + 1.1, z0 - .5], [c + 1.1, z0 + 1.1], [c - 1.1, z0 + 1.1]]; cara(B.calado, Q.map(([u, z]) => en(u, z, f)), fuera, Q.map(([u, z]) => [(u - c + 1.1) / PX, (z - z0 + .5) / PX]), Q.map(([u, z]) => [orden + u, z - m.suelo]), color, per, de.ropa0, MAT.CALADO, x.s); info.relieves++; }
      if (x.mas === 'toldo' && (R || !x.f) && !(V.gasto && x.s % 2)) { // paño inclinado
        const F = V.relieve ? (x.f ? 1.35 : 1.5) : .06, zt = x.f ? z0 + 2.5 : base + 2.9, a = u0 + .1, b = u1 - .1, Q = [[a, zt - .85, F], [b, zt - .85, F], [b, zt, 0], [a, zt, 0]], k = Math.hypot(.85, F), to = x.f ? rgb(TOLDO[(C.i + (x.s % 6 ? 0 : 1)) % 5]) : tono;
        cara(B.solido, Q.map(([u, z, f]) => en(u, z, f)), [fuera[0] * .85 / k, F / k, fuera[2] * .85 / k], Q.map(([u, , f], i) => [(u - a) / PX, i > 1 ? k / PX : 0]), Q.map(([u, z]) => [orden + u, z - m.suelo]), to, to, de[dano ? 'toldoRoto' : x.f ? 'toldo' : 'toldoLiso'], MAT.CALADO, x.s); info.relieves++;
      }
      if (x.rotulo) { const F = V.relieve ? .2 : .05, z = Math.min(base + 2.9, z1 - .85); caja(B.solido, u0, u1, z, z + .8, 0, F, tono, MAT.LISO, { frente: 'rotulo' + x.s % 3, tono, tapa: 'forjado' }); }
    }
    // remate; donde la última planta es un hueco, se ha caído
    if (V.relieve && m.tipo === 'calle' && Math.abs(m.h - suelo(arriba + 1)) < .01 && m.alero !== 0) for (let c = 0; c < m.n; c++) { const cae = q => esta(q, arriba) === 2 || perdido(q, m.h - 1, m.h) > 0; if (cae(c)) continue; const c0 = c; while (c + 1 < m.n && !cae(c + 1)) c++; caja(B.solido, c0 * W, c === m.n - 1 ? L : (c + 1) * W, m.h - .25, m.h, 0, .45, colorM, MAT.LISO, { frente: 'forjado', lado: 'forjado' }); }
    // escombro al pie, tanto más cuanto más ha caído de esa columna
    if (estados && V.relieve && Q.escombro && m.f0 === 0 && m.tipo !== 'luces') for (let c = 0; c < m.n; c++) { let n = 0; for (let f = 0; f <= arriba; f++) n += esta(c, f) === 2; if (!n) continue;
      const h = Math.min(1.5 * Q.escombro, .3 + .28 * n * Q.escombro), F = h * 1.6, a = c * W - .25, b = (c + 1) * W + .25, z = m.suelo + (hay.get(c * 100)?.base || 0) - .1, k = Math.hypot(h, F), pz = de.escombro, col = CASCOTE.map((v, i) => v * .9 + colorM[i] * .1), una = (q, n) => cara(B.solido, q.map(([u, z, f]) => en(u, z, f)), n, q.map(([u, , f]) => [(u - a) / PX, f / PX]), q.map(([u, z, f]) => [orden + u, z - m.suelo + f + 2]), col, col, pz, MAT.LISO, c % 251); info.relieves++;
      una([[a, z, F], [b, z, F], [b - .6, z + h, .1], [a + .6, z + h, .1]], [fuera[0] * h / k, F / k, fuera[2] * h / k]); for (const d of [-1, 1]) { const u = d < 0 ? a : b, v = u - d * .6, q = [[u, z, 0], [u, z, F], [v, z + h, .1], [v, z + h, 0]], g = Math.hypot(h, .6); una(d < 0 ? q : [q[1], q[0], q[3], q[2]], [dcha[0] * d * h / g, .6 / g, dcha[2] * d * h / g]); } }
  }
  // Edificios con esferas restadas: forjados, tabiques, escombro y el grueso de los muros
  if (mapas && danos.vol) { const hechos = new Set(), pol = new Map(); for (const m of p.muros) pol.has(m.k) ? pol.get(m.k).push(m) : pol.set(m.k, [m]);
    const en = (l, x, y) => { let s = false; for (const { a, b } of l) if (a[1] > y !== b[1] > y && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) s = !s; return s; };
    const X = p.muros.flatMap(m => [m.a[0], m.b[0]]), Y = p.muros.flatMap(m => [m.a[1], m.b[1]]), [x0, x1, y0, y1] = [X, Y].flatMap(l => l.reduce(([a, b], v) => [Math.min(a, v), Math.max(b, v)], [1e9, -1e9])), aqui = (danos.focos || []).filter(f => { const R = f[3] * .75 + 33; return f[0] > x0 - R && f[0] < x1 + R && f[1] > y0 - R && f[1] < y1 + R; }); // de los incendios de toda la ciudad, los de esta manzana y alrededores
    const quemado = q => { if (!aqui.length) return false; let a = 1e9, b = 1e9, c = 1e9, A = -1e9, B = -1e9, C = -1e9; for (const [x, y, z] of q) { if (x < a) a = x; if (x > A) A = x; if (y < b) b = y; if (y > B) B = y; if (z < c) c = z; if (z > C) C = z; }
      for (const f of aqui) { const R = f[3] * .75 + 3, dx = Math.max(a, Math.min(f[0], A)) - f[0], dy = Math.max(b, Math.min(f[1], B)) - f[1]; if (dx > R || dx < -R || dy > R || dy < -R || Math.hypot(dx, dy) >= R) continue; const z = Math.max(c, Math.min(f[2], C)); if (z > f[2] - 9 && z < f[2] + R + 4) return true; } return false; }, pon = (q, n, col, pz, giro = 0, k = null) => { const u = Math.hypot(...q[1].map((v, i) => v - q[0][i])) / PX, w = Math.hypot(...q[3].map((v, i) => v - q[0][i])) / PX, g = Math.floor(giro * 8); cara(B.solido, q.map(([x, y, z]) => [x, z, -y]), [n[0], n[2], -n[1]], [[g, g], [g + u, g], [g + u, g + w], [g, g + w]], q.map(([x, y, z]) => Math.abs(n[2]) > .5 ? [x, y] : [x + y, z]), col, col, de[pz], k === null ? MAT.LISO : MAT.DENTRO, Math.floor(giro * 250), k !== null && quemado(q) ? 4 : 0); };
    for (const m of p.muros) { const v = danos.vol.get(m.k); if (!v) continue; yield;
      if (!hechos.has(m.k)) { hechos.add(m.k); const otros = [...pol].filter(([k]) => k !== m.k && !danos.vol.get(k)?.hundido).map(([, l]) => l), calle = pol.get(m.k).find(q => q.tipo === 'calle' && !q.f0)?.celdas.find(x => !x.f)?.base || 0; const clave = [...pol.keys()].filter(k => danos.vol.get(k)?.hundido).length, que = V.ligera ? 'lejos' : 'cerca'; v.hecho ??= {}; if (v.hecho[que]?.clave !== clave) { const l = []; yield* v.emiteA((...a) => l.push(a), (x, y) => otros.some(l => en(l, x, y)), m.suelo + calle, !!V.ligera); v.hecho[que] = { clave, l }; } for (const [q, n, col, pz, giro] of v.hecho[que].l) pon(q, n, col, pz, giro, m.k); }
      const mk = mapas.get(m), corta = mk?.mapa && v.alcanza(m); if (!corta && (v.hundido || V.ligera)) continue; const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), t = [(m.b[0] - m.a[0]) / L, (m.b[1] - m.a[1]) / L], n = [t[1], -t[0], 0], P3 = (u, z, f) => [m.a[0] + t[0] * u + n[0] * f, m.a[1] + t[1] * u + n[1] * f, z], o = m.a[0] * t[0] + m.a[1] * t[1], G = PX, F = -.25, { mapa, w, h, x0, y0 } = mk || {}, aire = (x, y) => mapa[(y * w + x) * 2 + 1] >> 4 === 15, E = .04, U = x => Math.min(L - E, Math.max(E, (x + x0) * G - o)), Z = y => Math.min(m.h, Math.max(m.pie, (y + y0) * G + m.suelo)), col = [118, 84, 68];
      { const q = [P3(L - E, m.pie, F), P3(E, m.pie, F), P3(E, m.h - E, F), P3(L - E, m.h - E, F)]; // sin llegar a la esquina: tocaría el muro de al lado
         cara(B.solido, q.map(([x, y, z]) => [x, z, -y]), [-n[0], 0, n[1]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[o + L, m.pie - m.suelo], [o, m.pie - m.suelo], [o, m.h - m.suelo], [o + L, m.h - m.suelo]], [128, 121, 108], [128, 121, 108], de.ciego, MAT.DENTRO, 0, quemado([P3(0, m.pie, 0), P3(L, m.h, 0)]) ? 4 : 0, corta ? mk : null); } // la cara de dentro
      if (!corta || V.ligera) continue;
      for (let y = 0; y < h - 1; y++) for (const abre of [true, false]) for (let x = 0; x < w; x++) { const c = q => q < w && aire(q, y + 1) === abre && aire(q, y) !== abre; if (!c(x)) continue; let e = x; while (c(e)) e++; const a = U(x), b = U(e), z = Z(y + 1); x = e; if (b - a < .01 || z >= m.h || z <= m.pie) continue; pon(abre ? [P3(a, z, 0), P3(b, z, 0), P3(b, z, F), P3(a, z, F)] : [P3(a, z, F), P3(b, z, F), P3(b, z, 0), P3(a, z, 0)], [0, 0, abre ? 1 : -1], col, 'canto'); }
      for (let x = 0; x < w - 1; x++) for (const abre of [true, false]) for (let y = 0; y < h; y++) { const c = q => q < h && aire(x + 1, q) === abre && aire(x, q) !== abre; if (!c(y)) continue; let e = y; while (c(e)) e++; const a = Z(y), b = Z(e), u = U(x + 1); y = e; if (b - a < .01 || u <= E || u >= L - E) continue; const s = abre ? 1 : -1; pon(abre ? [P3(u, a, 0), P3(u, a, F), P3(u, b, F), P3(u, b, 0)] : [P3(u, a, F), P3(u, a, 0), P3(u, b, 0), P3(u, b, F)], [t[0] * s, t[1] * s, 0], col, 'canto'); } } }
  yield; const solido = cierra(B.solido); yield; return { solido, calado: cierra(B.calado), mordiscos, salas, tiznes, info: { ...info, triangulos: (B.solido.idx.length + B.calado.idx.length) / 3 } };
}
function tanda() { return { pos: [], nor: [], uv: [], ab: [], muro: [], tono: [], dato: [], idx: [], marca: [] }; }
function cierra(T) { return { ...(T.marca.length ? { marca: new Int16Array(T.marca) } : {}), pos: new Float32Array(T.pos), nor: new Int8Array(T.nor), uv: new Float32Array(T.uv), ab: new Float32Array(T.ab), muro: new Uint8Array(T.muro), tono: new Uint8Array(T.tono), dato: new Uint8Array(T.dato), idx: new Uint32Array(T.idx) }; }
