// Generador de parcelas: red de caminos → bloques → fincas (Voronoi) → parcelas (bisector).
// El bisector sigue la idea del Village Generator de watabou (Farmland + Bisector), reescrita aquí:
// el corte empieza en el lado más paralelo al eje largo, sale perpendicular a ese lado y, si el lado
// de enfrente no es paralelo, se dobla para llegar también perpendicular, con la esquina redondeada.

export const azar = s => { let x = (s >>> 0) % 2147483647 || 1; return () => (x = (x * 48271) % 2147483647) / 2147483647; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1], cross = (a, b) => a[0] * b[1] - a[1] * b[0], len = a => Math.hypot(a[0], a[1]);
const nor = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };

export const area = p => { let s = 0; for (let i = 0, n = p.length; i < n; i++) s += cross(p[i], p[(i + 1) % n]); return s / 2; };
export function centroide(p) {
  let a = 0, x = 0, y = 0;
  for (let i = 0, n = p.length; i < n; i++) { const q = p[i], r = p[(i + 1) % n], c = cross(q, r); a += c; x += (q[0] + r[0]) * c; y += (q[1] + r[1]) * c; }
  if (Math.abs(a) < 1e-9) { let mx = 0, my = 0; for (const q of p) { mx += q[0]; my += q[1]; } return [mx / p.length, my / p.length]; }
  return [x / (3 * a), y / (3 * a)];
}
function casco(p) {
  const q = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), lo = [], hi = [];
  for (const v of q) { while (lo.length > 1 && cross(sub(lo.at(-1), lo.at(-2)), sub(v, lo.at(-2))) <= 0) lo.pop(); lo.push(v); }
  for (const v of q.reverse()) { while (hi.length > 1 && cross(sub(hi.at(-1), hi.at(-2)), sub(v, hi.at(-2))) <= 0) hi.pop(); hi.push(v); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
// caja con un eje dado; o = esquina, u eje largo, v eje corto, lu ≥ lv
function cajaCon(p, u) {
  const v = [-u[1], u[0]]; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const q of p) { const a = dot(q, u), b = dot(q, v); if (a < u0) u0 = a; if (a > u1) u1 = a; if (b < v0) v0 = b; if (b > v1) v1 = b; }
  const o = add(mul(u, u0), mul(v, v0));
  return (u1 - u0) >= (v1 - v0) ? { o, u, v, lu: u1 - u0, lv: v1 - v0 } : { o, u: v, v: u, lu: v1 - v0, lv: u1 - u0 };
}
function cajaFija(p, u) {
  const v = [-u[1], u[0]]; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const q of p) { const a = dot(q, u), b = dot(q, v); if (a < u0) u0 = a; if (a > u1) u1 = a; if (b < v0) v0 = b; if (b > v1) v1 = b; }
  return { o: add(mul(u, u0), mul(v, v0)), u, v, lu: u1 - u0, lv: v1 - v0 };
}
export function obb(p) {
  const h = casco(p); let mejor = null;
  for (let i = 0; i < h.length; i++) { const c = cajaCon(h, nor(sub(h[(i + 1) % h.length], h[i]))); if (!mejor || c.lu * c.lv < mejor.lu * mejor.lv) mejor = c; }
  return mejor || cajaCon(p, [1, 0]);
}
// recta p + t·d contra el segmento a→b: [t, s] (s en [0,1] si cae dentro del segmento)
function choque(p, d, a, b) { const e = sub(b, a), den = cross(d, e); if (Math.abs(den) < 1e-12) return null; const w = sub(a, p); return [cross(w, e) / den, cross(w, d) / den]; }
export function dentro(p, [x, y]) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
  return c;
}
// parte el polígono con una línea que empieza en el lado i y acaba en el lado j
function parte(p, i, j, c) {
  const n = p.length, A = [c[0]], B = [c.at(-1)];
  for (let k = (i + 1) % n; ; k = (k + 1) % n) { A.push(p[k]); if (k === j) break; }
  for (let m = c.length - 1; m >= 1; m--) A.push(c[m]);
  for (let k = (j + 1) % n; ; k = (k + 1) % n) { B.push(p[k]); if (k === i) break; }
  for (let m = 0; m < c.length - 1; m++) B.push(c[m]);
  return [limpia(A), limpia(B)];
}
function limpia(p) { const o = []; for (const q of p) if (!o.length || len(sub(q, o.at(-1))) > 1e-6) o.push(q); if (o.length > 1 && len(sub(o[0], o.at(-1))) < 1e-6) o.pop(); return o; }
const media3 = r => (r() + r() + r()) / 3;

// ---------- bisector (watabou) ----------
export function bisecta(poli, P, r) {
  const sale = [], pila = [poli];
  while (pila.length) {
    const p = pila.pop(), A = Math.abs(area(p));
    // como watabou: el área a la que se deja de cortar va de la mitad al doble del tamaño, con más peso en el centro
    let modo = null;
    if (P.dir) {
      // huerta: tiras de ancho ≈ tam que dan al camino; se acortan si pasan de tam·largo
      const f = cajaFija(p, P.dir), w = P.tam * 2 ** ((media3(r) * 2 - 1) * P.mezcla * .5);
      if (f.lu > w * 1.4) modo = 'dir'; else if (f.lv > w * P.largo) modo = 'obb'; else { sale.push(p); continue; }
    } else {
      // como watabou: el área a la que se deja de cortar va de la mitad al doble del tamaño, con más peso en el centro
      const min = P.tam * P.tam * 2 ** ((media3(r) * 2 - 1) * P.mezcla);
      if (A < min || p.length < 3) { sale.push(p); continue; }
    }
    if (A < 8) { sale.push(p); continue; }
    const h = unCorte(p, P, r, modo);
    if (!h) { sale.push(p); continue; }
    pila.push(h[0], h[1]);
  }
  return sale;
}
function unCorte(p, P, r, modo) {
  const n = p.length, haciaDentro = area(p) > 0 ? 1 : -1;
  for (let intento = 0; intento < 10; intento++) {
    // con rumbo de camino (huerta): se corta perpendicular al camino mientras el trozo siga siendo ancho a lo largo de él
    let B = null;
    if (intento === 0 && modo === 'dir') B = cajaFija(p, P.dir);
    if (!B) B = intento === 0 ? obb(p) : cajaCon(p, [Math.cos(intento / 10 * Math.PI), Math.sin(intento / 10 * Math.PI)]);
    const { o, u, v, lu } = B;
    if (lu < 1e-6) return null;
    // punto del eje largo: a medio camino entre el centroide y un punto al azar (cerca del centro)
    const tc = dot(sub(centroide(p), o), u) / lu, t = (tc + media3(r)) / 2;
    const L = add(o, mul(u, lu * t));
    // el lado cortado por esa línea que más se parece al eje largo: ahí empieza el corte
    let i = -1, par = -1, g = null;
    for (let k = 0; k < n; k++) {
      const a = p[k], b = p[(k + 1) % n], e = sub(b, a); if (len(e) < 1e-9) continue;
      const x = choque(L, v, a, b); if (!x || x[1] <= 0 || x[1] >= 1) continue;
      const q = Math.abs(dot(nor(e), u)); if (q > par) { par = q; i = k; g = add(a, mul(e, x[1])); }
    }
    if (i < 0) continue;
    const ei = nor(sub(p[(i + 1) % n], p[i])), h = mul([-ei[1], ei[0]], haciaDentro);   // perpendicular al lado, hacia dentro
    let f = Infinity, j = -1, ej = null;
    for (let k = 0; k < n; k++) { if (k === i) continue; const a = p[k], b = p[(k + 1) % n]; if (len(sub(b, a)) < 1e-9) continue;
      const x = choque(g, h, a, b); if (x && x[0] > 1e-6 && x[1] >= 0 && x[1] <= 1 && x[0] < f) { f = x[0]; j = k; ej = nor(sub(b, a)); } }
    if (j < 0) continue;
    let c;
    const s = cross(h, ej);
    if (s * s > P.recto) c = [g, add(g, mul(h, f))];                                   // lado de enfrente casi paralelo: corte recto
    else {
      // corte doblado: avanza un trecho y gira para llegar perpendicular a otro lado
      const mo = Math.min(.5, P.giro / f), tt = mo >= .5 ? .5 : mo + (1 - 2 * mo) * media3(r), l = add(g, mul(h, f * tt));
      let q = -1, fin = null, mejor = -Infinity;
      for (let k = 0; k < n; k++) { if (k === i) continue; const a = p[k], b = p[(k + 1) % n], e = sub(b, a), le = len(e); if (le < 1e-9) continue;
        const x = choque(l, [e[1] / le, -e[0] / le], a, b); if (!x || x[0] <= 0 || x[1] <= 0 || x[1] >= 1) continue;
        const w = cross(h, e) / le; if (w <= mejor) continue;
        const hit = add(a, mul(e, x[1])), d = sub(hit, l); let libre = true;
        for (let m = 0; m < n && libre; m++) { if (m === k || m === i) continue; const y = choque(l, d, p[m], p[(m + 1) % n]); if (y && y[0] > 1e-6 && y[0] < 1 - 1e-6 && y[1] >= 0 && y[1] <= 1) libre = false; }
        if (libre) { mejor = w; q = k; fin = hit; } }
      if (q < 0) continue;
      c = redondea([g, l, fin], P);
      for (let m = 1; m < c.length - 1; m++) if (!dentro(p, c[m])) { c = [g, l, fin]; break; }
      j = q;
    }
    const [A, Bp] = parte(p, i, j, c);
    if (A.length < 3 || Bp.length < 3) continue;
    const a1 = Math.abs(area(A)), a2 = Math.abs(area(Bp));
    if (a1 < 1 || a2 < 1 || Math.max(a1 / a2, a2 / a1) > P.desigual) continue;
    return [A, Bp];
  }
  return null;
}
// esquina del corte doblado en curva (Bézier con la esquina de control); casi recto → recto
function redondea([a, b, c], P) {
  const d = len(sub(c, a)); if (Math.abs(cross(sub(b, a), sub(c, a))) / 2 / d < 1) return [a, c];
  const k = Math.max(3, Math.ceil((len(sub(b, a)) + len(sub(c, b))) / P.paso)), o = [a];
  for (let i = 1; i < k; i++) { const t = i / k, m = 1 - t; o.push([m * m * a[0] + 2 * m * t * b[0] + t * t * c[0], m * m * a[1] + 2 * m * t * b[1] + t * t * c[1]]); }
  o.push(c); return o;
}

// ---------- red de caminos ----------
// trazo con rumbo que deriva; para al salir del mapa o al cruzar otro camino (se queda en el cruce)
function cruzaSeg(a, b, c, d) { const x = choque(a, sub(b, a), c, d); return x && x[0] > 1e-6 && x[0] <= 1 && x[1] >= 0 && x[1] <= 1 ? x[0] : null; }
export function traza(ini, ang, { W, H, curva, paso = 4, red = [], para = false, largo = 1e9 }, r) {
  const pts = [ini], ang0 = ang; let p = ini, deriva = 0, rec = 0;
  for (let k = 0; k < 2000 && rec < largo; k++) {
    deriva += (r() - .5) * .06 * curva; deriva *= .94; ang += deriva;
    if (Math.abs(ang - ang0) > 1.1) { ang = ang0 + Math.sign(ang - ang0) * 1.1; deriva *= -.5; }   // sin lazos: nunca se da la vuelta
    const q = [p[0] + Math.cos(ang) * paso, p[1] + Math.sin(ang) * paso];
    if (para && k > 1) { let t = null; for (const c of red) for (let i = 0; i + 1 < c.length; i++) { const x = cruzaSeg(p, q, c[i], c[i + 1]); if (x != null && (t == null || x < t)) t = x; }
      if (t != null) { pts.push(add(p, mul(sub(q, p), t))); return pts; } }
    if (q[0] < 0 || q[1] < 0 || q[0] > W || q[1] > H) {   // hasta el borde exacto
      const tx = q[0] < 0 ? -p[0] / (q[0] - p[0]) : q[0] > W ? (W - p[0]) / (q[0] - p[0]) : 1, ty = q[1] < 0 ? -p[1] / (q[1] - p[1]) : q[1] > H ? (H - p[1]) / (q[1] - p[1]) : 1;
      pts.push(add(p, mul(sub(q, p), Math.min(tx, ty)))); return pts; }
    pts.push(q); p = q; rec += paso;
  }
  return pts;
}
// punto y rumbo a una distancia d a lo largo de una línea
export function enLinea(l, d) {
  for (let i = 0; i + 1 < l.length; i++) { const s = len(sub(l[i + 1], l[i])); if (d <= s) { const t = d / s; return { p: add(l[i], mul(sub(l[i + 1], l[i]), t)), ang: Math.atan2(l[i + 1][1] - l[i][1], l[i + 1][0] - l[i][0]) }; } d -= s; }
  return null;
}
export const largoDe = l => { let s = 0; for (let i = 0; i + 1 < l.length; i++) s += len(sub(l[i + 1], l[i])); return s; };

// parte un polígono por una línea abierta (todas las veces que lo cruce)
export function partePorLinea(p, l0) {
  // los extremos se alargan un poco: los caminos acaban justo en el borde o en otro camino
  const alarga = (a, b) => add(a, mul(nor(sub(a, b)), .75)), l = l0.length < 2 ? l0 : [alarga(l0[0], l0[1]), ...l0.slice(1, -1), alarga(l0.at(-1), l0.at(-2))];
  return partePor(p, l, 0);
}
function partePor(p, l, prof) {
  const n = p.length, cortes = [];
  if (prof > 40) return [p];
  for (let s = 0; s + 1 < l.length; s++) for (let k = 0; k < n; k++) {
    const x = choque(l[s], sub(l[s + 1], l[s]), p[k], p[(k + 1) % n]);
    if (x && x[0] >= 0 && x[0] < 1 && x[1] >= 0 && x[1] < 1) cortes.push({ pos: s + x[0], seg: s, lado: k, pt: add(l[s], mul(sub(l[s + 1], l[s]), x[0])) });
  }
  cortes.sort((a, b) => a.pos - b.pos);
  for (let m = 0; m + 1 < cortes.length; m++) {
    const a = cortes[m], b = cortes[m + 1]; if (a.lado === b.lado || b.pos - a.pos < 1e-6) continue;
    const c = [a.pt]; for (let s = a.seg + 1; s <= b.seg; s++) c.push(l[s]); c.push(b.pt);
    const mid = c.length > 2 ? c[1 + (c.length - 2 >> 1)] : mul(add(a.pt, b.pt), .5);
    if (c.length === 2 ? !dentro(p, mid) : !dentro(p, mid)) continue;
    const [A, B] = parte(p, a.lado, b.lado, c);
    if (A.length < 3 || B.length < 3 || Math.min(Math.abs(area(A)), Math.abs(area(B))) < .5) continue;
    return partePor(A, l, prof + 1).concat(partePor(B, l, prof + 1));
  }
  return [p];
}

// recorte de un polígono (cualquiera) por otro convexo (Sutherland–Hodgman)
function recorta(sujeto, clip) {
  let o = sujeto; const s = area(clip) > 0 ? 1 : -1;
  for (let i = 0; i < clip.length && o.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length], e = sub(b, a), dentroDe = q => cross(e, sub(q, a)) * s >= 0, ent = o; o = [];
    for (let k = 0; k < ent.length; k++) {
      const P = ent[k], Q = ent[(k + 1) % ent.length], pi = dentroDe(P), qi = dentroDe(Q);
      if (pi) o.push(P);
      if (pi !== qi) { const x = choque(P, sub(Q, P), a, b); if (x) o.push(add(P, mul(sub(Q, P), x[0]))); }
    }
  }
  return limpia(o);
}
// celdas de Voronoi (cada una, el rectángulo recortado por los semiplanos de sus vecinas)
export function voronoi(semillas, W, H, alcance) {
  return semillas.map((s, i) => {
    let c = [[0, 0], [W, 0], [W, H], [0, H]];
    for (let j = 0; j < semillas.length && c.length; j++) { if (j === i) continue; const t = semillas[j], d = sub(t, s); if (len(d) > alcance) continue;
      const m = mul(add(s, t), .5), a = add(m, [-d[1], d[0]]), b = add(m, [d[1], -d[0]]); c = recorta(c, [a, b, add(b, mul(d, -1e4 / len(d))), add(a, mul(d, -1e4 / len(d)))]); }
    return c;
  });
}
export function interseca(bloque, celda) { return recorta(bloque, celda); }
export { len, sub, add, mul, dot, cross, nor };
