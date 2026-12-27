// Un vehículo en su trozo de terreno: junta plano, relieve, volumen y pintor. Lo usan el visor, la prueba y quien quiera una estampa suelta.
import { relieve, ruido, hash } from './fortificaciones-relieve.js';
import { pinta, suelo as campo } from './fortificaciones-pintor.js';
import { vehiculo, suma } from './vehiculos-recetas.js';
import { monta } from './vehiculos-volumen.js';
export const planoVacio = (tam, op = {}) => ({ tam, zanjas: [], pozos: [], techos: [], aspilleras: [], objetos: [], redes: [], crateres: [], derrumbes: [], rodadas: [], manchas: [], focos: [], suelo: 'caliza', forma: 'montones', fase: 3, frente: 0, reparto: .5, edad: 0, agua: false, uso: 0, semilla: 1, ...op });
// op: { tam, suelo, ang, estado, acabado, pintura, molde, mpp, plano (terreno ya hecho), x, y, sal (semilla del terreno, si no es la del vehículo), marcos (qué partes se montan), cubre(d, w, h) (algo que tape el campo antes de pintar) }
export function escena(clase, dano, semilla, op = {}) {
  const tam = op.plano?.tam || op.tam || [26, 22], mpp = op.mpp || .25, V = vehiculo(clase, dano, semilla, { x: op.x ?? tam[0] / 2, y: op.y ?? tam[1] / 2, ang: op.ang ?? 60, estado: op.estado, pintura: op.pintura, molde: op.molde, modelo: op.modelo }), sal = op.sal ?? semilla, P = suma(op.plano || planoVacio(tam, { suelo: op.suelo || 'caliza', semilla: sal }), V); op.prepara?.(V); if (op.marcos) V.marcos = V.marcos.filter(op.marcos); const R = monta(relieve(P, mpp), V, op), d = campo(R.w, R.h, P.suelo, sal % 89, mpp);
  op.cubre?.(d, R.w, R.h); tizna(d, R.w, R.h, V, V.x / mpp, V.y / mpp, { ppm: 1 / mpp, suelo: P.suelo }); pinta(d, R, { estilo: 'altura' }); return { d, w: R.w, h: R.h, R, V, x: V.x / mpp, y: V.y / mpp }; }
// tierra quemada debajo: mancha rota, más larga que ancha, con ceniza clara junto al casco cuando ya se ha enfriado
export function tizna(d, w, h, V, x, y, o) { if (!V.quemadura) return; const Q = V.quemadura, R = Math.ceil(Q * 1.7 * o.ppm), ux = Math.sin(V.ang), uy = -Math.cos(V.ang), s = V.semilla % 173;
  for (let py = Math.max(0, Math.floor(y - R)); py <= Math.min(h - 1, y + R); py++) for (let px = Math.max(0, Math.floor(x - R)); px <= Math.min(w - 1, x + R); px++) { const X = (px - x) / o.ppm, Y = (py - y) / o.ppm, a = X * ux + Y * uy, b = -X * uy + Y * ux, q = Math.hypot(a / 1.15, b) / Q + (ruido(X * .45 + s, Y * .45) - .5) * .55 + (ruido(X * 1.5, Y * 1.5 + s) - .5) * .22, g = hash(px >> 1, (py >> 1) + s);
    const f = q < .55 ? .68 : q < .8 ? (g < .75 ? .62 : .35) : q < 1.05 ? (g < .38 ? .42 : 0) : 0; if (!f) continue; const j = (py * w + px) * 4; d[j] *= 1 - f; d[j + 1] *= 1 - f * .97; d[j + 2] *= 1 - f * .9; } }
