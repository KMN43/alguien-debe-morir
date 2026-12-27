// Saca de la siembra de la web (sin tocarla) el suelo, la hierba, las plantas y sus dibujos para campo.tscn. Sin los vehículos destruidos, que se dibujan en 3D dentro del navegador. node exporta-campo.mjs [val|yesos|soto] [semilla]
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { Terreno, AMBIENTES } from '../../../juego/web/escena-terreno.js';
import { relieve } from '../../../juego/web/fortificaciones-relieve.js';
import { siembra, lejos, hash, PAISAJES, PPM, ESP } from '../vegetacion/siembra.js';
import { laminas, esMata, TALLAS, VAR } from '../vegetacion/arboles.js';
const [paisaje = 'val', semilla = '7'] = process.argv.slice(2); if (!PAISAJES[paisaje]) throw new Error('Paisajes: ' + Object.keys(PAISAJES));
const ter = new Terreno(AMBIENTES.find(a => a.id === 'normal-dia')), R = relieve(ter.P, .25), S = siembra({ ...PAISAJES[paisaje] }, +semilla, ter, R, lejos(R));
const sale = new URL('./datos/', import.meta.url); mkdirSync(sale, { recursive: true }); const guarda = (n, d) => writeFileSync(new URL(`campo-${n}`, sale), d);
for (const k of ['suelo', 'hierba']) guarda(k + '.bin', S[k]);
// las dos láminas: el dibujo, entero; de la sombra solo se usa el rojo
const L = laminas(); guarda('dibujo.bin', L.d); guarda('silueta.bin', Uint8Array.from({ length: L.s.length / 4 }, (_, i) => L.s[i * 4]));
// una fila por dibujo, 4 téxeles: especie, ancho, alto, árbol · caja · casilla y su sombra · caja de la sombra
guarda('fichas.bin', new Float32Array(L.cajas.flatMap(C => [C.esp, C.ancho, C.alto, esMata(C.esp) ? 0 : 1, ...C.caja, C.x, C.y, C.sx, C.sy, ...C.cs])));
// dos téxeles por planta, de arriba abajo del mapa y 512 plantas por fila: x, y (px), tono, fase · ficha. La ficha se elige como en Pintor.carga()
const talla = (esp, a) => { const T = TALLAS[esp]; let t = 0; for (let k = 1; k < T.length; k++) if (Math.abs(T[k] - a) < Math.abs(T[t] - a)) t = k; return t; };
const P = new Float32Array(Math.ceil(S.plantas.length / 512) * 512 * 8).fill(-1);
S.plantas.forEach((p, i) => { const h = s => hash(p.x * 16, p.y * 16, s), r = h(5), v = p.esp < 4 ? Math.floor(r * VAR) : (p.de === ESP.ALAMO ? 3 : 0) + (p.forma ?? Math.floor(r * 3)); P.set([p.x * PPM, p.y * PPM, h(6), h(7), p.esp * 5 * VAR + talla(p.esp, p.ancho) * VAR + v], i * 8); });
guarda('plantas.bin', P);
// los colores no se exportan en pintor.js: se leen de su texto
const pintor = readFileSync(new URL('../vegetacion/pintor.js', import.meta.url), 'utf8'), color = n => JSON.parse(pintor.match(new RegExp(`const ${n} = (.*?);`))[1]);
guarda('copas.json', JSON.stringify({ copa: color('COPA').flat(), madera: color('MADERA'), plantas: S.plantas.length }));
console.log(paisaje, semilla, '· árboles', S.arboles.length, '· matas', S.matas.length, '· plantas', S.plantas.length, '· dibujos', L.cajas.length);
