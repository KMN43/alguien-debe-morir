// Fotos de la web para compara-campo.py: lo mismo que saca exporta-campo.mjs, sin carro ni vehículos destruidos. Se carga dentro de la página de vegetación y las manda a web.mjs (8858). Modo de empleo, en LEEME.md
import { Terreno, AMBIENTES } from '/juego/web/escena-terreno.js'; import { relieve } from '/juego/web/fortificaciones-relieve.js'; import { siembra, lejos, PAISAJES, W, H } from '../vegetacion/siembra.js';
export async function fotos(paisaje = 'val', semilla = 7) {
  const { pintor, siembra: antes } = window.prototipo, ter = new Terreno(AMBIENTES.find(a => a.id === 'normal-dia')), R = relieve(ter.P, .25), S = siembra({ ...PAISAJES[paisaje] }, semilla, ter, R, lejos(R));
  pintor.carga({ ...S, sueloQ: antes.sueloQ, hierbaQ: antes.hierbaQ }); pintor.carro = null; const l = document.createElement('canvas'); l.width = W; l.height = H; const c = l.getContext('2d');
  for (const [i, t] of [0, 1.5, 3, 1.5].entries()) { if (i === 3) Object.assign(pintor.v, { fuerza: .9, tam: 40, contraste: 1.7, balanceo: 1.6 });   // la cuarta, con los mandos cambiados: OTROS en campo.gd
    const d = new ImageData(new Uint8ClampedArray(pintor.lee(t).buffer), W, H); for (let k = 3; k < d.data.length; k += 4) d.data[k] = 255; c.putImageData(d, 0, 0); const b = await new Promise(r => l.toBlob(r, 'image/png')); await fetch(`http://127.0.0.1:8858/web-campo-${i}.png`, { method: 'POST', mode: 'no-cors', body: b.slice() }); }
  return S.plantas.length + ' plantas'; }
