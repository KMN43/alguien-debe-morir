// Del trazado de trincheras (píxeles del mapa) al plano en metros de ../fortificaciones. No cambia el trazado: solo redondea esquinas,
// engancha los ramales a la zanja y añade lo que el trazado no lleva (puestos de tiro, detalles, rodadas), con su propio azar.
import { plano, suaviza, largo, punto, azar } from '../fortificaciones/recetas.js';
import { viste } from '../fortificaciones/detalles.js';
import { ventana, hash } from '../fortificaciones/relieve.js';
import { vehiculo, suma, vale, CLASES, DANOS } from '../vehiculos/recetas.js';

const USO = .7;   // cuánto se ha vivido y tirado allí (0-1)
function engancha(lineas, x, y) { let b = null, bd = 1e9;   // punto de la trinchera más cercano
  for (const l of lineas) for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], dx = l[i][0] - ax, dy = l[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), X = ax + dx * t, Y = ay + dy * t, d = Math.hypot(X - x, Y - y); if (d < bd) { bd = d; b = [X, Y]; } }
  return b; }
function parte(pts, libre, paso, min) { const o = []; let t = [], L = largo(pts); const fin = () => { if (t.length > 1 && largo(t) >= min) o.push(t); t = []; };   // trozos de la línea por donde se puede pasar
  for (let s = 0; s <= L; s += paso) { const q = punto(pts, s); if (libre(q.x, q.y)) t.push([q.x, q.y]); else fin(); } fin(); return o; }

// Vehículos destruidos de ../vehiculos: el sitio y el tipo son los de genera(); clase, daño, estado y orientación salen de la semilla, con azar propio.
// En una calle el vehículo sigue su dirección; casi todos iban hacia la línea y algunos volvían.
const CLASE = { 'carro-quemado': ['carro', 'carro', 'autop'], 'blindado-quemado': ['bmp', 'bmp', 'ruedas'], 'camion-quemado': ['camion'], 'coche-quemado': ['coche'] };
const PESO = { torreta: 1.4, quemado: 1.6, abierto: 1, oruga: 1, volcado: .6, hoyo: .6, partido: .7, calcinada: 1 };
const ARDE = [['alcanzado', .1], ['ardiendo', .25], ['negro', .2], ['rescoldo', .2], ['frio', .25]], ENTERO = [['ardiendo', .1], ['negro', .1], ['rescoldo', .2], ['frio', .6]];   // los que casi no ardieron, casi siempre fríos
function sortea(l, t) { t *= l.reduce((s, q) => s + q[1], 0); for (const [k, p] of l) if ((t -= p) < 0) return k; return l.at(-1)[0]; }
export function vehiculosDe(G, { mpp, semilla, camino }) {
  return (G.vehic || []).map((q, i) => { const s = Math.floor(hash(semilla * 13 + i * 71 + 5, semilla % 977 + i * 29) * 1e6), r = azar(s), cl = CLASE[q.tipo] || CLASE['carro-quemado'], clase = cl[Math.floor(r() * cl.length)], dano = sortea(Object.keys(DANOS).filter(d => vale(clase, d)).map(d => [d, PESO[d]]), r()), estado = sortea(DANOS[dano].calor < .5 ? ENTERO : ARDE, r()), x = q.x * mpp, y = q.y * mpp;
    let g = camino?.(x, y) ?? q.ang; const alli = Math.sin(g) * G.u[0] - Math.cos(g) * G.u[1] > 0, viene = r() < .8; if (alli === viene) g += Math.PI; g += (r() - .5) * (r() < .25 ? 1.8 : .4);
    return vehiculo(clase, dano, s, { x, y, ang: g * 180 / Math.PI, estado }); }); }
// Lo que se puede mirar de cerca: los puntos fuertes y, detrás, cada vehículo. x, y: centro de la vista en píxeles del mapa; v: qué vehículo es.
// La vista de un vehículo no se sale del mapa, aunque esté en el borde. op: { mpp, tam, semilla, camino, vista: [ancho, alto] en metros, vehic: capa encendida }
export function focosDe(G, op) { const [mw, mh] = op.vista.map(q => q / op.mpp / 2), [tw, th] = op.tam.map(q => q / op.mpp), mete = (q, m, t) => Math.max(m, Math.min(t - m, q));
  return [...G.pfs.map((p, i) => ({ x: p.x, y: p.y, nombre: 'Punto fuerte ' + (i + 1) })), ...(op.vehic ? vehiculosDe(G, op) : []).map((V, v) => ({ x: mete(G.vehic[v].x, mw, tw), y: mete(G.vehic[v].y, mh, th), v, nombre: 'Vehículo ' + (v + 1) + ' · ' + CLASES[V.clase].nombre }))]; }
// ¿cae este punto sobre la chapa? Las casas y el agua tapan la tierra, pero no el vehículo que tienen delante
export const enVehiculo = (vs, x, y, m = 0) => vs.some(V => { const X = x - V.x, Y = y - V.y; if (Math.abs(X) > 9 || Math.abs(Y) > 9) return false; const ux = Math.sin(V.ang), uy = -Math.cos(V.ang); for (let s = 0; s <= 2; s++) { const a = X * ux + (Y + s) * uy, b = -X * uy + (Y + s) * ux; if (Math.abs(a) < V.L / 2 + m && Math.abs(b) < V.W / 2 + m) return true; } return false; });

// G: lo que calcula genera(). op: { mpp, tam, semilla, edad, greca, capa, obstaculo(x, y), campo(x, y), tapado(x, y), arbolado(x, y) }, con x, y en metros
export function planoDe(G, op) {
  const { mpp, capa, semilla } = op, [ux, uy] = G.u, [vx, vy] = G.v, th = Math.atan2(ux, -uy), m = p => [p[0] * mpp, p[1] * mpp], o = { suelo: 'caliza', forma: 'montones', fase: 4, frente: 0, reparto: .5, edad: op.edad, agua: false, uso: USO };
  const r = azar(semilla * 977 + 31), K = plano([0, 0], r, o), { P } = K, redonda = p => suaviza(p.map(m), op.greca ? 1 : 2);
  const lineas = G.trinch.map(t => redonda(t.linea)), comu = G.comu.map(c => { const p = redonda(c), q = engancha(lineas, ...p[0]); return q ? [q, ...p] : p; });
  // 1. zanjas
  if (capa.trinch) { for (const l of lineas) K.zanja('combate', l); for (const rm of G.ramales) { const p = rm.map(m); p[0] = engancha(lineas, ...p[0]) || p[0]; K.zanja('comunicacion', suaviza(p, 1)); } }
  if (capa.comu) for (const c of comu) K.zanja('comunicacion', c, { rampa: [0, 4] });
  if (capa.obst && G.obst) for (const t of parte(G.obst.linea.map(m), (x, y) => !op.obstaculo(x, y), 3, 12)) K.zanja('antitanque', t);
  // 2. puestos de tiro: cada 7-10 m, donde la zanja da la cara al enemigo y no hay otra cosa delante
  if (capa.trinch) { const ocupa = [...(capa.nidos ? G.nidos : [])].map(n => m([n.x, n.y]));
    for (const l of lineas) { const L = largo(l); for (let t = 4; t < L - 3; t += 7 + r() * 3) { const q = punto(l, t), giro = (r() - .5) * .5; if (Math.abs(q.tx * ux + q.ty * uy) > .86 || ocupa.some(([x, y]) => Math.hypot(x - q.x - ux * 3, y - q.y - uy * 3) < 6)) continue; K.puesto(q.x, q.y, th + giro); } } }
  // 3. piezas
  if (capa.refug) for (const f of G.refug) K.refugio(...m([f.x, f.y]), th);
  if (capa.nidos) G.nidos.forEach((n, i) => K.nido(...m([n.x, n.y]), th + (i & 1 ? -.35 : .35)));
  if (capa.morteros) for (const q of G.morteros) K.mortero(...m([q.x, q.y]), th);
  if (capa.red) for (const [k, l, R] of [['refug', G.refug, 3.8], ['nidos', G.nidos, 3.4], ['morteros', G.morteros, 3]]) if (capa[k]) for (const q of l) if (q.red) K.red(...m([q.x, q.y]), R);
  if (capa.crater) for (const c of G.crat) P.crateres.push({ x: c.x * mpp, y: c.y * mpp, radio: c.r * mpp });
  // 4. rodadas: camiones por detrás y orugas por delante de cada punto fuerte, sin pisar casas, agua, arbolado ni calles
  if (capa.trinch) for (const p of G.pfs) { const [x, y] = m([p.x, p.y]), arco = (d, amp) => suaviza([-150, -80, 0, 80, 150].map(l => { const a = d + (r() - .5) * amp; return [x + ux * a + vx * l, y + uy * a + vy * l]; }), 3);
    for (const [tipo, d, amp, n] of [['camion', -46 - r() * 25, 26, 2], ['oruga', 42 + r() * 45, 50, r() < .5 ? 1 : 2]]) for (const t of parte(arco(d, amp), op.campo, 4, 30)) K.rodada(tipo, t, n); }
  // 5. detalles de uso, por el sistema de siempre, y ramas donde hay arbolado
  viste(P, USO, azar(semilla * 389 + 71));
  const r2 = azar(semilla * 53 + 7); for (const l of lineas) for (let s = 0, L = largo(l); s < L; s += 6) { const q = punto(l, s), x = q.x + (r2() - .5) * 70, y = q.y + (r2() - .5) * 70, tono = r2(), ang = r2() * 6.28, lon = 1.4 + r2() * 3; if (r2() < (op.arbolado(x, y) ? .8 : .12)) P.objetos.push({ t: 'rama', x, y, ang, tono, l: lon }); }
  P.objetos = P.objetos.filter(q => !op.tapado(q.x, q.y));
  const vehs = capa.vehic ? vehiculosDe(G, op) : []; for (const V of vehs) suma(P, V);   // al final: no mueven el azar de lo demás
  return { ...P, ...o, vehs, tam: op.tam, semilla }; }
export const vehiculosEn = (P, x0, y0, x1, y1, m = 20) => (P.vehs || []).filter(V => V.x > x0 - m && V.x < x1 + m && V.y > y0 - m && V.y < y1 + m);   // m: hasta donde llega la torreta o la chatarra

// ---- el mapa entero, a trozos ----
export const LADO = 32, FINO = 6, MARGEN = 3;   // píxeles del mapa por trozo; casillas de relieve por píxel; margen para sombras y taludes
export function trozosDe(P, mpp) {   // qué trozos tienen algo que pintar
  const L = LADO * mpp, s = new Map(), nx = Math.ceil(P.tam[0] / L), ny = Math.ceil(P.tam[1] / L), pon = (x, y, R) => { for (let b = Math.floor((y - R) / L); b <= (y + R) / L; b++) for (let a = Math.floor((x - R) / L); a <= (x + R) / L; a++) if (a >= 0 && b >= 0 && a < nx && b < ny) s.set(b * nx + a, [a, b]); };
  for (const Z of P.zanjas) { const R = Z.clase === 'antitanque' ? 11 : 6, l = largo(Z.pts); for (let t = 0; t <= l; t += 5) { const q = punto(Z.pts, t); pon(q.x, q.y, R); } }
  for (const Q of P.rodadas) { const l = largo(Q.pts); for (let t = 0; t <= l; t += 5) { const q = punto(Q.pts, t); pon(q.x, q.y, 3); } }
  for (const q of P.pozos) pon(q.x, q.y, 7); for (const c of P.crateres) pon(c.x, c.y, c.radio * 2.2); for (const V of P.vehs || []) pon(V.x, V.y, 16); return [...s.values()]; }
export function ventanaTrozo(P, mpp, a, b) { const L = LADO * mpp, m = MARGEN * mpp; return { ...ventana(P, a * L - m, b * L - m, (a + 1) * L + m, (b + 1) * L + m, mpp / FINO), ajuste: 1 }; }
