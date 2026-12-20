// Pinta la geometría como una foto de satélite en pixel art: cada píxel con la paleta y tramado ordenado.
import * as G from './geo.js';

// paleta: la de los campos del mapa + agua, carretera, tejado y sombra
export const PALETA = ['#a98a5f', '#3b2d25', '#6b5038', '#46522d', '#5d6b3c', '#75854f', '#cdb083', '#a39d5f', '#8c6b4a', '#d8bd87', '#a9b56f', '#54473a', '#8a9a60', '#c3bd7c', '#a3b077',
  '#4f7f8c', '#34545f', '#8f8878', '#6e685e', '#7c3a30', '#a0543f', '#d9cc9f', '#28221c'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);
const cerca = (r, g, b) => { let m = 1e9, k = 0; for (let i = 0; i < PALETA.length; i++) { const c = PALETA[i], d = 2 * (c[0] - r) ** 2 + 4 * (c[1] - g) ** 2 + 3 * (c[2] - b) ** 2; if (d < m) { m = d; k = i; } } return k; };

// cultivos: color base, surcos (separación, contraste), detalle
export const CULTIVOS = {
  hortaliza: { base: [107, 80, 56], fila: [117, 133, 79], esp: 3, cab: 2 },
  alfalfa: { base: [96, 110, 62], esp: 7, con: .05, mancha: .1 },
  maiz: { base: [72, 84, 46], esp: 2, con: .12, cab: 2 },
  aradoH: { base: [88, 66, 48], esp: 2, con: .2, cab: 2 },
  brotes: { base: [140, 107, 74], punto: [117, 133, 79], red: 3, cab: 2 },
  coles: { base: [107, 80, 56], punto: [150, 166, 104], red: 3 },
  prado: { base: [117, 133, 79], mancha: .16 },
  frutales: { base: [140, 128, 84], arboles: 4 },
  cerealV: { base: [140, 156, 98], esp: 2, con: .05, rodada: 13, cab: 3 },
  cerealM: { base: [206, 178, 128], esp: 2, con: .05, rodada: 13, cab: 3 },
  rastrojo: { base: [214, 190, 138], esp: 7, con: .1, cab: 3 },
  aradoS: { base: [168, 136, 95], esp: 2, con: .14, cab: 3 },
  barbecho: { base: [190, 182, 122], mancha: .12, matas: .03 },
  girasol: { base: [80, 90, 50], punto: [60, 70, 40], red: 3, cab: 3 },
  almendros: { base: [180, 150, 105], arboles: 6, claro: true },
  quemado: { base: [96, 82, 64], mancha: .35, matas: .02 },
  abandonado: { base: [150, 145, 92], mancha: .22, matas: .12 },
};
// cultivo → número de textura de PixelLab (arte-pixellab/parcelas/texturas/tNN.png); 7, 15 y 16 no pasaron la revisión
export const TEXTURA = { hortaliza: 1, alfalfa: 2, maiz: 3, aradoH: 4, brotes: 5, coles: 6, prado: 8, cerealV: 9, cerealM: 10, rastrojo: 11, aradoS: 12, barbecho: 13, girasol: 14 };
export const REPARTO = {
  huerta: [['hortaliza', 3], ['alfalfa', 3], ['maiz', 2], ['aradoH', 2], ['brotes', 1.5], ['coles', 1.5], ['prado', 1], ['frutales', 2.5]],
  secano: [['cerealV', 3], ['cerealM', 3], ['rastrojo', 3], ['aradoS', 2.5], ['barbecho', 2], ['girasol', 1], ['almendros', 1.5], ['quemado', .5]],
};

function ruidoValor(W, H, celda, r) {
  const gw = Math.ceil(W / celda) + 2, gh = Math.ceil(H / celda) + 2, v = Float32Array.from({ length: gw * gh }, () => r()), o = new Float32Array(W * H), sv = t => t * t * (3 - 2 * t);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const fx = x / celda, fy = y / celda, i = fx | 0, j = fy | 0, u = sv(fx - i), w = sv(fy - j), a = v[j * gw + i], b = v[j * gw + i + 1], c = v[(j + 1) * gw + i], d = v[(j + 1) * gw + i + 1]; o[y * W + x] = a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; }
  return o;
}
// relleno de polígono por filas (centro del píxel)
function rellena(p, W, H, fn) {
  let y0 = Infinity, y1 = -Infinity; for (const q of p) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
    const yc = y + .5, xs = [];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > yc) !== (b[1] > yc)) xs.push(a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - .5)); x <= Math.min(W - 1, Math.floor(xs[k + 1] - .5)); x++) fn(x, y);
  }
}

export function pinta(cv, geo, version, P, semilla, op = {}) {
  const { W, H } = geo, n = W * H, r = G.azar(semilla * 31 + 7), m3 = () => (r() + r() + r()) / 3;
  const lab = new Int32Array(n).fill(-1);
  geo.parcelas.forEach((q, i) => rellena(q.p, W, H, (x, y) => { lab[y * W + x] = i; }));
  // distancia al borde de la parcela (chaflán 3-4)
  const dist = new Float32Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x, a = lab[p];
    dist[p] = (x === 0 || y === 0 || x === W - 1 || y === H - 1 || lab[p - 1] !== a || lab[p + 1] !== a || lab[p - W] !== a || lab[p + W] !== a) ? 0 : 1e9; }
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x; dist[p] = Math.min(dist[p], dist[p - 1] + 1, dist[p - W] + 1, dist[p - W - 1] + 1.4, dist[p - W + 1] + 1.4); }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const p = y * W + x; dist[p] = Math.min(dist[p], dist[p + 1] + 1, dist[p + W] + 1, dist[p + W + 1] + 1.4, dist[p + W - 1] + 1.4); }
  const r1 = ruidoValor(W, H, 26, r), r2 = ruidoValor(W, H, 7, r), r3 = ruidoValor(W, H, 3, r);

  // cultivo de cada parcela: cada finca tiene uno dominante que repiten muchas de sus parcelas
  const rep = REPARTO[version], tot = rep.reduce((s, x) => s + x[1], 0), sortea = () => { let t = r() * tot; for (const [k, w] of rep) if ((t -= w) <= 0) return k; return rep[0][0]; };
  const deFinca = new Map();
  const info = geo.parcelas.map(q => {
    if (!deFinca.has(q.finca)) deFinca.set(q.finca, sortea());
    let c = r() < .55 ? deFinca.get(q.finca) : sortea();
    const aband = r() < P.abandono;
    if (q.ribazo) c = 'abandonado';
    return { c, aband, k: 2 ** (.13 * (m3() * 2 - 1)), o: q.caja.o, u: q.caja.u, v: q.caja.v, giro: r() < .2, dx: r() * 32 | 0, dy: r() * 32 | 0, fy: r() < .5 ? 1 : -1 };
  });

  const col = new Float32Array(n * 3), deArbol = [];
  for (let p = 0; p < n; p++) {
    const i = lab[p], x = p % W, y = p / W | 0;
    let R = 170, Gc = 160, B = 108;
    if (i >= 0) {
      const f = info[i], C = CULTIVOS[f.c], d = dist[p], rel = [x + .5 - f.o[0], y + .5 - f.o[1]];
      let s = G.dot(rel, f.u), t = G.dot(rel, f.v); if (f.giro) [s, t] = [t, s];
      const cab = C.cab && d < C.cab;                    // cabecera: surcos de través
      const tt = cab ? s : t;
      [R, Gc, B] = C.base; let k = f.k;
      const T = op.tex && op.tex[TEXTURA[f.c]];
      if (T) {   // textura de PixelLab: filas a lo largo de la parcela; en la cabecera, de través
        const a = cab ? t : s, b = cab ? s : t, tx = ((Math.floor(a + f.dx) % 32) + 32) % 32, ty = ((Math.floor(f.fy * b + f.dy) % 32) + 32) % 32, j = (ty * 32 + tx) * 4;
        if (op.texModo === 'directa') { R = T[j]; Gc = T[j + 1]; B = T[j + 2]; }
        else { const l = (T[j] * .3 + T[j + 1] * .55 + T[j + 2] * .15) / (T.media || 1); k *= 1 + (op.texFuerza ?? .45) * (l - 1); }   // solo el relieve de luz, sobre el color del cultivo
      }
      if (!T && C.esp && C.con) { if (Math.floor(tt) % C.esp === 0) k *= 1 - C.con; }
      if (!T && C.fila && !cab) { if (Math.floor(t) % C.esp === 0) [R, Gc, B] = C.fila; }
      if (C.rodada && !cab) { const m = ((Math.floor(t) % C.rodada) + C.rodada) % C.rodada; if (m === 0 || m === 2) k *= .9; }
      if (!T && C.punto && !cab) { if (((Math.floor(s) % C.red) + C.red) % C.red === 1 && ((Math.floor(t) % C.red) + C.red) % C.red === 1 && r3[p] > .25) [R, Gc, B] = C.punto; }
      k *= 1 + (C.mancha || .07) * (r1[p] - .5) * 2 + .04 * (r2[p] - .5);
      if (!T && C.matas && r3[p] * r2[p] > 1 - C.matas * 4) { [R, Gc, B] = [72, 84, 46]; k = 1; }
      // abandonado: la maleza entra desde las lindes
      if (f.aband) { const w = (r2[p] * .7 + r3[p] * .3) - Math.min(1, d / 6) * .55; if (w > .38) { [R, Gc, B] = w > .58 ? [96, 108, 62] : [158, 152, 98]; k = 1 + .1 * (r3[p] - .5); } }
      if (C.arboles && !cab && d > 1.5) {
        const e = C.arboles, a = ((Math.floor(s) % e) + e) % e, b = ((Math.floor(t) % e) + e) % e;
        if (a === 1 && b === 1 && !(f.aband && r3[p] < .3)) deArbol.push([x, y, C.claro ? 1 : 0, 0]);
      }
      if (d < 1) k *= op.lindeClara ? 1.06 : .82;      // linde
      R *= k; Gc *= k; B *= k;
    }
    col[p * 3] = R; col[p * 3 + 1] = Gc; col[p * 3 + 2] = B;
  }
  // zonas reales (OpenStreetMap): monte y bosque por encima de los campos; corrales y pueblo, tierra apisonada
  const MONTE = new Set(['scrub', 'heath', 'grassland', 'wood', 'forest', 'bare_rock', 'meadow']);
  for (const z of op.zonas || []) {
    const monte = MONTE.has(z.uso), bosque = z.uso === 'wood' || z.uso === 'forest', pueblo = ['farmyard', 'residential', 'industrial', 'commercial', 'construction', 'landfill', 'quarry'].includes(z.uso);
    if (!monte && !pueblo) continue;
    let cuenta = 0;
    rellena(z.pts, W, H, (x, y) => { const p = y * W + x; cuenta++;
      const c = pueblo ? [188, 172, 134] : bosque ? [96, 104, 62] : (r2[p] > .55 ? [118, 124, 76] : [150, 142, 96]), k = 1 + .14 * (r1[p] - .5) + .12 * (r3[p] - .5);
      col[p * 3] = c[0] * k; col[p * 3 + 1] = c[1] * k; col[p * 3 + 2] = c[2] * k; lab[p] = -2; });
    if (monte) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of z.pts) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a); y1 = Math.max(y1, b); }
      for (let k = 0; k < cuenta / (bosque ? 12 : 14); k++) { const x = x0 + r() * (x1 - x0) | 0, y = y0 + r() * (y1 - y0) | 0; if (x >= 0 && y >= 0 && x < W && y < H && lab[y * W + x] === -2) deArbol.push([x, y, bosque ? 0 : 2, bosque && r() < .4 ? 1 : 0]); } }
  }
  for (const c of op.casas || []) {   // edificios reales: tejado con sombra
    const t = r() < .7 ? [[124, 58, 48], [160, 84, 64]] : [[143, 136, 120], [170, 164, 150]];
    rellena(c.map(([a, b]) => [a + 1.5, b + 1.5]), W, H, (x, y) => { const p = y * W + x; col[p * 3] *= .55; col[p * 3 + 1] *= .55; col[p * 3 + 2] *= .55; });
    const cy = c.reduce((s, q) => s + q[1], 0) / c.length;
    rellena(c, W, H, (x, y) => { const p = y * W + x, q = y < cy ? t[1] : t[0]; col[p * 3] = q[0]; col[p * 3 + 1] = q[1]; col[p * 3 + 2] = q[2]; });
  }
  const ponCol = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const p = (y | 0) * W + (x | 0); col[p * 3] = c[0]; col[p * 3 + 1] = c[1]; col[p * 3 + 2] = c[2]; };
  // caminos
  const ESTILO = { carretera: [[118, 112, 100], [150, 142, 124]], camino: [[214, 200, 158], [190, 176, 134]], acequia: [[52, 84, 96], [79, 127, 140]], barranco: [[196, 184, 142], [150, 140, 100]] };
  for (const c of geo.caminos) {
    const [a, b] = ESTILO[c.tipo], L = G.largoDe(c.pts), w = c.ancho / 2;
    for (let d = 0; d < L; d += .5) { const e = G.enLinea(c.pts, d); if (!e) break; const nx = -Math.sin(e.ang), ny = Math.cos(e.ang);
      for (let o = -w; o <= w; o += .5) { const borde = Math.abs(o) > w - .6 && c.ancho > 1; ponCol(e.p[0] + nx * o, e.p[1] + ny * o, borde ? b : a); } }
    // árboles a la orilla de las acequias; matorral en el barranco
    if (c.tipo === 'acequia' || c.tipo === 'barranco') for (let d = r() * 3; d < L; d += c.tipo === 'acequia' ? 2.5 + r() * 3 : 1.5 + r() * 2) { const e = G.enLinea(c.pts, d); if (!e) break;
      const lado = r() < .5 ? -1 : 1, off = c.tipo === 'acequia' ? w + 1.5 + r() : (r() - .5) * c.ancho * 1.4, nx = -Math.sin(e.ang), ny = Math.cos(e.ang);
      if (c.tipo === 'barranco' || r() < .75) deArbol.push([Math.round(e.p[0] + nx * off * lado), Math.round(e.p[1] + ny * off * lado), c.tipo === 'barranco' ? 2 : 0, c.tipo === 'acequia' && r() < .3 ? 1 : 0]); }
  }
  // árboles: sombra abajo a la derecha, copa con luz arriba a la izquierda
  const SOMBRA = [40, 34, 28];
  // sprites de PixelLab: alfa 255 = objeto, alfa intermedio = sombra (oscurece lo que hay debajo)
  const sello = (S, cx, cy, soloSombra) => { if (!S) return; const x0 = Math.round(cx - S.w / 2), y0 = Math.round(cy - S.h / 2);
    for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) { const k = (j * S.w + i) * 4, al = S.d[k + 3]; if (!al) continue; const X = x0 + i, Y = y0 + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const p = Y * W + X;
      if (al < 255) { if (soloSombra) { col[p * 3] *= .6; col[p * 3 + 1] *= .6; col[p * 3 + 2] *= .6; } } else if (!soloSombra) { col[p * 3] = S.d[k]; col[p * 3 + 1] = S.d[k + 1]; col[p * 3 + 2] = S.d[k + 2]; } } };
  const SP = op.spr;
  if (op.objetos !== false && SP) {
    const elige = (...n) => SP[n[Math.floor(r() * n.length)]];
    const arboles = deArbol.map(([x, y, tipo, grande]) => [x, y, tipo === 1 ? elige('almendro') : tipo === 2 ? elige('mata1', 'mata2', 'mata3') : grande ? elige('arbol-m1', 'arbol-m2', 'arbol-g1') : (version === 'huerta' && y % 2 ? elige('frutal', 'frutal2') : elige('arbol-p1', 'arbol-p2', 'frutal'))]);
    for (const [x, y, S] of arboles) sello(S, x + .5, y + .5, true);
    for (const [x, y, S] of arboles) sello(S, x + .5, y + .5, false);
    const nCasas = op.casas ? 0 : version === 'huerta' ? Math.round(geo.parcelas.length / 70) : 3;
    for (let k = 0; k < nCasas; k++) {
      const q = geo.parcelas[Math.floor(r() * geo.parcelas.length)]; if (!q || q.ribazo) continue;
      const c = G.centroide(q.p), T = version === 'huerta' ? elige('tejado-teja', 'tejado-chapa', 'tejado-roto', 'tejado-teja') : elige('tejado-teja2', 'tejado-teja', 'tejado-roto');
      sello(T, c[0], c[1], true); sello(T, c[0], c[1], false);
      if (version === 'secano') { const B = elige('almiar', 'balas'); sello(B, c[0] + 12, c[1] + 2, true); sello(B, c[0] + 12, c[1] + 2, false); }
    }
  } else if (op.objetos !== false) {
    for (const [x, y, tipo, grande] of deArbol) { const s = grande ? 2 : 1; ponCol(x + s, y + s, SOMBRA); ponCol(x + s + 1, y + s, SOMBRA); ponCol(x + s, y + s + 1, SOMBRA); }
    for (const [x, y, tipo, grande] of deArbol) {
      const os = tipo === 1 ? [[150, 156, 110], [180, 176, 128]] : tipo === 2 ? [[90, 100, 58], [120, 128, 80]] : [[58, 70, 38], [86, 100, 58]];
      const pts = grande ? [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [2, 0], [0, 2], [1, -1], [-1, 1], [2, 1], [1, 2]] : tipo === 2 ? [[0, 0], [1, 0]] : [[0, 0], [1, 0], [0, 1], [1, 1]];
      for (const [a, b] of pts) ponCol(x + a, y + b, os[0]);
      ponCol(x + (grande ? 0 : 0), y + (grande ? -1 : 0), os[1]); if (grande) ponCol(x - 1, y, os[1]);
    }
    // casetas (huerta) o masías (secano), con tejado a dos aguas y sombra
    const nCasas = op.casas ? 0 : version === 'huerta' ? Math.round(geo.parcelas.length / 70) : 3;
    for (let k = 0; k < nCasas; k++) {
      const q = geo.parcelas[Math.floor(r() * geo.parcelas.length)]; if (!q || q.ribazo) continue;
      const c = G.centroide(q.p), u = q.caja.u, v = q.caja.v, lw = version === 'huerta' ? 3 + (r() * 2 | 0) : 7 + (r() * 4 | 0), lh = version === 'huerta' ? 2 + (r() * 2 | 0) : 5 + (r() * 2 | 0);
      const teja = r() < .7, A = teja ? [124, 58, 48] : [143, 136, 120], Bc = teja ? [160, 84, 64] : [170, 164, 150];
      for (const sombra of [1, 0]) for (let a = -lw / 2; a <= lw / 2; a += .5) for (let b = -lh / 2; b <= lh / 2; b += .5) {
        const px = c[0] + u[0] * a + v[0] * b, py = c[1] + u[1] * a + v[1] * b;
        if (sombra) ponCol(px + 1.5, py + 1.5, SOMBRA); else ponCol(px, py, b < 0 ? Bc : A);
      }
      if (version === 'secano') for (let a = -lw / 2; a <= lw / 2 + 3; a += .5) for (let b = lh / 2 + .5; b <= lh / 2 + 4; b += .5) { const px = c[0] + u[0] * a + v[0] * b, py = c[1] + u[1] * a + v[1] * b; ponCol(px, py, (a < -lw / 2 + .6 || a > lw / 2 + 2.4 || b > lh / 2 + 3.4) ? [150, 140, 116] : [196, 180, 140]); }
    }
  }
  // a la paleta, con tramado ordenado
  const x2 = cv.getContext('2d'); cv.width = W; cv.height = H;
  const im = x2.createImageData(W, H), d = im.data;
  for (let p = 0; p < n; p++) { const x = p % W, y = p / W | 0, b = BAYER[(y & 3) * 4 + (x & 3)] * (op.trama ?? 22);
    const c = PALETA[cerca(col[p * 3] + b, col[p * 3 + 1] + b, col[p * 3 + 2] + b)]; d[p * 4] = c[0]; d[p * 4 + 1] = c[1]; d[p * 4 + 2] = c[2]; d[p * 4 + 3] = 255; }
  x2.putImageData(im, 0, 0);
  return { lab, info };
}
