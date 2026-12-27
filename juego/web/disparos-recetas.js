// Disparos: qué arma, qué superficie y una semilla → datos en metros y segundos. No dibuja y no decide reglas de partida.
// De dónde sale cada número (fuente o estimado), en prototipos/belico/disparos/sistema.md.
import { azar } from './explosiones-recetas.js';
export { azar };

// v0: m/s. roce: 1/m, v = v0·e^(−roce·s). disp: miliradianes (arma y pulso). golpe: tamaño del impacto, fusil = 1.
// modos: [mín, máx] disparos y segundos entre ellos. traz: 'cinta' = una de cada 4 o 5; número = probabilidad.
// muerde: contra la forma de un vehículo, por cuánto se multiplica el ángulo de rebote (una flecha larga apenas rebota).
// perfora: metros que atraviesa de cada material antes de quedarse. estalla: tipo de ../explosiones que lanza al dar.
const LIGERO = { tiro: { n: [1, 4], cada: [.7, 2.2] }, corta: { n: [3, 5], cada: [.08, .092] } };
export const ARMAS = {
  fusil:         { nombre: 'Fusil', nota: 'Tiro a tiro o ráfaga corta. Casi nunca trazadora.', v0: 900, roce: .00115, disp: 2.5, golpe: 1, traz: .12, modos: LIGERO, perfora: { muro: .03 }, boca: { R: .35, dura: .03, humo: 0 } },
  ametralladora: { nombre: 'Ametralladora', nota: '650-950 por minuto. Una trazadora cada 4 o 5.', v0: 838, roce: .00102, disp: 3.5, golpe: 1.15, traz: 'cinta', modos: { corta: { n: [3, 5], cada: [.065, .092] }, larga: { n: [8, 15], cada: [.065, .092] } }, perfora: { muro: .06 }, boca: { R: .55, dura: .03, humo: .2 } },
  canon:         { nombre: 'Cañón 25 mm, flecha', nota: '200 por minuto y todas trazan. Chispa en el blindaje, atraviesa la tapia.', v0: 1345, muerde: .6, roce: .00022, disp: .8, golpe: 2, traz: 1, modos: { corta: { n: [3, 5], cada: [.29, .31] } }, perfora: { muro: .6, sacos: .9, tierra: .9, casa: 1 }, boca: { R: 1.3, dura: .05, humo: .7 } },
  canonHE:       { nombre: 'Cañón 25 mm, explosivo', nota: 'Revienta al tocar: fogonazo pequeño y esquirlas.', v0: 1100, roce: .0006, disp: .9, golpe: 2.4, traz: 1, revienta: 1, modos: { corta: { n: [3, 5], cada: [.29, .31] } }, perfora: {}, boca: { R: 1.3, dura: .05, humo: .7 } },
  carro:         { nombre: 'Carro, flecha', nota: 'La más rápida. Agujero pequeño, muchas chispas, y sigue.', v0: 1700, muerde: .3, roce: .00007, disp: .3, golpe: 4.2, traz: 1, modos: { tiro: { n: [1, 1], cada: [6, 8] } }, perfora: { muro: 2, sacos: 3, tierra: 2, casa: 1 }, boca: { R: 4.5, dura: .14, humo: 3 } },
  carroHE:       { nombre: 'Carro, explosivo', nota: 'La explosión la pone el sistema de explosiones.', v0: 850, roce: .00012, disp: .4, golpe: 4, traz: 1, estalla: 'mortero', modos: { tiro: { n: [1, 1], cada: [6, 8] } }, perfora: {}, boca: { R: 4.5, dura: .14, humo: 3 } },
  cohete:        { nombre: 'Cohete RPG', nota: 'Sale a 117 m/s, prende a los 11 m y llega a 294. Se ve venir.', v0: 117, vmax: 294, prende: 11, roce: 0, disp: 5, golpe: 3, traz: 0, cohete: 1, estalla: 'dron', modos: { tiro: { n: [1, 1], cada: [8, 9] } }, perfora: {}, boca: { R: .9, dura: .08, humo: 1.6, atras: 9 } },
};

// polvo, trozos y chispas: cuánto suelta respecto a la tierra. critico: grados por debajo de los que puede rebotar. guarda: parte de la velocidad que conserva al rebotar
export const SUPERFICIES = {
  tierra:   { nombre: 'Tierra', nota: 'Chorro de polvo hacia delante y hoyo.', polvo: 1, tono: 'tierra', trozos: 5, chispas: 0, marca: 'hoyo', critico: 12, guarda: [.35, .6] },
  calle:    { nombre: 'Calle', nota: 'Picadura clara, polvo gris y alguna chispa.', polvo: .55, tono: 'gris', trozos: 4, chispas: .35, marca: 'picado', critico: 8, guarda: [.5, .75] },
  agua:     { nombre: 'Agua', nota: 'Columna blanca y anillos. No queda marca.', polvo: 0, tono: 'agua', trozos: 0, chispas: 0, surtidor: 1, marca: null, critico: 7, guarda: [.5, .75] },
  muro:     { nombre: 'Muro', nota: 'El polvo sale hacia quien dispara; desconchado.', polvo: 1.15, tono: 'claro', trozos: 7, chispas: .15, marca: 'desconchado', critico: 9, guarda: [.4, .65] },
  tejado:   { nombre: 'Tejado', nota: 'Saltan tejas; queda un hueco oscuro.', polvo: .6, tono: 'teja', trozos: 9, chispas: 0, marca: 'teja', critico: 9, guarda: [.4, .6] },
  hojas:    { nombre: 'Vegetación', nota: 'No para la bala: caen hojas.', polvo: 0, tono: 'hoja', trozos: 11, chispas: 0, marca: null, critico: 0, guarda: [1, 1] },
  sacos:    { nombre: 'Sacos', nota: 'Polvo corto y un hilo de arena que sigue cayendo.', polvo: .6, tono: 'tierra', trozos: 2, chispas: 0, hilo: 1, marca: 'roto', critico: 5, guarda: [.3, .5] },
  blindaje: { nombre: 'Blindaje', nota: 'Chispas en abanico, destello y rasguño.', polvo: .12, tono: 'gris', trozos: 0, chispas: 1, marca: 'rasguno', critico: 25, guarda: [.4, .7] },
};

// lo que solo hay en los vehículos: no son terreno, así que no entran en el mapa de materiales
export const DE_VEHICULO = {
  metal:  { nombre: 'Metal', polvo: .15, tono: 'gris', trozos: 2, chispas: .8, marca: 'rasguno', critico: 18, guarda: [.4, .65] },
  goma:   { nombre: 'Rueda u oruga', polvo: .45, tono: 'goma', trozos: 5, chispas: .3, marca: 'roto', critico: 0, guarda: [.3, .5] },
  vidrio: { nombre: 'Óptica', polvo: .15, tono: 'claro', trozos: 9, chispas: .4, marca: 'estrella', critico: 0, guarda: [.3, .5] },
};
export const superficie = k => SUPERFICIES[k] || DE_VEHICULO[k];

// Qué se ve cuando algo toca. g: { d: dirección de llegada, n: normal de la cara, rebota, perfora, v: velocidad al llegar }
export function impacto(arma, sup, g, semilla) {
  const A = ARMAS[arma], S = superficie(sup), r = azar(semilla), M = (a, b) => a + r() * (b - a), { d, n } = g;
  const k = A.golpe * (.8 + r() * .4) * Math.sqrt(Math.min(1, (g.v || A.v0) / A.v0)), rasante = 1 - Math.min(1, Math.abs(d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) * 2);
  // hacia dónde sale todo: hacia fuera de la cara y, si llega rasante, arrastrado hacia delante
  const sale = i => n[i] * (1 - .45 * rasante) + d[i] * .75 * rasante, abre = q => [0, 1, 2].map(i => sale(i) + (r() - .5) * 2 * q), R = { arma, sup, k, polvo: [], trozos: [], chispas: [], destello: null, surtidor: null, hilo: null, marca: null };
  const np = S.polvo ? Math.round(2 + 1.6 * k * S.polvo) : 0;
  for (let i = 0; i < np; i++) { const u = abre(.3), v = M(.9, 2.8) * k ** .7; R.polvo.push({ t0: i * .012, v: u.map(c => c * v), r0: .12 * k ** .6, r1: M(.34, .62) * k ** .95 * (.6 + .4 * S.polvo), vida: M(.45, .95) * k ** .55, tono: S.tono }); }
  for (let i = 0, m = Math.round(S.trozos * k ** .7); i < m; i++) { const hoja = sup === 'hojas', u = hoja ? [r() - .5, r() - .5, r() * .5] : abre(.55), v = hoja ? M(.5, 1.5) : M(2, 5.5) * k ** .35; R.trozos.push({ v: [u[0] * v, u[1] * v, Math.abs(u[2]) * v + (hoja ? 0 : M(1, 3))], tono: S.tono, cae: hoja ? 1.6 : 9.8, claro: r() }); }
  const nc = Math.round(S.chispas * (A.estalla ? 0 : 5 + 7 * k) * (A.perfora.casa && sup === 'blindaje' ? 3 : 1)) * (S.chispas < 1 && r() > S.chispas * 2 ? 0 : 1) + (A.revienta && sup !== 'agua' ? 10 : 0);
  for (let i = 0; i < nc; i++) { const u = abre(.8), v = M(8, 30) * k ** .3; R.chispas.push({ v: [u[0] * v, u[1] * v, u[2] * v + (sup === 'blindaje' ? M(2, 12) * k ** .4 : 0)], T: M(.12, .5) * k ** .4, rama: r() < .3 }); }
  if (A.revienta) R.destello = { R: 1.5 * M(.8, 1.2), dura: .09 }; else if (sup === 'blindaje') R.destello = { R: .25 * k ** 1.5, dura: .04 + .03 * k }; else if (nc) R.destello = { R: .12 * k, dura: .04 };
  if (S.surtidor) R.surtidor = { alto: M(.9, 1.5) * k ** .8, ancho: .16 * k ** .6, dura: M(.6, .8) * k ** .4, anillo: 1.1 * k ** .6, gotas: Array.from({ length: Math.round(5 + 4 * k) }, () => [(r() - .5) * 1.6, (r() - .5) * 1.6, M(2, 4.5)].map(c => c * k ** .4)) };
  if (S.hilo && !g.rebota) R.hilo = { dura: M(1.5, 3) * k ** .3 };
  if (S.marca) R.marca = { tipo: S.marca, r: { hoyo: .1, picado: .1, desconchado: .14, teja: .16, roto: .09, rasguno: .09, estrella: .1 }[S.marca] * k * (g.rebota ? .8 : 1), largo: g.rebota ? 2.2 : 1, a: Math.atan2(d[1], d[0]), semilla: Math.floor(r() * 1e6) };
  return R;
}

export function fogonazo(arma, semilla) { const B = ARMAS[arma].boca, r = azar(semilla), M = (a, b) => a + r() * (b - a);
  return { R: B.R * M(.7, 1.25), dura: B.dura, atras: B.atras || 0, humo: Array.from({ length: Math.round(B.humo * 4) }, (_, i) => ({ s: B.atras && i % 4 ? -M(.5, B.atras) : M(.4, 1.4 + B.R * .8), lado: (r() - .5) * (.4 + B.humo * .7), r0: .2, r1: M(.35, .6) * (.7 + B.humo * .4), vida: M(.8, 1.7) * (.6 + B.humo * .4) })) }; }
