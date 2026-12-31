// node fachadas.mjs [prefijo de referencia]: decide qué lleva cada módulo de fachada de toda la zona, o solo de una manzana -> datos/fachadas.json. Sin pantalla.
// Un muro se parte en tramos según lo que tiene delante; un tramo, en columnas de unos 3 m, y cada columna, en plantas. Una celda, una pieza.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { inflateSync } from 'node:zlib';
import { DATOS, rejilla, lee, leeBin } from './tejados.mjs'; import { alto, cota } from './volumen.js'; import { empaca, LOCAL } from './kit.js';
export const MODULO = 3, LUCES = 60, M = .5; // ancho buscado, m² por debajo de los que un hueco es patio de luces, rejilla
// V ventana, B balcón, T terraza, G galería, M mirador, v ventanuco, P paño ciego · bajo: D portal, C cierre metálico, E escaparate, J garaje, R ventana con reja
export const HUECOS = 'VBTGMvDCEJR', SALEN = 'BTGM';
const PATRON = { baja: ['VV', 'VPV'], barrio: ['VBV', 'VVV', 'VGV', 'VTTV'], medio: ['TTV', 'TVMV', 'VVG'], alto: ['TTVV', 'TTTV', 'MVT'] };
const LADRILLO = ['#985a3f', '#8c4d3b', '#a56a4a', '#8f7a66', '#b39c72'], REVOCO = ['#d2cbb1', '#d3ac6a', '#d38a55', '#c9b48f', '#b9b2a6', '#c08a6c'], MEDIANERA = ['#a8957c', '#b3a994', '#9c8a78', '#a68d78'], PATIO = ['#cfc8b6', '#c4b79c', '#d6d0c4'];
const PERSIANA = ['#ddd6c4', '#cfc4a8', '#b9a88a', '#8a6a4c', '#e8e4da'];

export function azar(...n) { let h = 2166136261; for (const c of n.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return ((h = Math.imul(h, 3266489909)) ^ h >>> 16) >>> 0; }
const suerte = (...n) => azar(...n) / 4294967296, uno = (l, ...n) => l[azar(...n) % l.length];
const sup = r => r.reduce((t, q) => t + q.reduce((s, [x, y], i) => { const [a, b] = q[(i + 1) % q.length]; return s + x * b - a * y; }, 0) / 2, 0);

// La calle pintada, para saber qué muro da a una calzada: true, false o null si se sale del plano. Solo PNG de grises de 8 bits, que es lo que escribe calle.py
export function calzadas() { const lee = leeCalle(); return (x, y) => { const v = lee(x, y); return v < 0 ? null : v >= 3 && v <= 7 || v === 15 || v === 16; }; } // asfalto, marcas, bordillo y bici
// el índice de la paleta de la calle en un punto; -1 fuera del plano
export function leeCalle() {
  const c = lee('calle'), w = c.ancho / 2, T = [0, 1].map(k => { const b = readFileSync(new URL(`calle-${k}.png`, DATOS)), z = []; if (b[24] !== 8 || b[25] !== 0 || b[28]) throw Error('calle.png no es de grises de 8 bits'); for (let i = 8; i < b.length;) { const n = b.readUInt32BE(i); if (b.toString('latin1', i + 4, i + 8) === 'IDAT') z.push(b.subarray(i + 8, i + 8 + n)); i += n + 12; }
    const q = inflateSync(Buffer.concat(z)), o = new Uint8Array(w * c.alto); for (let y = 0; y < c.alto; y++) { const f = q[y * (w + 1)]; for (let x = 0; x < w; x++) { const i = y * w + x, a = x ? o[i - 1] : 0, u = y ? o[i - w] : 0, e = x && y ? o[i - w - 1] : 0, p = a + u - e, A = Math.abs(p - a), U = Math.abs(p - u), X = Math.abs(p - e); o[i] = q[y * (w + 1) + 1 + x] + (f === 1 ? a : f === 2 ? u : f === 3 ? a + u >> 1 : f === 4 ? A <= U && A <= X ? a : U <= X ? u : e : 0); } } return o; });
  return (x, y) => { const i = Math.floor((x - c.x) / c.mpp), j = Math.floor((c.y - y) / c.mpp); if (i < 0 || j < 0 || i >= c.ancho || j >= c.alto) return -1; return T[i < w ? 0 : 1][j * w + i % w]; };
}

// Lo anterior a 1940 en la zona grande (medio casco): revocos claros, balcones de forja alineados y algún mirador; ni terrazas, ni galerías de aluminio, ni garaje. Es una regla, no un dato de cada casa
const VIEJO = { baja: ['VV', 'BV'], barrio: ['BB', 'BVB', 'BBV', 'VBV'], medio: ['BB', 'BVB', 'BMB', 'BBV'], alto: ['BB', 'BMB'] }, CAL = [...REVOCO, '#cdb48c', '#bfae95', '#c7a07c', '#d8cdb4'];
export const antiguo = (e, C) => { if (!(e.ano > 0 && e.ano < 1940)) return C; const mat = suerte(e.ref, 'mat') < .16 ? 'ladrillo' : 'revoco', color = uno(mat === 'ladrillo' ? LADRILLO : CAL, e.ref, 'color'), casa = C.clase === 'vivienda', comercio = casa && C.familia !== 'baja' ? suerte(e.ref, 'com') < .7 : C.comercio;
  return { ...C, epoca: 1, mat, color, ante: color, comercio, garaje: false, bajo: comercio ? C.comercio ? C.bajo : '#b9b2a6' : color, imposta: 1, patron: casa ? uno(VIEJO[C.familia], e.ref, 'patron') : 'VPV' }; };

// Carácter del edificio: sale de plantas, año y viviendas; la ficha, si la hay, corrige color y ritmo
export function caracter(e, ficha = {}) {
  const n = Math.max(...e.partes.map(p => p.p)), fam = n <= 3 ? 'baja' : n <= 5 ? 'barrio' : n <= 8 ? 'medio' : 'alto', A = Math.max(...e.partes.filter(p => p.p > 1).map(p => sup(p.r)), 0), cuerpo = e.partes.find(p => p.p > 1 && sup(p.r) === A)?.p || n;
  // lo que no es de viviendas no lleva balcones ni ropa; colegios y naves, tampoco locales
  const clase = e.viv || e.uso === 'residential' || !e.uso ? 'vivienda' : e.uso === 'industrial' ? 'nave' : e.uso === 'publicServices' ? 'publico' : 'comercio';
  const mat = ficha.mat || (fam === 'baja' ? 'revoco' : suerte(e.ref, 'mat') < (fam === 'barrio' ? .55 : .8) ? 'ladrillo' : 'revoco'), color = ficha.color || uno(mat === 'ladrillo' ? LADRILLO : REVOCO, e.ref, 'color');
  // si las viviendas se reparten justas entre las plantas de arriba, abajo hay locales; si no, abajo también se vive
  const comercio = ficha.comercio ?? (clase === 'comercio' || clase === 'vivienda' && fam !== 'baja' && (e.ano >= 1990 || e.uso !== 'residential' || cuerpo > 1 && e.viv % (cuerpo - 1) === 0));
  return { ref: e.ref, ano: e.ano, familia: fam, clase, plantas: n, comercio, garaje: e.ano >= 1975 && e.viv > 15, mat, color, ante: ficha.ante || color, bajo: ficha.bajo || (comercio ? uno(['#a9a49b', '#8f8a84', '#b9b2a6'], e.ref, 'bajo') : mat === 'ladrillo' ? uno(REVOCO, e.ref, 'bajo') : color),
    imposta: ficha.imposta ?? +(suerte(e.ref, 'imp') < .35), patron: ficha.patron || (clase === 'vivienda' ? uno(PATRON[fam], e.ref, 'patron') : clase === 'nave' ? 'VP' : 'VVV'), medianera: uno(MEDIANERA, e.ref, 'med'), patio: uno(PATIO, e.ref, 'pat'), persiana: uno(PERSIANA, e.ref, 'per') };
}

export function plan(d, cub, tej, manzana, fichas = {}, calzada = () => null, nuevo = () => false) { // nuevo(e): edificios con las reglas del casco (antiguo, calles estrechas y peatonales)
  const todas = d.edificios.flatMap(e => e.partes.map(p => ({ e, p }))), suyas = todas.map((v, i) => i).filter(i => todas[i].e.ref.startsWith(manzana)), E = d.edificios.filter(e => e.ref.startsWith(manzana));
  const R = rejilla({ ...d, edificios: E }), { nx, ny, id, partes } = R, H = Float32Array.from(id, k => k ? partes[k - 1].e.suelo + alto(partes[k - 1].p, d) : -1e9);
  const celda = (x, y) => { const i = Math.floor((x - R.x0) / M), j = Math.floor((y - R.y0) / M); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; }, vecinas = i => [i % nx ? i - 1 : -1, i % nx < nx - 1 ? i + 1 : -1, i - nx, i + nx].filter(v => v >= 0 && v < id.length);
  const calle = new Uint8Array(id.length), cola = [0]; calle[0] = 1; while (cola.length) for (const v of vecinas(cola.pop())) if (!calle[v] && !id[v]) { calle[v] = 1; cola.push(v); }
  const libre = (i, z) => i < 0 || H[i] <= z + .3;
  const amplio = (i, z) => { const v = new Set([i]), c = [i]; while (c.length && v.size * M * M < LUCES) for (const w of vecinas(c.pop())) if (!v.has(w) && libre(w, z)) { v.add(w); c.push(w); } return v.size * M * M >= LUCES; };
  // la rejilla decide deprisa; lo que se abre o sale se confirma con la planta exacta
  const cajon = new Map(), clave = (x, y) => Math.floor(x / 10) * 1e4 + Math.floor(y / 10); partes.forEach((p, k) => { const X = p.r[0].map(q => Math.floor(q[0] / 10)), Y = p.r[0].map(q => Math.floor(q[1] / 10)); for (let i = Math.min(...X); i <= Math.max(...X); i++) for (let j = Math.min(...Y); j <= Math.max(...Y); j++) { const c = i * 1e4 + j; cajon.has(c) ? cajon.get(c).push(k) : cajon.set(c, [k]); } });
  const exacto = (x, y) => partes[(cajon.get(clave(x, y)) || []).find(k => { let s = false; for (const q of partes[k].r) for (let i = 0, n = q.length; i < n; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) % n]; if (ay > y !== by > y && x < ax + (y - ay) / (by - ay) * (bx - ax)) s = !s; } return s; })], cima = w => w.e.suelo + alto(w.p, d);
  // altura real del tejado de un volumen vecino: su teja puede tapar la ventana
  const porVol = new Map(); for (let t = 0; t < tej.n; t++) { const k = tej.col[t]; if (todas[k].e.ref.startsWith(manzana) && tej.mat[t] !== 3) porVol.has(k) ? porVol.get(k).push(t) : porVol.set(k, [t]); }
  const techo = (k, x, y) => { for (const t of porVol.get(suyas[k]) || []) { const [ax, ay, az, bx, by, bz, cx, cy, cz] = tej.pos.subarray(t * 9, t * 9 + 9), D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 1e-6) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (-y - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (-y - cz)) / D; if (u >= -.01 && v >= -.01 && u + v <= 1.01) return u * ay + v * by + (1 - u - v) * cy; } return -1e9; };
  // ¿hay calzada enfrente, antes que otro edificio? Fuera del plano no se sabe: se da por buena
  const frente = en => [.2, .5, .8].some(t => { for (let f = .7; f < 28; f += .5) { const q = en(t, f), c = calzada(...q); if (c !== false) return true; if (f > 1.2 && R.en(...q)) return false; } return false; });
  // las semillas cuentan dentro de cada manzana: vestir más zona no cambia lo ya visto
  const cuentaE = new Map(), cuentaK = new Map(), sigue = (M, e) => { const q = e.ref.slice(0, 5), n = M.get(q) || 0; M.set(q, n + 1); return n; }, orden = new Map(E.map((e, i) => [e, i])), kl = partes.map(p => sigue(cuentaK, p.e));
  const muros = [], fichasE = E.map(e => ({ ...(e.ficha ? { ...caracter(e, e.ficha), clase: 'publico', garaje: false, medianera: e.ficha.color, patio: e.ficha.color } : nuevo(e) && !fichas[e.ref] ? antiguo(e, caracter(e)) : caracter(e, fichas[e.ref])), i: sigue(cuentaE, e), pie: e.pie, suelo: e.suelo }));
  partes.forEach((p, k) => {
    const { e } = p, ie = orden.get(e), C = fichasE[ie], casa = C.clase === 'vivienda', estrecha = nuevo(e), h = e.suelo + alto(p.p, d), s = sup(p.r);
    p.r.forEach((q, iq) => q.forEach((a, ia) => {
      const b = q[(ia + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .02) return;
      const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, en = (u, f) => [a[0] + tx * u + ty * f, a[1] + ty * u - tx * f], n = Math.max(1, Math.round(l / M)); let tr = [];
      for (let i = 0; i < n; i++) { const o = R.en(...en((i + .5) / n * l, .7)), u = tr.at(-1); if (u && u.o === o) u.b = (i + 1) / n * l; else tr.push({ o, a: i / n * l, b: (i + 1) / n * l }); }
      for (let i = 0; tr.length > 1 && i < tr.length;) if (tr[i].b - tr[i].a < 1) { const v = i ? tr[i - 1] : tr[1]; v.a = Math.min(v.a, tr[i].a); v.b = Math.max(v.b, tr[i].b); tr.splice(i, 1); i = Math.max(0, i - 1); } else i++; // las migajas, con su vecino
      for (const { o, a: u0, b: u1 } of tr) {
        const w = o ? partes[o - 1] : null, tapa = w ? w.e.suelo + alto(w.p, d) : -1e9, L = u1 - u0, m = { e: ie, k: suyas[k], p: p.p, a: en(u0, 0), b: en(u1, 0), pie: e.pie, suelo: e.suelo, h, f0: 0, n: Math.max(1, Math.floor(L / MODULO + .33)), celdas: [] };
        const sem = [e.ref, kl[k], iq, ia, Math.round(u0)], medio = en((u0 + u1) / 2, .7), out = celda(...medio);
        m.tipo = tapa >= h - .05 ? 'oculto' : w && w.e !== e ? 'medianera' : null; muros.push(m); if (m.tipo) continue;
        // lo que se ve por encima de lo que tapa
        const f0 = w ? [...Array(p.p).keys()].find(f => e.suelo + (f ? alto(f, d) : 0) >= tapa - .3) ?? p.p : 0, z0 = f => e.suelo + (f ? alto(f, d) : 0);
        if (f0 >= p.p) { m.tipo = 'medianera'; continue; }
        let llega = false; for (let f = .7; f < 6; f += .5) { const i = celda(...en((u0 + u1) / 2, f)); if (i < 0 || calle[i]) { llega = true; break; } if (!libre(i, z0(f0))) break; }
        m.tipo = llega ? 'calle' : amplio(out, z0(f0)) ? 'patio' : 'luces'; m.f0 = f0; if (llega && !f0) m.frente = frente((t, f) => en(u0 + L * t, f));
        const caseton = w && s < 35 && p.p - w.p <= 1, W = L / m.n;
        for (let c = 0; c < m.n; c++) {
          const uc = u0 + (c + .5) * W, base = [en(uc, .3), en(uc - W / 2, .3), en(uc + W / 2, .3)].map(q => cota(d, ...q));
          for (let f = f0; f < p.p; f++) {
            const r = suerte(...sem, c, f), x = { c, f, s: azar(...sem, c, f) % 251 }; let z = 'P';
            if (W < 1.55 || caseton) z = 'P';
            else if (e.ficha?.ciego && (m.tipo !== 'calle' || p.p > 7)) z = 'P'; // iglesias: muro liso; las torres llevan sus huecos en singulares-zona.js
            else if (m.tipo === 'luces') z = c % 2 === 0 || r < .5 ? 'v' : 'P';
            else if (m.tipo === 'patio') z = f === 0 || !casa ? (r < .5 ? 'V' : 'P') : 'VGVV'[(c + azar(e.ref) % 4) % 4]; // pocas galerías y cocinas a ventana
            else if (f) { const P = C.patron, j = c % (2 * P.length); z = P[j < P.length ? j : 2 * P.length - 1 - j]; if ((z === 'B' || z === 'T') && C.ano < 1990 && !C.epoca && r < .28) z = 'G'; }
            else z = '?';
            if (f === f0 && w && techo(o - 1, ...en(uc, .4)) > z0(f) + .8) z = 'P';
            // cada pieza necesita su ancho; donde no cabe entera va la menor
            if (W < 2.55 && 'BT'.includes(z) || W < 2.85 && z === 'M' || W < 2.1 && z === 'G') z = 'V'; if (W < 2.1 && z === 'V') z = 'v';
            if (z !== '?' && z !== 'P' && [.45, .7].some(g => !libre(celda(...en(uc, g)), z0(f)))) z = 'P';
            if (z !== 'P' && [.3, .45, .6].some(g => { const v = exacto(...en(uc, g)); return v && (v.e !== e || cima(v) > z0(f) + .3); })) z = 'P';
            // solo sale a la calle o al patio lo que tiene sitio delante, y nunca sobre la propia cubierta
            if (SALEN.includes(z)) x.sale = +[-1, 0, 1].every(q => [.4, .9, 1.5].every(g => { const i = celda(...en(uc + q * (W / 2 - .1), g)); return i < 0 || libre(i, f0 === f && w ? -1e8 : z0(f) - 1); }));
            if (x.sale && [.1, W / 2, W - .1].some(u => [.5, .8, 1.1].some(g => { const v = exacto(...en(uc - W / 2 + u, g)); return v && cima(v) > z0(f) - .35; }))) x.sale = 0;
            if (x.sale && estrecha && !(z === 'B' ? [2, 2.4] : [2, 2.6, 3.2]).every(g => libre(celda(...en(uc, g)), z0(f) - 1))) { x.z = z = 'V'; x.sale = undefined; } // enfrente también puede haber un voladizo: en una calle estrecha, ventana
            if (f === 0) x.base = Math.round(4 * Math.max(-.75, Math.min(.75, Math.max(...base) - e.suelo))) / 4; // la puerta, a la cota de su acera
            x.z = z; x.per = [0, 1, 1, 1, 2, 2, 2, 3, 3][Math.floor(suerte(...sem, c, f, 'p') * 9)]; const g = suerte(...sem, c, f, 'x');
            if (f && 'VM'.includes(z) && g < .15) x.mas = 'aire'; else if (!casa) ; else if (f && m.tipo === 'calle' && 'TB'.includes(z) && g < .22) x.mas = 'toldo'; else if (f && m.tipo !== 'calle' && 'Vv'.includes(z) && g < .4) x.mas = 'ropa';
            m.celdas.push(x);
          }
        }
      }
    }));
  });
  // bajos a la calle: un portal en el tramo más largo; lo demás, locales de uno a tres módulos o ventanas con reja
  E.forEach((e, ie) => {
    const cabe = m => +(Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]) / m.n >= 2.1), C = fichasE[ie], T0 = muros.filter(m => m.e === ie && m.celdas.some(x => x.z === '?')); if (nuevo(e) && T0.length && !T0.some(m => m.frente)) { const m = T0.reduce((a, b) => cabe(b) - cabe(a) || b.n - a.n > 0 ? b : a); m.frente = true; } /* a una calle peatonal: su muro más largo hace de fachada */ const T = T0.sort((a, b) => cabe(b) - cabe(a) || b.frente - a.frente || b.n - a.n || a.k - b.k); let nl = 0;
    T.forEach((m, im) => {
      const ancho = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]) / m.n, B = m.celdas.filter(x => x.z === '?').sort((a, b) => a.c - b.c), por = im ? -1 : Math.floor(B.length / 2), gar = !im && C.garaje && B.length > 2 ? 0 : -1;
      const tienda = C.comercio && m.frente && ancho >= 2.5; if (ancho < 2.1 || im && C.comercio && m.frente && !tienda) { for (const x of B) x.z = 'P'; return; } // un chaflán estrecho, sin local
      for (let i = 0; i < B.length;) {
        if (i === por) { B[i++].z = 'D'; continue; } if (i === gar) { B[i++].z = 'J'; continue; }
        if (e.ficha?.ciego) { B[i++].z = 'P'; continue; } if (C.clase === 'nave') { B[i].z = i % 3 === 1 ? 'J' : 'P'; i++; continue; }
        if (!tienda) { B[i++].z = 'R'; continue; }
        const n = 1 + azar(e.ref, 'l', nl) % 3, color = LOCAL[azar(e.ref, 'c', nl) % LOCAL.length], cerrado = suerte(e.ref, 'a', nl) < .45, toldo = suerte(e.ref, 't', nl) < .3, pinta = suerte(e.ref, 'q', nl) < .5; nl++;
        for (let j = 0; j < n && i < B.length && i !== por && i !== gar; j++, i++) Object.assign(B[i], { z: cerrado || suerte(e.ref, 'b', nl, j) < .2 ? 'C' : 'E', local: nl, color, pinta: +pinta, rotulo: 1, ...(toldo && !cerrado ? { mas: 'toldo' } : {}) });
      }
    });
  });
  const X = E.flatMap(e => e.partes.flatMap(p => p.r[0])), mm = i => { const v = X.map(q => q[i]); return (Math.min(...v) + Math.max(...v)) / 2; };
  return { manzana, centro: [mm(0), mm(1)], bajo: d.bajo, planta: d.planta, edificios: fichasE, muros };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manzana = process.argv[2] || '', f = new URL('./fuentes/fichas.json', import.meta.url), hoy = new URL('./datos/avenida.json', import.meta.url), suyos = process.env.ZONA === 'grande' && new Set(JSON.parse(readFileSync(hoy)).edificios.map(e => e.ref)), p = plan(lee('avenida'), lee('cubiertas'), leeBin(), manzana, existsSync(f) ? JSON.parse(readFileSync(f)) : {}, calzadas(), suyos ? e => !suyos.has(e.ref) : undefined); // los edificios de la ciudad de siempre no cambian
  if (!p.muros.length) { console.log('No hay edificios en la manzana', manzana); process.exit(1); }
  writeFileSync(new URL('fachadas.json', DATOS), JSON.stringify(empaca(p))); const cuenta = (l, f) => l.reduce((o, x) => (o[f(x)] = (o[f(x)] || 0) + 1, o), {});
  console.log(p.edificios.length, 'edificios; muros', cuenta(p.muros, m => m.tipo), 'piezas', cuenta(p.muros.flatMap(m => m.celdas), x => x.z), 'añadidos', cuenta(p.muros.flatMap(m => m.celdas), x => x.mas || '-'));
  console.log('familias', cuenta(p.edificios, e => e.familia), 'clases', cuenta(p.edificios, e => e.clase), 'con locales', p.edificios.filter(e => e.comercio).length);
}
