// Armas contra edificios y daños por semilla, sin pantalla. Cada arma tiene un «dano» y de él sale el radio de la esfera que resta: a más daño, más grande.
// Los nombres son los de disparos-recetas.js y explosiones-recetas.js. PROPUESTA: los números son de juego, se cambian aquí y nada más.
import { azar, castigo, centro, huella, largo, manzanaDe } from './danos.js'; import { incendia, marca, onda, ruido } from './marcas.js'; import { alcance } from './derribo.js';
// flecha: no estalla. hueco: radio de lo que atraviesa, mucho menor que lo que daría su daño; lo que se ve alrededor es su rosa (rosas.js)
export const radio = dano => +(.36 * Math.cbrt(dano)).toFixed(2); // el volumen que se lleva es proporcional al daño: para el doble de radio hace falta ocho veces más
// dano: 0, solo marca. entra: metros que se mete antes de estallar (en las flechas, lo que atraviesa). fuego: metros de fachada que prende siempre. arde: qué se quema, si no es el propio edificio (fuego.js). prende: probabilidad de que la explosión deje un incendio
export const ARMAS = {
  fusil: { nombre: 'Fusil', dano: 0, rafaga: [6, .5] }, ametralladora: { nombre: 'Ametralladora', dano: 0, rafaga: [16, .55] },
  canon: { nombre: '25 mm, flecha', dano: 1.5, entra: 5, flecha: true, hueco: .15 }, canonHE: { nombre: '25 mm, explosivo', dano: 8, prende: .06, entra: .1 },
  carro: { nombre: 'Carro, flecha', dano: 6, entra: 12, flecha: true, hueco: .25 }, carroHE: { nombre: 'Carro, explosivo', dano: 200, prende: .3, entra: .8 },
  salva: { nombre: 'Salva de cohetes', dano: 300, prende: .18, entra: .6 }, cohete: { nombre: 'Cohete RPG', dano: 45, prende: .25, entra: .3 }, dron: { nombre: 'Dron FPV', dano: 65, prende: .3, entra: .3 }, mortero: { nombre: 'Mortero', dano: 120, prende: .15, entra: .3 },
  artilleria: { nombre: 'Artillería', dano: 600, prende: .35, entra: .8 }, pesada: { nombre: 'Artillería pesada', dano: 1700, prende: .5, entra: 1.5 }, bomba: { nombre: 'Bomba aérea', dano: 9000, prende: .7, entra: 4 },
  termobarica: { nombre: 'Termobárica', dano: 6000, entra: 2, fuego: 14, arde: 'combustible', suelo: [4.5, true] }, aire: { nombre: 'Estallido en el aire', dano: 0, metralla: 6 }, fosforo: { nombre: 'Fósforo', dano: 0, fuego: 7, arde: 'combustible' }, municion: { nombre: 'Munición que estalla', dano: 2500, entra: 1, fuego: 9, arde: 'combustible' },
};
// Radio del hueco que abre, en metros
export const boquete = arma => ARMAS[arma].hueco ?? radio(ARMAS[arma].dano);
// Hasta dónde rompe cristales la onda, en metros
export const cristales = arma => { const A = ARMAS[arma]; return A.flecha ? 0 : A.metralla ? 14 : Math.min(45, radio(A.dano) * 7); };
// Hasta dónde llegan las esquirlas, en metros: pican y manchan fachadas sin romperlas. Las balas y las flechas no sueltan
export const esquirlas = arma => { const A = ARMAS[arma]; return A.flecha ? 0 : A.metralla ? 14 : A.dano ? Math.min(30, 3 + radio(A.dano) * 4.6) : 0; };
const DERRIBA = 1500; // un tiro que cae en la calle solo tira fachada a partir de este daño (artillería pesada, munición que estalla, termobárica y bomba), y si cae pegado
const dentro = (m, [x, y], r) => Math.min(m.a[0], m.b[0]) < x + r && Math.max(m.a[0], m.b[0]) > x - r && Math.min(m.a[1], m.b[1]) < y + r && Math.max(m.a[1], m.b[1]) > y - r;
// Resta una esfera [x, y, z, radio], z absoluta, y pica el muro de alrededor. Devuelve los muros que toca
export function resta(p, danos, e, calle, pica = 1.7) { (danos.esferas ??= []).push(e); const T = new Set(p.muros.filter(m => dentro(m, e, alcance(e[3])))); if (pica) for (const m of marca(p, danos, [e[0], e[1]], e[2] - calle, { t: 'metralla', r: Math.max(.5, e[3] * pica) })) T.add(m); return T; }
// Un incendio con su foco, para el humo: danos.focos, [x, y, z, ancho, volumen, qué arde]
export function prende(p, danos, [x, y, z], ancho, desde, semilla, tipo = 'edificio') { const T = incendia(p, danos, [x, y], ancho, desde, semilla), m = [...T][0]; if (m) (danos.focos ??= []).push([x, y, z, ancho, m.k, tipo]); return T; }
// Un disparo que da en [x, y, z] y viaja hacia «dir» (unitario). calle: altura de la calle. t: de 0 a 1, para variar
export function dispara(p, danos, arma, [x, y, z], dir, calle, t = .5, balas = null) {
  const A = ARMAS[arma], T = new Set(), suma = l => { for (const m of l) T.add(m); }, zc = z - calle;
  if (balas) { const P = { ...p, muros: p.muros.filter(m => dentro(m, [x, y], 26)) }; for (const b of balas) suma(marca(P, danos, [b[0], b[1]], b[2] - calle, { t: 'bala', sola: true })); return T; } // una marca por bala, donde ha dado
  if (A.rafaga) suma(marca(p, danos, [x, y], zc, { t: 'rafaga', ang: (t - .5) * .9, n: A.rafaga[0], paso: A.rafaga[1] }));
  if (A.metralla) suma(marca(p, danos, [x, y], zc, { t: 'metralla', r: A.metralla }));
  if (A.dano) { const r = boquete(arma), va0 = [x, y], lejos = A.entra + r * 3 + 30, P = { ...p, muros: p.muros.filter(m => dentro(m, va0, lejos)) }, va = d => [x + dir[0] * d, y + dir[1] * d, z + dir[2] * d, r]; if (A.flecha) for (let d = 0; d <= A.entra; d += Math.max(.3, r * .9)) suma(resta(P, danos, va(d), calle, 0)), d || suma(marca(P, danos, va0, zc, { t: 'bala', sola: true })); else suma(resta(P, danos, va(A.entra), calle)); } // P: solo los muros de alrededor, que la flecha los repasa a cada paso
  { const q = esquirlas(arma) * .75; suma(onda(p, danos, [x - dir[0] * .8, y - dir[1] * .8, z], Math.max(q, cristales(arma) * .75), q)); } // también las casas de enfrente
  const suerte = ruido(Math.round(x * 8), Math.round(y * 8), Math.round(z * 8)), ancho = A.fuego || (suerte < (A.prende || 0) ? 2.5 + radio(A.dano) * 1.5 : 0);
  if (ancho) suma(prende(p, danos, [x, y, z], ancho, Math.max(0, zc < p.bajo ? 0 : 1 + Math.floor((zc - p.bajo) / p.planta)), Math.floor(t * 97), A.arde));
  return T;
}
// El mismo disparo contra la calle: rompe cristales alrededor, pica las fachadas cercanas y solo si es muy potente y cae pegado se lleva un trozo de muro
export function alSuelo(p, danos, arma, [x, y], calle) { const A = ARMAS[arma], T = new Set(); if (!A.dano || A.flecha) return T; const suma = l => { for (const m of l) T.add(m); }, r = radio(A.dano); suma(onda(p, danos, [x, y, calle + .8], Math.max(esquirlas(arma), cristales(arma)), esquirlas(arma)));
  const P = { ...p, muros: p.muros.filter(m => dentro(m, [x, y], r * 3)) }; if (!P.muros.length) return T; const lejos = Math.min(...P.muros.map(m => { const L = largo(m), tx = (m.b[0] - m.a[0]) / L, ty = (m.b[1] - m.a[1]) / L, u = Math.max(0, Math.min(L, (x - m.a[0]) * tx + (y - m.a[1]) * ty)); return Math.hypot(m.a[0] + tx * u - x, m.a[1] + ty * u - y); }));
  if (A.dano >= DERRIBA && lejos < r * .8) suma(resta(P, danos, [x, y, calle + .4, r], calle)); else if (lejos < r * 2.2) suma(marca(P, danos, [x, y], 1.2, { t: 'metralla', r: Math.max(.6, r * 1.7 * (1 - lejos / r / 3.2)) })); return T; }
// Radio del cráter que abre en la calle: [metros, solo mancha], o nada. suelo en ARMAS lo cambia
export const enSuelo = (arma, parte = .85) => { const A = ARMAS[arma]; return A.suelo || (!A.dano || A.flecha ? null : [+(radio(A.dano) * parte).toFixed(2), false]); };
// Qué cae en cada sitio según lo castigado que está (f, 0 a 1). La misma semilla da lo mismo en cada manzana. «cuanto»: proyectiles por cada 100 celdas en pleno foco
const MEZCLA = [['mortero', 26], ['dron', 18], ['cohete', 12], ['carroHE', 14], ['canonHE', 8], ['artilleria', 15], ['pesada', 5], ['fosforo', 4]], PESOS = MEZCLA.reduce((s, q) => s + q[1], 0);
export function asedia(p, semilla, { cuanto = 1.6, manzana = '', focos = true } = {}, danos = new Map()) {
  danos.esferas ??= []; danos.marcas ??= new Map(); const por = new Map(); for (const m of p.muros) { const q = manzanaDe(p, m); if (q.startsWith(manzana)) por.has(q) ? por.get(q).push(m) : por.set(q, [m]); }
  for (const [q, todos] of por) {
    const muros = todos.filter(m => m.celdas.length && m.tipo !== 'luces'), r = azar(huella(`${semilla}#${q}`)), total = muros.reduce((s, m) => s + m.celdas.length, 0), solo = { ...p, muros: todos }; if (!total) continue;
    const elige = () => { let k = Math.floor(r() * total), i = 0; while (k >= muros[i].celdas.length) k -= muros[i++].celdas.length; const m = muros[i], c = m.celdas[k], L = largo(m); return { m, c, f: focos ? castigo(semilla, (m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2) : 1, dir: [-(m.b[1] - m.a[1]) / L, (m.b[0] - m.a[0]) / L, 0], sitio: centro(p, m, c) }; };
    const cae = (arma, e, t) => dispara(solo, danos, arma, e.sitio, e.dir, e.m.suelo, t);
    for (let n = Math.floor(total * cuanto / 100 + r()); n > 0; n--) { const e = elige(), g = r(), t = r(); let k = r() * PESOS, i = 0; while (k >= MEZCLA[i][1]) k -= MEZCLA[i++][1]; if (g < e.f) cae(MEZCLA[i][0], e, t); }
    for (let n = Math.floor(total / 45 + r()); n > 0; n--) { const e = elige(), g = r(), t = r(); if (g < e.f * .9 + .04) cae(t < .6 ? 'ametralladora' : 'fusil', e, r()); else r(); }
    for (let n = Math.floor(total / 700 + r()); n > 0; n--) { const e = elige(), g = r(), t = r(); if (g < e.f) prende(solo, danos, e.sitio, 4 + t * 8, Math.max(1, e.c.f), Math.floor(t * 97)); }
    for (let n = Math.floor(total / 900 + r()); n > 0; n--) { const e = elige(), g = r(), t = r(); if (g < e.f * e.f) { e.sitio[2] = t < .5 ? e.m.suelo + 1.5 : e.m.h; cae('bomba', { ...e, dir: t < .5 ? e.dir : [e.dir[0] * .8, e.dir[1] * .8, -.6] }, t); } }
  }
  return danos;
}
