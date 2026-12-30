// Dónde da un rayo en una malla grande que no cambia (tejados, calle), sin mirar todos sus triángulos: se reparten una vez en casillas de «lado» metros y solo se miran las que el rayo cruza
import * as T from '../../../juego/web/three.module.min.js';
export function casillas(objeto, lado = 16) {
  const g = objeto.geometry, P = g.attributes.position.array, I = g.index?.array, n = (I ? I.length : P.length / 3) / 3, v = (t, k) => (I ? I[t * 3 + k] : t * 3 + k) * 3, doble = objeto.material.side === T.DoubleSide; g.boundingBox || g.computeBoundingBox();
  const { min, max } = g.boundingBox, w = Math.floor((max.x - min.x) / lado) + 1, h = Math.floor((max.z - min.z) / lado) + 1, C = Array.from({ length: w * h }, () => []), cx = x => Math.min(w - 1, Math.max(0, Math.floor((x - min.x) / lado))), cz = z => Math.min(h - 1, Math.max(0, Math.floor((z - min.z) / lado)));
  for (let t = 0; t < n; t++) { const a = v(t, 0), b = v(t, 1), c = v(t, 2), i0 = cx(Math.min(P[a], P[b], P[c])), i1 = cx(Math.max(P[a], P[b], P[c])), j0 = cz(Math.min(P[a + 2], P[b + 2], P[c + 2])), j1 = cz(Math.max(P[a + 2], P[b + 2], P[c + 2])); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) C[j * w + i].push(t); }
  const A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(), q = new T.Vector3(), caja = g.boundingBox.clone().expandByScalar(.01);
  return rayo => { const o = rayo.origin, d = rayo.direction, L = [], vistos = new Set(), en = caja.containsPoint(o) ? o.clone() : rayo.intersectBox(caja, new T.Vector3()); if (!en) return L;
    let i = cx(en.x), j = cz(en.z); const si = Math.sign(d.x), sj = Math.sign(d.z), borde = (k, s, m, p, e) => s ? (m + (k + (s > 0)) * lado - p) / e : Infinity; let ti = borde(i, si, min.x, o.x, d.x), tj = borde(j, sj, min.z, o.z, d.z);
    while (i >= 0 && j >= 0 && i < w && j < h) { for (const t of C[j * w + i]) { if (vistos.has(t)) continue; vistos.add(t); const a = v(t, 0), b = v(t, 1), c = v(t, 2); if (!rayo.intersectTriangle(A.fromArray(P, a), B.fromArray(P, b), D.fromArray(P, c), !doble, q)) continue; L.push({ object: objeto, point: q.clone(), distance: q.distanceTo(o), face: { a: a / 3, b: b / 3, c: c / 3, normal: T.Triangle.getNormal(A, B, D, new T.Vector3()) } }); }
      if (!si && !sj) break; if (ti < tj) { i += si; ti += lado / Math.abs(d.x); } else { j += sj; tj += lado / Math.abs(d.z); } }
    return L.sort((a, b) => a.distance - b.distance); };
}
