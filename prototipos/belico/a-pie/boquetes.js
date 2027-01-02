// Los muros que empiezan rotos (Jorge, 1-1-2027) y cualquier golpe de la carga: la misma esfera que resta la ciudad.
import { resta } from '../ciudad/asedio.js'; import { azar, largo } from '../ciudad/danos.js'; import { derriba } from '../ciudad/derribo.js'; import { mundo } from './mundo.js';
export const HUECO = { radio: 1.5, alto: 1.1, cuantos: 6, lejos: 32 }; // radio: se pasa de pie sin que se venga abajo la fachada; lejos: metros entre uno y otro
// Muros por los que se entra de verdad: se prueba cada uno aparte, abriéndolo y andando
export function elige(P, semilla, n = HUECO.cuantos) { const r = azar(semilla * 7919 + 13), M = mundo(P), C = P.fac.muros.filter(m => m.tipo === 'calle' && !m.f0 && largo(m) > 5).map(m => [r(), m]).sort((a, b) => a[0] - b[0]), L = [];
  for (const [, m] of C) { if (L.length >= n) break; const l = largo(m), t = [(m.b[0] - m.a[0]) / l, (m.b[1] - m.a[1]) / l], u = 2.5 + (l - 5) * r(), x = m.a[0] + t[0] * u, y = m.a[1] + t[1] * u; if (L.some(q => Math.hypot(q[0] - x, q[1] - y) < HUECO.lejos || q.k === m.k)) continue;
    const fx = x + t[1] * 1.6, fy = y - t[0] * 1.6, z = M.tierra(x + t[1], y - t[0]); if (M.casa(fx, fy) || Math.abs(m.suelo - z) > .3) continue;
    const e = [x, y, z + HUECO.alto, HUECO.radio], D = new Map(); D.esferas = [e]; derriba(P.fac, P.fac.muros.filter(o => o.e === m.e), D); if ([...D.vol?.values() || []].some(v => v.hundido || v.crujias)) continue; M.pon(D); const q = { x: fx, y: fy, z: M.suelo(fx, fy, z + 1) }; for (let i = 0; i < 24; i++) { M.anda(q, -t[1] * .15, t[0] * .15); q.z = M.suelo(q.x, q.y, q.z + .46); } if ((q.x - x) * -t[1] + (q.y - y) * t[0] > 1) L.push(Object.assign([x, y, z], { k: m.k, n: [t[1], -t[0]] })); }
  return L; }
// Resta un hueco en [x, y, z del suelo]. Devuelve los muros que toca
export const abre = (fac, D, [x, y, z]) => resta(fac, D, [x, y, z + HUECO.alto, HUECO.radio], z);
