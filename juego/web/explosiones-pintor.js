// Dibuja recetas. Todo sale del tiempo t, sin estado: se puede parar, rebobinar o grabar en una tira.
// Estilos: 'cenital' (todo por código), 'pixellab' (núcleo con sus tiras) y 'altura' (lo que sube, sube en pantalla).
import { posBrasa } from './explosiones-recetas.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const tr = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export function hash(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const SOL = [0.85, 0.53];   // hacia dónde caen las sombras (sol del noroeste)
// rampas de humo: sombra, medio, luz, brillo
const FAM = { humo: [[74, 74, 80], [122, 120, 120], [172, 167, 158], [212, 206, 192]], blanco: [[150, 156, 164], [192, 196, 198], [224, 225, 220], [246, 245, 238]],
  gris: [[92, 90, 88], [134, 130, 124], [170, 165, 155], [198, 192, 180]], cascote: [[118, 106, 94], [160, 147, 130], [198, 185, 166], [226, 215, 196]],
  agua: [[128, 156, 164], [172, 196, 200], [212, 226, 226], [244, 249, 247]] };
const HOLLIN = [[28, 26, 27], [44, 41, 41], [66, 62, 60], [92, 87, 82]];
const FUEGO = [[255, 252, 232], [255, 226, 128], [247, 164, 52], [205, 86, 32], [112, 46, 34]];
const SUBSUELO = { caliza: { polvo: [[132, 110, 82], [172, 148, 112], [208, 184, 146], [232, 214, 178]], grano: [[78, 60, 44], [122, 98, 70], [222, 204, 168]], borde: [236, 220, 186] },
  arcilla: { polvo: [[104, 64, 42], [146, 92, 58], [182, 124, 82], [208, 158, 116]], grano: [[64, 38, 28], [124, 70, 42], [192, 120, 72]], borde: [204, 128, 76] },
  negra: { polvo: [[52, 46, 44], [82, 74, 70], [116, 107, 100], [150, 141, 132]], grano: [[24, 20, 20], [40, 34, 32], [66, 57, 52]], borde: [74, 64, 58] } };
const GRANO = { asfalto: [[38, 38, 42], [66, 66, 70], [132, 128, 120]], cascote: [[96, 82, 70], [172, 158, 138], [228, 216, 196]], agua: [[176, 202, 206], [214, 230, 230], [246, 250, 248]] };
const tierra = suelo => SUBSUELO[suelo] || SUBSUELO.caliza;

// o.tono(color): etalonaje del mapa (los estilos de «Alguien debe morir»). El fuego no se etalona: tiene que brillar.
let TINTE = null, YA = null; const TINTES = new WeakMap();
function tinte(f) { TINTE = f || null; if (f && !(YA = TINTES.get(f))) TINTES.set(f, YA = new WeakMap(FUEGO.map(c => [c, c]))); }
function punto(d, w, h, x, y, c, a = 1) { if (TINTE) { let t = YA.get(c); if (!t) YA.set(c, t = TINTE(c)); c = t; } x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a; }
function oscuro(d, w, h, x, y, a) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] *= 1 - 0.74 * a; d[i + 1] *= 1 - 0.68 * a; d[i + 2] *= 1 - 0.62 * a; }

// ---- marcas permanentes (cráter, derrumbe, quemadura): se pintan una vez sobre el suelo ----
export function pintaMarca(d, w, h, rec, X, Y, o) {
  tinte(o.tono);
  const e = o.ppm, S = tierra(o.suelo), edif = o.edif || (() => false), sal = rec.semilla % 997;
  if (rec.derrumbe) { const R = rec.derrumbe * e, L = Math.ceil(R * 1.6);
    for (let dy = -L; dy <= L; dy++) for (let dx = -L; dx <= L; dx++) { const x = Math.round(X + dx), y = Math.round(Y + dy), q = Math.hypot(dx, dy) / R, n = hash(x * 3 + sal, y * 5), m = hash((x >> 1) + sal, y >> 1);
      if (edif(x, y)) { const g = hash((x / Math.max(3, 4 * e)) | 0, ((y / Math.max(3, 4 * e)) | 0) + sal); if (q > 0.85 + g * 0.35) continue;
        const v = q < 0.42 && m < 0.65 ? 34 + n * 16 : m < 0.2 ? 58 : m < 0.6 ? 124 + n * 22 : m < 0.88 ? 164 + n * 24 : 208; punto(d, w, h, x, y, [v * 1.03, v * 0.96, v * 0.87]); if (m > 0.96) punto(d, w, h, x, y, [150, 78, 54]); }
      else if (q < 1.6 && n < 0.62 * (1.6 - q)) n < 0.1 ? oscuro(d, w, h, x, y, 0.55) : punto(d, w, h, x, y, GRANO.cascote[m < 0.4 ? 1 : 2], 0.85); } }
  if (rec.quemadura) { const R = rec.quemadura * e, L = Math.ceil(R * 2);
    for (let dy = -L; dy <= L; dy++) for (let dx = -L; dx <= L; dx++) { const x = Math.round(X + dx), y = Math.round(Y + dy), a = Math.atan2(dy, dx), rayo = Math.max(0, Math.sin(a * 5 + sal) * Math.sin(a * 3 + sal * 2)), q = Math.hypot(dx, dy) / R;
      if (rec.superficie === 'edificio' && !edif(x, y)) continue; const lim = 1 + rayo * 0.9; if (tr(x, y) < (lim - q) * 1.7) oscuro(d, w, h, x, y, 0.85 - q * 0.25); } }
  if (rec.crater) { const C = rec.crater, R = Math.max(1.3, C.R * e), L = Math.ceil(R * 3.4), asf = C.forma === 'asfalto', borde = asf ? [150, 144, 134] : S.borde;
    for (let dy = -L; dy <= L; dy++) for (let dx = -L; dx <= L; dx++) { const x = Math.round(X + dx), y = Math.round(Y + dy), dd = Math.hypot(dx, dy), a = Math.atan2(dy, dx), n = hash(x + sal, y);
      const irr = 1 + 0.09 * Math.sin(a * 3 + sal) + 0.07 * Math.sin(a * 7 + sal * 2) + (asf ? 0.12 * Math.sign(Math.sin(a * 5 + sal)) : 0), q = dd / (R * irr);
      if (edif(x, y)) continue;
      if (q < 1) { const som = Math.hypot(dx + SOL[0] * 0.62 * R, dy + SOL[1] * 0.62 * R) < R * (0.86 + (n - 0.5) * 0.14);   // pared del noroeste en sombra, la otra iluminada
        const g = asf ? [[34, 31, 31], [104, 90, 74]] : [S.grano[0], S.grano[1]]; punto(d, w, h, x, y, som ? g[0] : g[1], 0.94); if (!som && q > 0.62) punto(d, w, h, x, y, borde, 0.45); }
      else if (q < 1.32 && R > 1.8) { const l = (dx * SOL[0] + dy * SOL[1]) / (dd || 1); if (l < 0.25) punto(d, w, h, x, y, borde, 0.72); else oscuro(d, w, h, x, y, 0.35); }
      else { let r = 0; for (const v of C.rayos) { const u = Math.cos(a - v); if (u > 0.955) r = Math.max(r, (u - 0.955) / 0.045); }   // rayos de tierra lanzada
        if (tr(x, y) < r * (2.6 - q) * 0.62) o.suelo === 'negra' && !asf ? oscuro(d, w, h, x, y, 0.8) : punto(d, w, h, x, y, n < 0.3 ? S.grano[0] : borde, 0.62); } } }
}
const color = (rec, g, o) => { const c = rec.material === 'tierra' ? tierra(o.suelo).grano : GRANO[rec.material]; return c[g < 0.45 ? 0 : g < 0.82 ? 1 : 2]; };
function bloque(d, w, h, x, y, g, c, a = 1) { const n = Math.max(1, Math.round(g)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) punto(d, w, h, x + i, y + j, c, a); }
// Lo que ya ha caído. Con t = Infinity lo deja todo en el suelo, para fijarlo al acabar.
export function pintaCaido(d, w, h, rec, X, Y, t, o) { tinte(o.tono); const e = o.ppm;
  if (rec.material !== 'agua') for (const p of rec.eyecta) if (t >= p.t0 + p.T) bloque(d, w, h, X + Math.cos(p.a) * p.D * e, Y + Math.sin(p.a) * p.D * e, p.g * e * 0.8, color(rec, p.tono, o), 0.85);
  for (const p of rec.picado) if (t >= p.t) oscuro(d, w, h, X + p.x * e, Y + p.y * e, 0.5 + p.tono * 0.4);
  if (rec.superficie !== 'agua') for (const b of rec.brasas) if (t >= b.t0 + b.T) { const x = X + Math.cos(b.a) * b.D * e, y = Y + Math.sin(b.a) * b.D * e; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) oscuro(d, w, h, x + i, y + j, i || j ? 0.35 : 0.8); } }

// ---- tiras de PixelLab ----
// La luz viene del noroeste en el dibujo, así que no se pueden girar. Trasponerlas (x por y) sí conserva la luz.
export const TIRAS = { impacto: { src: '../../../arte-pixellab/belico/efectos/impacto-artilleria-cenital.png', lado: 96, n: 36, cols: 6, anillo: 40, nube: 15 }, blindado: { src: '../../../arte-pixellab/belico/efectos/blindado-estalla-cenital.png', lado: 128, n: 48, cols: 7, anillo: 56, nube: 27 } };
export function cargaTiras() { return Promise.all(Object.values(TIRAS).map(t => new Promise((ok, mal) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); t.px = g.getImageData(0, 0, im.width, im.height); ok(); }; im.onerror = () => mal(new Error('No carga ' + t.src)); im.src = t.src; }))); }
const tiraDe = rec => TIRAS[rec.tipo === 'municion' || rec.tipo === 'bomba' || rec.tipo === 'pesada' ? 'blindado' : 'impacto'];
const conTira = (rec, o) => o.estilo === 'pixellab' && tiraDe(rec).px && rec.tipo !== 'fosforo' && rec.superficie !== 'agua';
function pintaTira(d, w, h, rec, X, Y, t, o) {
  const T = tiraDe(rec), fr = Math.floor(t * 12 * (0.85 + (rec.semilla % 7) * 0.05)); if (fr >= T.n - 6 || t > 2.4) return;   // el cráter lo pone el sistema
  const queda = Math.min(1, (2.4 - t) / 0.9), s = rec.ancho * 1.25 * o.ppm / T.nube, L = T.lado, S = Math.ceil(L * s), sp = T.px.data, W = T.px.width, ox = (fr % T.cols) * L, oy = Math.floor(fr / T.cols) * L, tras = rec.semilla & 1;
  const R = rec.cae || rec.superficie === 'edificio' ? FAM.cascote : rec.material === 'tierra' && rec.rasgo === 'enterrada' ? tierra(o.suelo).polvo : null;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let u = Math.min(L - 1, Math.floor(i / s)), v = Math.min(L - 1, Math.floor(j / s)); if (Math.hypot(u - L / 2, v - L / 2) > T.nube * 1.3) continue;   // la onda y la tierra, también del sistema
    if (tras) [u, v] = [v, u]; const k = ((oy + v) * W + ox + u) * 4; if (sp[k + 3] < 90) continue; let c = [sp[k], sp[k + 1], sp[k + 2]]; const l = (c[0] + c[1] + c[2]) / 765;
    if (R && fr > 5) c = R[Math.min(3, Math.floor(l * 5))]; const px = Math.round(X - S / 2 + i), py = Math.round(Y - S / 2 + j - rec.aire * o.alza * o.ppm); if (tr(px, py) < queda) punto(d, w, h, px, py, c); }
}

// ---- un fotograma ----
// lista: [{ rec, x, y, t }] en píxeles. o: { ppm, estilo, noche, viento: [x, y] m/s, suelo, edif }
// cuerpo (sombras, onda, tierra, humo) → noche → brillo. Quien tenga su propia noche los llama por separado.
export function pinta(d, w, h, lista, o) { const r = pintaCuerpo(d, w, h, lista, o); if (o.noche) pintaNoche(d, w, h, r.luces); pintaBrillo(d, w, h, lista, r.calientes, o); }
let SOM = new Uint8Array(0);
export function pintaCuerpo(d, w, h, lista, o) { tinte(o.tono);
  const e = o.ppm; o.alza = o.estilo === 'altura' ? 0.85 : 0; const alza = o.alza * e, wv = o.viento || [2, -1];
  for (const q of lista) pintaCaido(d, w, h, q.rec, q.x, q.y, q.t, o);

  // bolas vivas, con su sitio y su tamaño a esta hora
  const B = []; for (const q of lista) { const tira = conTira(q.rec, o); for (const b of q.rec.bolas) { const t = q.t - b.t0; if (t <= 0 || t >= b.vida) continue;
    const rel = tira && !b.fuego && !b.penacho && !b.hilo && b.op > 0.5 && !(q.rec.cae && b.fam === 'cascote' && b.t0 > 0.5) ? Math.max(0, Math.min(1, (q.t - 1) / 1.2)) : 1; if (!rel) continue;   // la tira hace de núcleo y la nube le toma el relevo
    const k = Math.min(1, t / b.crece), fr = (1 - Math.exp(-1.9 * t)) / 1.9 * 1.9, arr = Math.max(0, t - 0.5) * b.viento * Math.min(1, t / 3), r = (b.r0 + (b.r1 - b.r0) * (1 - (1 - k) ** 3) + t * 0.12) * e, hh = b.h + b.sube * b.vida * 0.6 * (1 - Math.exp(-t / (b.vida * 0.6)));
    const vis = rel * b.op * Math.min(1, (b.vida - t) / (b.vida * 0.5)) * Math.min(1, t * 9); if (vis < 0.05) continue;
    const an = q.rec.ancho, conj = b.penacho || b.hilo ? 0 : Math.max(-1, Math.min(1, -((b.x + b.vx * fr) * SOL[0] + (b.y + b.vy * fr) * SOL[1]) / an + (b.h / an) * 0.5 - 0.1));
    B.push({ b, q, t, conj, r: Math.max(0.7, r), hh, vis, gx: q.x + (b.x + b.vx * fr + wv[0] * arr) * e, gy: q.y + (b.y + b.vy * fr + wv[1] * arr) * e }); } }
  B.sort((a, b) => a.hh - b.hh);

  // 1. sombras, sin acumular
  if (SOM.length !== w * h) SOM = new Uint8Array(w * h); const som = SOM, zona = [w, h, -1, -1];   // solo se recorre y se limpia lo tocado
  const sombra = (cx, cy, R, v) => { zona[0] = Math.max(0, Math.min(zona[0], Math.floor(cx - R))); zona[1] = Math.max(0, Math.min(zona[1], Math.floor(cy - R))); zona[2] = Math.min(w - 1, Math.max(zona[2], Math.ceil(cx + R))); zona[3] = Math.min(h - 1, Math.max(zona[3], Math.ceil(cy + R))); for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(h - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(w - 1, cx + R); x++) { const q = ((x - cx) ** 2 + (y - cy) ** 2) / (R * R || 1); if (q > 1) continue; const s = v * (1 - q * q) * 255, i = y * w + x; if (som[i] < s) som[i] = s; } };
  for (const p of B) if (p.vis > (p.b.penacho ? 0.42 : 0.2) && !p.b.hilo) sombra(p.gx + p.hh * SOL[0] * e, p.gy + p.hh * SOL[1] * e, p.r * 0.95, p.vis);
  for (const q of lista) if (conTira(q.rec, o) && q.t > 0.4 && q.t < 2.4) sombra(q.x + (4 + q.rec.aire) * SOL[0] * e, q.y + (4 + q.rec.aire) * SOL[1] * e, tiraDe(q.rec).nube * 0.4 * e, 0.8);
  for (let y = zona[1]; y <= zona[3]; y++) for (let x = zona[0]; x <= zona[2]; x++) { const i = y * w + x, s = som[i]; som[i] = 0; if (o.noche || s <= tr(x, y) * 110) continue; const a = 0.38, j = i * 4; d[j] *= 1 - a; d[j + 1] *= 1 - a * 0.95; d[j + 2] *= 1 - a * 0.85; }

  // 2. la onda: esfera de aire que dobla lo que hay detrás, con el canto claro hacia el sol
  for (const q of lista) { const O = q.rec.onda; if (!O || q.t > O.dura || q.t < 0.04) continue; const k = q.t / O.dura, R = O.R * e * (1 - (1 - k) ** 1.9), a = (1 - k) ** 1.15 * O.fuerza, cy = q.y - O.h * alza, an = Math.max(2.5, O.R * e * 0.1);
    const x0 = Math.max(0, Math.floor(q.x - R - 2)), x1 = Math.min(w - 1, Math.ceil(q.x + R + 2)), y0 = Math.max(0, Math.floor(cy - R - 2)), y1 = Math.min(h - 1, Math.ceil(cy + R + 2)); if (x1 <= x0 || y1 <= y0) continue; const cw = x1 - x0 + 1, cop = new Uint8ClampedArray(cw * (y1 - y0 + 1) * 4); for (let y = y0; y <= y1; y++) cop.set(d.subarray((y * w + x0) * 4, (y * w + x1 + 1) * 4), (y - y0) * cw * 4);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = x - q.x, dy = y - cy, dd = Math.hypot(dx, dy); if (dd > R + 1) continue; const i = (y * w + x) * 4, f = Math.max(0, 1 - (R - dd) / an);
      if (f > 0) { const des = Math.round(f * (1.5 + 2.2 * O.fuerza) * Math.min(1, a * 1.4)), sx = Math.max(x0, Math.min(x1, Math.round(x - dx / (dd || 1) * des))), sy = Math.max(y0, Math.min(y1, Math.round(y - dy / (dd || 1) * des))), j = ((sy - y0) * cw + sx - x0) * 4; d[i] = cop[j]; d[i + 1] = cop[j + 1]; d[i + 2] = cop[j + 2]; }
      const luz = 0.5 - 0.5 * (dx * SOL[0] + dy * SOL[1]) / (dd || 1);   // 1 en el lado del sol
      if (R - dd < 1.4 && tr(x, y) < a * (0.45 + luz * 0.75)) punto(d, w, h, x, y, [250, 244, 226], 0.34 + 0.4 * luz);
      else if (f > 0 && f < 0.75 && tr(x, y) < a * 0.4 * (1 - luz)) oscuro(d, w, h, x, y, 0.22);
      else if (f === 0) punto(d, w, h, x, y, [255, 248, 226], 0.09 * a); } }

  // 3. lo que vuela, con su sombra en el suelo
  for (const q of lista) for (const p of q.rec.eyecta) { const u = (q.t - p.t0) / p.T; if (u <= 0 || u >= 1) continue; const D = p.D * (0.25 * u + 0.75 * (1 - (1 - u) ** 2)), H = 4 * p.H * u * (1 - u), x = q.x + Math.cos(p.a) * D * e, y = q.y + Math.sin(p.a) * D * e; p._ = [x, y - H * alza, p.g * e * (1 + H / 40)];
    oscuro(d, w, h, x + H * SOL[0] * e * 0.6, y + H * SOL[1] * e * 0.6, 0.35); }
  for (const q of lista) for (const p of q.rec.eyecta) if (p._) { bloque(d, w, h, p._[0], p._[1], p._[2], color(q.rec, p.tono, o)); p._ = null; }

  // 4. humo, polvo y fuego: esferas de cuatro tonos con el borde tramado
  for (const q of lista) if (conTira(q.rec, o)) pintaTira(d, w, h, q.rec, q.x, q.y, q.t, o);
  // La luz se corta en los edificios y desde la calle no alumbra tejados. En el aire o sobre un tejado, no hay corte.
  const cortes = new Map(), corte = q => { if (!o.noche || !o.edif || q.rec.aire || o.edif(Math.round(q.x), Math.round(q.y))) return null; let c = cortes.get(q); if (c) return c;
    c = { x: q.x, y: q.y, d: new Float32Array(RAYOS) }; for (let k = 0; k < RAYOS; k++) { const a = k / RAYOS * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); let s = 1; while (s < 160 && !o.edif(Math.round(q.x + ca * s), Math.round(q.y + sa * s))) s++; c.d[k] = s; } cortes.set(q, c); return c; };
  const luces = [], polvo = tierra(o.suelo).polvo, calientes = [];
  for (const p of B) { const { b, r, vis } = p, R0 = b.fam === 'tierra' ? polvo : FAM[b.fam] || FAM.humo, cx = p.gx, cy = p.gy - p.hh * alza, hol = Math.max(0, (b.negro || 0) * (1 - p.t / (b.vida * 1.1)) * 1.15);
    const lado = p.conj || 0, cal = b.fuego ? 1 - p.t / b.fuego : 0; if (cal > 0) { luces.push([cx, p.gy, r * 5, 0.75 * cal, corte(p.q)]); calientes.push(p); }
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x++) { const dx = (x - cx) / r, dy = (y - cy) / r, q = dx * dx + dy * dy; if (q > 1) continue;
      const tm = tr(x, y); if (tm > vis * (b.penacho || b.hilo ? (1 - q * 0.75) : (1 - q ** 3) * 1.2)) continue;
      const nz = Math.sqrt(1 - q), luz = (-dx * 0.5 - dy * 0.45) * 0.72 + nz * 0.3 + 0.27 + lado * 0.3 + (hash((x >> 1) + (b.t0 * 97 | 0), y >> 1) - 0.5) * 0.2 + (tm - 0.5) * 0.22, n = luz > 0.84 ? 3 : luz > 0.5 ? 2 : luz > 0.16 ? 1 : 0;
      if (cal > 0) { const g = (1 - cal) * 4.6 + (1 - nz) * 1.5 + (tm - 0.5) * 0.7; if (g < 4.6) { punto(d, w, h, x, y, FUEGO[Math.max(0, Math.min(4, Math.floor(g)))]); continue; } }
      const c = tm < hol ? HOLLIN[n] : R0[n]; punto(d, w, h, x, y, c, 0.95); } }

  // luces, para quien pinte la noche
  for (const q of lista) { for (const s of q.rec.destellos) { const t = q.t - s.t; if (t >= 0 && t < 0.5) luces.push([q.x + s.x * e, q.y + s.y * e, s.R * 9 * e, 1.5 * (1 - t / 0.5) ** 2, corte(q)]); }
    for (const b of q.rec.brasas) { const t = q.t - b.t0; if (t > 0 && t < b.T + b.arde) { const p = posBrasa(b, Math.min(1, t / b.T)); luces.push([q.x + p.x * e, q.y + p.y * e, 9 * e, t < b.T ? 0.28 : 0.4 * (1 - (t - b.T) / b.arde)]); } }
    if (q.rec.arde && q.t > 0.8 && q.t < 40) luces.push([q.x, q.y, 26 * e, (0.65 + 0.15 * Math.sin(q.t * 9 + q.rec.semilla)) * Math.min(1, q.t - 0.8) * Math.min(1, (40 - q.t) / 15)]); }
  return { luces, calientes };
}
// 5. noche: todo a oscuras salvo lo que alumbra. Cada luz: [x, y, radio, fuerza, corte]
export const RAYOS = 256;
export const tapada = (C, x, y) => { if (!C) return false; const vx = x - C.x, vy = y - C.y; return Math.hypot(vx, vy) > C.d[Math.round((Math.atan2(vy, vx) / (Math.PI * 2) + 1) * RAYOS) % RAYOS] + 1; };
export function pintaNoche(d, w, h, luces) {
  const L = new Float32Array(w * h); for (const [cx, cy, R, I, C] of luces) for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(h - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(w - 1, cx + R); x++) { const q = ((x - cx) ** 2 + (y - cy) ** 2) / (R * R); if (q >= 1) continue; if (tapada(C, x, y)) continue; L[y * w + x] += I * (1 - q) ** 2; }
    for (let i = 0; i < L.length; i++) { const v = Math.min(1.25, Math.floor(L[i] * 6 + tr(i % w, (i / w) | 0)) / 6), j = i * 4; d[j] *= 0.2 + v; d[j + 1] *= 0.24 + v * 0.82; d[j + 2] *= 0.36 + v * 0.5; }
}
export function pintaBrillo(d, w, h, lista, calientes, o) { tinte(o.tono);
  const e = o.ppm, alza = o.alza * e;
  if (o.noche) {
    for (const p of calientes) { const cal = 1 - p.t / p.b.fuego, r = p.r * 0.8; for (let y = Math.floor(-r); y <= r; y++) for (let x = Math.floor(-r); x <= r; x++) { const q = (x * x + y * y) / (r * r), X = Math.round(p.gx + x), Y = Math.round(p.gy - p.hh * alza + y); if (q < 1 && tr(X, Y) < cal * 1.3 * (1 - q)) punto(d, w, h, X, Y, FUEGO[Math.min(3, Math.floor((1 - cal) * 3 + q * 1.6))], 0.85); } } }

  // 6. lo que brilla: brasas, chispas y destello
  for (const q of lista) { const X = q.x, Y = q.y;
    for (const b of q.rec.brasas) { const t = q.t - b.t0; if (t <= 0 || t > b.T + b.arde) continue; const g = Math.max(1, b.g * e);
      if (t < b.T) for (let k = 5; k >= 0; k--) { const u = t / b.T - k * 0.014; if (u <= 0) continue; const p = posBrasa(b, u); bloque(d, w, h, X + p.x * e, Y + p.y * e - p.h * alza, k ? 1 : g * 1.2, FUEGO[k > 3 ? 2 : k ? 1 : 0], 1 - k * 0.12); }
      else { const f = 1 - (t - b.T) / b.arde, x = X + Math.cos(b.a) * b.D * e, y = Y + Math.sin(b.a) * b.D * e; if (hash((q.t * 12) | 0, (b.D * 100) | 0) < 0.25 + f * 0.75) { bloque(d, w, h, x, y, Math.max(1, g * f), FUEGO[f > 0.5 ? 0 : f > 0.2 ? 1 : 2]); } } }
    for (const c of q.rec.chispas) { const t = q.t - c.t0; if (t <= 0 || t >= c.T) continue; for (let k = 0; k < 4; k++) { const u = t / c.T - k * 0.035; if (u <= 0) continue; const D = c.D * (1 - (1 - u) ** 2) * e; punto(d, w, h, X + (c.x || 0) * e + Math.cos(c.a) * D, Y + (c.y || 0) * e + Math.sin(c.a) * D - 4 * c.H * u * (1 - u) * alza, FUEGO[Math.min(3, k ? 1 + (u * 2 | 0) : 0)], 1 - k * 0.2); } }
    for (const s of q.rec.destellos) { const t = q.t - s.t; if (t < 0 || t >= s.dura || (conTira(q.rec, o) && !s.t)) continue; const k = t / s.dura, R = s.R * e * (0.75 + k * 0.5), cx = X + s.x * e, cy = Y + s.y * e - q.rec.aire * alza, L = Math.ceil(R * 1.9);
      for (let y = -L; y <= L; y++) for (let x = -L; x <= L; x++) { const a = Math.atan2(y, x), dd = Math.hypot(x, y) / (R * (1 + 0.14 * Math.sin(a * 5 + q.rec.semilla) + 0.1 * Math.sin(a * 9 + q.rec.molde))), xx = Math.round(cx + x), yy = Math.round(cy + y); if (dd < 0.7) punto(d, w, h, xx, yy, FUEGO[0]); else if (dd < 1) punto(d, w, h, xx, yy, FUEGO[1]); else if (dd < 1.7 && tr(xx, yy) < (1.7 - dd) * 0.75) punto(d, w, h, xx, yy, FUEGO[1], 0.7); } } }
}
