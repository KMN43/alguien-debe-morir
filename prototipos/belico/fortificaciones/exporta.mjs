// node exporta.mjs: imágenes guía para PixelLab en guias/ (0,25 m por píxel, fondo transparente, lados múltiplos de 4)
import { mkdirSync } from 'node:fs';
import { pieza } from './recetas.js'; import { relieve, M } from './relieve.js'; import { pinta, suelo } from './pintor.js'; import { png } from './png.mjs';
const D = new URL('./guias/', import.meta.url); mkdirSync(D, { recursive: true }); const ruta = n => decodeURIComponent(new URL(n + '.png', D).pathname).replace(/^\/([A-Z]:)/, '$1');
for (const [id, s, fase] of [['tramo', 5, 3], ['quiebro', 3, 3], ['isla', 5, 3], ['puestos', 4, 4], ['refugio', 5, 3], ['nido', 4, 4]]) for (const su of ['caliza', 'arcilla']) { const R = relieve(pieza(id, s, { suelo: su, fase, uso: 0 })), d = suelo(R.w, R.h, su), a = d.slice(); pinta(d, R, { estilo: 'marcado' });
  for (let i = 0; i < R.mat.length; i++) if (R.mat[i] === M.SUELO && !(R.dist[i] < .45)) d[i * 4 + 3] = 0; png(ruta(`${id}-${su}`), R.w, R.h, d); }
for (const t of ['canon', 'autopropulsado', 'mortero']) { const P = { ...pieza('tramo', 1, { uso: 0 }), tam: [16, 16], zanjas: [], objetos: [{ t, x: 8, y: t === 'canon' ? 9 : 8.8, ang: 0 }] }, R = relieve(P), d = suelo(R.w, R.h, 'caliza'); pinta(d, R, { estilo: 'marcado' }); for (let i = 0; i < R.mat.length; i++) if (R.mat[i] === M.SUELO) d[i * 4 + 3] = 0; png(ruta(t), R.w, R.h, d); }
