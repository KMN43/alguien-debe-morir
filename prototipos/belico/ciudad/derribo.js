// Derribo, sin pantalla: cada golpe es una esfera que se resta del edificio (fachada, forjados, tabiques y tejado) en cubos de 0,25 m. Luego cae lo que se queda sin apoyo.
// Un «volumen» es una parte del Catastro (m.k). Su planta sale de sus propios muros.
import { largo } from './danos.js'; import { ruido, suave } from './marcas.js';
const G = .25, PASO = 18, VUELO = 20, GRUESO = .25; // PASO: pilares y tabiques cada 4,5 m; VUELO: lo que aguanta un forjado sin apoyo, 5 m
const HORMIGON = [150, 145, 136], CANTO = [206, 199, 186], LADRILLO = [142, 84, 62], SOLADO = [[112, 92, 70], [128, 119, 106], [104, 89, 78]], PARED = [[158, 149, 126], [133, 143, 128], [146, 128, 121], [124, 136, 144], [156, 152, 144]], MADERA = [84, 60, 42];
const cubo = v => (Math.floor(v / G) + .5) * G;
// ¿Está este punto dentro de alguna esfera? El borde es irregular y va por cubos
// No es una bola perfecta: cada una tiene bultos y entrantes propios (hasta un 24 % de su radio) y el borde mordido
export const alcance = r => r * 1.24 + 1;
export function vacio(esferas, x, y, z) {
  x = cubo(x); y = cubo(y); z = cubo(z);
  for (const [a, b, c, r] of esferas) {
    const X = x - a, Y = y - b, Z = z - c, d = X * X + Y * Y + Z * Z, L = alcance(r); if (d > L * L) continue; const n = r * .76 - 1; if (n > 0 && d < n * n) return true;
    const D = Math.sqrt(d) || 1, s = (a * 7.3 + b * 3.1 + c * 1.7) | 0, bulto = suave(X / D * 1.7 + Z / D * .8 + 40, Y / D * 1.7 - Z / D * .9 + 40, s) * .65 + suave(X / D * 3.6 + 90, Y / D * 3.6 + Z / D * 3 + 90, s + 5) * .35;
    if (D < r * (.76 + .48 * bulto) + (suave((x + z * .7) / 1.2, (y - z * .6) / 1.2, 7) - .5) * 1.2 * Math.min(1, r / 1.8) + (ruido(x * 4 | 0, y * 4 | 0, z * 4 | 0) - .5) * .35) return true;
  }
  return false;
}
// rectángulos que cubren las celdas encendidas de una rejilla: un forjado entero son unos pocos
function rectangulos(g, w, h) { const v = g.slice(), R = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = v[j * w + i]; if (!q) continue; let a = i; while (a < w && v[j * w + a] === q) a++; let b = j + 1; fila: for (; b < h; b++) for (let c = i; c < a; c++) if (v[b * w + c] !== q) break fila; for (let y = j; y < b; y++) v.fill(0, y * w + i, y * w + a); R.push([i, j, a, b, q]); } return R; }

export const tocan = (muros, esferas) => { if (!esferas?.length) return []; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const m of muros) { a = Math.min(a, m.a[0], m.b[0]); b = Math.max(b, m.a[0], m.b[0]); c = Math.min(c, m.a[1], m.b[1]); d = Math.max(d, m.a[1], m.b[1]); } return esferas.filter(([x, y, z, r0]) => { const r = alcance(r0); return x > a - r && x < b + r && y > c - r && y < d + r && z - r < muros[0].h + 2 && z + r > muros[0].pie; }); };
export const toca = (muros, e) => tocan(muros, [e]).length > 0;

export function volumen(p, muros, esferas, forzado = false, tope = 99) { // tope: última planta que se tiene en pie si ha caído lo que la arropaba
  const m0 = [...muros].sort((a, b) => (b.tipo === 'calle') - (a.tipo === 'calle') || largo(b) - largo(a))[0], L0 = largo(m0), tx = (m0.b[0] - m0.a[0]) / L0, ty = (m0.b[1] - m0.a[1]) / L0, { suelo, h, p: plantas, k } = m0, sem = (k * 131) | 0;
  const A = (x, y) => x * tx + y * ty, B = (x, y) => -x * ty + y * tx, segs = muros.map(m => [A(...m.a), B(...m.a), A(...m.b), B(...m.b)]); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [a, b, c, d] of segs) { a0 = Math.min(a0, a, c); a1 = Math.max(a1, a, c); b0 = Math.min(b0, b, d); b1 = Math.max(b1, b, d); }
  const nu = Math.ceil((a1 - a0) / G), nv = Math.ceil((b1 - b0) / G), N = nu * nv, dentro = new Uint8Array(N), X = (i, j) => (a0 + i * G) * tx - (b0 + j * G) * ty, Y = (i, j) => (a0 + i * G) * ty + (b0 + j * G) * tx, a_la = (z0, z1) => esferas.filter(e => e[2] - alcance(e[3]) < z1 && e[2] + alcance(e[3]) > z0), ve = (i, j, z, E = esferas) => E.length > 0 && vacio(E, X(i + .5, j + .5), Y(i + .5, j + .5), z);
  const V2 = (i, j) => [X(i + .5, j + .5), Y(i + .5, j + .5)];
  // Un cubo solo cuenta si cabe entero, con 6 cm de holgura: si no, los forjados asomarían por fuera del muro
  { const fila = b => { const c = [], r = new Uint8Array(nu); for (const [p0, q0, p1, q1] of segs) if (q0 > b !== q1 > b) c.push(p0 + (b - q0) / (q1 - q0) * (p1 - p0)); c.sort((x, y) => x - y); for (let q = 0; q + 1 < c.length; q += 2) for (let i = Math.max(0, Math.ceil((c[q] + .06 - a0) / G)); i < nu && a0 + (i + 1) * G + .06 <= c[q + 1]; i++) r[i] = 1; return r; };
    for (let j = 0; j < nv; j++) { const p = fila(b0 + j * G - .06), q = fila(b0 + (j + 1) * G + .06), r = fila(b0 + (j + .5) * G); for (let i = 0; i < nu; i++) dentro[j * nu + i] = p[i] & q[i] & r[i]; } }
  const en = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && dentro[j * nu + i] === 1, zl = f => f ? suelo + p.bajo + p.planta * (f - 1) : suelo, total = dentro.reduce((s, v) => s + v, 0);
  // Apoyos: el perímetro y una malla de pilares. De abajo arriba: un forjado aguanta a 5 m de un apoyo vivo, y un apoyo vive si no lo han cortado y tiene forjado debajo
  const apoyos = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) if (en(i, j)) { const borde = !en(i - 1, j) || !en(i + 1, j) || !en(i, j - 1) || !en(i, j + 1); if (borde || i % PASO === 9 && j % PASO === 9) apoyos.push([i, j, borde ? 1 : 6]); }
  let arrastra = false; // si ha caído algo que ninguna esfera tocó
  const peso = apoyos.reduce((s, q) => s + q[2], 0), losa = [null], vivo = []; let hundido = forzado || tope < 1, corte = Math.min(plantas, tope); const firme = [];
  const sube = s => { const v = new Uint8Array(N), E = a_la(zl(s) + .9, zl(s) + 2.1); let w = 0; for (const [i, j, q] of apoyos) { const c = j * nu + i; if (s && !losa[s][c]) continue; if (E.length && (ve(i, j, zl(s) + .9, E) || ve(i, j, zl(s) + 2.1, E))) continue; v[c] = 1; w += q; } vivo[s] = v; firme[s] = w / peso; };
  sube(0); if (firme[0] < .5) hundido = true; // sin la mitad de los apoyos de abajo, cae entero
  // Derrumbe parcial: si un tramo de fachada pierde sus apoyos en una planta, cae la crujía de detrás, de ahí para arriba. El resto del edificio aguanta
  const crujias = [];
  if (!hundido) for (const m of muros) { const L = largo(m); if (L < 4) continue; const a = (m.b[0] - m.a[0]) / L, b = (m.b[1] - m.a[1]) / L, pide = Math.max(3.5, Math.min(8, L * .45)), cerca = esferas.filter(([x, y, , r]) => Math.abs((y - m.a[1]) * a - (x - m.a[0]) * b) < alcance(r)); if (!cerca.length) continue;
    for (let s = 0; s < plantas; s++) { const E = cerca.filter(e => e[2] - alcance(e[3]) < zl(s) + 2.2 && e[2] + alcance(e[3]) > zl(s) + .8); if (!E.length) continue; let u0 = -1, u1 = -9;
      const cierra = () => { if (u0 >= 0 && u1 - u0 >= pide) crujias.push({ s, m, a, b, u0: u0 - .6, u1: u1 + .6, fondo: Math.min(9, 3 + (u1 - u0) * .45) }); };
      for (let u = .25; u < L; u += .5) { const x = m.a[0] + a * u, y = m.a[1] + b * u; if (!vacio(E, x, y, zl(s) + .9) && !vacio(E, x, y, zl(s) + 2.1)) continue; if (u - u1 > 1.6) { cierra(); u0 = u; } u1 = u; } cierra(); } }
  // el borde va a tirones y se come un poco más en cada planta hacia arriba
  const cae = (i, j, f) => { if (!crujias.length) return false; const x = X(i + .5, j + .5), y = Y(i + .5, j + .5); for (const { s, m, a, b, u0, u1, fondo } of crujias) { if (f <= s) continue; const u = (x - m.a[0]) * a + (y - m.a[1]) * b, d = (y - m.a[1]) * a - (x - m.a[0]) * b, k = (suave(u / 1.7, d / 1.7 + f * .35, sem) - .5) * 3 + (f - s - 1) * .35; if (d > -.3 && d < fondo + k && u > u0 - k * .6 && u < u1 + k * .6) return true; } return false; };
  for (let f = 1; f <= plantas; f++) {
    const g = new Uint8Array(N), z = zl(f), E = a_la(z, z); if (!hundido && f <= corte) { const d = new Uint8Array(N), cola = []; for (const [i, j] of apoyos) { const c = j * nu + i; if (vivo[f - 1][c] && !ve(i, j, z, E) && !cae(i, j, f)) { d[c] = 1; cola.push(c); } }
      for (let q = 0; q < cola.length; q++) { const c = cola[q], i = c % nu, j = (c - i) / nu; g[c] = 1; if (d[c] > VUELO) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = c + a + b * nu; if (en(i + a, j + b) && !d[e] && !ve(i + a, j + b, z, E) && !cae(i + a, j + b, f)) { d[e] = d[c] + 1; cola.push(e); } } } }
    // Un resto de planta demasiado pequeño para lo alto que está no se tiene: si no, quedan torres de una habitación
    if (!hundido && f <= corte) { const pide = Math.min(total * .5, (8 + 3 * f) / G / G), visto = new Uint8Array(N); for (let c0 = 0; c0 < N; c0++) { if (!g[c0] || visto[c0]) continue; const l = [c0]; visto[c0] = 1; for (let q = 0; q < l.length; q++) { const c = l[q], i = c % nu; for (const e of [i ? c - 1 : -1, i < nu - 1 ? c + 1 : -1, c - nu, c + nu]) if (e >= 0 && e < N && g[e] && !visto[e]) { visto[e] = 1; l.push(e); } } if (l.length < pide) for (const c of l) g[c] = 0; } }
    if (!hundido && !arrastra) { let n = 0; for (let c = 0; c < N; c++) if (dentro[c] && !g[c] && !ve(c % nu, Math.floor(c / nu), z, E)) n++; arrastra = n > 40; } // 2,5 m²: menos son esquirlas
    losa[f] = g; if (f < plantas) { sube(f); if (firme[f] < .4 && f <= corte) corte = f; } } // sin apoyos en una planta, cae todo lo de encima
  const tocon = u => suelo + .5 + 2.6 * suave(u / 2.5, 3, sem) ** 2 * 1.6 + (ruido(u * 4 | 0, 5, sem) - .5) * .5;
  arrastra ||= hundido || corte < plantas;
  const abierta = s => arrastra || a_la(zl(s), zl(s + 1)).length > 0; // plantas que un agujero deja ver: las demás ni se dibujan
  // ¿Hay que recortar este muro?
  const alcanza = m => arrastra || esferas.some(([x, y, , r]) => { const L = largo(m), a = (m.b[0] - m.a[0]) / L, b = (m.b[1] - m.a[1]) / L, u = Math.min(L, Math.max(0, (x - m.a[0]) * a + (y - m.a[1]) * b)); return Math.hypot(m.a[0] + a * u - x, m.a[1] + b * u - y) < alcance(r); });
  // ¿Falta este punto de la fachada? Por la esfera o porque ha caído lo que lo sostenía
  const corteDe = m => { const L = largo(m), ax = (m.b[0] - m.a[0]) / L, ay = (m.b[1] - m.a[1]) / L, cerca = esferas.filter(([x, y, , r]) => Math.abs((y - m.a[1]) * ax - (x - m.a[0]) * ay) < alcance(r)); return (u, z) => { if (hundido) return z > tocon(u + m.a[0]); const x = m.a[0] + ax * u, y = m.a[1] + ay * u; if (cerca.length && vacio(cerca, x, y, z)) return true; if (!arrastra) return false; const s = z < zl(1) ? 0 : Math.min(plantas - 1, 1 + Math.floor((z - zl(1)) / p.planta)), uu = Math.min(L - .1, Math.max(.1, u + (suave(z * 1.1, u * .3, sem) - .5) * 2)), qx = m.a[0] + ax * uu - ay * .2, qy = m.a[1] + ay * uu + ax * .2, i = Math.floor((A(qx, qy) - a0) / G), j = Math.floor((B(qx, qy) - b0) / G);
    for (let r = 0; r < 3; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (en(i + a, j + b) && vivo[s]?.[(j + b) * nu + i + a]) return false; return true; }; };
  const cayo = (i, j) => { let n = 0; for (let f = 1; f <= plantas; f++) n += !losa[f][j * nu + i]; return n; };
  const area = f => losa[f].reduce((s, v) => s + v, 0) / Math.max(1, total);
  // hasta qué altura queda en pie el edificio junto a este punto
  const altoEn = (x, y) => { if (hundido) return suelo; const i = Math.floor((A(x, y) - a0) / G), j = Math.floor((B(x, y) - b0) / G); for (let f = plantas; f > 0; f--) for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (en(i + a, j + b) && losa[f][(j + b) * nu + i + a]) return f === plantas ? h : zl(f); return suelo; };
  return { k, m0, hundido, tope, altoEn, crujias: crujias.length, alcanza, arrastra, firme, area, corteDe, plantas, m2: total * G * G,
    // ¿falta tejado aquí?
    caja: () => { const q = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => [a * tx - b * ty, a * ty + b * tx]); return [Math.min(...q.map(v => v[0])) - .6, Math.min(...q.map(v => v[1])) - .6, Math.max(...q.map(v => v[0])) + .6, Math.max(...q.map(v => v[1])) + .6]; },
    techo: (x, y) => { const i = Math.floor((A(x, y) - a0) / G), j = Math.floor((B(x, y) - b0) / G); for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (en(i + a, j + b)) return !losa[plantas][(j + b) * nu + i + a]; return false; },
    // Dónde puede arder: puntos [x, y, z] de los suelos que quedan junto a un agujero, a menos de R del foco
    sitios(x, y, z, R) { const L = []; if (hundido) { for (let j = 3; j < nv; j += 5) for (let i = 3; i < nu; i += 5) if (en(i, j)) { const [a, b] = V2(i, j); if (Math.hypot(a - x, b - y) < R) L.push([ruido(i, j, 44), a, b, suelo + Math.min(3, .4 + plantas * .4)]); } return L.sort((a, b) => a[0] - b[0]).slice(0, 14).map(q => q.slice(1)); } for (let f = 0; f < plantas; f++) { const h = f ? zl(f) + .2 : suelo + .04; if (!abierta(f) || h < z - R - 7 || h > z + R * .7) continue; for (let j = 1; j < nv; j += 3) for (let i = 1; i < nu; i += 3) { if (!en(i, j) || f && !losa[f][j * nu + i]) continue; const [a, b] = V2(i, j); if (Math.hypot(a - x, b - y) < R && (f + 1 <= plantas && !losa[f + 1][j * nu + i] || esferas.some(e => Math.hypot(a - e[0], b - e[1], Math.max(0, Math.abs(h + 1 - e[2]) - 1)) < e[3] + 1.2))) L.push([ruido(i, j, f + 40), a, b, h]); } } return L.sort((a, b) => a[0] - b[0]).slice(0, 14).map(q => q.slice(1)); },
    // Pinta con cara(q, normal, color, pieza): q, cuatro puntos [x, y, z]; ajeno(x, y): si ahí hay otro volumen
    emite(...q) { for (const _ of this.emiteA(...q)); }, // de una vez; emiteA, a trozos
    *emiteA(cara, ajeno, zCalle, simple = false) { // simple: para la versión lejana, sin tabiques, cantos ni cascotes sueltos
      const V = (i, j, z) => [X(i, j), Y(i, j), z], nA = [tx, ty, 0], nB = [-ty, tx, 0], neg = n => n.map(v => -v), arr = [0, 0, 1], aba = [0, 0, -1];
      const caja = (c, e, f, g, col, pz) => { for (const [u, v, w] of [[e, f, g], [f, g, e], [g, e, f]]) for (const s of [1, -1]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.map((o, i) => o + s * w[i] + a * (s > 0 ? 1 : -1) * u[i] + b * v[i])), l = Math.hypot(...w) || 1; cara(q, w.map(t => s * t / l), col, pz); } };
      if (!hundido) {
        // Luz de cada punto de un forjado: 1 al aire, 2 junto al borde de lo que lo tapa, 3 tapado
        const LUZ = [0, 1.45, .8, .42], sombra = (g, f) => { const o = new Uint8Array(N), t = losa[f + 1]; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const c = j * nu + i; if (!g[c]) continue; if (!t || !t[c]) { o[c] = 1; continue; } o[c] = 3; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (en(i + a, j + b) && !t[c + a + b * nu]) o[c] = 2; } return o; };
        if (abierta(0)) for (const [i, j, a, b] of rectangulos(dentro, nu, nv)) cara([V(i, j, suelo + .04), V(a, j, suelo + .04), V(a, b, suelo + .04), V(i, b, suelo + .04)], arr, SOLADO[1].map(v => v * .7), 'ciego');
        for (let f = 1; f <= plantas; f++) { if (!abierta(f - 1) && !(f < plantas && abierta(f))) continue; yield; const g = losa[f], za = zl(f) - .05, zb = za + GRUESO, hay = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && g[j * nu + i];
          for (const [i, j, a, b, q] of rectangulos(simple ? g : sombra(g, f), nu, nv)) cara([V(i, j, zb), V(a, j, zb), V(a, b, zb), V(i, b, zb)], arr, (f === plantas ? HORMIGON.map(v => v * .8) : SOLADO[(f + k) % 3]).map(v => v * LUZ[q]), 'ciego');
          if (!simple) for (const [i, j, a, b] of rectangulos(g, nu, nv)) { cara([V(i, b, za), V(a, b, za), V(a, j, za), V(i, j, za)], aba, HORMIGON.map(v => v * .62), 'ciego'); }
          if (simple) continue;
          // canto: solo donde el forjado está cortado, o donde ya no hay fachada que lo tape
          const corta = (i, j, a, b) => hay(i, j) && !hay(i + a, j + b) && (en(i + a, j + b) || !(vivo[f - 1][j * nu + i] && (f === plantas || vivo[f][j * nu + i])));
          for (const [a, b, n] of [[0, 1, nB], [0, -1, neg(nB)]]) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) if (corta(i, j, a, b)) { let e = i; while (corta(e, j, a, b)) e++; const y = j + (b > 0); cara(b > 0 ? [V(e, y, za), V(i, y, za), V(i, y, zb), V(e, y, zb)] : [V(i, y, za), V(e, y, za), V(e, y, zb), V(i, y, zb)], n, CANTO, 'canto'); i = e; }
          for (const [a, b, n] of [[1, 0, nA], [-1, 0, neg(nA)]]) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) if (corta(i, j, a, b)) { let e = j; while (corta(i, e, a, b)) e++; const x = i + (a > 0); cara(a > 0 ? [V(x, j, za), V(x, e, za), V(x, e, zb), V(x, j, zb)] : [V(x, e, za), V(x, j, za), V(x, j, zb), V(x, e, zb)], n, CANTO, 'canto'); j = e; }
          // pedazos que cuelgan del borde, sujetos por la armadura
          for (let j = 2; j < nv - 2; j++) for (let i = 2; i < nu - 2; i++) { if (!hay(i, j) || ruido(i, j, f * 7 + k) > .035) continue; const s = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => en(i + a, j + b) && !hay(i + a, j + b) && !hay(i + 3 * a, j + 3 * b)); if (!s) continue; const l = .5 + ruido(i, j, 2) * .7, an = .7 + ruido(i, j, 3) * .6, d = s[0] ? nA.map(v => v * s[0]) : nB.map(v => v * s[1]), w = s[0] ? nB : nA, c = V(i + .5 + s[0] * .5, j + .5 + s[1] * .5, za + .1), e = [d[0] * Math.cos(an) * l, d[1] * Math.cos(an) * l, -Math.sin(an) * l], g = [d[0] * Math.sin(an) * .1, d[1] * Math.sin(an) * .1, Math.cos(an) * .1], y = w.map(v => v * (.4 + ruido(i, j, 4) * .7)); const zurdo = (e[0] * y[1] - e[1] * y[0]) * g[2] + (e[1] * y[2] - e[2] * y[1]) * g[0] + (e[2] * y[0] - e[0] * y[2]) * g[1] < 0; caja(c.map((v, q) => v + e[q]), e, zurdo ? y.map(v => -v) : y, g, HORMIGON, 'canto'); } }
        // cascotes sueltos en los suelos abiertos: pirámides de tres caras, cerca del agujero
        if (!simple) for (let f = 0, n = 0; f < plantas; f++) { if (!abierta(f)) continue; const h = f ? zl(f) + .2 : suelo + .04; for (let j = 2; j < nv - 2 && n < 160; j++) for (let i = 2; i < nu - 2; i++) { if (ruido(i, j, f * 5 + k + 60) > .03 || !en(i - 2, j - 2) || !en(i + 2, j + 2) || !en(i - 2, j + 2) || !en(i + 2, j - 2) || f && !losa[f][j * nu + i]) continue; const [x, y] = V2(i, j); if (!esferas.some(e => Math.hypot(x - e[0], y - e[1], Math.max(0, Math.abs(h + 1 - e[2]) - 1)) < e[3] + 3)) continue; n++;
          const r = .14 + ruido(i, j, 61) ** 2 * .34, a0 = ruido(i, j, 62) * 6.28, P = [0, 1, 2].map(c => [x + Math.cos(a0 + c * 2.09) * r * (.7 + .6 * ruido(i, j, 63 + c)), y + Math.sin(a0 + c * 2.09) * r * (.7 + .6 * ruido(i, j, 63 + c)), h]), t = [x, y, h + r * (.5 + .7 * ruido(i, j, 67))], col = ruido(i, j, 68) < .4 ? LADRILLO : HORMIGON;
          for (let c = 0; c < 3; c++) { const A1 = P[c], B1 = P[(c + 1) % 3], u = B1.map((v, q) => v - A1[q]), w = t.map((v, q) => v - A1[q]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m) || 1; cara([A1, B1, t, t], m.map(v => v / l), col, 'ciego'); } } }
        // tabiques en dos sentidos, con puertas; cada uno se apoya en su forjado
        const filas = Math.round(p.planta / G);
        if (!simple) for (let s = 0; s < plantas; s++) { if (!abierta(s)) continue; yield; const zb = zl(s) + (s ? .2 : .04), alto = s ? filas - 1 : Math.round(p.bajo / G) - 1; for (const [nc, largoC, otro] of [[nu, nv, 1], [nv, nu, 0]]) for (let c = PASO; c < nc - 6; c += PASO) { const g = new Uint8Array(largoC * alto);
          for (let q = 0; q < largoC; q++) { const [i, j] = otro ? [c, q] : [q, c]; if (!en(i, j) || s && !losa[s][j * nu + i]) continue; const puerta = q % (PASO * 2) > 6 && q % (PASO * 2) < 11, limite = losa[s + 1][j * nu + i] ? alto : Math.max(0, Math.floor(alto * (suave(q / 5, s, sem) * 1.3 - .25))); for (let r = 0; r < limite; r++) if (!(puerta && r < 8) && !ve(i, j, zb + (r + .5) * G)) g[r * largoC + q] = losa[s + 1][j * nu + i] ? 2 : 1; }
          for (const [a, r, b, t, tapa] of rectangulos(g, largoC, alto)) { const luz = tapa === 1 ? 1.15 : .6; const za = zb + r * G, zt = zb + t * G, u = (q, z) => otro ? V(c, q, z) : V(q, c, z), n = otro ? nA : neg(nB), col = PARED[(s * 3 + c + k) % 5], q = [u(a, za), u(b, za), u(b, zt), u(a, zt)]; cara(q, n, col.map(v => v * luz), 'ciego'); cara([q[1], q[0], q[3], q[2]], neg(n), PARED[(s * 3 + c + k + 2) % 5].map(v => v * luz), 'ciego'); } } } }
      // Escombro: lo que ha caído, repartido alrededor. Sale a la calle, pero no entra en el vecino
      yield; const D = 3, M = 18, w = Math.ceil((nu + 2 * M) / D), l = Math.ceil((nv + 2 * M) / D), falta = new Float32Array(w * l); let algo = 0; for (let b = 0; b < l; b++) for (let a = 0; a < w; a++) { const i = a * D - M + 1, j = b * D - M + 1; if (en(i, j)) { falta[b * w + a] = cayo(i, j); algo += falta[b * w + a]; } } if (!algo) return;
      const R = 4, H = new Float32Array((w + 1) * (l + 1)); for (let b = 0; b <= l; b++) for (let a = 0; a <= w; a++) { let s = 0, q = 0; for (let y = -R; y < R; y++) for (let x = -R; x < R; x++) { const d = Math.hypot(x + .5, y + .5); if (d > R) continue; const e = 1 - d / (R + .5); q += e; if (a + x >= 0 && b + y >= 0 && a + x < w && b + y < l) s += e * falta[(b + y) * w + a + x]; } const i = a * D - M, j = b * D - M, bruto = s / q * .62; if (bruto < .12 || a === 0 || b === 0 || a === w || b === l) continue; if (!en(i, j) && ajeno(X(i, j), Y(i, j))) { H[b * (w + 1) + a] = -9; continue; } H[b * (w + 1) + a] = Math.max(.1, Math.round((bruto * (.65 + .7 * suave(a / 2, b / 2, sem)) + (ruido(a, b, sem) - .5) * .5 * Math.min(1, bruto)) / G) * G); }
      for (let b = 0; b < l; b++) for (let a = 0; a < w; a++) { const z = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([x, y]) => H[y * (w + 1) + x]); if (Math.min(...z) < 0 || Math.max(...z) < .1) continue; const q = z.map((v, c) => { const x = a + (c === 1 || c === 2), y = b + (c > 1), i = x * D - M, j = y * D - M; return V(i, j, (en(i, j) ? suelo : zCalle) - .12 + v); }), u = q[1].map((v, c) => v - q[0][c]), t = q[3].map((v, c) => v - q[0][c]), n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], e = Math.hypot(...n); cara(q, n.map(v => v / e), HORMIGON.map(v => v * (.8 + .3 * ruido(a, b, 5))), 'escombro', ruido(a, b, 6));
        // losas partidas y vigas clavadas en el montón
        const alt = Math.min(...z); if (!simple && alt > .5 && ruido(a, b, sem + 9) < (hundido ? .13 : .06)) { const an = ruido(a, b, 11) * 6.28, inc = (ruido(a, b, 12) - .3) * 1.1, viga = ruido(a, b, 13) < .3, e1 = viga ? 1.5 + ruido(a, b, 14) : .6 + ruido(a, b, 14) * 1.1, e2 = viga ? .1 : .4 + ruido(a, b, 15) * .8, ca = Math.cos(an), sa = Math.sin(an), ci = Math.cos(inc), si = Math.sin(inc), c = V(a * D - M + 1.5, b * D - M + 1.5, suelo + alt + .15); caja(c, [ca * ci * e1, sa * ci * e1, si * e1], [-sa * e2, ca * e2, 0], [-ca * si * .12, -sa * si * .12, ci * .12], viga ? MADERA : ruido(a, b, 16) < .3 ? SOLADO[k % 3] : HORMIGON, viga ? 'ciego' : 'canto'); } }
    } };
}

// superficie de la planta sin tener que resolver el volumen
const planta = l => Math.abs(l.reduce((s, { a, b }) => s + a[0] * b[1] - b[0] * a[1], 0)) / 2;
// ¿Es demasiado alta para lo estrecha que es? Sola no se tendría en pie
export const esbelta = l => { const s = planta(l), w = Math.min(Math.sqrt(s), s / Math.max(...l.map(largo))); return s < 60 && l[0].h - l[0].suelo > 3.5 * w; }; // de 60 m² para arriba ya es un cuerpo de edificio
// Qué otras partes toca, y por dónde: { k, h, x, y }
function pegados(l, muros) { const R = []; for (const m of l) { const L = largo(m), x0 = Math.min(m.a[0], m.b[0]) - .4, x1 = Math.max(m.a[0], m.b[0]) + .4, y0 = Math.min(m.a[1], m.b[1]) - .4, y1 = Math.max(m.a[1], m.b[1]) + .4, cerca = muros.filter(o => o.k !== m.k && Math.min(o.a[0], o.b[0]) < x1 && Math.max(o.a[0], o.b[0]) > x0 && Math.min(o.a[1], o.b[1]) < y1 && Math.max(o.a[1], o.b[1]) > y0); if (!cerca.length) continue; for (let u = Math.min(.5, L / 2); u < L; u += 1.5) { const x = m.a[0] + (m.b[0] - m.a[0]) * u / L, y = m.a[1] + (m.b[1] - m.a[1]) * u / L; for (const o of cerca) { const K = largo(o), a = (o.b[0] - o.a[0]) / K, b = (o.b[1] - o.a[1]) / K, t = (x - o.a[0]) * a + (y - o.a[1]) * b; if (t < -.1 || t > K + .1 || Math.abs((y - o.a[1]) * a - (x - o.a[0]) * b) > .3) continue; if (!R.some(q => q.k === o.k && Math.hypot(q.x - x, q.y - y) < .1)) R.push({ k: o.k, h: o.h, x, y }); } } } return R; }
// Hasta qué altura está arropada cada parte estrecha en un tercio de su contorno (por una esquina no vale). alto(q): lo que queda en pie del vecino en ese punto
function tercio(q, alto) { const sitio = new Map(); for (const o of q.c) { const c = o.x.toFixed(1) + ',' + o.y.toFixed(1); sitio.set(c, Math.max(sitio.get(c) ?? q.suelo, Math.min(q.h, alto(o)))); } const v = [...sitio.values()].sort((a, b) => b - a); return v[Math.floor(v.length / 3)]; }
function niveles(f, alto) { const n = new Map([...f].map(([k, q]) => [k, q.nucleo ? 1e9 : q.suelo])), fijo = new Map(); for (const q of f.values()) for (const o of q.c) fijo.set(o, alto(o));
  for (let otra = true; otra;) { otra = false; for (const [k, q] of f) { if (q.nucleo) continue; const z = tercio(q, o => Math.min(fijo.get(o), n.get(o.k) ?? 1e9)); if (z > n.get(k) + .01) { n.set(k, z); otra = true; } } } return n; }
// Resuelve los edificios tocados por esferas nuevas. danos.vol: volumen resuelto por m.k. Si se hunde la mitad de un edificio, cae entero. Devuelve los muros que hay que repintar
export function derriba(...q) { const g = derribaA(...q); for (;;) { const r = g.next(); if (r.done) return r.value; } }
// Lo mismo a trozos: se para entre volumen y volumen, para repartirlo entre cuadros
export function* derribaA(p, muros, danos) {
  danos.vol ??= new Map(); const T = new Set(), porE = new Map(); for (const m of muros) { if (!porE.has(m.e)) porE.set(m.e, new Map()); const V = porE.get(m.e); V.has(m.k) ? V.get(m.k).push(m) : V.set(m.k, [m]); }
  for (const V of porE.values()) { const mios = new Map([...V].map(([k, l]) => [k, tocan(l, danos.esferas)])); if (![...mios.values()].some(l => l.length)) continue; const nuevos = new Set();
    for (const [k, l] of V) { const e = mios.get(k), ya = danos.vol.get(k); if (!e.length || ya && (ya.n === e.length || ya.hundido)) continue; yield; const v = volumen(p, l, e, false, ya?.tope); v.n = e.length; danos.vol.set(k, v); nuevos.add(k); }
    let peso = 0, caido = 0; for (const [k, l] of V) { const v = danos.vol.get(k), m2 = (v ? v.m2 : planta(l)) * l[0].p; peso += m2; if (v?.hundido) caido += m2; }
    if (caido > peso * .5) for (const [k, l] of V) if (!danos.vol.get(k)?.hundido) { yield; const v = volumen(p, l, mios.get(k), true); v.n = mios.get(k).length; danos.vol.set(k, v); nuevos.add(k); }
    for (const k of nuevos) for (const m of V.get(k)) if (danos.vol.get(k).alcanza(m)) T.add(m); }
  // Huecos de ascensor, escaleras y demás partes altas y estrechas: se apoyan en lo que tienen al lado, y caen con ello
  // El apoyo se reparte desde los cuerpos anchos hacia las estrechas; así dos torrecillas no se sostienen entre sí
  if (![...danos.vol.values()].some(v => v.arrastra)) return T; const porK = new Map(); for (const m of muros) porK.has(m.k) ? porK.get(m.k).push(m) : porK.set(m.k, [m]);
  const F = (danos.finas ??= new Map()), clave = muros[0].k; if (!F.has(clave)) { const f = new Map(); for (const [k, l] of porK) if (esbelta(l)) { const c = pegados(l, muros); if (c.length) f.set(k, { c, m2: planta(l), suelo: l[0].suelo, h: l[0].h }); yield; }
    let n; for (;;) { n = niveles(f, q => q.h); const solas = [...f].filter(([k, q]) => !q.nucleo && n.get(k) < q.suelo + (q.h - q.suelo) * .5); if (!solas.length) break; solas.reduce((a, b) => b[1].m2 > a[1].m2 ? b : a)[1].nucleo = true; } // la mayor de las que nadie arropa es el cuerpo de las demás
    for (const [k, q] of f) q.antes = q.nucleo ? tercio(q, o => o.h) : n.get(k); F.set(clave, f); }
  const f = F.get(clave), queda = q => danos.vol.get(q.k)?.altoEn(q.x, q.y) ?? q.h, tumba = function* (k, q, z) { const l = porK.get(k), ya = danos.vol.get(k); if (ya?.hundido || z > q.antes - p.planta) return; const tope = z < q.suelo + p.bajo ? 0 : 1 + Math.floor((z - q.suelo - p.bajo + .1) / p.planta); if (tope >= Math.min(l[0].p, ya?.tope ?? 99)) return; yield;
    const e = tocan(l, danos.esferas), v = volumen(p, l, e, false, tope); v.n = e.length; danos.vol.set(k, v); for (const m of l) T.add(m); };
  for (const [k, q] of f) if (q.nucleo) yield* tumba(k, q, tercio(q, queda)); // un núcleo cae si ha caído de verdad lo que tenía alrededor
  const n = niveles(f, queda); for (const [k, q] of f) if (!q.nucleo) yield* tumba(k, q, n.get(k));
  for (const [k, q] of f) if (q.nucleo) yield* tumba(k, q, tercio(q, queda));
  return T;
}
