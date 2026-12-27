// Árboles y matas en pequeño 3D, sin pantalla: ramas, hojas sueltas y cuánta luz atraviesa la copa. De ahí salen el dibujo y la sombra en el suelo.
// Unidades: píxeles de la escena (4 por metro). Se dibuja a triple tamaño y se promedia, así el grano sale de las hojas y no de un ruido pintado.
import { PPM, ESP, hash, ruido } from './lkp-campo-siembra.js';
export const CELDA = 64, FILA = 16, VAR = 6, CS = 128, FS = 16;   // casilla y casillas por fila: dibujos y sombras
export const TALLAS = { [ESP.PINO]: [2.2, 3.4, 4.8, 6.4, 8.2], [ESP.ALAMO]: [2.6, 4, 5.6, 7.4, 9.4], [ESP.ROMERO]: [.45, .7, 1, 1.45, 1.95], [ESP.GRIS]: [.45, .7, 1, 1.45, 1.95], [ESP.MUERTO]: [2.2, 3.6, 5.2, 7, 9.2], [ESP.QUEMADO]: [2.2, 3.6, 5.2, 7, 9.2] };
export const esMata = esp => esp === ESP.ROMERO || esp === ESP.GRIS;
const TUPIDO = [1, .7, .45, .85, .58, .34];   // hojas de cada variante: unas copas cierran y otras clarean
const SOL = [-.6243, -.6243, .4695], SOMBRA = 1.33;   // hacia el sol; píxeles que corre la sombra en x y en y por píxel de alto (28°)
const N = CELDA, G = 72;   // rejilla de densidad

// Esqueleto: tronco algo torcido, ramas y un puñado de hojas (x, y, z, radio, aplastado) en cada punta
// Muertos y quemados: variantes 0-2 con porte de pino y 3-5 de álamo; de cada tres, la 2.ª conserva hojas secas y la 3.ª está tronchada
function esqueleto(esp, r, alto, h, v) { const palos = [], motas = []; let k = 0; const u = () => h(k++), palo = (a, b, g) => palos.push([a, b, g]);
  const seco = esp === ESP.MUERTO, quemado = esp === ESP.QUEMADO, pelado = seco || quemado, roto = pelado && v % 3 === 2 ? .62 : 1; if (esMata(esp)) { const n = Math.max(3, Math.round(3 + r * 1.6)); for (let i = 0; i < n; i++) { const a = u() * 6.283, l = Math.sqrt(u()) * r * .72, R = r * (.3 + .25 * u()); motas.push([Math.cos(a) * l, Math.sin(a) * l, Math.max(R * .4, (alto - R) * (1 - (l / r) ** 2 * .7) * (.6 + .4 * u())), R, .8]); } return { palos, motas }; }
  const pino = pelado ? v < 3 : esp === ESP.PINO, rumbo = u() * 6.283, torcido = r * (pino ? .34 : .14) * (.3 + u()), eje = q => { const c = torcido * q * q; return [Math.cos(rumbo) * c, Math.sin(rumbo) * c, alto * q * .9]; };
  for (let i = 0; i < 10 * roto; i++) palo(eje(i / 10), eje((i + 1) / 10), Math.max(.3, alto * (pelado ? .028 : .022) * (1.25 - i / 10)));
  const ramas = Math.round((pino ? 7 : 10) + r * (pino ? .55 : .7)), desde = pino ? .3 + .12 * u() : .16, giro = u() * 6.283, hueco = u() * 6.283;
  for (let i = 0; i < ramas; i++) { const q = desde + (1 - desde) * ((i + .7 * u()) / ramas), a = giro + i * 2.4 + (u() - .5) * .9, f = (q - desde) / (1 - desde);
    // perfil de la copa: el pino carrasco, ancho arriba e irregular; el álamo, ovalado
    const perfil = pino ? Math.sqrt(Math.max(0, 1 - (f * 1.02 - .3) ** 2 / .62)) * (.62 + .5 * u()) : Math.sin(Math.PI * Math.min(1, .17 + f * .8)) ** .7 * (.75 + .3 * u());
    const calva = pino ? 1 - .45 * Math.max(0, Math.cos(a - hueco)) ** 3 : 1, corta = quemado ? .45 + .5 * u() : 1, L = r * .84 * perfil * calva * corta, o = eje(q * .93), sube = L * (pino ? .22 + .3 * u() : .6 + .4 * u()), p = [o[0] + Math.cos(a) * L, o[1] + Math.sin(a) * L, Math.min(alto * .95, o[2] + sube)];
    if (pelado && (q > roto || quemado && u() < .12)) continue; palo(o, p, Math.max(.22, alto * (pelado ? .019 : .008)));
    // ramillas: la madera muerta las enseña; en las vivas asoman entre las hojas
    const hijas = seco ? 4 : quemado ? 2 : 2; for (let j = 0; j < hijas; j++) { const s = .35 + .6 * (j + u()) / hijas, b = a + (j % 2 ? 1 : -1) * (.5 + .5 * u()), l = L * (.3 + .25 * u()), d = [0, 1, 2].map(n => o[n] + (p[n] - o[n]) * s), f = [d[0] + Math.cos(b) * l, d[1] + Math.sin(b) * l, d[2] + l * (.25 + .5 * u())]; palo(d, f, pelado ? .3 : .12); if (seco && l > 2) for (const g of [-.6, .6]) palo([0, 1, 2].map(n => d[n] + (f[n] - d[n]) * .55), [d[0] + Math.cos(b + g) * l * .9, d[1] + Math.sin(b + g) * l * .9, f[2] + l * .15], .2); }
    if (pelado && (v % 3 !== 1 || quemado && u() < .75)) continue; const m = pelado ? 1 : 2 + Math.round(L * .22);
    for (let j = 0; j < m; j++) { const s = 1 - j / m * .75, R = r * (pino ? .17 : .19) * (.75 + .6 * u()) + .5, d = r * .16; motas.push([o[0] + (p[0] - o[0]) * s + (u() - .5) * 2 * d, o[1] + (p[1] - o[1]) * s + (u() - .5) * 2 * d, o[2] + (p[2] - o[2]) * s + R * .3 + (u() - .5) * d, R, pino ? .55 : .85]); } }
  if (pelado) return { palos, motas }; const c = eje(1); for (let j = 0; j < 3; j++) { const R = r * .2 * (.8 + .5 * u()); motas.push([c[0] + (u() - .5) * r * .5, c[1] + (u() - .5) * r * .5, alto - R * (.7 + .6 * u()), R, .7]); }
  return { palos, motas }; }

// Devuelve { luz, alto, hoja, capa (0 nada, 1 hoja, 2 madera) } de CELDA² y { sombra } de CS²
export function arbol(esp, ancho, alto, n, v = 0) { const h = i => hash(i, n, 77), arb = !esMata(esp), pelado = esp >= ESP.MUERTO, tupido = pelado ? .7 : arb ? TUPIDO[v] : 1, r = ancho / 2 * PPM, z1 = alto * PPM, E = esqueleto(esp, r, z1, h, v), D = new Float32Array(G * G * G), hojas = [];
  const c = (x, y, z) => { x = Math.floor(x + G / 2); y = Math.floor(y + G / 2); z = Math.floor(z); return x < 0 || y < 0 || z < 0 || x >= G || y >= G || z >= G ? -1 : (z * G + y) * G + x; };
  let k = 1000; const peso = arb ? .2 : .3;
  // cada mota se abre en ramilletes desiguales, y cada ramillete en hojas que se deshilachan hacia fuera
  for (const [mx, my, mz, R, ap] of E.motas) { const ram = Math.max(3, Math.round(3 + R * (arb ? 1.5 : 1.2))); for (let j = 0; j < ram; j++) { const A = h(k++) * 6.283, W = h(k++) * 1.7 - .7, Q = Math.sqrt(Math.max(0, 1 - W * W)), LL = R * (.35 + .75 * h(k++)), bx = mx + Math.cos(A) * Q * LL, by = my + Math.sin(A) * Q * LL, bz = mz + W * LL * ap, rr = Math.max(.55, R * (.26 + .3 * h(k++))), m = Math.min(420, Math.round((rr * rr * (arb ? 34 : 46) + 8) * tupido)), claro = (h(k++) - .5) * .16;
    for (let i = 0; i < m; i++) { const a = h(k++) * 6.283, w = h(k++) * 2 - 1, s = Math.sqrt(1 - w * w), l = rr * (.25 + 1.15 * h(k++) ** 1.1), x = bx + Math.cos(a) * s * l, y = by + Math.sin(a) * s * l, z = bz + w * l * ap; if (z < .1) continue; const g = c(x, y, z); if (g >= 0) D[g] += peso; const vx = x - mx, vy = y - my, vz = (z - mz) / ap, vl = Math.hypot(vx, vy, vz) || 1; hojas.push([x, y, z, vz / vl * .7 + .3, vx / vl * .8, vy / vl * .8, claro]); } } }
  const pasa = (x, y, z, d, paso, tope) => { let q = 0; for (let i = 1; i <= tope; i++) { const g = c(x + d[0] * paso * i, y + d[1] * paso * i, z + d[2] * paso * i); if (g < 0) break; q += D[g] * paso; } return q; };
  const CIELO = [[0, 0, 1], [.6, .2, .77], [-.4, .5, .77], [-.2, -.6, .77]];
  const MS = new Float32Array(G * G * G).fill(-1), MC = new Float32Array(G * G * G);   // sol y cielo de cada celda, calculados una vez
  const luzDe = (x, y, z, nx, ny, nz) => { const i = Math.max(0, c(x, y, z)); if (MS[i] < 0) { MS[i] = Math.exp(-pasa(x, y, z + .3, SOL, 1, 34) * .85); MC[i] = CIELO.reduce((s, d) => s + Math.exp(-pasa(x, y, z, d, 1.6, 14) * .5), 0) / 4; } const sol = MS[i], cielo = MC[i], cara = .55 + .45 * Math.max(-.6, nx * SOL[0] + ny * SOL[1] + nz * SOL[2]); return .06 + .3 * cielo + .72 * sol * cara; };
  const F = 3, S = N * F, Z = new Float32Array(S * S).fill(-1e9), L = new Float32Array(S * S), A = new Float32Array(S * S), M = new Uint8Array(S * S), GR = new Float32Array(N * N);   // GR: hojas que atraviesa la mirada en cada píxel
  const punto = (x, y, z, luz, mat, g) => { const px = Math.round((x + N / 2) * F), py = Math.round((y - z * .8 + 54) * F), f = y * .8 + z; for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) { const a = px + i, b = py + j; if (a < 0 || b < 0 || a >= S || b >= S) continue; const q = b * S + a; if (f <= Z[q]) continue; Z[q] = f; L[q] = luz; A[q] = z / z1; M[q] = mat; } };
  const CSN = new Float32Array(CS * CS), cae = (x, y, z, w) => { const X = Math.floor(x + z * SOMBRA + 24), Y = Math.floor(y + z * SOMBRA + 24); if (X >= 0 && Y >= 0 && X < CS && Y < CS) CSN[Y * CS + X] += w; };
  for (const [a, b, g] of E.palos) { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = Math.ceil(l * 4) + 1; for (let i = 0; i <= m; i++) { const q = i / m, x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q, z = a[2] + (b[2] - a[2]) * q; for (let w = -g; w <= g; w += .3) { if (z < 0) continue; punto(x + w, y, z, luzDe(x, y, z, w < 0 ? -.8 : .5, 0, .3), 2, 1); cae(x + w, y, z, .35); } } }
  for (const [x, y, z, nz, nx, ny, claro] of hojas) { punto(x, y, z, luzDe(x, y, z, nx, ny, nz) + claro + (h(k++) - .5) * .16, 1, 1 + (h(k) > .45)); const gx = Math.floor(x + N / 2), gy = Math.floor(y - z * .8 + 54); if (gx >= 0 && gy >= 0 && gx < N && gy < N) GR[gy * N + gx]++; cae(x, y, z, arb ? .085 : .12); }
  if (arb) for (let i = 0; i < r * r * 9; i++) { const a = h(k++) * 6.283, l = r * .62 * h(k++); cae(Math.cos(a) * l + r * .12, Math.sin(a) * l * .8 + r * .1, 0, pelado ? .02 : .09); }   // penumbra al pie: la copa tapa el cielo
  const luz = new Float32Array(N * N), op = new Float32Array(N * N), al = new Float32Array(N * N), capa = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, t = 0, m = 0, v = 0; for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) { const q = (y * F + j) * S + x * F + i; if (!M[q]) continue; m++; s += L[q]; t += A[q]; if (M[q] === 2) v++; } const i = y * N + x; if (m < (v ? 1 : 3)) continue; op[i] = v >= m / 2 ? Math.min(1, m / (pelado ? 4 : 7)) : m / 9 * (1 - Math.exp(-GR[i] * (arb ? .085 : .16) - v * .12)); luz[i] = s / m; al[i] = t / m; capa[i] = v > m / 2 ? 2 : 1; }
  const sombra = new Float32Array(CS * CS); for (let i = 0; i < sombra.length; i++) sombra[i] = 1 - Math.exp(-CSN[i]);
  return { luz, al, op, capa, sombra }; }

// Todas las especies, tallas y variantes en dos láminas. d: luz, altura, azar de la hoja (0-127) o madera (255), opacidad · s: sombra
export function laminas() { const total = 6 * 5 * VAR, AF = Math.ceil(total / FILA), d = new Uint8Array(CELDA * FILA * CELDA * AF * 4), s = new Uint8Array(CS * FS * CS * Math.ceil(total / FS) * 4), cajas = []; let n = 0;
  for (const esp of [0, 1, 2, 3, 4, 5]) TALLAS[esp].forEach((ancho, t) => { for (let v = 0; v < VAR; v++, n++) { const alto = ancho * (esMata(esp) ? .72 : ((esp >= 4 ? v > 2 : esp) ? 1.2 : 1) * (.9 + .22 * hash(n, 3, 8))), T = arbol(esp, ancho, alto, n, v), cx = n % FILA, cy = Math.floor(n / FILA), caja = [99, 99, -99, -99], cs = [CS, CS, 0, 0];
    for (let y = 0; y < CELDA; y++) for (let x = 0; x < CELDA; x++) { const i = y * CELDA + x; if (!T.capa[i]) continue; const j = ((cy * CELDA + y) * CELDA * FILA + cx * CELDA + x) * 4; d[j] = Math.max(0, Math.min(255, T.luz[i] * 255)); d[j + 1] = Math.max(0, Math.min(255, T.al[i] * 255)); d[j + 2] = T.capa[i] === 2 ? 255 : hash(x, y, n) * 127; d[j + 3] = Math.max(1, T.op[i] * 255); caja[0] = Math.min(caja[0], x - 32); caja[1] = Math.min(caja[1], y - 54); caja[2] = Math.max(caja[2], x - 32); caja[3] = Math.max(caja[3], y - 54); }
    const ex = n % FS, ey = Math.floor(n / FS); for (let y = 0; y < CS; y++) for (let x = 0; x < CS; x++) { const q = T.sombra[y * CS + x]; if (q < .08) continue; s[((ey * CS + y) * CS * FS + ex * CS + x) * 4] = q * 255; cs[0] = Math.min(cs[0], x); cs[1] = Math.min(cs[1], y); cs[2] = Math.max(cs[2], x + 1); cs[3] = Math.max(cs[3], y + 1); }
    cajas.push({ esp, t, ancho, alto, x: cx * CELDA + 32, y: cy * CELDA + 54, caja, sx: ex * CS, sy: ey * CS, cs }); } });
  return { d, s, cajas, AF, SF: Math.ceil(total / FS) }; }
