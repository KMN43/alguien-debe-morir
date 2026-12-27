// En la consola de escena.html recién cargada: await (await import('/prototipos/belico/escena/medida-bomba.js')).default(). Una bomba aérea vista de lejos, sola y con tres vehículos ardiendo.
// Milisegundos por fotograma: mediana / casi el peor, en el primer segundo y medio, del 1,5 al 4 y a partir de los 8.
export default async function mide() { const { M, E, pasa } = window.ESCENA, r = {}; E.z = 0; pasa(0);
  const toma = async n => { const l = []; for (let k = 0; k < n; k++) { const h = performance.now(); pasa(1 / 30); l.push(performance.now() - h); if (k % 5 === 4) await new Promise(q => setTimeout(q, 0)); } l.sort((a, b) => a - b); return `${l[n >> 1].toFixed(0)} / ${l[n - 2].toFixed(0)}`; };
  for (const con of ['sola', 'con tres ardiendo']) { if (con !== 'sola') { ['t90', 'bmp2', 'ural'].forEach((m, i) => M.coloca(m, 140 + i * 12, 60)); for (const v of M.lista) v.rompe('quemado', 3, M.t); for (let k = 0; k < 8; k++) pasa(1); } M.estallidos = []; M.estalla('bomba', 700, 500); const a = await toma(45), b = await toma(75); for (let k = 0; k < 4; k++) pasa(1); r[con] = [a, b, await toma(40)]; }
  return { ventana: [innerWidth, innerHeight], ambiente: E.amb, ...r }; }
