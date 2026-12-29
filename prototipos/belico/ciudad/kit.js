// Kit de fachadas, sin pantalla: las piezas dibujadas a 0,25 m por píxel (12 x 12; 12 x 16 en el bajo) y la geometría de una manzana.
// Cada píxel guarda un PAPEL (marco, vidrio, persiana...), no un color: el color lo ponen el edificio y el ambiente.
export const PX = .25, ANCHO = 12, ALTO = 16;
export const PAPEL = { MURO: 0, MARCO: 1, VIDRIO: 2, REFLEJO: 3, TONO: 4, TONO_OSC: 5, TONO_CLARO: 6, SOMBRA: 7, LUZ: 8, HIERRO: 9, MADERA: 10, METAL: 11, METAL_OSC: 12, NEGRO: 13, BLANCO: 14, ROPA: 15, FORJADO: 16, PINTADA: 17 };
export const MAT = { REVOCO: 0, LADRILLO: 1, MEDIANERA: 2, LISO: 3, CALADO: 4 }; // CALADO: sin muro detrás y repetido a lo largo (barandillas, ropa, toldos)
// Qué se ve en cada variante. «cierra»: cuánto se bajan las persianas
export const VARIANTES = { plana: { relieve: 0, gasto: 0, lejos: 'lejos' }, relieve: { relieve: 1, gasto: 0, lejos: 'lejos' }, gastada: { relieve: 1, gasto: 1, lejos: 'lejosGastada' },
  lejos: { relieve: 0, gasto: 0, ligera: 1 }, lejosGastada: { relieve: 0, gasto: 1, ligera: 1 } }; // ligeras: lo pintado en el muro, sin añadidos ni patios de luces; para cuando un balcón son uno o dos píxeles
export const LOCAL = ['#2f5f9c', '#4f8f3c', '#a8352c', '#2d2b2c', '#c9a03a', '#6d6a68', '#3d7f86', '#e0dbcf'];

// El plan en disco: un muro son diez números y una tira de 5 letras por celda (pieza, persiana y saliente, semilla, añadido); los bajos llevan además su lista
const TIPOS = ['calle', 'patio', 'luces', 'medianera', 'oculto'], MAS = { '-': undefined, a: 'aire', t: 'toldo', r: 'ropa' }, DE_MAS = { aire: 'a', toldo: 't', ropa: 'r' };
export const empaca = p => ({ ...p, muros: p.muros.map(m => { const bajo = m.celdas.filter(x => !x.f); return [[m.e, m.k, m.p, TIPOS.indexOf(m.tipo) + (m.frente ? 8 : 0), m.n, m.f0, ...[...m.a, ...m.b].map(v => +v.toFixed(3))], m.celdas.map(x => x.z + (x.per + 4 * (x.sale === undefined ? 0 : 1 + x.sale)).toString(36) + x.s.toString(36).padStart(2, '0') + (DE_MAS[x.mas] || '-')).join(''), ...bajo.length ? [bajo.map(x => x.rotulo ? [x.base * 4, x.local, LOCAL.indexOf(x.color), x.pinta] : x.base * 4)] : []]; }) });
export const abre = j => ({ ...j, muros: j.muros.map(([[e, k, p, t, n, f0, ax, ay, bx, by], tira, bajo]) => {
  const { pie, suelo } = j.edificios[e], m = { e, k, p, a: [ax, ay], b: [bx, by], pie, suelo, h: suelo + j.bajo + j.planta * (p - 1), n, f0, celdas: [], tipo: TIPOS[t & 7] }, alto = p - f0; if (t & 8) m.frente = true;
  for (let i = 0; i < tira.length / 5; i++) { const s = tira.substr(i * 5, 5), c = Math.floor(i / alto), f = f0 + i % alto, v = parseInt(s[1], 36), x = { c, f, s: parseInt(s.slice(2, 4), 36), z: s[0], per: v % 4 }; if (v > 3) x.sale = (v >> 2) - 1; if (s[4] !== '-') x.mas = MAS[s[4]];
    if (!f) { const b = bajo[c]; if (Array.isArray(b)) Object.assign(x, { base: b[0] / 4, local: b[1], color: LOCAL[b[2]], pinta: b[3], rotulo: 1 }); else x.base = b / 4; } m.celdas.push(x); }
  return m; }) });

const P = PAPEL, piezas = [], de = {};
const pieza = (nombre, dibuja) => { const t = new Uint8Array(ANCHO * ALTO), R = (x0, y0, x1, y1, r) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (typeof r === 'function') { const v = r(x, y); if (v !== undefined) t[y * ANCHO + x] = v; } else t[y * ANCHO + x] = r; }; dibuja(R); de[nombre] = piezas.length; piezas.push(t); };
// hueco con marco, vidrio y la persiana bajada «n» de 0 a 3
const hueco = (R, x0, y0, x1, y1, n, parte = (x0 + x1) >> 1) => {
  R(x0, y0, x1, y1, P.MARCO); R(x0 + 1, y0 + (y0 ? 0 : 1), x1 - 1, y1, (x, y) => x === parte && x1 - x0 > 4 ? P.MARCO : y === y1 || x === x0 + 1 ? P.NEGRO : (x + y) % 5 === 0 ? P.REFLEJO : P.VIDRIO);
  const baja = [0, .34, .67, 1][n] * (y1 - y0 + 1); R(x0 + 1, Math.round(y1 + 1 - baja), x1 - 1, y1, (x, y) => (y1 - y) % 2 ? P.TONO : P.TONO_OSC);
  if (y0) R(x0 - 1, y0 - 1, x1 + 1, y0 - 1, P.LUZ); if (y0 > 1) R(x0, y0 - 2, x1, y0 - 2, P.SOMBRA);
};
const barrotes = (R, y0, y1, x0 = 0, x1 = 11) => { R(x0, y0, x1, y1, (x, y) => y === y1 || y === y0 || x % 2 === 0 ? P.HIERRO : undefined); };
pieza('ciego', () => {});
for (let n = 0; n < 4; n++) {
  pieza('ventana' + n, R => hueco(R, 3, 4, 8, 9, n)); pieza('salon' + n, R => hueco(R, 2, 4, 9, 9, n)); pieza('ventanuco' + n, R => hueco(R, 4, 5, 7, 8, Math.min(n, 2)));
  pieza('puerta' + n, R => hueco(R, 2, 0, 9, 8, n)); // la que sale al balcón o a la terraza
  pieza('balconPlano' + n, R => { hueco(R, 2, 0, 9, 8, n); barrotes(R, 0, 4, 1, 10); R(1, 0, 10, 0, P.FORJADO); });
  pieza('terrazaPlana' + n, R => { R(0, 0, 11, 10, P.SOMBRA); hueco(R, 2, 1, 9, 8, n); R(0, 9, 11, 10, P.NEGRO); R(0, 0, 11, 4, P.TONO_CLARO); R(0, 4, 11, 4, P.FORJADO); R(0, 0, 11, 0, P.FORJADO); });
  pieza('reja' + n, R => { hueco(R, 3, 5, 8, 11, n); R(3, 5, 8, 11, (x, y) => x % 2 || y === 8 ? P.HIERRO : undefined); });
}
pieza('galeria', R => R(0, 0, 11, 10, (x, y) => y <= 3 ? (y === 3 || x % 4 === 0 ? P.MARCO : P.FORJADO) : y === 10 || x % 4 === 0 || y === 7 ? P.MARCO : (x * 3 + y) % 7 === 0 ? P.REFLEJO : P.VIDRIO));
pieza('galeriaPlana', R => { R(0, 0, 11, 10, (x, y) => y <= 3 ? (y === 3 || x % 4 === 0 ? P.MARCO : P.FORJADO) : y === 10 || x % 4 === 0 || y === 7 ? P.MARCO : (x * 3 + y) % 7 === 0 ? P.REFLEJO : P.VIDRIO); R(0, 11, 11, 11, P.SOMBRA); });
pieza('portal', R => { R(2, 0, 9, 11, P.FORJADO); R(3, 0, 8, 10, (x, y) => y === 10 ? P.NEGRO : x === 3 || x === 8 || x === 6 || y === 8 ? P.HIERRO : y < 2 ? P.MADERA : P.VIDRIO); R(2, 12, 9, 12, P.LUZ); });
for (const n of [0, 1]) pieza('cierre' + n, R => { R(1, 0, 10, 10, (x, y) => y === 10 ? P.METAL_OSC : y % 2 ? P.METAL : P.METAL_OSC); if (n) R(2, 1, 9, 5, (x, y) => 'x..xx.x.x.x..xxx.xx.x..xx.x.x.xx.xx.x..x'[(y - 1) * 8 + x - 2] === 'x' ? P.PINTADA : undefined); });
pieza('escaparate', R => R(1, 0, 10, 10, (x, y) => y < 2 ? P.TONO_OSC : x === 1 || x === 10 || x === 7 || y === 10 ? P.MARCO : y === 9 ? P.NEGRO : (x + y * 2) % 6 === 0 ? P.REFLEJO : x < 7 && y === 2 ? P.BLANCO : P.VIDRIO));
pieza('garaje', R => { R(0, 0, 11, 11, P.FORJADO); R(1, 0, 10, 10, (x, y) => y === 10 ? P.NEGRO : y % 3 === 0 ? P.METAL_OSC : P.METAL); });
for (let n = 0; n < 3; n++) pieza('rotulo' + n, R => R(0, 0, 11, 3, (x, y) => y === 0 ? P.TONO_OSC : y === 3 ? P.TONO_CLARO : (x * 7 + n * 5 + (y === 2 ? 3 : 0)) % 11 < 5 && x > 0 && x < 11 ? P.BLANCO : P.TONO)); // letras que no se leen
pieza('barandilla', R => { barrotes(R, 0, 4); }); pieza('barandaVidrio', R => R(0, 0, 11, 4, (x, y) => y === 4 ? P.MARCO : x % 6 === 5 ? P.HIERRO : P.REFLEJO));
pieza('ropa0', R => { R(0, 6, 11, 6, P.HIERRO); R(0, 2, 11, 5, (x, y) => x % 4 === 3 || y < 2 + (x >> 2) % 3 ? undefined : P.ROPA); });
pieza('toldo', R => R(0, 0, 11, 15, x => x % 4 < 2 ? P.TONO : P.TONO_CLARO)); pieza('toldoLiso', R => R(0, 0, 11, 15, (x, y) => y === 0 ? P.TONO_OSC : P.TONO));
pieza('aire', R => { R(0, 0, 11, 15, P.BLANCO); R(5, 1, 6, 2, P.METAL_OSC); });
pieza('airePlano', () => {}); // se pinta como caja también en la variante plana
pieza('forjado', R => R(0, 0, 11, 15, P.FORJADO)); pieza('peto', R => R(0, 3, 11, 3, P.LUZ));
export const PIEZA = de, N_PIEZAS = piezas.length;
export const atlas = () => { const a = new Uint8Array(ANCHO * N_PIEZAS * ALTO); piezas.forEach((t, i) => { for (let y = 0; y < ALTO; y++) a.set(t.subarray(y * ANCHO, (y + 1) * ANCHO), y * ANCHO * N_PIEZAS + i * ANCHO); }); return a; };

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), calma = (h, k = .2) => { const c = rgb(h), g = c[0] * .3 + c[1] * .6 + c[2] * .1; return c.map(v => Math.round(v + (g - v) * k)); }; // el sol ya satura: el muro va un punto más apagado que en la foto
const PERSIANA = ['#ddd6c4', '#cfc4a8', '#b9a88a', '#8a6a4c', '#e8e4da'], TOLDO = ['#4f6f52', '#a8694a', '#4d6580', '#a08a5a', '#84504a'];

// Geometría con índices. Por vértice: sitio, normal, uv (en píxeles de la pieza), sitio en el muro (m), color de muro, tono y [pieza, material, semilla, banderas]
export function construye(p, variante = 'relieve') {
  const V = VARIANTES[variante], B = { solido: tanda(), calado: tanda() }, info = { celdas: 0, huecos: 0, relieves: 0 };
  const cara = (T, q, n, uv, ab, muro, tono, pz, mat, s, ban = 0) => { const i = T.pos.length / 3; q.forEach((c, j) => { T.pos.push(...c); T.nor.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); T.uv.push(...uv[j]); T.ab.push(...ab[j]); T.muro.push(...muro, 255); T.tono.push(...tono, 255); T.dato.push(pz, mat, s, ban); }); T.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (const m of p.muros) {
    const C = p.edificios[m.e], L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), t = [(m.b[0] - m.a[0]) / L, (m.b[1] - m.a[1]) / L], W = L / m.n, fuera = [t[1], 0, t[0]], dcha = [t[0], 0, -t[1]];
    const en = (u, z, f = 0) => [m.a[0] + t[0] * u + t[1] * f, z, -(m.a[1] + t[1] * u - t[0] * f)], mc = MAT[C.mat.toUpperCase()], sm = (m.k * 37 + 11) % 251, orden = m.a[0] * t[0] + m.a[1] * t[1]; // el ladrillo sigue de un volumen al siguiente
    const pared = (u0, u1, z0, z1, muro, mat, pz = 'ciego', tono = muro, s = sm, ban = 0, base = z0) => { const c = (u0 + u1) / 2, A = [[u0, z0], [u1, z0], [u1, z1], [u0, z1]]; cara(B.solido, A.map(([u, z]) => en(u, z)), fuera, A.map(([u, z]) => [(u - c) / PX + ANCHO / 2, (z - base) / PX]), A.map(([u, z]) => [orden + u, z - m.suelo]), muro, tono, de[pz], mat, s, ban); };
    // caja pegada al muro: frente, costados, tapa y suelo
    const caja = (T, u0, u1, z0, z1, f0, f1, muro, mat, o = {}) => {
      const s = o.s ?? sm, tono = o.tono || muro, pf = de[o.frente || 'ciego'], pl = de[o.lado || 'ciego'], c = (u0 + u1) / 2, cal = mat === MAT.CALADO, una = (q, n, uv, ab, pz) => cara(T, q, n, uv, ab, muro, tono, pz, mat, s, 0); info.relieves++;
      const F = [[u0, z0], [u1, z0], [u1, z1], [u0, z1]]; una(F.map(([u, z]) => en(u, z, f1)), fuera, F.map(([u, z]) => [cal ? (u - u0) / PX : (u - c) / PX + ANCHO / 2, (z - z0) / PX]), F.map(([u, z]) => [orden + u, z - m.suelo]), pf);
      for (const [u, d] of [[u0, -1], [u1, 1]]) { const Q = d < 0 ? [[f0, z0], [f1, z0], [f1, z1], [f0, z1]] : [[f1, z0], [f0, z0], [f0, z1], [f1, z1]]; una(Q.map(([f, z]) => en(u, z, f)), dcha.map(v => v * d), Q.map(([f, z]) => [f / PX, (z - z0) / PX]), Q.map(([f, z]) => [orden + f, z - m.suelo]), pl); }
      if (o.sinTapas) return;
      for (const [z, d] of [[z1, 1], [z0, -1]]) { const Q = d > 0 ? [[u0, f1], [u1, f1], [u1, f0], [u0, f0]] : [[u0, f0], [u1, f0], [u1, f1], [u0, f1]]; una(Q.map(([u, f]) => en(u, z, f)), [0, d, 0], Q.map(([u, f]) => [u / PX, f / PX]), Q.map(([u, f]) => [orden + u, f]), de[o.tapa || 'forjado']); }
    };
    const med = calma(C.medianera), color = m.tipo === 'calle' ? calma(C.color) : calma(C.patio), mat = m.tipo === 'calle' ? mc : MAT.REVOCO, ante = calma(C.ante);
    if (V.ligera && m.tipo === 'oculto') continue;
    if (V.ligera && m.tipo === 'luces') { pared(0, L, m.pie, m.h, color, mat); continue; }
    if (m.tipo === 'oculto' || m.tipo === 'medianera') { pared(0, L, m.pie, m.h, med, MAT.MEDIANERA); continue; }
    const suelo = f => m.suelo + (f ? p.bajo + p.planta * (f - 1) : 0), z00 = suelo(m.f0); // detrás de lo que tapa el vecino, y el zócalo hasta el pie
    if (z00 > m.pie + .01) pared(0, L, m.pie, z00, m.f0 ? med : calma(C.bajo), m.f0 ? MAT.MEDIANERA : MAT.LISO);
    const arriba = Math.max(...m.celdas.map(x => x.f)), hay = new Map(m.celdas.map(x => [x.c * 100 + x.f, x]));
    for (const x of m.celdas) {
      const z0 = suelo(x.f), z1 = suelo(x.f + 1), u0 = x.c * W, u1 = u0 + W, c = (u0 + u1) / 2, R = V.relieve && x.sale, per = rgb(PERSIANA[(x.s + (C.familia === 'barrio' ? 0 : C.i)) % 7 < 5 ? PERSIANA.indexOf(C.persiana) : x.s % 5]);
      const n = V.gasto && x.s % 10 < 6 ? Math.min(3, x.per + 2) : x.per; let pz = 'ciego', tono = per, muro = color, mt = mat, ban = x.f && C.imposta && m.tipo === 'calle' ? 1 : 0, base = z0; info.celdas++; if (x.z !== 'P') info.huecos++;
      if (x.z === 'V') pz = (x.s % 5 === 0 && W > 2.6 ? 'salon' : 'ventana') + n; else if (x.z === 'v') pz = 'ventanuco' + n; else if (x.z === 'R') pz = 'reja' + n;
      else if (x.z === 'B') pz = (R ? 'puerta' : 'balconPlano') + n; else if (x.z === 'T') pz = (R ? 'puerta' : 'terrazaPlana') + n; else if (x.z === 'G') pz = R ? 'ciego' : 'galeriaPlana'; else if (x.z === 'M') pz = R ? 'ciego' : 'salon' + n;
      else if (x.z === 'D') pz = 'portal'; else if (x.z === 'J') pz = 'garaje'; else if (x.z === 'C') pz = 'cierre' + (V.gasto ? +(x.s % 3 > 0) : +(x.s % 5 === 0)); else if (x.z === 'E') pz = V.gasto && x.s % 3 ? 'cierre1' : 'escaparate';
      if (x.z === 'T' && !R) { tono = ante; ban |= 8; } // aquí el tono es el del antepecho if (x.f && R && x.z === 'T') ban |= 4; // el fondo de una terraza queda en sombra
      if (!x.f && m.tipo === 'calle') { mt = C.comercio ? MAT.LISO : MAT.REVOCO; muro = calma(x.pinta ? x.color : C.bajo); if (x.color) tono = calma(x.color); ban |= 2; base = z0 + (x.base || 0); }
      pared(u0, u1, z0, z1, muro, mt, pz, tono, x.s, ban, base);
      const vecina = q => { const y = hay.get((x.c + q) * 100 + x.f); return y && y.z === x.z && y.sale; };
      if (R && 'BT'.includes(x.z)) {
        const F = x.z === 'B' ? .75 : 1.15, corre = x.z === 'T', a = corre ? (vecina(-1) ? u0 : u0 + .1) : c - 1.25, b = corre ? (vecina(1) ? u1 : u1 - .1) : c + 1.25;
        caja(B.solido, a, b, z0 - .2, z0, 0, F, color, MAT.LISO, { frente: 'forjado', lado: 'forjado' });
        const macizo = corre && (C.mat === 'ladrillo' || C.ano >= 1975); if (macizo) caja(B.solido, a, b, z0, z0 + 1, F - .15, F, ante, C.ante === C.color ? mc : MAT.LADRILLO, { frente: 'peto' });
        else caja(B.calado, a, b, z0, z0 + 1.25, 0, F, color, MAT.CALADO, { frente: C.ano >= 1995 ? 'barandaVidrio' : 'barandilla', lado: C.ano >= 1995 ? 'barandaVidrio' : 'barandilla', sinTapas: true });
        if (macizo) for (const [u, q] of [[a, -1], [b, 1]]) if (!vecina(q)) caja(B.solido, q < 0 ? u : u - .15, q < 0 ? u + .15 : u, z0, z0 + 1, 0, F - .15, ante, C.ante === C.color ? mc : MAT.LADRILLO);
      } else if (R && x.z === 'G') caja(B.solido, c - Math.min(W, 3) / 2, c + Math.min(W, 3) / 2, z0 - .2, z0 + 2.75, 0, .95, color, MAT.LISO, { frente: 'galeria', lado: 'galeria' });
      else if (R && x.z === 'M') caja(B.solido, u0 + .15, u1 - .15, z0 - .2, z0 + 2.8, 0, .8, color, mc, { frente: 'salon' + n, tono: per, s: x.s });
      if (V.ligera) { if (x.rotulo) { const z = Math.min(base + 2.9, z1 - .85), A = [[u0, z], [u1, z], [u1, z + .8], [u0, z + .8]]; cara(B.solido, A.map(([u, q]) => en(u, q, .06)), fuera, A.map(([u, q]) => [(u - c) / PX + ANCHO / 2, (q - z) / PX]), A.map(([u, q]) => [orden + u, q - m.suelo]), tono, tono, de['rotulo' + x.s % 3], MAT.LISO, x.s); } continue; }
      if (x.mas === 'aire') { const f = x.z === 'M' && R ? .8 : 0, u = c + (x.s % 2 ? 1 : -1) * Math.min(.9, W / 2 - .5); caja(B.solido, u - .45, u + .45, z0 + .1, z0 + .75, f, f + (V.relieve ? .4 : .06), [214, 212, 204], MAT.LISO, { frente: 'aire', lado: 'aire', tapa: 'aire' }); }
      if (x.mas === 'ropa' && !(V.gasto && x.s % 3)) { const f = V.relieve ? .45 : .06, Q = [[c - 1.1, z0 - .5], [c + 1.1, z0 - .5], [c + 1.1, z0 + 1.1], [c - 1.1, z0 + 1.1]]; cara(B.calado, Q.map(([u, z]) => en(u, z, f)), fuera, Q.map(([u, z]) => [(u - c + 1.1) / PX, (z - z0 + .5) / PX]), Q.map(([u, z]) => [orden + u, z - m.suelo]), color, per, de.ropa0, MAT.CALADO, x.s); info.relieves++; }
      if (x.mas === 'toldo' && (R || !x.f) && !(V.gasto && x.s % 2)) { // paño inclinado
        const F = V.relieve ? (x.f ? 1.35 : 1.5) : .06, zt = x.f ? z0 + 2.5 : base + 2.9, a = u0 + .1, b = u1 - .1, Q = [[a, zt - .85, F], [b, zt - .85, F], [b, zt, 0], [a, zt, 0]], k = Math.hypot(.85, F), to = x.f ? rgb(TOLDO[(C.i + (x.s % 6 ? 0 : 1)) % 5]) : tono;
        cara(B.solido, Q.map(([u, z, f]) => en(u, z, f)), [fuera[0] * .85 / k, F / k, fuera[2] * .85 / k], Q.map(([u, , f], i) => [(u - a) / PX, i > 1 ? k / PX : 0]), Q.map(([u, z]) => [orden + u, z - m.suelo]), to, to, de[x.f ? 'toldo' : 'toldoLiso'], MAT.CALADO, x.s); info.relieves++;
      }
      if (x.rotulo) { const F = V.relieve ? .2 : .05, z = Math.min(base + 2.9, z1 - .85); caja(B.solido, u0, u1, z, z + .8, 0, F, tono, MAT.LISO, { frente: 'rotulo' + x.s % 3, tono, tapa: 'forjado' }); }
    }
    if (V.relieve && m.tipo === 'calle' && Math.abs(m.h - suelo(arriba + 1)) < .01 && m.alero !== 0) caja(B.solido, 0, L, m.h - .25, m.h, 0, .45, color, MAT.LISO, { frente: 'forjado', lado: 'forjado' }); // remate
  }
  return { solido: cierra(B.solido), calado: cierra(B.calado), info: { ...info, triangulos: (B.solido.idx.length + B.calado.idx.length) / 3 } };
}
function tanda() { return { pos: [], nor: [], uv: [], ab: [], muro: [], tono: [], dato: [], idx: [] }; }
function cierra(T) { return { pos: new Float32Array(T.pos), nor: new Int8Array(T.nor), uv: new Float32Array(T.uv), ab: new Float32Array(T.ab), muro: new Uint8Array(T.muro), tono: new Uint8Array(T.tono), dato: new Uint8Array(T.dato), idx: new Uint32Array(T.idx) }; }
