// Genera relieve.js: el de ../vegetacion con el terreno inventado (lomas, desagüe, eje del val y bancales) cambiado por el real. Lo demás (caminos, cráteres, regueros, luz) sigue igual.
// node adapta.mjs   Repetirlo si cambia ../vegetacion/relieve.js. Si allí cambia justo lo que se sustituye, avisa y no escribe nada.
import { readFileSync, writeFileSync } from 'node:fs';
export function adapta() { let t = readFileSync(new URL('../vegetacion/relieve.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const cambia = (a, b, por, con = false) => { const i = t.indexOf(a), j = t.indexOf(b, i); if (i < 0 || j < 0 || t.indexOf(a, i + 1) >= 0) throw new Error('No encuentro: ' + a); t = t.slice(0, i) + por + t.slice(con ? j + b.length : j); };
  cambia('// Relieve y trazado', '\n', '// GENERADO por adapta.mjs a partir de ../vegetacion/relieve.js: no editar aquí. Relieve real del sitio de terreno.js; caminos, cráteres y detalle fino, con la semilla.');
  cambia("from './siembra.js';", "from './siembra.js';", "from '../vegetacion/siembra.js'; import { SITIO } from './terreno.js';", true);
  cambia('  const eje = x =>', '  // lomas por erosión', `  const real = A => (x, y) => { x = lim(x, 0, 319.99); y = lim(y, 0, 209.99); const a = x | 0, b = y | 0, u = x - a, v = y - b, i = b * GW + a; return (A[i] * (1 - u) + A[i + 1] * u) * (1 - v) + (A[i + GW] * (1 - u) + A[i + GW + 1] * u) * v; }, orilla = real(SITIO.borde), ancho = real(SITIO.ancho), valle = real(SITIO.valle);
  const borde = (x, y) => orilla(x, y) + (ruido(x / 6, y / 6, S + 5) - .5) * 1.6;                                          // < 0: dentro del fondo
  const val = (x, y) => Math.max(0, ancho(x, y) + orilla(x, y));                                                           // metros al centro del fondo, sin signo: las rodadas siguen la orilla
  const eje = x => { let m = 105, c = 1e9; for (let y = 4; y < 206; y++) { const d = Math.abs(orilla(x, y)); if (d < c) { c = d; m = y; } } return m; };   // dónde está la orilla en esa columna
`);
  cambia('  // lomas por erosión', '  const suaviza = A', `  const Z = SITIO.cota.slice(), agua = new Float32Array(GW * GH), N = 161, M = 106;
  for (let y = 0, i = 0; y < GH; y++) for (let x = 0; x < GW; x++, i++) { const bb = borde(x, y); Z[i] += .22 * paso(0, 8, bb) * nubes(x / 5, y / 5, S + 89); agua[i] = paso(-1, 5, bb) * lim((SITIO.agua[i] - 8.6) / 4); }   // cauce: desde 400 m² de cuenca; a los 6.000, entero
`);
  cambia('eje(x) + lado * (q.val / 2 + 6)', '6)', 'eje(x) + lado * 6', true);
  cambia('  const comba = 3 +', '  const ribazo =', `  const cae = (() => { let s = 0, n = 0; for (let y = 2; y < 208; y += 4) for (let x = 2; x < 318; x += 4) if (orilla(x, y) < 0) { s += Math.hypot(valle(x + 1, y) - valle(x - 1, y), valle(x, y + 1) - valle(x, y - 1)) / 2; n++; } return Math.max(.01, s / (n || 1)); })();   // pendiente media del fondo
  const banco = (x, y) => { const g = Math.max(.35, Math.hypot(valle(x + 1, y) - valle(x - 1, y), valle(x, y + 1) - valle(x, y - 1)) / 2 / cae), u = valle(x, y) / cae + (ruido(x / 26, y / 15, S + 23) - .5) * 5 + (ruido(x / 6, y / 5, S + 25) - .5) * 1.2, k = Math.floor(u / 21), c = (k + .22 + hash(k, 1, S + 20) * .56) * 21, largo = .55 + .4 * hash(k, 2, S + 20), t = val(x, y) / (Math.max(3, ancho(x, y)) * largo), punta = Math.max(0, 1 - t * t);
    return { u: (u - c) / g, id: u < c ? k : k + 1, medio: (.35 + 1.05 * hash(k, 4, S + 20) ** 1.5) * Math.sqrt(punta) * (.45 + 1.1 * ruido(x / 1.7, y / 1.7, S + 21)), punta }; };
`);
  cambia('Math.abs(val(X, Y)) < q.val / 2 + 2 && ', '&& ', '', true); return t; }
if (process.argv[1]?.endsWith('adapta.mjs')) { writeFileSync(new URL('./relieve.js', import.meta.url), adapta()); console.log('relieve.js al día'); }
