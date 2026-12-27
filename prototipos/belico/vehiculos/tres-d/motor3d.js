// El motor vive en juego/web/vehiculos-3d.js; aquí solo se añade el T-90 «D1» (extrusión con pintura de PixelLab), para comparar.
import { Escena as Base } from '../../../../juego/web/vehiculos-3d.js';
import { t90 } from '../detalle/t90.js'; import MAPAS from '../detalle/mapas.js';
export * from '../../../../juego/web/vehiculos-3d.js';
const d1 = V => { if (V.dano !== 'volcado') for (const f of V.marcos) { if (f.solidos.some(q => q.t === 'poli')) f.mapa = MAPAS.torre1; else if (!f.torre && !f.suelto) f.mapa = MAPAS.casco1; } };
export class Escena extends Base { constructor(o) { super(o.volumen === false && (o.modelo || 't90') === 't90' ? { ...o, receta: t90, prepara: d1 } : o); } }
