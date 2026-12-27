// Trabajador aparte: cava y pinta sin parar la página. Recibe un plano y devuelve capas (mapa entero) o píxeles (táctica).
import { relieve, ventana } from '../fortificaciones/relieve.js';
import { pinta, capaMapa } from '../fortificaciones/pintor.js';
import { ventanaTrozo, vehiculosEn, MARGEN } from './adaptador.js';
import { monta } from '../vehiculos/volumen.js';
const cava = (V, mpp) => { const R = relieve(V, mpp), x = R.cx * mpp, y = R.cy * mpp; for (const q of vehiculosEn(P, x, y, x + R.w * mpp, y + R.h * mpp)) monta(R, q, { acabado: 'partes' }); return R; };   // casco «por partes»: lo eligió Jorge
let P = null, suelo = null, clave = 0, cola = [];
const respira = new MessageChannel(); respira.port1.onmessage = sigue; let vivo = false;   // un trozo cada vez: así un encargo nuevo cancela el anterior
function sigue() { const t = cola.shift(); if (!t) { vivo = false; return; } const t0 = performance.now();
  if (t.tac) { const { fondo, w, h, x0, y0, mpp } = t.tac, R = cava(ventana(P, x0, y0, x0 + w * mpp, y0 + h * mpp, mpp), mpp); pinta(fondo, R, { estilo: 'altura' }); postMessage({ clave, tac: t.tac.id, px: fondo, ms: performance.now() - t0 }, [fondo.buffer]); }
  else { const [a, b] = t.trozo, R = cava(ventanaTrozo(P, t.mpp, a, b), t.mpp / t.fino), ll = new Uint8ClampedArray(R.w * R.h * 4), { d, w, h } = suelo;
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) { const mx = Math.max(0, Math.min(w - 1, Math.floor((x + R.cx) / t.fino))), my = Math.max(0, Math.min(h - 1, Math.floor((y + R.cy) / t.fino))), i = (y * R.w + x) * 4, j = (my * w + mx) * 4; ll[i] = d[j]; ll[i + 1] = d[j + 1]; ll[i + 2] = d[j + 2]; }
    const op = capaMapa(R, t.mpp, MARGEN, ll), anim = capaMapa(R, t.mpp / 2, MARGEN * 2, ll); postMessage({ clave, a, b, op, anim, ms: performance.now() - t0 }, [op.c.buffer, anim.c.buffer]); }
  respira.port2.postMessage(0); }
onmessage = ({ data: q }) => {
  if (q.suelo) suelo = q.suelo;
  if (q.plano) { P = q.plano; clave = q.clave; cola = q.trozos.map(trozo => ({ trozo, mpp: q.mpp, fino: q.fino })); }
  if (q.tac && q.clave === clave) cola.unshift({ tac: q.tac });   // lo que se está mirando va primero
  if (!vivo && cola.length) { vivo = true; respira.port2.postMessage(0); } };
