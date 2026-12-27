// Vehículos destruidos: clase + daño + semilla → volúmenes en metros, chatarra, rodadas y focos de fuego. No dibuja.
// Ejes de cada vehículo: a = hacia delante, b = hacia su derecha, z = altura. Ángulos como en ../fortificaciones: 0 = norte, en radianes.
import { azar, suaviza } from './fortificaciones-recetas.js';
const PI = Math.PI;
export const CLASES = {   // largo de casco, ancho y alto reales (fuentes en sistema.md); rodada: tipo de ../fortificaciones/detalles.js; fuego: cuánto arde
  carro: { nombre: 'Carro de combate', L: 6.95, W: 3.59, H: 2.23, rodada: 'oruga', fuego: 1, municion: 1 },
  bmp: { nombre: 'Blindado de infantería', L: 6.74, W: 3.15, H: 2.45, rodada: 'oruga', fuego: .95, municion: .8 },
  ruedas: { nombre: 'Transporte de ruedas', L: 7.65, W: 2.9, H: 2.35, rodada: 'camion', fuego: 1, municion: .5 },
  camion: { nombre: 'Camión', L: 7.37, W: 2.5, H: 2.72, rodada: 'camion', fuego: .9, municion: .35 },
  coche: { nombre: 'Coche o furgoneta', L: 4.3, W: 1.75, H: 1.45, rodada: 'coche', fuego: .6, municion: 0 },
  autop: { nombre: 'Autopropulsado', L: 7.77, W: 3.25, H: 3.05, rodada: 'oruga', fuego: 1.1, municion: 1 },
};
export const DANOS = {   // calor: 0 pintura intacta, 1 quemado del todo; chatarra: trozos alrededor
  torreta: { nombre: 'Torreta arrancada', calor: .85, chatarra: 12, vale: ['carro', 'bmp', 'ruedas', 'autop'] },
  quemado: { nombre: 'Quemado hasta el óxido', calor: 1, chatarra: 4, vale: ['carro', 'bmp', 'ruedas', 'camion', 'coche', 'autop'] },
  abierto: { nombre: 'Abierto por dentro', calor: .95, chatarra: 26, vale: ['carro', 'bmp', 'ruedas', 'autop'] },
  oruga: { nombre: 'Inmovilizado y abandonado', calor: .1, chatarra: 3, vale: ['carro', 'bmp', 'ruedas', 'camion', 'coche', 'autop'] },
  volcado: { nombre: 'Volcado', calor: .3, chatarra: 6, vale: ['carro', 'bmp', 'ruedas', 'camion', 'coche', 'autop'] },
  hoyo: { nombre: 'Caído en un cráter', calor: .25, chatarra: 4, vale: ['carro', 'bmp', 'ruedas', 'camion', 'coche', 'autop'] },
  partido: { nombre: 'Partido', calor: .75, chatarra: 20, vale: ['bmp', 'ruedas', 'camion', 'coche'] },
  calcinada: { nombre: 'Cabina calcinada', calor: .95, chatarra: 5, vale: ['camion', 'coche'] },
};
// sin daño: fuera de DANOS para que nadie lo sortee al destruir
const INTACTO = { nombre: 'Intacto', calor: 0, chatarra: 0 };
export const ESTADOS = {   // fuego: cuánto ha tiznado ya; oxido: cuánto se ha oxidado. Los minutos son orientativos
  alcanzado: { nombre: 'Recién alcanzado', nota: 'Salta la munición: chorros, chispas y estallidos.', fuego: .45, oxido: 0, arde: 1, desde: 0 },
  ardiendo: { nombre: 'Ardiendo', nota: 'Llamas por escotillas y motor, humo oscuro.', fuego: .75, oxido: 0, arde: 1, desde: 2 },
  negro: { nombre: 'Humo negro', nota: 'Arden combustible, aceite y neumáticos.', fuego: .9, oxido: .05, arde: 1, desde: 15 },
  rescoldo: { nombre: 'Rescoldo', nota: 'Brasas dentro y un hilo de humo gris.', fuego: 1, oxido: .35, arde: .3, desde: 60 },
  frio: { nombre: 'Frío', nota: 'Óxido y ceniza. Sin humo.', fuego: 1, oxido: 1, arde: 0, desde: 180 },
};
export const estadoA = minutos => Object.keys(ESTADOS).findLast(k => minutos >= ESTADOS[k].desde) || 'alcanzado';
export const vale = (clase, dano) => DANOS[dano].vale.includes(clase);
const PINTURAS = { militar: ['oliva', 'oliva', 'verde', 'arena'], civil: ['blanco', 'gris', 'azul', 'rojo', 'arena'] };

// ---- volúmenes ---- caja: { a, b, la, lb, z, y } (y: lo que sube o baja la tapa por metro hacia delante); disco: { a, b, r }; tubo: { p: [a, b, z], q: [a, b, z], g }
// m: chapa (se pinta y se quema), goma, metal, vidrio, lona, madera, hueco (agujero: baja a z)
const caja = (a, b, la, lb, z, m = 'chapa', o) => ({ t: 'caja', a, b, la, lb, z, m, ...o }), disco = (a, b, r, z, m = 'chapa', o) => ({ t: 'disco', a, b, r, z, m, ...o }), tubo = (p, q, g = .2, m = 'metal', o) => ({ t: 'tubo', p, q, g, m, ...o });
const orugas = (L, B, z, an = .55) => [-1, 1].map(s => caja(0, s * (B / 2 - an / 2), L, an, z, 'goma', { tacos: 1, lado: s }));
const rejilla = (a, b, la, lb, z) => [caja(a, b, la, lb, z + .02, 'chapa', { tono: -.5 }), ...[-1, 0, 1].map(k => caja(a + k * la / 3.2, b, .12, lb * .9, z + .05, 'chapa', { tono: .35 }))];
const escotillas = (l, abiertas) => l.flatMap(([a, b, r, z]) => abiertas ? [disco(a, b, r, z + .02, 'hueco', { hasta: z - .3 }), caja(a - r * 1.7, b, .18, r * 1.7, z + .4)] : [disco(a, b, r, z + .1, 'chapa', { tono: .3 })]);
const MODELOS = {   // cada uno da casco y torre (la torre, en sus propios ejes, con el centro en el aro)
  carro: (r, o) => ({ aro: [.3, 0, 1.1], casco: [...(o.orugas ?? orugas(6.8, 3.4, .95)), caja(-.25, 0, 5.7, 3.3, 1.25), caja(2.95, 0, .95, 3.1, 1.2, 'chapa', { y: -.5, tono: .2 }), caja(3.35, 0, .5, 2.2, .8, 'chapa', { y: -.7 }), ...rejilla(-2.3, 0, 1.5, 2.1, 1.25), ...(r() < .6 ? [caja(-3.55, 0, .5, 1.9, 1.35, 'chapa', { tono: -.2 })] : []), ...escotillas([[2.2, 0, .3, 1.25]], o.abiertas)],
    torre: [disco(0, 0, 1.42, 2.1, 'chapa', { cupula: .45, base: 1.25 }), caja(-1.25, 0, .8, 2, 1.85, 'chapa', { base: 1.3, tono: -.15 }), caja(1.05, 0, .7, .8, 1.95, 'chapa', { base: 1.3 }), tubo([1.2, 0, 1.8], [5.75, 0, 1.85], .24), tubo([3.1, 0, 1.82], [3.7, 0, 1.83], .42), ...escotillas([[-.15, .55, .32, 2.12], [-.1, -.6, .3, 2.1]], o.abiertas)] }),
  bmp: (r, o) => ({ aro: [-.15, 0, .82], casco: [...(o.orugas ?? orugas(6.3, 3.1, .95, .5)), caja(-.75, 0, 5.1, 3, 1.55), caja(2.5, 0, 1.75, 2.9, 1.5, 'chapa', { y: -.42, tono: .25 }), ...rejilla(1.35, .75, 1, 1.1, 1.55), caja(-3.35, 0, .3, 2.5, 1.4, 'chapa', { tono: -.4 }), ...[-1, 1].flatMap(s => o.abiertas ? [caja(-2.2, s * .62, 1.5, .8, 1.5, 'hueco', { hasta: .8 }), caja(-2.2, s * 1.2, 1.5, .15, 2.1)] : [caja(-2.2, s * .62, 1.5, .85, 1.62, 'chapa', { tono: .35 })]), ...escotillas([[1.3, -.8, .3, 1.55]], o.abiertas)],
    torre: [disco(0, 0, 1.02, 2.25, 'chapa', { cupula: .4, base: 1.55 }), tubo([.7, 0, 2.05], [3.3, 0, 2.15], .16), caja(-.2, 0, .5, .3, 2.42, 'metal'), ...escotillas([[-.25, .45, .26, 2.28]], o.abiertas)] }),
  ruedas: (r, o) => ({ aro: [1.35, 0, .55], casco: [...[2.65, 1.2, -.95, -2.4].flatMap((a, i) => [-1, 1].filter(s => !(o.sinRueda === s && i === 1)).map(s => caja(a, s * 1.27, 1.12, .38, 1.12, 'goma', { rueda: 1 }))), caja(0, 0, 7.4, 2.3, 1.35, 'chapa', { tono: -.25 }), caja(-.3, 0, 6.2, 1.95, 1.9), caja(3.2, 0, 1.1, 1.9, 1.75, 'chapa', { y: -.55, tono: .2 }), caja(2.75, 0, .14, 1.5, 1.98, 'vidrio'), ...rejilla(-2.7, 0, 1.3, 1.5, 1.9), ...escotillas([[-.2, .5, .34, 1.9], [-.2, -.5, .34, 1.9]], o.abiertas)],
    torre: [disco(0, 0, .66, 2.32, 'chapa', { cupula: .3, base: 1.9 }), tubo([.4, 0, 2.15], [1.9, 0, 2.25], .14)] }),
  camion: (r, o) => { const lona = !o.vacio && r() < .55, carga = !lona && r() < .6; return { cabina: .55, casco: [...[2.55, -1.35, -2.65].flatMap((a, i) => [-1, 1].filter(s => !(o.sinRueda === s && !i)).map(s => caja(a, s * 1.03, 1.2, .42, 1.2, 'goma', { rueda: 1 }))), caja(-.2, 0, 7, .9, .95, 'chapa', { tono: -.5 }), caja(2.8, 0, 1.6, 2.3, 1.45), caja(2.75, 0, 1.75, 1.35, 1.95, 'chapa', { y: -.12, tono: .2 }), caja(1.35, 0, 1.45, 2.3, 2.6), caja(2.1, 0, .2, 2, 2.25, 'vidrio'), caja(3.7, 0, .2, 2.4, 1, 'metal'),
      caja(-1.6, 0, 4.15, 2.45, 1.45, o.vacio ? 'metal' : 'madera', { tablas: 1 }), ...(lona ? [caja(-1.6, 0, 4.1, 2.4, 2.95, 'lona', { arcos: 1, base: 1.4 })] : [...[-1, 1].map(s => caja(-1.6, s * 1.18, 4.15, .16, 2)), caja(-3.62, 0, .16, 2.4, 2), caja(.45, 0, .16, 2.4, 2.1), ...(carga ? [0, 1, 2].map(k => caja(-.5 - k * 1, (k % 2 - .5) * .7, .8, .75, 1.9, 'madera', { tono: .3 })) : []), ...(o.vacio ? [-3.2, -2.1, -1, .1].map(a => tubo([a, -1.15, 2.7], [a, 1.15, 2.7], .1, 'metal')) : [])])] }; },
  coche: (r, o) => r() < .4 ? { L: 5, W: 2, cabina: .9, casco: [...[1.6, -1.6].flatMap((a, i) => [-1, 1].filter(s => !(o.sinRueda === s && !i)).map(s => caja(a, s * .92, .7, .26, .68, 'goma', { rueda: 1 }))), caja(0, 0, 4.9, 1.85, 1), caja(-.7, 0, 3.5, 1.8, 2.05), caja(1.25, 0, .5, 1.6, 1.9, 'vidrio', { y: -1.1 }), caja(1.95, 0, .95, 1.75, 1.15, 'chapa', { y: -.2, tono: .2 }), ...(o.vacio ? [caja(-.8, 0, 2.9, 1.4, 2, 'hueco', { hasta: .5 }), ...[-1.6, -.5].map(a => tubo([a, -.8, 2], [a, .8, 2], .1, 'chapa'))] : [])] }
    : { cabina: .7, casco: [...[1.35, -1.3].flatMap((a, i) => [-1, 1].filter(s => !(o.sinRueda === s && !i)).map(s => caja(a, s * .8, .62, .24, .62, 'goma', { rueda: 1 }))), caja(0, 0, 4.2, 1.62, .85), caja(1.45, 0, 1.25, 1.5, .95, 'chapa', { y: -.12, tono: .25 }), caja(-1.75, 0, .7, 1.5, .98, 'chapa', { tono: .1 }), caja(-.3, 0, 2.3, 1.5, 1.2, 'vidrio'), ...(o.vacio ? [caja(-.35, 0, 1.6, 1.2, 1.2, 'hueco', { hasta: .4 }), caja(.1, .3, .5, .45, .75, 'metal'), caja(.1, -.3, .5, .45, .75, 'metal'), ...[-1, 1].map(s => tubo([-1.1, s * .66, 1.35], [.6, s * .66, 1.35], .12, 'chapa')), tubo([-.35, -.65, 1.4], [-.35, .65, 1.4], .12, 'chapa')] : [caja(-.35, 0, 1.45, 1.35, 1.42, 'chapa', { tono: .3 })]), ...(o.abiertas ? [-1, 1].slice(0, 1 + (r() * 2 | 0)).map(s => caja(.45, s * 1.15, .16, .75, 1.05)) : [])] },
  autop: (r, o) => ({ aro: [-1.1, 0, 1.25], casco: [...(o.orugas ?? orugas(7.4, 3.2, 1.05)), caja(-.15, 0, 7, 3.1, 1.7), caja(3.55, 0, .7, 2.9, 1.5, 'chapa', { y: -.8, tono: .2 }), ...rejilla(2.4, .7, 1.2, 1.2, 1.7), ...escotillas([[2.3, -.8, .32, 1.7]], o.abiertas)],
    torre: [caja(-.35, 0, 3.4, 2.75, 2.85, 'chapa', { base: 1.7 }), caja(1.5, 0, .7, 2.2, 2.7, 'chapa', { base: 1.7, y: -.6, tono: .2 }), disco(-.3, .7, .42, 3.02, 'chapa', { base: 2.8, tono: .2 }), caja(-1.9, 0, .4, 1.8, 2.5, 'chapa', { base: 1.8, tono: -.3 }), tubo([1.6, 0, 2.35], [5.6, 0, 2.55], .28), tubo([5.3, 0, 2.54], [5.8, 0, 2.56], .5), ...escotillas([[-.5, -.7, .32, 2.85]], o.abiertas)] }),
};
// de costado: se ve el perfil. b va de la panza (0) al techo; de panza arriba, las orugas o las ruedas quedan encima
function deCostado(clase, D) { const { L, W, H } = D, or = CLASES[clase].rodada === 'oruga', z = W * .94, hc = H * (or ? .6 : clase === 'camion' ? .5 : .62), b0 = -H / 2, R = or ? .36 : clase === 'coche' ? .32 : .56, n = or ? 6 : clase === 'ruedas' ? 4 : clase === 'camion' ? 3 : 2, ej = n === 3 ? [.35, -.18, -.36] : n === 2 ? [.31, -.31] : [...Array(n)].map((_, i) => .4 - i * .8 / (n - 1));
  const s = [caja(0, b0 + hc * .62, L * .97, hc * .8, z), ...(or ? [caja(0, b0 + .09, L * .86, .2, z + .1, 'goma', { tacos: 1 }), caja(0, b0 + .95, L * .94, .2, z + .1, 'goma', { tacos: 1 })] : []), ...ej.map(f => disco(f * L, b0 + R, R, z + .12, 'goma', { rueda: 1 })), ...ej.map(f => disco(f * L, b0 + R, R * .5, z + .16, 'metal'))];
  if (clase === 'camion') s.push(caja(-L * .22, b0 + H * .62, L * .55, H * .35, z), caja(L * .18, b0 + H * .68, L * .2, H * .6, z), caja(L * .2, b0 + H * .8, L * .12, H * .22, z + .04, 'vidrio'), caja(L * .38, b0 + H * .55, L * .22, H * .3, z * .9));
  else if (clase === 'coche') s.push(caja(-L * .06, b0 + H * .78, L * .5, H * .4, z * .93), caja(-L * .18, b0 + H * .76, L * .18, H * .24, z * .96, 'vidrio'), caja(L * .06, b0 + H * .76, L * .18, H * .24, z * .96, 'vidrio'));
  else { const a = { carro: .3, bmp: -.15, ruedas: 1.35, autop: -1.1 }[clase], l = { carro: 2.7, bmp: 1.9, ruedas: 1.2, autop: 3.5 }[clase]; s.push(caja(a, b0 + (hc + H) / 2, l, H - hc + .1, z * .78, 'chapa', { base: .4, tono: .1 }), tubo([a + l / 2, b0 + H * .84, z * .5], [a + l / 2 + { carro: 4, bmp: 2.2, ruedas: 1, autop: 3.6 }[clase], b0 + H * .87, z * .42], .24)); }
  return s; }
function panzaArriba(clase, D) { const { L, W, H } = D, or = CLASES[clase].rodada === 'oruga', z = H * .72, n = clase === 'ruedas' ? [.35, .15, -.13, -.32] : clase === 'camion' ? [.35, -.18, -.36] : [.31, -.31];
  return [caja(0, 0, L * .95, W * .72, z, 'chapa', { tono: -.3 }), ...(or ? [...orugas(L * .95, W * .97, z + .28), ...[-1, 1].flatMap(s => [.36, .2, .05, -.1, -.25].map(f => disco(f * L, s * W * .27, .3, z + .12, 'metal')))] : [...n.flatMap(f => [tubo([f * L, -W * .42, z + .12], [f * L, W * .42, z + .12], .16), ...[-1, 1].map(s => caja(f * L, s * W * .42, clase === 'coche' ? .62 : 1.12, .32, z + .35, 'goma', { rueda: 1 }))]), tubo([L * .3, .1, z + .1], [-L * .42, .25, z + .1], .14, 'metal')])]; }

const aMundo = (f, a, b) => { const ux = Math.sin(f.ang), uy = -Math.cos(f.ang); return [f.x + ux * a - uy * b, f.y + uy * a + ux * b]; };
// op: { x, y, ang (grados, hacia dónde mira), estado, pintura, molde }. dano 'intacto': tal como salió de fábrica.
// molde: fija pintura, carrocería y rodada aunque cambien el daño y la semilla (el mismo vehículo, antes y después)
export function vehiculo(clase, dano, semilla, op = {}) {
  if (!CLASES[clase] || !DANOS[dano] && dano !== 'intacto') throw new Error('No existe ' + clase + ' / ' + dano);
  const intacto = dano === 'intacto', C = CLASES[clase], D = intacto ? INTACTO : DANOS[dano], r = azar(semilla * 7919 + 13 + clase.length * 101 + dano.length * 31), estado = op.estado || 'frio', E = ESTADOS[estado], g = (op.ang || 0) * PI / 180, s = r() < .5 ? -1 : 1;
  const V = { clase, dano, semilla, estado, x: op.x || 0, y: op.y || 0, ang: g, marcos: [], focos: [], plan: { rodadas: [], objetos: [], crateres: [], manchas: [] }, fuego: C.fuego, municion: C.municion * (clase === 'camion' ? (semilla % 3 ? .3 : 2.4) : 1), quemadura: 0 };
  const lista = PINTURAS[clase === 'coche' ? 'civil' : 'militar']; const m = op.molde == null ? r : azar(op.molde * 6151 + clase.length * 97 + 3); V.pintura = op.pintura || lista[Math.floor(m() * lista.length)]; const curva = op.molde == null ? null : m();
  const marco = (a, b, giro, solidos, m = {}) => { const [x, y] = aMundo(V, a, b), f = { x, y, ang: V.ang + giro, z: 0, ia: 0, ib: 0, solidos, ...m }; V.marcos.push(f); return f; };   // ia, ib: inclinación hacia delante y hacia la derecha
  const foco = (f, a, b, z, R, t = 'fuego') => { const [x, y] = aMundo(f, a, b); V.focos.push({ x, y, h: Math.max(.2, f.z + z + f.ia * a + f.ib * b), R, t, ph: r() * 100 }); };
  const vacio = D.calor > .7 && (dano !== 'calcinada' || clase === 'coche') && E.fuego > .7, o = { vacio, abiertas: dano === 'oruga' || (dano === 'torreta') || r() < .3 && !intacto }, deOruga = C.rodada === 'oruga', giroT = intacto ? 0 : dano === 'quemado' || dano === 'oruga' ? (r() - .5) * 1.6 : (r() - .5) * .5;
  if (dano === 'oruga') { if (deOruga) o.orugas = orugas({ carro: 6.8, bmp: 6.3, autop: 7.4 }[clase], { carro: 3.4, bmp: 3.1, autop: 3.2 }[clase], .95).filter(q => q.lado !== s); else o.sinRueda = s; }
  const T = (op.modelo || MODELOS[clase])(m, o), dim = { L: T.L || C.L, W: T.W || C.W, H: C.H }; V.L = dim.L; V.W = dim.W; V.fino = !!T.fino; V.bajos = dano === 'volcado' ? 0 : T.bajos || 0; const calor = (a0, a1) => ({ a0, a1 });
  const torreEn = (f, m = {}) => { if (T.torre) { const [a, b] = T.aro, [x, y] = aMundo(f, a + (m.da || 0), b + (m.db || 0)); V.marcos.push({ x, y, ang: f.ang + (m.giro ?? giroT), z: f.z + f.ia * a + f.ib * b + (m.dz || 0), ia: m.ia ?? f.ia, ib: m.ib ?? f.ib, solidos: T.torre, torre: true }); } };
  const motor = { carro: -2.3, bmp: 1.4, ruedas: -2.7, camion: 2.8, coche: 1.4, autop: 2.4 }[clase], alto = { carro: 1.3, bmp: 1.6, ruedas: 1.9, camion: 1.8, coche: 1, autop: 1.7 }[clase];
  let base;
  if (dano === 'torreta') { const [a, b, R] = T.aro; base = marco(0, 0, 0, [...T.casco, disco(a, b, R + .16, alto + .06, 'chapa', { ceniza: 1 }), disco(a, b, R, 9, 'hueco', { hasta: .35 })]); foco(base, a, b, alto * .7, R, 'chorro'); foco(base, motor, 0, alto, .8);
    // dónde cae: casi siempre a pocos metros; una de cada tres, boca abajo
    const d = dim.L * .55 + 1 + r() * 4.5, an = s * (.6 + r() * 1.7), reves = r() < .35, zT = -alto + .05; V.caeTorreta = d;
    if (reves) marco(Math.cos(an) * d, Math.sin(an) * d, r() * 6.28, [disco(0, 0, R * 1.25, .75, 'chapa', { tono: -.2, cupula: -.1 }), disco(0, 0, R * .95, .8, 'metal'), disco(0, 0, R * .75, 9, 'hueco', { hasta: .3 }), tubo([R, 0, .35], [R + { carro: 4.3, bmp: 2.4, ruedas: 1.2, autop: 4 }[clase], 0, .12], .24)], { torre: true });
    else marco(Math.cos(an) * d, Math.sin(an) * d, r() * 6.28, T.torre, { z: zT, ia: (r() - .5) * .12, ib: (r() - .5) * .3, torre: true }); }
  else if (dano === 'abierto') { const an = { carro: 2.7, bmp: 2.5, ruedas: 1.8, autop: 2.6 }[clase], lh = { carro: 3.3, bmp: 3.6, ruedas: 4, autop: 4 }[clase], ah = { carro: .2, bmp: -.9, ruedas: -.4, autop: -.9 }[clase], cha = [];
    for (const l of [-1, 1]) for (let k = 0; k < 3; k++) if (r() < .85) { const w = .5 + r() * .7; cha.push(caja(ah + (k - 1) * lh / 3, l * (an / 2 + w / 2 - .05), lh / 3 * (.6 + r() * .35), w, alto * (.5 + r() * .6), 'chapa', { yb: -l * (.4 + r() * .9), tono: (r() - .5) * .8 })); }   // chapas dobladas hacia fuera, como pétalos
    base = marco(0, 0, 0, [...T.casco, caja(ah, 0, lh, an, 9, 'hueco', { hasta: .3, roto: 1 }), ...cha, tubo([ah - lh / 2, -an * .3, .8], [ah + lh / 3, an * .35, .6], .2), caja(ah + .5, .3, .8, .5, .7, 'metal'), caja(ah - .8, -.4, .5, .7, .6, 'chapa')]); foco(base, ah, 0, .6, 1.3, 'chorro'); foco(base, motor, 0, alto, .9);
    if (T.torre) { const d = 1.9 + r() * 2; torreEn(base, { giro: r() * 6.28, da: -Math.abs(d) * (r() < .5 ? 1 : -.8), db: s * (1.6 + r() * 1.6), dz: -alto * .75, ia: .1, ib: s * .28 }); } }
  else if (dano === 'volcado') { const panza = r() < (clase === 'coche' ? .6 : .35); base = marco(0, 0, (r() - .5) * .3, (panza ? panzaArriba : deCostado)(clase, dim), { volcado: panza ? 'panza' : 'costado', espejo: s, ib: panza ? s * .06 : 0 }); foco(base, motor * .8, 0, panza ? dim.H * .7 : dim.W * .8, .8); V.plan.manchas.push({ t: 'pisoteo', x: V.x, y: V.y, radio: dim.L * .62 }); }
  else if (dano === 'hoyo') { const R = clase === 'coche' ? 2.4 : 3.6 + r() * .8, inc = -.2 - r() * .1, a = dim.L * .42; base = marco(0, 0, 0, T.casco, { ia: inc, ib: s * (.05 + r() * .12), z: -.35 }); torreEn(base); const [x, y] = aMundo(V, a, s * .5); V.plan.crateres.push({ x, y, radio: R }); foco(base, motor, 0, alto, .8); }
  else if (dano === 'partido') { const c = { bmp: .4, ruedas: -.1, camion: .55, coche: -.1 }[clase], h = .5 + r() * .7, gi = s * (.18 + r() * .4); const corta = (l, f) => l.map(q => ({ ...q, corte: f, en: c }));
    base = marco(h / 2, 0, 0, [...corta(T.casco, 1), caja(c + .1, 0, .3, dim.W * .8, 9, 'hueco', { hasta: .3, roto: 1 })]); const at = marco(-h / 2 - .3, s * h * .5, gi, [...corta(T.casco, -1), caja(c - .1, 0, .3, dim.W * .8, 9, 'hueco', { hasta: .3, roto: 1 })]);
    if (T.torre) torreEn(T.aro[0] > c ? base : at, { giro: giroT * 2, ib: s * .15 }); foco(base, c + .6, 0, .8, 1); foco(at, c - .8, 0, .8, .9); if (clase === 'camion') foco(base, 2.6, 0, 1.6, .7); }
  else { base = marco(0, 0, 0, T.casco, dano === 'oruga' ? { ib: deOruga ? s * .05 : s * .09, ia: deOruga ? 0 : -.02 } : {}); torreEn(base); if (dano === 'calcinada') { base.calor = calor(T.cabina - .1, 9); foco(base, T.cabina + .7, 0, 1.6, 1); foco(base, motor, 0, alto, .8); } else { foco(base, motor, 0, alto, dano === 'oruga' ? .6 : 1); if (dano === 'quemado') { foco(base, T.aro ? T.aro[0] : -1.4, 0, alto + .4, 1); if (!deOruga) foco(base, -2 * dim.L / 7.4, s * dim.W * .4, .8, .7); } } }
  // la oruga suelta queda tendida por donde venía; la rueda, tirada cerca
  const P = V.plan, suelta = (t, a, b, m = {}) => { const [x, y] = aMundo(V, a, b); return { t, x, y, ang: r() * 6.28, tono: r(), ...m }; };
  if (dano === 'oruga') { if (deOruga) { const L = dim.L * (.75 + r() * .3), b = s * (dim.W / 2 - .2), a0 = dim.L * .3, q = [], cu = s * (.4 + r() * 1.6); for (let k = 0; k <= 8; k++) { const u = k / 8; q.push([a0 - u * L - dim.L * .15, b + cu * u * u]); } marco(0, 0, 0, q.slice(1).map((p, i) => tubo([...q[i], .14], [...p, .14], .55, 'goma', { tacos: 1 }))); } else marco(-.5 + r() * 2.5, s * (dim.W / 2 + .8 + r() * 1.4), r() * 6, [disco(0, 0, clase === 'coche' ? .32 : .56, .3, 'goma', { rueda: 1 }), disco(0, 0, .22, .34, 'metal')]); }
  // chatarra: cerca casi toda. Chapas, ruedas y hierros; lo menudo, como la metralla de las trincheras
  const lejos = dano === 'abierto' || dano === 'partido' ? 9 : dano === 'torreta' ? 7 : 3.5, n = Math.round(D.chatarra * (.75 + r() * .5) * (clase === 'coche' ? .6 : 1));
  for (let i = 0; i < n; i++) { const an = r() * 6.283, d = 1 + r() * r() * lejos, a = Math.cos(an) * (dim.L / 2 + d), b = Math.sin(an) * (dim.W / 2 + d), q = r(); if (q < .62) P.objetos.push(suelta('metralla', a, b));
    else marco(a, b, r() * 6.28, [q < .9 ? caja(0, 0, .35 + r() * .9, .3 + r() * .5, .1 + r() * .3, 'chapa', { yb: (r() - .5) * .6 }) : q < .95 ? disco(0, 0, .34, .2, 'goma', { rueda: 1 }) : tubo([-.7, 0, .12], [.7, 0, .3], .14)], { suelto: true }); }
  if (dano === 'oruga') for (let i = 0; i < 4; i++) P.objetos.push(suelta(i ? 'basura' : 'cajon', -1 + (r() - .5) * 4, -s * (dim.W / 2 + .8 + r() * 2), { abierto: true }));   // lo que dejó la dotación al salir
  // la rodada llega por detrás y acaba en el vehículo
  const cola = [], cv = ((curva ?? r()) - .5) * 26; for (let k = 0; k <= 5; k++) { const u = k / 5; cola.push(aMundo(V, -dim.L * .25 - u * 34, cv * u * u)); } P.rodadas.push({ tipo: C.rodada, pts: suaviza(cola.reverse(), 2), pasadas: 1, sal: semilla % 997 });
  if (intacto) V.focos = [];
  const quema = Math.max(D.calor, E.arde ? .5 : 0); V.calor = Math.max(D.calor, E.arde && estado !== 'rescoldo' ? .55 : 0); V.quemadura = quema > .4 ? dim.L * (.55 + quema * .45) : 0; if (V.quemadura && E.oxido > .3) P.manchas.push({ t: 'ceniza', x: V.x + (r() - .5), y: V.y + (r() - .5), radio: dim.L * .3 });
  return V; }
export function suma(P, V) { for (const k of ['rodadas', 'objetos', 'crateres', 'manchas']) P[k].push(...V.plan[k]); return P; }   // lo que toca el suelo va al plano de ../fortificaciones
