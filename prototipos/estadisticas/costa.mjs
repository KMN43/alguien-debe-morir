/* Línea de costa del radar: node costa.mjs <land-50m.json de world-atlas> > costa.js
   Natural Earth, dominio público. Fino cerca de España y basto en el resto. Cada línea: [lon,lat,lon,lat...] en centésimas de grado */
import fs from 'fs';
const T = JSON.parse(fs.readFileSync(process.argv[2])), { scale: s, translate: t } = T.transform;
const cerca = ([x, y]) => x > -20 && x < 20 && y > 25 && y < 60;
const recta = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
const menos = L => { if (L.length < 3) return L; let m = 0, i = 0; for (let j = 1; j < L.length - 1; j++) { const d = recta(L[j], L[0], L.at(-1)) / (cerca(L[j]) ? .03 : .35); if (d > m) { m = d; i = j; } } return m > 1 ? [...menos(L.slice(0, i + 1)).slice(0, -1), ...menos(L.slice(i))] : [L[0], L.at(-1)]; };
const out = [];
for (const a of T.arcs) { let x = 0, y = 0; const L = a.map(([dx, dy]) => [(x += dx) * s[0] + t[0], (y += dy) * s[1] + t[1]]);
  const an = Math.max(...L.map(p => p[0])) - Math.min(...L.map(p => p[0])); if (!L.some(cerca) && an < 1.5) continue;
  const h = L.length >> 1, r = L.length > 3 ? [...menos(L.slice(0, h + 1)).slice(0, -1), ...menos(L.slice(h))] : L; if (r.length > 2) out.push(r.flat().map(v => Math.round(v * 100))); }
process.stdout.write('/* Generado por costa.mjs (Natural Earth, dominio público) */\nwindow.COSTA=' + JSON.stringify(out) + ';\n');
