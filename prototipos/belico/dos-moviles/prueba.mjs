// node prueba.mjs: comprueba los desenlaces de la Chuika y lo que cuesta pintar el vídeo.
import assert from 'node:assert/strict';
import { crearAtaque, ordena, avanza, crearEscena, pintaVideo, DURA, FIJA } from './chuika.js';
const juega = (claro, ordenes = [], azar = () => .9) => { const A = crearAtaque(claro, azar), cola = [...ordenes]; while (!A.fin && A.t < DURA + 5) { while (cola.length && A.t >= cola[0][0]) { const [, q, o] = cola.shift(); ordena(A, q, o); } avanza(A, 1 / 30); } return A.fin; };
for (const c of [0, 1]) {
  const otro = 1 - c;
  assert.deepEqual(juega(c), { tipo: 'impacto', quien: c }, 'quieto en el claro: le da');
  assert.equal(juega(c, [[5, c, 'corre']]).tipo, 'pasa', 'corre a tiempo a los árboles: se salva');
  assert.equal(juega(c, [[FIJA + 3, c, 'corre']]).tipo, 'pasa', 'corre ya fijado, pero llega');
  assert.deepEqual(juega(c, [[DURA - 1, c, 'corre']]), { tipo: 'impacto', quien: c }, 'corre tarde: le da');
  assert.deepEqual(juega(c, [[5, c, 'corre'], [FIJA + 1, otro, 'corre']]), { tipo: 'impacto', quien: otro }, 'el tapado sale al claro: le da a él');
  assert.equal(juega(c, [[4, otro, 'mano'], [7, c, 'corre']]).tipo, 'pasa', 'agitar la mano antes de que fije no delata');
  assert.deepEqual(juega(c, [[FIJA + 2, otro, 'dispara']], () => .1), { tipo: 'derribado', quien: otro });
}
const S = crearEscena(), img = { width: 264, height: 198, data: new Uint8ClampedArray(264 * 198 * 4) }, A = crearAtaque(0); while (A.t < 9) avanza(A, .05);
for (let i = 0; i < 20; i++) pintaVideo(S, img, A.cam, A.gente, i / 10, .05); const t0 = performance.now(); for (let i = 0; i < 40; i++) pintaVideo(S, img, A.cam, A.gente, i / 10, .05);
console.log('Todo bien. Cada fotograma:', ((performance.now() - t0) / 40).toFixed(1), 'ms');
