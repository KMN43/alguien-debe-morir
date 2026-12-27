// Relieve: plano en metros → altura de cada casilla. Cava, echa la tierra a los lados y comprueba que cuadre. No sabe de colores.
import { SUELOS, PERDIDA, BERMA } from './fortificaciones-recetas.js';
import { RODADAS } from './fortificaciones-detalles.js';
export const M = { SUELO: 0, TIERRA: 1, PARED: 2, FONDO: 3, MADERA: 4, SACO: 5, METAL: 6, AGUA: 7, CAJA: 8, OSCURO: 9, OLIVA: 10, PISADO: 11, LONA: 12, BASURA: 13, VAINA: 14, RAMA: 15, OXIDO: 16 };
const lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function ruido(x, y) { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (hash(a, b) * (1 - s) + hash(a + 1, b) * s) * (1 - t) + (hash(a, b + 1) * (1 - s) + hash(a + 1, b + 1) * s) * t; }
const DETALLE = new Set(['basura', 'casquillo', 'vaina', 'tubo', 'tabla', 'metralla', 'bidon', 'cajon', 'rama', 'lona']);
const CRESTA = .4;   // la cima cae más cerca de la zanja
const perfil = t => t <= 0 || t >= 1 ? 0 : t < CRESTA ? 1 - ((CRESTA - t) / CRESTA) ** 2 : 1 - ((t - CRESTA) / (1 - CRESTA)) ** 2;   // área = 2/3 · ancho · alto
export const montonDe = (area, k) => { const alto = Math.sqrt(Math.max(0, area) * 1.5 / k); return { alto, ancho: alto * k }; };   // la altura sale del volumen
function difumina(a, w, h, n) { for (let k = 0; k < n; k++) { const b = a.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; a[i] = (b[i] * 4 + (b[i - 1] + b[i + 1] + b[i - w] + b[i + w]) * 2 + b[i - w - 1] + b[i - w + 1] + b[i + w - 1] + b[i + w + 1]) / 16; } } }

// Trozo de un plano grande: mismas coordenadas, solo lo que toca la ventana [x0, y0, x1, y1] (metros). Los trozos vecinos casan si comparten P.ajuste.
export function ventana(P, x0, y0, x1, y1, mpp = .25) { x0 = Math.round(x0 / mpp) * mpp; y0 = Math.round(y0 / mpp) * mpp; const G = 16, cerca = (x, y, r = 0) => x > x0 - G - r && y > y0 - G - r && x < x1 + G + r && y < y1 + G + r, roza = Z => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of Z.pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return c > x0 - G && a < x1 + G && d > y0 - G && b < y1 + G; };
  const O = { ...P, orig: [x0, y0], tam: [x1 - x0, y1 - y0] }; for (const k of ['zanjas', 'rodadas']) O[k] = P[k].map((Z, id) => ({ ...Z, id: Z.id ?? id })).filter(roza); O.pozos = P.pozos.map((Q, id) => ({ ...Q, id: Q.id ?? id }));
  for (const k of ['pozos', 'techos', 'aspilleras', 'objetos', 'redes', 'crateres', 'derrumbes', 'manchas', 'focos']) O[k] = O[k].filter(q => cerca(q.x, q.y, k === 'crateres' ? q.radio * 2.4 : 0)); return O; }

export function relieve(P, mpp = .25) {
  const [OX, OY] = P.orig || [0, 0], CX = Math.round(OX / mpp), CY = Math.round(OY / mpp);   // origen, en metros y en casillas
  const w = Math.round(P.tam[0] / mpp), h = Math.round(P.tam[1] / mpp), n = w * h, S = SUELOS[P.suelo], sal = P.semilla * 7.3;
  const hoyo = new Float32Array(n), dist = new Float32Array(n).fill(99), tierra = new Float32Array(n), polvo = new Float32Array(n), z = new Float32Array(n), mat = new Uint8Array(n), tono = new Float32Array(n), red = new Uint8Array(n), techo = new Float32Array(n), cuenco = new Uint8Array(n), vuela = new Uint8Array(n);   // vuela: un tubo en el aire, con suelo debajo
  const talud = S.talud * (P.forma === 'tendido' ? 2 : 1), util = S.esponja * (1 - PERDIDA);
  const zona = (x0, y0, x1, y1, f) => { for (let y = Math.max(0, Math.floor(y0 / mpp) - CY); y < Math.min(h, Math.ceil(y1 / mpp) - CY); y++) for (let x = Math.max(0, Math.floor(x0 / mpp) - CX); x < Math.min(w, Math.ceil(x1 / mpp) - CX); x++) f(y * w + x, (x + CX + .5) * mpp, (y + CY + .5) * mpp); };
  // montones: cada lado tiene los suyos, y a ratos uno recibe más que el otro
  const reparto = (s, lado, id, clase) => { if (P.forma === 'continuo' || clase === 'antitanque') return .92 + .16 * ruido(s / 3 + id * 31, sal + lado * 9); const u = ruido(s / 9 + id * 17, sal) - .5, m = ruido(s / 2.4 + id * 31, sal + lado * 13); return P.forma === 'tendido' ? (1 + u * lado * .5) * (.75 + .5 * m) : Math.max(.06, (1 + u * lado * 1.7) * (.08 + 1.85 * m * m * (3 - 2 * m))); };
  const echa = (i, X, Y, d, area) => { const m = montonDe(area, talud), an = m.ancho * (.86 + .28 * ruido(X * 1.1 + sal, Y * 1.1)), v = m.alto * perfil((d - BERMA) / an); if (v > tierra[i]) tierra[i] = v; const q = lim(1 - (d - BERMA - an) / 1.6) * .8; if (d > 0 && q > polvo[i]) polvo[i] = q; };
  const cava = (i, d, prof, caida) => { if (d < dist[i]) dist[i] = d; if (d < 0) { const v = prof * lim(-d / caida, 0, 1); if (v > hoyo[i]) hoyo[i] = v; } };
  // 1. zanjas
  const D = new Float32Array(n), Sx = new Float32Array(n), Ld = new Int8Array(n);
  P.zanjas.forEach((Z, orden) => { const id = Z.id ?? orden; let s0 = 0, b = [1e9, 1e9, -1e9, -1e9]; const R = 6.5 + Z.arriba, area = (Z.arriba + Z.abajo) / 2 * Z.prof * util, caida = (Z.arriba - Z.abajo) / 2, rep = Z.reparto ?? (Z.clase === 'comunicacion' ? .5 : P.reparto), LT = Z.pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - Z.pts[i - 1][0], p[1] - Z.pts[i - 1][1]) : 0, 0);
    for (const [x, y] of Z.pts) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; zona(b[0] - R, b[1] - R, b[2] + R, b[3] + R, i => { D[i] = 99; });
    for (let k = 1; k < Z.pts.length; k++) { const [ax, ay] = Z.pts[k - 1], [bx, by] = Z.pts[k], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 1e-6) continue;
      zona(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, (i, X, Y) => { const t = lim(((X - ax) * dx + (Y - ay) * dy) / (L * L)), q = Math.hypot(X - ax - dx * t, Y - ay - dy * t); if (q < D[i]) { D[i] = q; Sx[i] = s0 + t * L; Ld[i] = (X - ax) * dy - (Y - ay) * dx > 0 ? 1 : -1; } }); s0 += L; }
    const [ri, rf] = Z.rampa || [0, 0];
    zona(b[0] - R, b[1] - R, b[2] + R, b[3] + R, (i, X, Y) => { if (D[i] > R) return; const s = Sx[i], f = Math.min(ri ? lim(s / ri) : 1, rf ? lim((LT - s) / rf) : 1), d = D[i] - Z.arriba / 2 + (ruido(X * 1.7 + sal, Y * 1.7) - .5) * .22;
      if (f > .04) cava(i, d, Z.prof * f, caida); if (d > 0) echa(i, X, Y, d, area * f * (Ld[i] > 0 ? 2 * rep : 2 * (1 - rep)) / 2 * reparto(s, Ld[i], id, Z.clase)); }); });
  // 2. pozos
  P.pozos.forEach((Q, orden) => { const id = Q.id ?? orden, ux = Math.sin(Q.ang), uy = -Math.cos(Q.ang), circ = Q.forma === 'circ', a = circ ? Q.radio : Q.ancho / 2, f = circ ? Q.radio : Q.fondo / 2, R = Math.max(a, f) + 7, ap = circ ? Math.PI * a * a : 4 * a * f, per = circ ? 2 * Math.PI * a : 4 * (a + f), pm = (Q.pesos[0] + 2 * Q.pesos[1] + Q.pesos[2]) / 4 || 1, vol = ap * Q.prof * (Q.rampa ? 1 - Q.rampa / Q.fondo / 2 : 1) * .92 * util;
    let ar = vol / per; for (let k = 0; k < 6; k++) ar = vol / (per + 2 * Math.PI * (BERMA + montonDe(ar, talud).ancho * .45)); ar = Math.min(ar / pm, 3);
    zona(Q.x - R * 1.4, Q.y - R * 1.4, Q.x + R * 1.4, Q.y + R * 1.4, (i, X, Y) => { const rx = X - Q.x, ry = Y - Q.y, v = rx * ux + ry * uy, l = -rx * uy + ry * ux, qa = Math.abs(l) - a, qf = Math.abs(v) - f; let d = circ ? Math.hypot(rx, ry) - a : Math.hypot(Math.max(qa, 0), Math.max(qf, 0)) + Math.min(Math.max(qa, qf), 0); d += (ruido(X * 1.7 + sal, Y * 1.7 + 40) - .5) * .25; if (d > 7) return;
      cava(i, d, Q.prof * (Q.rampa ? lim((v + f) / Q.rampa) : 1), circ ? .3 : .22); if (d <= 0) return; const th = Math.atan2(l, v), c = Math.cos(th), p = c > 0 ? Q.pesos[1] + (Q.pesos[0] - Q.pesos[1]) * c * c : Q.pesos[1] + (Q.pesos[2] - Q.pesos[1]) * c * c;
      let g = 1; if (Q.hueco) { let q = Math.abs(((th - Q.hueco.ang) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); g = lim((q - Q.hueco.ancho) / .25); } if (Q.rampa && v < -f) g = 0;
      echa(i, X, Y, d, ar * p * g * (P.forma === 'montones' ? .55 + .9 * ruido(th * 2.2 + id * 9 + 20, sal) : 1)); }); });
  // 3. la tierra no cae dentro de otra zanja, ni tapa las aspilleras
  for (let i = 0; i < n; i++) { const c = lim(dist[i] / BERMA); if (c < 1) tierra[i] *= c * c; }
  let volAsp = 0;
  for (const A of P.aspilleras) { const ux = Math.sin(A.ang), uy = -Math.cos(A.ang), R = A.largo; zona(A.x - R, A.y - R, A.x + R, A.y + R, (i, X, Y) => { const v = (X - A.x) * ux + (Y - A.y) * uy, l = Math.abs(-(X - A.x) * uy + (Y - A.y) * ux), an = A.ancho / 2 + (v + A.largo / 2) * (A.abre || .12); if (Math.abs(v) < A.largo / 2 && l < an + .3) { const k = Math.min(tierra[i], .1 + .25 * lim((l - an + .15) / .45)); volAsp += tierra[i] - k; tierra[i] = k; } }); }
  // 4. cuentas: lo excavado por lo que esponja, menos lo que se pierde, tiene que estar encima
  const mm = mpp * mpp; let exc = 0, lados = 0, tejas = 0; for (let i = 0; i < n; i++) { exc += hoyo[i]; lados += tierra[i]; } exc *= mm; lados *= mm;
  for (const T of P.techos) { const ux = Math.sin(T.ang), uy = -Math.cos(T.ang), a = T.ancho / 2, f = T.fondo / 2, R = Math.hypot(a, f) + .5; zona(T.x - R, T.y - R, T.x + R, T.y + R, (i, X, Y) => { const v = (X - T.x) * ux + (Y - T.y) * uy, l = -(X - T.x) * uy + (Y - T.y) * ux, q = ((Math.abs(l) / a) ** 3 + (Math.abs(v) / f) ** 3) ** (1 / 3) + (ruido(X * 1.5 + sal, Y * 1.5 + 80) - .5) * .16; if (q > 1) return;
      if (T.boca && v > f - 1.5 && Math.abs(l) < T.boca / 2) return;   // la boca queda abierta
      const viga = T.boca && v > f - 1.85 && Math.abs(l) < T.boca / 2 + .35, alt = viga ? .22 : T.ligero ? .2 + T.alto * (1 - q * q) : .15 + T.alto * (1 - q ** 3) * (.75 + .5 * ruido(X * .9 + 7, Y * .9 + sal)); const canto = !viga && !!T.troncos && Math.floor((l + 50) / .5) % 2 === 0 && ruido(l * .8 + 3, v * 1.4 + sal) > .45;
      tejas += Math.max(0, alt - .15 - tierra[i]) * mm; techo[i] = Math.max(alt, tierra[i]); mat[i] = viga || canto || (T.ligero && hash(i % w + CX >> 1, 3) < .55) ? M.MADERA : M.TIERRA; if (!canto) tono[i] = viga ? .4 : 0; }); }
  const quiere = Math.max(0, exc * util - tejas), F = P.ajuste ?? (lados ? quiere / lados : 1); for (let i = 0; i < n; i++) tierra[i] *= F;
  const cuentas = { excavado: exc, suelta: exc * S.esponja, lados: lados * F, techos: tejas, esparcida: exc * S.esponja * PERDIDA, ajuste: F };
  // 5. terrones y edad: se asienta, se escurre y la zanja se cierra
  const e = P.edad || 0; if (e) { difumina(tierra, w, h, Math.round(e * 14 * (.25 / mpp))); for (let i = 0; i < n; i++) { tierra[i] *= 1 - .3 * e; hoyo[i] *= 1 - .28 * e; } difumina(hoyo, w, h, Math.round(e * 3 * (.25 / mpp))); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, t = tierra[i], X = (x + CX) * mpp, Y = (y + CY) * mpp;
    if (techo[i]) { z[i] = techo[i]; continue; } if (hoyo[i] > .06) { z[i] = -hoyo[i]; mat[i] = M.PARED; } else { z[i] = t > .04 ? t + (ruido(X * 2.1 + sal, Y * 2.1) - .5) * .16 * lim(t * 4) * (1 - e * .6) : 0; if (t > .07) mat[i] = M.TIERRA; } }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (mat[i] === M.PARED && hoyo[i] > .35 && Math.abs(hoyo[i + 1] - hoyo[i - 1]) + Math.abs(hoyo[i + w] - hoyo[i - w]) < .3 * mpp / .25) mat[i] = P.agua && hoyo[i] > .6 ? M.AGUA : M.FONDO; }
  // 6. desprendimientos: la pared cae dentro y deja un bocado
  for (const Q of P.derrumbes) zona(Q.x - Q.radio * 1.4, Q.y - Q.radio * 1.4, Q.x + Q.radio * 1.4, Q.y + Q.radio * 1.4, (i, X, Y) => { const q = Math.hypot(X - Q.x, Y - Q.y) / Q.radio + (ruido(X * 2.3, Y * 2.3 + sal) - .5) * .5; if (q > 1 || techo[i]) return; const v = -.75 + .55 * (1 - q); if (z[i] < v) { z[i] = v; mat[i] = M.TIERRA; tono[i] = .35; } else if (z[i] > -.2 && dist[i] < .5) { z[i] = Math.min(z[i], -.3 * (1 - q)); mat[i] = M.TIERRA; tono[i] = .2; } });
  // 7a. rodadas: cada pasada se desvía un poco de la anterior; hunde, saca reborde y ensucia toda la franja
  const pisoteo = new Float32Array(n), blando = P.agua ? 2 : P.suelo === 'negra' ? 1.4 : 1;
  for (const Q of P.rodadas) { const T = RODADAS[Q.tipo], hondo = Math.min(.3, T.hondo * blando);
    for (let v = 0; v < Q.pasadas; v++) { let s = 0; for (let k = 1; k < Q.pts.length; k++) { const [ax, ay] = Q.pts[k - 1], [bx, by] = Q.pts[k], L = Math.hypot(bx - ax, by - ay); if (!L) continue; const nx = -(by - ay) / L, ny = (bx - ax) / L;
      for (let t = 0; t < L; t += mpp * .6) { const S0 = s + t, des = (ruido(S0 / 11 + v * 40, Q.sal) - .5) * (v ? 3.4 : .8); for (let q = -T.via / 2 - T.huella - .5; q <= T.via / 2 + T.huella + .5; q += mpp * .6) { const X = ax + (bx - ax) * t / L + nx * (q + des), Y = ay + (by - ay) * t / L + ny * (q + des), xi = Math.floor(X / mpp) - CX, yi = Math.floor(Y / mpp) - CY; if (xi < 0 || yi < 0 || xi >= w || yi >= h) continue; const i = yi * w + xi; if (hoyo[i] > .06 || techo[i] || tierra[i] > .3 || z[i] < -.35) continue;
          const d = Math.abs(Math.abs(q) - T.via / 2) - T.huella / 2; pisoteo[i] = Math.max(pisoteo[i], .32 + .1 * v); if (d < 0) { const ru = .6 + .6 * ruido(S0 * .5, Q.sal + v); z[i] = Math.min(z[i], -hondo * ru); tono[i] = T.tacos && Math.floor(S0 / .5) % 2 ? .9 : .5; mat[i] = P.agua && hondo * ru > .19 && ruido(X * .5, Y * .5 + 3) > .45 ? M.AGUA : M.PISADO; } else if (d < .3 && mat[i] === M.SUELO) z[i] = Math.max(z[i], hondo * .55); } } s += L; } } }
  const ceniza = new Float32Array(n); for (const Q of P.manchas) zona(Q.x - Q.radio * 1.4, Q.y - Q.radio * 1.4, Q.x + Q.radio * 1.4, Q.y + Q.radio * 1.4, (i, X, Y) => { const q = Math.hypot(X - Q.x, Y - Q.y) / Q.radio + (ruido(X * .9, Y * .9 + sal) - .5) * .8, a = Q.t === 'ceniza' ? ceniza : pisoteo; a[i] = Math.max(a[i], lim(1.5 - q * 1.5) * (Q.t === 'ceniza' ? 1 : .6)); });
  // 7. impactos: el hoyo se lleva el terraplén, tapa la zanja y deja su propio anillo
  for (const c of P.crateres) { const R = c.radio, G = R * 2.4, hondo = R * .36; zona(c.x - G, c.y - G, c.x + G, c.y + G, (i, X, Y) => { const dx = X - c.x, dy = Y - c.y, q = Math.hypot(dx, dy) / R + (ruido(X * 1.3 + sal, Y * 1.3 + 9) - .5) * .35, an = Math.atan2(dy, dx), rayo = ruido(an * 3 + 30, c.x); if (q > 2.2) return;
      if (techo[i] && R < 2) { if (q < 1) { z[i] -= .25 * (1 - q); tono[i] = .3; } return; }   // un techo aguanta lo pequeño
      if (q < 1) { const v = -hondo * (1 - q * q); z[i] = Math.max(v - .15, z[i] < v ? z[i] * .25 + v * .75 : v); mat[i] = M.TIERRA; tono[i] = .3 * (1 - q); techo[i] = 0; cuenco[i] = 1; dist[i] = Math.min(dist[i], (q - 1) * R); }   // abierto: la luz entra
      else { const an2 = hondo * .42 * lim((2.2 - q) / 1.2) ** 2 * (.5 + rayo); if (z[i] < -.1) { z[i] = Math.min(-.12, z[i] * lim((q - .9) / 1.1, .2) + an2); } else z[i] += an2; if (an2 > .06 && mat[i] === M.SUELO) mat[i] = M.TIERRA; polvo[i] = Math.max(polvo[i], lim(2.4 - q) * rayo); } }); }
  // 8. objetos: cajas y barras con su altura; dan sombra como lo demás
  const barra = (x0, y0, x1, y1, an, alt, m, t = 0) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1e-6, ux = (x1 - x0) / L, uy = (y1 - y0) / L, R = an / 2 + mpp; zona(Math.min(x0, x1) - R, Math.min(y0, y1) - R, Math.max(x0, x1) + R, Math.max(y0, y1) + R, (i, X, Y) => { const v = (X - x0) * ux + (Y - y0) * uy, l = Math.abs(-(X - x0) * uy + (Y - y0) * ux); if (v >= -mpp / 2 && v <= L + mpp / 2 && l <= Math.max(an / 2, mpp * .55) && alt > z[i]) { vuela[i] = an < .5 && alt - z[i] > .7 ? 1 : 0; z[i] = alt; mat[i] = m; tono[i] = t; } }); };
  const uno = (x, y, alt, m, t) => { const xi = Math.floor(x / mpp) - CX, yi = Math.floor(y / mpp) - CY, i = yi * w + xi; if (xi >= 0 && yi >= 0 && xi < w && yi < h) { z[i] = Math.max(z[i], alt); mat[i] = m; tono[i] = t; } };   // una sola casilla
  for (const o of P.objetos) { const ux = Math.sin(o.ang), uy = -Math.cos(o.ang), g = (a, b) => [o.x + ux * a - uy * b, o.y + uy * a + ux * b], xi = lim(Math.floor(o.x / mpp) - CX, 0, w - 1), yi = lim(Math.floor(o.y / mpp) - CY, 0, h - 1), b0 = z[yi * w + xi], B = (p, q, an, alt, m, t) => barra(...g(...p), ...g(...q), an, b0 + alt, m, t);
    if (o.t === 'saco') { const base = Math.max(0, tierra[yi * w + xi]); barra(...g(-.2, 0), ...g(.2, 0), .32, base + o.alto, M.SACO, o.tono); }
    if (o.t === 'caja') B([0, -.18], [0, .18], .28, .3, M.CAJA);
    // restos: no caen dentro de la zanja (salvo ramas y lonas, que la cruzan) ni encima de un arma
    const dentro = z[yi * w + xi] < -.25, arma = mat[yi * w + xi] === M.METAL || mat[yi * w + xi] === M.OLIVA, S0 = Math.max(0, b0);
    if (DETALLE.has(o.t) && (arma || (dentro && o.t !== 'rama' && o.t !== 'lona') || o.x < OX || o.y < OY || o.x > OX + P.tam[0] || o.y > OY + P.tam[1])) continue;
    if (o.t === 'basura') { uno(o.x, o.y, S0 + .06, M.BASURA, o.tono); if (o.tono > .86) uno(...g(mpp, 0), S0 + .06, M.BASURA, o.tono); }
    if (o.t === 'casquillo') uno(o.x, o.y, S0 + .04, M.VAINA, o.tono);
    if (o.t === 'vaina') B([-.4, 0], [.4, 0], .18, .2, M.VAINA, o.tono);
    if (o.t === 'tubo') B([-.3, 0], [.3, 0], .14, .15, M.METAL, o.tono);
    if (o.t === 'tabla') B([-.8, 0], [.8, 0], .2, .1, M.MADERA, o.tono);
    if (o.t === 'metralla') { uno(o.x, o.y, S0 + .1, M.OXIDO, o.tono); if (o.tono > .6) uno(...g(mpp, 0), S0 + .1, M.OXIDO, .3); };
    if (o.t === 'bidon') { B([-.3, 0], [.3, 0], .55, .6, o.tono < .5 ? M.OXIDO : M.OLIVA, .6); }
    if (o.t === 'cajon') { const mc = o.tono < .6 ? M.MADERA : M.CAJA; B([-.5, 0], [.5, 0], .6, o.alto || .32, mc, 1); if (o.abierto) { B([-.25, 0], [.25, 0], .1, .33, M.OSCURO); if (o.tono % .1 < .06) B([-.45, .62], [.45, .7], .25, .08, mc, .7); } }
    if (o.t === 'rama') { const l = o.l, q = (o.tono - .5) * .8; B([-l / 2, 0], [l / 2, q], .12, .28, M.RAMA, .7); B([-l * .1, q * .4], [l * .22, q + l * .25], .1, .22, M.RAMA, .5); B([l * .1, q * .6], [l * .4, q - l * .2], .1, .22, M.RAMA, .5); }
    if (o.t === 'lona') { const L = o.l / 2, A = o.a / 2; zona(o.x - 2.5, o.y - 2.5, o.x + 2.5, o.y + 2.5, (i, X, Y) => { const v = (X - o.x) * ux + (Y - o.y) * uy, l = -(X - o.x) * uy + (Y - o.y) * ux, bo = (ruido(X * 2, Y * 2 + sal) - .5) * .4; if (Math.abs(v) > L + bo || Math.abs(l) > A + bo) return; z[i] = Math.max(z[i], 0) + .12 + .1 * Math.sin(v * 5 + l * 2); mat[i] = M.LONA; tono[i] = Math.abs(v - L * .3) < .35 && Math.abs(l) < .4 ? 1 : .4; }); }
    if (o.t === 'ametralladora') { const b = b0; barra(...g(-.3, 0), ...g(.95, 0), .12, Math.max(b + 1.25, .35), M.METAL); barra(...g(-.2, -.12), ...g(-.2, .12), .25, Math.max(b + 1.25, .35), M.METAL); }
    if (o.t === 'mortero') { B([-.35, 0], [-.35, .01], .55, .1, M.METAL, .5); B([-.3, 0], [.65, 0], .16, 1, M.METAL); B([.35, -.4], [.35, .4], .1, .7, M.METAL, .5); }
    if (o.t === 'canon') { B([-.4, -.25], [-3.8, -1.5], .3, .5, M.OLIVA, .5); B([-.4, .25], [-3.8, 1.5], .3, .5, M.OLIVA, .5); B([0, -1.15], [0, 1.15], .35, .9, M.OLIVA, .5); for (const s of [-1, 1]) B([-.45, s * 1.15], [.45, s * 1.15], .3, 1, M.METAL); B([-1.2, 0], [.9, 0], .6, 1.3, M.OLIVA); B([.5, -.7], [.5, .7], .2, 1.45, M.OLIVA, .2); B([.9, 0], [5.2, 0], .24, 1.6, M.OLIVA); B([5, 0], [5.4, 0], .42, 1.65, M.METAL); }
    if (o.t === 'autopropulsado') { B([-3.4, 0], [3.4, 0], 3.1, 1.6, M.OLIVA, .5); for (const s of [-1, 1]) B([-3.4, s * 1.4], [3.4, s * 1.4], .5, 1.3, M.METAL); for (const s of [-1, 1]) B([-3.4, s * 1.4], [3.4, s * 1.4], .4, 1.65, M.METAL); B([-2.9, 0], [.6, 0], 2.5, 2.5, M.OLIVA); B([-1.9, .6], [-1.4, .6], .5, 2.7, M.OLIVA, .6); B([.6, 0], [5.6, 0], .26, 2.4, M.OLIVA); B([5.4, 0], [5.9, 0], .45, 2.45, M.METAL); } }
  for (const Q of P.redes) if (Q.radio) zona(Q.x - Q.radio * 1.3, Q.y - Q.radio * 1.3, Q.x + Q.radio * 1.3, Q.y + Q.radio * 1.3, (i, X, Y) => { const an = Math.atan2(Y - Q.y, X - Q.x), d = Math.hypot(X - Q.x, Y - Q.y); if (d < Q.radio * (.78 + .4 * ruido(an * 2.2 + 30, Q.sal))) red[i] = 1 + (ruido(X * 1.6, Y * 1.6 + Q.sal) * 3 | 0); });
  return { w, h, mpp, cx: CX, cy: CY, z, dist, mat, tono, tierra, hoyo, polvo, pisoteo, ceniza, red, vuela, cuenco, edad: e, suelo: P.suelo, semilla: P.semilla, cuentas }; }
