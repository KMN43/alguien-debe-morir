// Saca de la siembra de la web (sin tocarla) el suelo y la hierba para campo.tscn. Sin los vehículos destruidos, que se dibujan en 3D dentro del navegador. node exporta-campo.mjs [val|yesos|soto] [semilla]
import { writeFileSync, mkdirSync } from 'node:fs';
import { Terreno, AMBIENTES } from '../../../juego/web/escena-terreno.js';
import { relieve } from '../../../juego/web/fortificaciones-relieve.js';
import { siembra, lejos, PAISAJES } from '../vegetacion/siembra.js';
const [paisaje = 'val', semilla = '7'] = process.argv.slice(2); if (!PAISAJES[paisaje]) throw new Error('Paisajes: ' + Object.keys(PAISAJES));
const ter = new Terreno(AMBIENTES.find(a => a.id === 'normal-dia')), R = relieve(ter.P, .25), S = siembra({ ...PAISAJES[paisaje] }, +semilla, ter, R, lejos(R));
const sale = new URL('./datos/', import.meta.url); mkdirSync(sale, { recursive: true });
for (const k of ['suelo', 'hierba']) writeFileSync(new URL(`campo-${k}.bin`, sale), S[k]);
console.log(paisaje, semilla, '· suelo', S.suelo.length, '· hierba', S.hierba.length, '· plantas sin llevar', S.plantas.length);
