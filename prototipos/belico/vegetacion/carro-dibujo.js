// El T-90 de War Assets, dibujado una vez por rumbo (cada 3°) y guardado: en marcha solo se mueve el dibujo. Sale en RGBA; alfa 255 chapa, 128 su sombra.
import { Escena } from '/juego/web/vehiculos-3d.js'; import { PPM } from './siembra.js';
import { AN, AL } from './carro-medidas.js'; let E; const hechos = new Map();
export function estampa(ang) { const k = ((Math.round(ang / 3) % 120) + 120) % 120; if (hechos.has(k)) return hechos.get(k); E ||= new Escena({ w: AN, h: AL, ppm: PPM, modelo: 't90', ang: 0, suelo: 'caliza', molde: 3, pintura: 'oliva' });
  const d = new Uint8ClampedArray(AN * AL * 4).fill(255), g = k * 3 * Math.PI / 180; E.base.V.ang = g; for (const f of E.base.V.marcos) f.ang = g; if (E.puesto !== E.base) { E.vista.terreno(E.base); E.puesto = E.base; } E.coloca(0); E.vista.sobre(d, null, 0); for (let i = 0; i < AN * AL; i++) d[i * 4 + 3] = E.vista.mat[i] ? 255 : d[i * 4] < 250 ? 128 : 0; const r = { k, d: new Uint8Array(d.buffer) }; hechos.set(k, r); return r; }
