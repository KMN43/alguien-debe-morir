// node tejados.mjs: levanta las cubiertas -> datos/tejados.bin. Sin pantalla.
// Teja: la altura es la distancia al alero más cercano por la pendiente. Alero es el borde a la calle o al patio de manzana;
// las medianeras y los patios de luces no lo son, así la cumbrera sigue de un edificio al siguiente.
import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { ShapeUtils, Vector2 } from '../../../juego/web/three.module.min.js'; import { alto } from './volumen.js';
export const PEND = .3, TOPE = 8.5, PATIO = 60, PETO = .8, GRUESO = .25; // pendiente de la teja, metros hasta la cumbrera como mucho, m² de un patio de luces
export const MAT = { PLANA: 0, TEJA: 1, CHAPA: 2, MURO: 3 };
const M = .5, TOL = .2;

export function rejilla(d) {
  const partes = d.edificios.flatMap(e => e.partes.map(p => ({ e, ...p }))), X = partes.flatMap(p => p.r[0].map(q => q[0])), Y = partes.flatMap(p => p.r[0].map(q => q[1]));
  const min = a => a.reduce((m, v) => Math.min(m, v), 1e9), x0 = Math.floor(min(X)) - 4, y0 = Math.floor(min(Y)) - 4, nx = Math.ceil((-min(X.map(v => -v)) + 4 - x0) / M), ny = Math.ceil((-min(Y.map(v => -v)) + 4 - y0) / M), id = new Int32Array(nx * ny);
  partes.forEach((p, k) => {
    const ys = p.r[0].map(q => q[1]), j0 = Math.floor((Math.min(...ys) - y0) / M), j1 = Math.ceil((Math.max(...ys) - y0) / M);
    for (let j = j0; j <= j1; j++) { const y = y0 + (j + .5) * M, c = []; for (const q of p.r) q.forEach(([ax, ay], i) => { const [bx, by] = q[(i + 1) % q.length]; if (ay > y !== by > y) c.push(ax + (y - ay) / (by - ay) * (bx - ax)); }); c.sort((a, b) => a - b);
      for (let i = 0; i + 1 < c.length; i += 2) for (let u = Math.ceil((c[i] - x0) / M - .5); x0 + (u + .5) * M < c[i + 1]; u++) id[j * nx + u] = k + 1; }
  });
  return { partes, id, nx, ny, x0, y0, en: (x, y) => { const i = Math.floor((x - x0) / M), j = Math.floor((y - y0) / M); return i < 0 || j < 0 || i >= nx || j >= ny ? 0 : id[j * nx + i]; } };
}

// Aleros del conjunto de volúmenes que cumplen «vale»
function aleros(R, vale) {
  const { id, nx, ny, partes } = R, u = new Uint8Array(nx * ny), vis = new Uint8Array(nx * ny); for (let i = 0; i < u.length; i++) u[i] = id[i] && vale(partes[id[i] - 1].p) ? 1 : 0;
  for (let s = 0; s < u.length; s++) if (!u[s] && !vis[s]) { const c = [s]; vis[s] = 1; for (let k = 0; k < c.length; k++) { const i = c[k], x = i % nx; for (const v of [x ? i - 1 : -1, x < nx - 1 ? i + 1 : -1, i - nx, i + nx]) if (v >= 0 && v < u.length && !u[v] && !vis[v]) { vis[v] = 1; c.push(v); } } if (c.length * M * M < PATIO) for (const i of c) u[i] = 1; }
  const en = (x, y) => { const i = Math.floor((x - R.x0) / M), j = Math.floor((y - R.y0) / M); return i >= 0 && j >= 0 && i < nx && j < ny && u[j * nx + i]; }, seg = [];
  for (const p of partes) if (vale(p.p)) for (const q of p.r) q.forEach(([ax, ay], i) => {
    const [bx, by] = q[(i + 1) % q.length], l = Math.hypot(bx - ax, by - ay); if (l < .3) return; const tx = (bx - ax) / l, ty = (by - ay) / l, n = Math.ceil(l / .5); let ini = -1;
    for (let k = 0; k <= n; k++) { const s = (k + .5) / n * l, fuera = k < n && !en(ax + tx * s + ty * .7, ay + ty * s - tx * .7); if (fuera && ini < 0) ini = k; if (!fuera && ini >= 0) { const a = ini / n * l, b = k / n * l; if (b - a >= .45) seg.push({ ax: ax + tx * a, ay: ay + ty * a, bx: ax + tx * b, by: ay + ty * b, nx: -ty, ny: tx, l: b - a }); ini = -1; } }
  });
  // los quiebros pequeños de fachada siguen la línea del tramo largo vecino
  seg.sort((a, b) => b.l - a.l); const lin = [];
  for (const s of seg) { const c = s.nx * s.ax + s.ny * s.ay, mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2; let g = lin.findIndex(o => o.a * s.nx + o.b * s.ny > .995 && Math.abs(o.a * s.ax + o.b * s.ay - o.c) < 1.2 && Math.abs(o.a * s.bx + o.b * s.by - o.c) < 1.2 && Math.hypot(o.mx - mx, o.my - my) < 45); if (g < 0) { g = lin.length; lin.push({ a: s.nx, b: s.ny, c, mx, my }); } s.g = g; }
  const C = 5, caja = new Map(); for (const s of seg) for (let i = Math.floor(Math.min(s.ax, s.bx) / C); i <= Math.floor(Math.max(s.ax, s.bx) / C); i++) for (let j = Math.floor(Math.min(s.ay, s.by) / C); j <= Math.floor(Math.max(s.ay, s.by) / C); j++) { const k = i * 100003 + j; caja.has(k) ? caja.get(k).push(s) : caja.set(k, [s]); }
  const S = [];
  const cual = (x, y) => { // línea de alero que manda en el punto; -1, tope
    const ci = Math.floor(x / C), cj = Math.floor(y / C); let g = -1, m = TOPE, cerca = 1e9, ex = 0, ey = 0; S.length = 0;
    for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) for (const s of caja.get(i * 100003 + j) || []) {
      const t = (x - s.ax) * s.ny - (y - s.ay) * s.nx, o = lin[s.g], h = o.a * x + o.b * y - o.c; S.push(s);
      if (t >= -.05 && t <= s.l + .05) { if (s.nx * (x - s.ax) + s.ny * (y - s.ay) > -.3 && h < m) { m = Math.max(0, h); g = s.g; } }
      else { const px = t < 0 ? s.ax : s.bx, py = t < 0 ? s.ay : s.by, e = Math.hypot(x - px, y - py); if (e < cerca) { cerca = e; ex = px; ey = py; } }
    }
    if (cerca < m) { // detrás de una esquina entrante: las dos caras se prolongan hasta la limahoya
      let q = -1, w = -1e9; for (const s of S) if (Math.min(Math.hypot(s.ax - ex, s.ay - ey), Math.hypot(s.bx - ex, s.by - ey)) < .6) { const o = lin[s.g], h = o.a * x + o.b * y - o.c; if (h > w) { w = h; q = s.g; } }
      if (q >= 0 && w < m) g = q;
    }
    return g;
  };
  return { cual, plano: g => g < 0 ? { a: 0, b: 0, c: -TOPE } : lin[g] };
}

const corta = (P, a, b, c) => { // se queda con a·x + b·y >= c
  const r = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c; if (u >= 0) r.push(p); if (u >= 0 !== v >= 0) r.push([p[0] + (q[0] - p[0]) * u / (u - v), p[1] + (q[1] - p[1]) * u / (u - v)]); } return r; };
const sup = P => P.reduce((s, [x, y], i) => { const [a, b] = P[(i + 1) % P.length]; return s + x * b - a * y; }, 0) / 2;

export function tejados(d, cub) {
  const R = rejilla(d), pos = [], mat = [], col = [], juegos = new Map(), info = { teja: 0, sube: 0, caras: 0, apuros: 0, peto: 0 };
  const tri = (a, b, c, m, k) => { pos.push(...a, ...b, ...c); mat.push(m); col.push(k); };
  R.partes.forEach((p, k) => {
    const h = p.e.suelo + alto(p.p, d), m = cub.mat[k], v = p.r.map(q => q.map(([x, y]) => new Vector2(x, y))), T = v.flat(), bordes = p.r.flatMap(q => q.map((a, i) => [a, q[(i + 1) % q.length]]));
    const tris = ShapeUtils.triangulateShape(v[0], v.slice(1)).map(t => { const P = t.map(i => [T[i].x, T[i].y]); return sup(P) < 0 ? P.reverse() : P; });
    if (m !== MAT.TEJA) {
      for (const P of tris) tri(...P.map(([x, y]) => [x, h, -y]), m, k);
      if (m === MAT.PLANA && p.p > 1) for (const [a, b] of bordes) { // peto donde la cubierta se asoma
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .5) continue; const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, o = R.en((a[0] + b[0]) / 2 + ty * .7, (a[1] + b[1]) / 2 - tx * .7), w = o && R.partes[o - 1]; if (w && (w.p > p.p || w.p === p.p && w.e === p.e)) continue;
        const f = ([x, y], n, z) => [x - ty * n, z, -(y + tx * n)], z = h + PETO, A = f(a, 0, h), B = f(b, 0, h), C = f(b, 0, z), E = f(a, 0, z), F = f(a, GRUESO, z), G = f(b, GRUESO, z), H = f(b, GRUESO, h), I = f(a, GRUESO, h);
        for (const t of [[A, B, C], [A, C, E], [E, C, G], [E, G, F], [H, I, F], [H, F, G]]) tri(...t, MAT.MURO, k); info.peto += l;
      }
      return;
    }
    const min = p.p === 1 ? 0 : p.p < 4 ? 2 : Math.max(3, p.p - 2); if (!juegos.has(min)) juegos.set(min, aleros(R, min ? n => n >= min : n => n === 1)); const J = juegos.get(min), memo = new Map();
    const manda = (i, j) => { const c = i * 100003 + j; if (!memo.has(c)) memo.set(c, J.cual((i + .5) * M, (j + .5) * M)); return memo.get(c); };
    const cara = (P, g) => {
      if (P.length < 3 || sup(P) < 1e-4) return; const o = J.plano(g), z = ([x, y]) => h + PEND * Math.min(TOPE, Math.max(0, o.a * x + o.b * y - o.c)), Q = P.map(q => [q[0], z(q), -q[1]]); info.caras++; info.teja += sup(P);
      for (let i = 2; i < Q.length; i++) tri(Q[0], Q[i - 1], Q[i], MAT.TEJA, k);
      P.forEach((a, i) => { const b = P[(i + 1) % P.length], A = Q[i], B = Q[(i + 1) % Q.length]; info.sube = Math.max(info.sube, A[1] - h); if (A[1] - h < .02 && B[1] - h < .02) return; // el muro sube hasta la teja en medianeras y patios
        if (bordes.some(([u, w]) => { const l = Math.hypot(w[0] - u[0], w[1] - u[1]), s = q => Math.abs((q[0] - u[0]) * (w[1] - u[1]) - (q[1] - u[1]) * (w[0] - u[0])) / l < .005 && (q[0] - u[0]) * (w[0] - u[0]) + (q[1] - u[1]) * (w[1] - u[1]) > -.01 * l && (q[0] - w[0]) * (u[0] - w[0]) + (q[1] - w[1]) * (u[1] - w[1]) > -.01 * l; return s(a) && s(b); })) { const a0 = [A[0], h, A[2]], b0 = [B[0], h, B[2]]; tri(a0, b0, B, MAT.MURO, k); tri(a0, B, A, MAT.MURO, k); } });
    };
    const parte = (P, x, y, t) => { // celda de lado t: una línea, una cara; dos, se corta por su arista; más, se divide
      P = corta(corta(corta(corta(P, 1, 0, x), -1, 0, -x - t), 0, 1, y), 0, -1, -y - t); if (P.length < 3) return; const n = new Map(), i0 = Math.round(x / M), j0 = Math.round(y / M), c = Math.round(t / M), dentro = (px, py) => P.every((a, i) => { const b = P[(i + 1) % P.length]; return (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]) >= -.2 * Math.hypot(b[0] - a[0], b[1] - a[1]); });
      const pts = []; for (let i = 0; i < c; i++) for (let j = 0; j < c; j++) if (dentro((i0 + i + .5) * M, (j0 + j + .5) * M)) { const g = manda(i0 + i, j0 + j); pts.push([(i0 + i + .5) * M, (j0 + j + .5) * M, g]); n.set(g, (n.get(g) || 0) + 1); }
      if (!pts.length) { const cx = P.reduce((s, q) => s + q[0], 0) / P.length, cy = P.reduce((s, q) => s + q[1], 0) / P.length; return cara(P, J.cual(cx, cy)); }
      const L = [...n.keys()].sort((a, b) => n.get(b) - n.get(a)); if (L.length === 1) return cara(P, L[0]);
      // «alto» del tejado en cada punto, en metros al alero. Vale una cara, o dos con su arista, si se aparta menos de TOL (6 cm de altura)
      const pl = L.map(J.plano), dist = (o, u, w) => Math.min(TOPE, Math.max(0, o.a * u + o.b * w - o.c)), de = new Map(L.map((g, i) => [g, pl[i]])), D = pts.map(([u, w, g]) => dist(de.get(g), u, w)), ult = t <= M, K = Math.min(4, L.length);
      for (let i = 0; i < K; i++) if (pts.every(([u, w], q) => Math.abs(dist(pl[i], u, w) - D[q]) < TOL)) return cara(P, L[i]);
      for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) for (const s of [1, -1]) if (pts.every(([u, w], q) => Math.abs(s * Math.min(s * dist(pl[i], u, w), s * dist(pl[j], u, w)) - D[q]) < TOL)) { const a = s * (pl[j].a - pl[i].a), b = s * (pl[j].b - pl[i].b), e = s * (pl[j].c - pl[i].c); cara(corta(P, a, b, e), L[i]); cara(corta(P, -a, -b, -e), L[j]); return; }
      if (ult) { info.apuros += sup(P); return cara(P, L[0]); }
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) parte(P, x + i * t / 2, y + j * t / 2, t / 2);
    };
    for (const P of tris) { const xs = P.map(q => q[0]), ys = P.map(q => q[1]), t = 8; for (let x = Math.floor(Math.min(...xs) / t) * t; x < Math.max(...xs); x += t) for (let y = Math.floor(Math.min(...ys) / t) * t; y < Math.max(...ys); y += t) parte(P, x, y, t); }
  });
  return { pos: new Float32Array(pos), mat: new Uint8Array(mat), col: new Uint16Array(col), info };
}

// ZONA=grande: la zona ampliada, con sus datos aparte
export const DATOS = new URL(process.env.ZONA === 'grande' ? './datos/grande/' : './datos/', import.meta.url);
export function leeBin() { const b = readFileSync(new URL('tejados.bin', DATOS)), n = b.readUInt32LE(0), t = (x, y) => b.buffer.slice(b.byteOffset + x, b.byteOffset + y); return { n, pos: new Float32Array(t(4, 4 + n * 36)), col: new Uint16Array(t(4 + n * 36, 4 + n * 38)), mat: new Uint8Array(t(4 + n * 38, 4 + n * 39)) }; }
export const lee = f => JSON.parse(readFileSync(new URL(f + '.json', DATOS)));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = Date.now(), r = tejados(lee('avenida'), lee('cubiertas')), n = r.mat.length; // por triángulo: 9 float32; luego volumen uint16 y material uint8
  writeFileSync(new URL('tejados.bin', DATOS), Buffer.concat([Buffer.from(Uint32Array.of(n).buffer), Buffer.from(r.pos.buffer), Buffer.from(r.col.buffer), Buffer.from(r.mat.buffer)]));
  console.log(n, 'triángulos en', Date.now() - t, 'ms', r.info);
}
