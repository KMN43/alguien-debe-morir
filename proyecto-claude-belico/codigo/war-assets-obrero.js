// Trabajador aparte: cuece cuadros de terreno sin parar la página
import { cuece } from './war-assets-trazado.js';
onmessage = ({ data }) => { const r = cuece(data); postMessage(r, [r.o.buffer]); };
