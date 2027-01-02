// La parcela leída desde Node, para las pruebas. En la página la lee escena.js
import { readFileSync } from 'node:fs'; import { recorta } from '../ciudad/parcela.js'; import { abre } from '../ciudad/kit.js';
const U = n => new URL('../ciudad/datos/' + n, import.meta.url), J = n => JSON.parse(readFileSync(U(n), 'utf8'));
export function parcela() { const b = readFileSync(U('tejados.bin')), cal = J('calle.json'); Object.assign(cal.objetos, J('enseres.json'), J('azoteas.json')); return recorta({ d: J('avenida.json'), cub: J('cubiertas.json'), tej: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), cal, fac: abre(J('fachadas.json')) }); }
