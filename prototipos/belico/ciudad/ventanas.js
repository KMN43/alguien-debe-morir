// Apagón: las pocas ventanas con alguien dentro. Son rectángulos con luz propia pegados a la fachada; no gastan luces de la escena.
// Se apagan si la ventana está rota, si el edificio ha caído o si algo ha estallado cerca: quien esté dentro se esconde.
import * as T from '../../../juego/web/three.module.min.js'; import { azar, centro, huella } from './danos.js';
export const VELAS = { una: 120, miedo: 26, ancho: 1, alto: 1.25 }; // una de cada tantas ventanas; miedo: metros a los que una explosión la apaga
// las ventanas que estarían encendidas en una ciudad sin daños: siempre las mismas
export function elige(p) { const L = []; for (const m of p.muros) { if (m.tipo !== 'calle' || !m.celdas.length) continue; const r = azar(huella(`vela#${m.a}#${m.b}`)); m.celdas.forEach((x, i) => { const v = r(), t = r(); if (x.f && x.z !== 'P' && v < 1 / VELAS.una) L.push({ m, i, p: centro(p, m, x, .1), vela: t < .7 }); }); } return L; }
export const encendidas = (L, D, crateres = []) => L.filter(({ m, i, p: [x, y, z] }) => !D?.get?.(m)?.[i] && !D?.vol?.get(m.k)?.hundido && !(D?.esferas || []).some(([a, b, c]) => Math.hypot(a - x, b - y, c - z) < VELAS.miedo) && !(D?.focos || []).some(([a, b]) => Math.hypot(a - x, b - y) < VELAS.miedo) && !crateres.some(c => !c.plano && Math.hypot(c.x - x, c.y - y) < VELAS.miedo));
// 4 × 5 píxeles: cortina a los lados, travesaño y la luz abajo
const DIBUJO = [[.22, .3, .3, .2], [.3, .5, .45, .25], [.16, .2, .2, .14], [.4, .95, .75, .3], [.45, 1, .85, .35]];
export function ventanas(plan, escena) {
  const todas = elige(plan), tex = new T.DataTexture(new Uint8Array([...DIBUJO].reverse().flatMap(f => f.flatMap(v => [v * 255, v * 255, v * 255, 255]))), 4, 5); tex.needsUpdate = true;
  const M = new T.InstancedMesh(new T.PlaneGeometry(VELAS.ancho, VELAS.alto), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), Math.max(1, todas.length)); M.count = 0; M.visible = false; M.frustumCulled = false; escena.add(M);
  const q = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(), vela = new T.Color('#e09a4c').multiplyScalar(2.2), linterna = new T.Color('#c9c6b0').multiplyScalar(1.1);
  return { total: todas.length, pon(si, D, crateres) { M.visible = !!si; if (!si) return 0; const L = encendidas(todas, D, crateres); L.forEach((e, k) => { const { a, b } = e.m, l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; q.makeBasis(X.set(tx, 0, -ty), Y, Z.set(ty, 0, tx)).setPosition(e.p[0], e.p[2], -e.p[1]); M.setMatrixAt(k, q); M.setColorAt(k, e.vela ? vela : linterna); }); M.count = L.length; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; return L.length; } };
}
