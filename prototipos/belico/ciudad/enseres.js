// Kit de enseres: mobiliario, coches, basura, piezas militares y azoteas. Las formas y la pintura, en piezas.js; aquí se colocan.
import * as T from '../../../juego/web/three.module.min.js'; import { RECETAS, laminas, malla } from './piezas.js'; import { borrable, geometria, material, registra, variantes } from './laminas.js'; import { cota } from './volumen.js';
export { PX } from './piezas.js'; const G2 = Math.PI / 180;
export const ENSERES = RECETAS;
const hechos = new Map(); export const enser = k => { if (!hechos.has(k)) hechos.set(k, malla(k)); return hechos.get(k); };
for (const k in ENSERES) registra(k, ...laminas(k).map(l => [l.partes, l.apellido]));

const mezcla = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
// Un puesto corta la calle: [x, y, dirección a lo largo de la calle, ancho]. Dientes en dos filas con un paso estrecho, alambre y erizos delante, y detrás el nido con su munición
export function puesto([x, y, g, ancho]) { const O = [], c = Math.cos(g * G2), s = Math.sin(g * G2), pon = (k, d, l, giro = 0) => O.push([k, x + d * c - l * s, y + d * s + l * c, g + 90 + giro]), r = i => mezcla(x, y, i), lado = r(1) < .5 ? 1 : -1, m = ancho / 2;
  for (const f of [0, 1]) for (let l = -m + .8 + f * .95, i = 0; l < m - .5; l += 1.9, i++) if (Math.abs(l - lado * m * .45) > 1.7) pon('diente', f * 1.7, l, (r(i + f * 20) - .5) * 24);
  for (let l = -m + 1.9, i = 0; l < m - 1.5; l += 3.5, i++) if (Math.abs(l - lado * m * .45) > 2.4) pon('alambre', 4.2 + r(i + 40) * .5, l, (r(i + 44) - .5) * 10);
  pon('erizo', 6.6, -lado * m * .5, r(50) * 90); pon('erizo', 7.4, -lado * m * .05, r(51) * 90); pon('erizo', 6.2, lado * m * .8, r(52) * 90);
  pon('nido', -4.2, -lado * m * .42, 180); pon('sacos', -3.4, lado * m * .74, 0); pon('municion', -7.6, -lado * m * .62, r(53) * 40); pon('bidones', -7.9, -lado * m * .2, r(54) * 90); pon(r(55) < .5 ? 'barrera' : 'ruedas', -7, lado * m * .7, (r(56) - .5) * 30); return O; }

// Todas las tandas: una por clase de objeto y lámina. Cada sitio: [x, y, giro, quemado, z, volumen, lámina]. Con z va en una azotea, a esa altura y a plomo
export function enseres(o, suelo) { const M = material(), L = Object.fromEntries(Object.keys(ENSERES).map(k => [k, []])); for (const k in L) for (const q of o[k] || []) L[(q[3] || k === 'contenedor' && mezcla(q[0], q[1], 17) < .07) && L[k + '-roto'] ? k + '-roto' : k].push(q); for (const p of o.puesto || []) for (const [k, x, y, g] of puesto(p)) L[k].push([x, y, g]);
  const P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), X = new T.Matrix4(), B = new T.Matrix4(), ax = new T.Vector3(), ay = new T.Vector3(), az = new T.Vector3(), c = new T.Color(), R = [];
  for (const k in L) for (let n = 0, V = variantes(k).length; n < V; n++) { const l = L[k].filter(([x, y, , , , , v]) => (k.endsWith('-roto') ? 0 : v ?? Math.floor(mezcla(x, y, 11) * V)) === n); if (!l.length) continue; const E = ENSERES[k], G = enser(k), m = new T.InstancedMesh(geometria(G, k, n), M.m, l.length); m.customDepthMaterial = M.sombra;
    l.forEach(([x, y, a = 0, q, z, , , largo = 1, hondo = 1], i) => { const u = .6, C = Math.cos(a * G2), Z = Math.sin(a * G2);
      if (z !== undefined) { ax.set(C, 0, -Z); az.set(Z, 0, C); } else { // apoyado en la cuesta
        ax.set(C * 2 * u, suelo(x + C * u, y + Z * u) - suelo(x - C * u, y - Z * u), -Z * 2 * u).normalize(); az.set(Z * 2 * u, suelo(x + Z * u, y - C * u) - suelo(x - Z * u, y + C * u), C * 2 * u).normalize(); }
      ay.crossVectors(az, ax).normalize(); az.crossVectors(ax, ay); Q.setFromRotationMatrix(B.makeBasis(ax, ay, az));
      X.compose(P.set(x, (z ?? suelo(x, y) + .02) + (l[i].sube || 0), -y), Q, S.set(largo, k.startsWith('antena') ? .78 + mezcla(x, y, 29) * .5 : 1, hondo)); m.setMatrixAt(i, X); m.setColorAt(i, c.setScalar(.93 + mezcla(x, y, 3) * .1)); });
    if (E.azotea) { borrable(m, l, k); const { quita } = m.userData; m.userData.cae = falta => quita(([x, y, , , , v]) => falta(x, y, v)); delete m.userData.quita; } else if (E.muro) { borrable(m, l, k); const { quita } = m.userData; m.userData.muro = roto => quita(q => q[5] && roto(...q[5], q)); delete m.userData.quita; } else borrable(m, l, k); // sin tejado debajo, desaparece; lo de la calle, si le cae un cráter
    m.castShadow = E.sombra !== false; m.receiveShadow = true; m.frustumCulled = false; m.name = k; m.userData.fina = k.startsWith('antena') || ['parabolica', 'basura', 'alambre', 'papelera', 'ventilacion', 'moto', 'aspillera'].includes(k); m.userData.triangulos = G.idx.length / 3 * l.length; R.push(m); }
  return R; }
export const mobiliario = (o, d) => enseres(o, (x, y) => cota(d, x, y));
