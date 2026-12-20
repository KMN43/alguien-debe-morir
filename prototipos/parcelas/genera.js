// Las dos versiones: red de caminos propia y ajustes del bisector. Devuelve geometría (sin pintar).
import * as G from './geo.js';

export const W = 480, H = 270;

// Ajustes: [clave, texto, mín, máx, paso]
export const AJUSTES = [
  ['tam', 'Tamaño de parcela (lado, px)', 8, 90, 1], ['mezcla', 'Mezcla de grandes y pequeñas', 0, 2, .05],
  ['largo', 'Largo máximo de una tira (veces el ancho)', 1.5, 10, .5], ['finca', 'Tamaño de finca (px)', 30, 240, 5], ['frente', 'Parcelas que dan al camino (tiras)', 0, 1, .05],
  ['desigual', 'Máxima desigualdad de un corte', 1.5, 12, .5], ['giro', 'Tramo antes de doblar un corte (px)', 1, 30, 1],
  ['recto', 'Cortes rectos (umbral de paralelismo)', .8, 1, .005], ['minLleno', 'Ribazo si llena menos de su caja', 0, .9, .01],
  ['minProp', 'Ribazo si es más estrecha que', 0, .6, .01], ['curva', 'Curvas de los caminos', 0, 3, .05],
  ['caminos', 'Caminos', 0, 12, 1], ['abandono', 'Campos abandonados', 0, 1, .05],
];
export const VERSIONES = {
  huerta: {
    nombre: 'A · Huerta de regadío', red: 'huerta',
    P: { tam: 11, largo: 7, mezcla: .8, finca: 75, frente: .85, desigual: 6, giro: 6, recto: .97, minLleno: .5, minProp: .12, curva: .5, caminos: 6, abandono: .2, paso: 3 },
  },
  secano: {
    nombre: 'B · Secano', red: 'secano',
    // ajustes elegidos por Jorge
    P: { tam: 55, largo: 2, mezcla: 2, finca: 145, frente: .25, desigual: 9.5, giro: 10, recto: .96, minLleno: .43, minProp: 0, curva: 2.6, caminos: 7, abandono: .85, paso: 4 },
  },
};

function redHuerta(P, r) {
  const red = [], pon = (pts, tipo, ancho) => { red.push({ pts, tipo, ancho }); return pts; };
  const y0 = H * (.35 + .3 * r()), a0 = (r() - .5) * .3;
  const carretera = pon(G.traza([0, y0], a0, { W, H, curva: P.curva * .4 }, r), 'carretera', 3);
  const lado = r() < .5 ? -1 : 1, y1 = Math.min(H - 20, Math.max(20, y0 + lado * (70 + 40 * r())));
  const madre = pon(G.traza([0, y1], a0 + (r() - .5) * .2, { W, H, curva: P.curva, red: red.map(c => c.pts), para: false }, r), 'acequia', 2);
  // caminos y brazales perpendiculares, cada uno hasta el siguiente camino o el borde
  const ramas = (linea, tipo, ancho, cada) => {
    const L = G.largoDe(linea);
    for (let d = cada * (.3 + .5 * r()); d < L; d += cada * (.75 + .5 * r())) {
      const e = G.enLinea(linea, d); if (!e) break;
      for (const s of [-1, 1]) { if (r() < .25) continue;
        pon(G.traza(e.p, e.ang + s * (Math.PI / 2 + (r() - .5) * .25), { W, H, curva: P.curva * .12, red: red.filter(c => c.pts !== linea).map(c => c.pts), para: true }, r), tipo, ancho); }
    }
  };
  const cada = Math.max(40, 480 / Math.max(1, P.caminos));
  ramas(carretera, 'camino', 2, cada);
  ramas(madre, 'acequia', 1, cada * 1.1);
  return red;
}
function redSecano(P, r) {
  const red = [], pon = (pts, tipo, ancho) => { red.push({ pts, tipo, ancho }); return pts; };
  const vertical = r() < .5;
  pon(vertical ? G.traza([W * (.3 + .4 * r()), 0], Math.PI / 2 + (r() - .5) * .4, { W, H, curva: P.curva * .3 }, r)
               : G.traza([0, H * (.3 + .4 * r())], (r() - .5) * .4, { W, H, curva: P.curva * .3 }, r), 'carretera', 3);
  for (let k = 0; k < P.caminos; k++) {
    // sale de un camino que ya existe, con un ángulo de 40 a 90 grados, y serpentea hasta dar con otro o con el borde
    const base = red[Math.floor(r() * red.length)].pts, e = G.enLinea(base, G.largoDe(base) * (.1 + .8 * r())); if (!e) continue;
    const ang = e.ang + (r() < .5 ? -1 : 1) * (Math.PI * (.22 + .28 * r()));
    pon(G.traza(e.p, ang, { W, H, curva: P.curva, red: red.filter(c => c.pts !== base).map(c => c.pts), para: true }, r), 'camino', 2);
  }
  // un barranco seco que cruza de borde a borde: corta parcelas y lleva matorral
  if (r() < .8) pon(G.traza([W * r(), 0], Math.PI / 2 + (r() - .5) * .8, { W, H, curva: P.curva * 1.4, paso: 3 }, r), 'barranco', 4);
  return red;
}

export function genera(version, P, semilla) {
  const r = G.azar(semilla * 7919 + 13), V = VERSIONES[version];
  const caminos = V.red === 'huerta' ? redHuerta(P, r) : redSecano(P, r);
  return reparte(caminos, P, r, W, H);
}

// de la red de caminos a parcelas (sirve también con caminos reales de OpenStreetMap)
/* inicio: polígonos de partida (las zonas de cultivo de OpenStreetMap); si no, todo el rectángulo */
export function reparte(caminos, P, r, W, H, esCampo = () => true, inicio = null) {
  let bloques = inicio?.length ? inicio.map(b => G.area(b) < 0 ? b.slice().reverse() : b) : [[[0, 0], [W, 0], [W, H], [0, H]]];
  for (const c of caminos) bloques = bloques.flatMap(b => G.partePorLinea(b, c.pts));
  bloques = bloques.filter(b => Math.abs(G.area(b)) > 30 && esCampo(b));

  // fincas: semillas sobre los caminos (las lindes entre fincas salen perpendiculares a ellos) y relleno
  const sem = [], lejos = (p, d) => sem.every(s => (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2 > d * d);
  for (const c of caminos) { const L = G.largoDe(c.pts);
    for (let d = r() * P.finca; d < L; d += P.finca * (.7 + .6 * r())) { const e = G.enLinea(c.pts, d); if (e && lejos(e.p, P.finca * .55)) sem.push(e.p); } }
  for (let k = 0; k < 4000; k++) { const p = [r() * W, r() * H]; if (lejos(p, P.finca * .9)) sem.push(p); }
  const celdas = G.voronoi(sem, W, H, P.finca * 4);
  const caja = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; };
  const cc = celdas.map(caja), fincas = [];
  for (const b of bloques) { const bb = caja(b);
    celdas.forEach((c, i) => { const k = cc[i]; if (!c.length || k[0] > bb[2] || k[2] < bb[0] || k[1] > bb[3] || k[3] < bb[1]) return;
      const q = G.interseca(b, c); if (q.length >= 3 && Math.abs(G.area(q)) > 12) fincas.push(q); }); }

  // rumbo del camino más cercano a cada finca: las tiras se cortan perpendiculares a él
  const segs = []; for (const c of caminos) for (let i = 0; i + 1 < c.pts.length; i++) segs.push([c.pts[i], c.pts[i + 1]]);
  const rumbo = p => { let m = 1e18, d = null; for (const [a, b] of segs) { const e = G.sub(b, a), t = Math.max(0, Math.min(1, G.dot(G.sub(p, a), e) / (G.dot(e, e) || 1))), q = G.add(a, G.mul(e, t)), dd = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (dd < m) { m = dd; d = G.nor(e); } } return d; };

  const parcelas = [];
  fincas.forEach((f, fi) => {
    const piezas = G.bisecta(f, { ...P, dir: r() < P.frente ? rumbo(G.centroide(f)) : null }, r);
    for (const p of piezas) {
      const a = Math.abs(G.area(p)), b = G.obb(p), lleno = a / Math.max(1e-6, b.lu * b.lv), prop = b.lv / Math.max(1e-6, b.lu);
      parcelas.push({ p, finca: fi, a, caja: b, lleno, prop, ribazo: a < 10 || lleno < P.minLleno || prop < P.minProp });
    }
  });
  return { W, H, caminos, bloques, fincas, parcelas, semillas: sem };
}
