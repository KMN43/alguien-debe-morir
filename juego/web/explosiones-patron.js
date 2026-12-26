// De un trazo pintado a una lista de disparos. No dibuja: coordenadas en píxeles del mapa, distancias en metros y tiempos en segundos.
//   trazo cerrado  -> se bate el área que encierra, repartida y sin orden
//   trazo abierto  -> los disparos recorren la línea, de donde empieza a donde acaba
// paso: separación media entre impactos · punt: desvío típico de la puntería · cada: segundos entre disparos, de media
export const TIRO = {
  mortero: { paso: 42, punt: 13, cada: .4 }, dron: { paso: 40, punt: 5, cada: .7 }, aire: { paso: 55, punt: 15, cada: .45 }, artilleria: { paso: 60, punt: 18, cada: .5 },
  pesada: { paso: 95, punt: 24, cada: .85 }, bomba: { paso: 130, punt: 28, cada: 1.1 }, fosforo: { paso: 75, punt: 20, cada: .7 }, municion: { paso: 70, punt: 8, cada: .6 } };
export const MAX = 60;   // disparos por ataque: si el trazo es enorme, se separan más para cubrirlo entero
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), largo = l => { let L = 0; for (let i = 1; i < l.length; i++) L += dist(l[i - 1], l[i]); return L; };
export const dentro = (l, x, y) => { let d = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [ax, ay] = l[i], [bx, by] = l[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) d = !d; } return d; };
// puntos de una rejilla que caen dentro del cerco
function rejilla(l) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of l) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const e = Math.max(.5, Math.sqrt((x1 - x0) * (y1 - y0) / 2500)), r = []; for (let y = y0 + e / 2; y < y1; y += e) for (let x = x0 + e / 2; x < x1; x += e) if (dentro(l, x, y)) r.push([x, y]); return { r, area: r.length * e * e }; }
const cruce = (a, b, c, d) => { const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], k = rx * sy - ry * sx; if (!k) return null; const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / k; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + ry * t] : null; };
// El cerco que forma el trazo, o null si es una línea abierta. A mano nadie cierra exacto: vale que las puntas queden cerca o que se crucen. toca: píxeles del mapa que cuentan como «juntas»
export function cerco(puntos, toca = 3) {
  const l = puntos.length > 160 ? puntos.filter((_, i) => i % Math.ceil(puntos.length / 160) === 0 || i === puntos.length - 1) : puntos; if (l.length < 4) return null; const L = largo(l); let c = null, mejor = L * .7;
  if (dist(l[0], l.at(-1)) <= Math.max(toca, L * .12)) c = l;
  else { const s = [0]; for (let i = 1; i < l.length; i++) s.push(s[i - 1] + dist(l[i - 1], l[i])); for (let i = 1; i < l.length; i++) for (let j = l.length - 1; j > i + 1 && s[j] - s[i - 1] > mejor; j--) { const p = cruce(l[i - 1], l[i], l[j - 1], l[j]); if (!p) continue; const v = s[j - 1] - s[i] + dist(p, l[i]) + dist(p, l[j - 1]); if (v > mejor) { mejor = v; c = [p, ...l.slice(i, j)]; } } }   // se pasó de largo: se quitan los rabos
  return c && rejilla(c).area > largo(c) ** 2 * .012 ? c : null; }   // ir y volver por el mismo sitio no encierra nada
// n puntos a la misma distancia unos de otros
function reparte(l, n) { const L = largo(l), r = []; let s = 0, i = 1; for (let k = 0; k < n; k++) { const d = L * k / (n - 1); while (i < l.length - 1 && s + dist(l[i - 1], l[i]) < d) s += dist(l[i - 1], l[i++]); const a = l[i - 1], b = l[i], q = Math.min(1, (d - s) / (dist(a, b) || 1)); r.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]); } return r; }
// El trazo a mano, limpio: { cerco, linea }, uno de los dos null. Un cerco casi redondo pasa a círculo perfecto; lo demás se suaviza, y la línea abierta conserva sus puntas
const N = 96, REDONDO = .1, SUAVE = 4;   // REDONDO: cuánto puede variar el radio, en proporción; SUAVE: desvío del filtro, en puntos
export function limpia(puntos, toca) { const c = cerco(puntos, toca); if (!c && puntos.length < 3) return { cerco: null, linea: puntos };
  const l = c ? reparte([...c, c[0]], N + 1).slice(0, N) : reparte(puntos, N);
  if (c) { const x = l.reduce((a, p) => a + p[0], 0) / N, y = l.reduce((a, p) => a + p[1], 0) / N, r = l.map(p => dist(p, [x, y])), R = r.reduce((a, b) => a + b, 0) / N; if (Math.sqrt(r.reduce((a, b) => a + (b - R) ** 2, 0) / N) < R * REDONDO) return { cerco: l.map((_, i) => [x + R * Math.cos(i / N * 2 * Math.PI), y + R * Math.sin(i / N * 2 * Math.PI)]), linea: null, redondo: true }; }
  const en = (i, k) => c ? l[(i + N) % N][k] : i < 0 ? 2 * l[0][k] - l[-i][k] : i >= N ? 2 * l[N - 1][k] - l[2 * N - 2 - i][k] : l[i][k];
  const s = l.map((_, i) => { let x = 0, y = 0, w = 0; for (let d = -3 * SUAVE; d <= 3 * SUAVE; d++) { const g = Math.exp(-d * d / (2 * SUAVE * SUAVE)); x += en(i + d, 0) * g; y += en(i + d, 1) * g; w += g; } return [x / w, y / w]; }); return c ? { cerco: s, linea: null } : { cerco: null, linea: s }; }
// { cerco, linea, tiros: [{ x, y, t }] } ordenados por tiempo
export function patron(puntos, { tipo, mpp, semilla, toca }) {
  const T = TIRO[tipo], f = azar(semilla), forma = limpia(puntos, toca), c = forma.cerco, mira = []; let paso = T.paso / mpp;
  if (c) { const { r, area } = rejilla(c), n = Math.max(3, Math.min(MAX, Math.round(area / (paso * paso))));
    for (let i = 0; i < n; i++) { let b = null, bd = -1; for (let k = 0; k < 6; k++) { const p = r[Math.floor(f() * r.length)]; let d = Infinity; for (const q of mira) d = Math.min(d, dist(p, q)); if (d > bd) { bd = d; b = p; } } mira.push(b); }   // el más separado de unos pocos al azar: cubre sin parecer una cuadrícula
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [mira[i], mira[j]] = [mira[j], mira[i]]; } }
  else { puntos = forma.linea; const L = largo(puntos); paso = Math.max(paso, L / (MAX * .9)); let s = 0, i = 1;
    for (let d = Math.min(L, paso) * f() * .5; d <= L && mira.length < MAX; d += paso * (.35 + f() * 1.3)) { while (i < puntos.length - 1 && s + dist(puntos[i - 1], puntos[i]) < d) s += dist(puntos[i - 1], puntos[i++]); const a = puntos[i - 1], b = puntos[i] || a, k = Math.min(1, (d - s) / (dist(a, b) || 1)); mira.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } }
  let t = 0; const tiros = mira.map(([x, y]) => { const r = Math.min(2.5, Math.sqrt(-2 * Math.log(1 - f()))) * T.punt / mpp, a = f() * Math.PI * 2, q = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, t }; t += T.cada * (.35 + f() * 1.3); return q; });
  return { ...forma, tiros }; }
