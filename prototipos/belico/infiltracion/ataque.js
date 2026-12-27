// Prepara la Chuika de la partida con las piezas de ../dos-moviles: la usan igual la pantalla y la simulación.
import { crearAtaque, SITIOS } from '../dos-moviles/chuika.js';
export function ataque(S, azar) { const c = S.chuika, A = crearAtaque(c.claro ?? 1 - c.blanco, azar);   // claro: a quién le ha tocado el descampado; null, a nadie
  if (!c.juntos) { const o = A.gente[1 - c.blanco], s = SITIOS.arboles; Object.assign(o, { x: s.x, y: s.y, sitio: s }); }   // el otro no está: se deja a cubierto y no se pinta
  return A; }
