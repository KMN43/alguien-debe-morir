// El enemigo visto, dudoso o perdido, y lo que se sabe de dónde está (última posición conocida). Sin pantalla. Números de juego, por ajustar.
import { UMBRAL } from './mirada.js';
export const CUERPO = [1.6, 1.15, .45]; // cabeza, pecho y piernas: metros sobre los pies
export const DUDA = { claro: .5, vel: 2.6, tope: 80, olvida: 90 }; // claro: desde cuánto se le reconoce; por debajo, silueta dudosa. vel: metros por segundo que crece la duda, algo más de lo que anda. tope: metros. olvida: segundos hasta que se borra
// Cuánto se le ve, de 0 a 1: la media de cabeza, pecho y piernas. Asomar solo la cabeza ya es una duda. ve: el de mirada(), sin el margen generoso, que es para el terreno
export const cuanto = (ve, clase, ojo, [x, y, z]) => CUERPO.reduce((s, h) => s + ve(clase, ojo, [x, y, z + h]), 0) / CUERPO.length;
export const estado = v => v >= DUDA.claro ? 'claro' : v > UMBRAL ? 'duda' : 'no';
// La memoria. mira(v, p, t): lo que se le ve ahora, dónde está y la hora en segundos. ultima: lo último que se supo, con el error de entonces, o null si se le está viendo o no se sabe nada
export function memoria() { let visto = null, ultima = null; return { get ultima() { return ultima; }, olvida() { visto = ultima = null; },
  mira(v, p, t) { const e = estado(v); if (e !== 'no') { visto = { p: [...p], t, r: e === 'claro' ? 1 : 4 }; ultima = null; } else if (visto) { ultima = visto; visto = null; } if (ultima && t - ultima.t > DUDA.olvida) ultima = null; return e; } }; }
export const radio = (u, t) => Math.min(DUDA.tope, u.r + Math.max(0, t - u.t) * DUDA.vel);
export const fiable = (u, t) => Math.max(0, 1 - (t - u.t) / DUDA.olvida); // de 1 a 0
