// La zona grande (?zona=grande), por piezas: la gráfica solo recibe las que se ven, la sombra cubre lo que se mira y un disparo no rehace lo de lejos.
import * as T from '../../../juego/web/three.module.min.js';

// Una malla grande, en cuadros que comparten sus vértices: solo cambia qué triángulos pinta cada uno. La entera queda invisible, para buscar en ella dónde da un tiro
export function reparte(malla, lado = 250) {
  const g = malla.geometry, P = g.attributes.position, p = P.array, I = g.index?.array, n = (I ? I.length : P.count) / 3, M = new Map(), v = (t, k) => I ? I[t * 3 + k] : t * 3 + k;
  for (let t = 0; t < n; t++) { const a = v(t, 0) * 3, b = v(t, 1) * 3, c = v(t, 2) * 3, k = Math.floor((p[a] + p[b] + p[c]) / 3 / lado) + ',' + Math.floor((p[a + 2] + p[b + 2] + p[c + 2]) / 3 / lado); if (!M.has(k)) M.set(k, []); M.get(k).push(t); }
  malla.visible = false; const q = new T.Vector3();
  return [...M.values()].map(L => { const h = new T.BufferGeometry(), idx = new Uint32Array(L.length * 3), caja = new T.Box3(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
    L.forEach((t, i) => { for (let k = 0; k < 3; k++) { idx[i * 3 + k] = v(t, k); caja.expandByPoint(q.fromArray(p, idx[i * 3 + k] * 3)); } }); h.setIndex(new T.BufferAttribute(idx, 1)); h.boundingBox = caja; h.boundingSphere = caja.getBoundingSphere(new T.Sphere());
    const m = new T.Mesh(h, malla.material); m.castShadow = malla.castShadow; m.receiveShadow = malla.receiveShadow; if (malla.customDepthMaterial) m.customDepthMaterial = malla.customDepthMaterial; return m; });
}

// Los objetos ([x, y, ...] por clase), en cuadros más grandes: cada clase es una tanda por cuadro
export function cuadros(objetos, lado = 500) {
  const M = new Map(), K = Object.keys(objetos).filter(k => Array.isArray(objetos[k])), vacio = () => Object.fromEntries(K.map(k => [k, []]));
  for (const k of K) for (const q of objetos[k]) { const c = Math.floor(q[0] / lado) + ',' + Math.floor(q[1] / lado); if (!M.has(c)) M.set(c, vacio()); M.get(c)[k].push(q); }
  return [...M.values()];
}

// Hasta dónde llega la sombra: lo que se ve desde ahí, a saltos, para no rehacerla en cada movimiento
export const SOMBRAS = [350, 700, 1500];
export function sombraDe(antes, x, y, lejos, inclina = 42) {
  const g = Math.PI / 180, i = inclina * g, fondo = lejos * Math.sin(i) / Math.tan(Math.max(4, inclina - 17.5) * g) - lejos * Math.cos(i), hace = Math.max(lejos * .8, inclina > 72 ? 0 : fondo), R = SOMBRAS.find(r => hace <= r * .8) ?? SOMBRAS.at(-1);
  if (antes && antes.R === R && Math.hypot(x - antes.x, y - antes.y) < R * .2) return antes;
  return { x, y, R };
}

// El trozo de tejado con daños, de 64 en 64 m: el mapa de agujeros se rehace y se sube entero en cada impacto, y el de toda la zona pesaría 17 MB
let puesta = '';
export function ventana({ faltan, tiznes, volumenes }, s) {
  let a = 1e9, b = 1e9, c = -1e9, e = -1e9; const ve = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); e = Math.max(e, y); };
  for (const q of [...faltan, ...tiznes]) for (const [x, y] of q) ve(x, y); for (const v of volumenes) { const [i, j, k, l] = v.caja(); ve(i, j); ve(k, l); }
  if (a > c) a = b = c = e = 0; const L = 64, x = s.x + Math.floor((a - 4 - s.x) / L) * L, y = s.y + Math.floor((b - 4 - s.y) / L) * L, lado = (n, o) => Math.ceil((n + 4 - o) / L) * L / 5 + 1, w = { x, y, nx: lado(c, x), ny: lado(e, y) }, k = [w.x, w.y, w.nx, w.ny].join();
  if (k !== puesta) { puesta = k; for (const v of volumenes) v.mascara = null; } // sus casillas se contaban desde la esquina anterior
  return w;
}

// Los muros que roza alguna esfera de daño, en su orden. Por casillas: con toda la zona dañada, comparar todos con todos congelaba la página varios segundos
export function rozados(muros, esferas, lado = 32) {
  const M = new Map(), n = v => Math.floor(v / lado); for (const e of esferas) for (let i = n(e[0] - e[3]); i <= n(e[0] + e[3]); i++) for (let j = n(e[1] - e[3]); j <= n(e[1] + e[3]); j++) { const k = i * 100003 + j; M.has(k) ? M.get(k).push(e) : M.set(k, [e]); }
  return muros.filter(m => { const a = Math.min(m.a[0], m.b[0]), c = Math.max(m.a[0], m.b[0]), b = Math.min(m.a[1], m.b[1]), e = Math.max(m.a[1], m.b[1]);
    for (let i = n(a); i <= n(c); i++) for (let j = n(b); j <= n(e); j++) if (M.get(i * 100003 + j)?.some(([x, y, , r]) => a < x + r && c > x - r && b < y + r && e > y - r)) return true; return false; });
}
