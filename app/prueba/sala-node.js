/* La sala del anfitrión en Node, hablando con PruebaServidor.java por líneas (lo mismo que hace anfitrion.html con el plugin) */
const path = require('path'), crypto = require('crypto'), readline = require('readline');
const A = require(path.join(__dirname, '../../juego/motor.js'));
const sala = require(path.join(__dirname, '../../juego/sala.js'))(A, () => crypto.randomBytes(12).toString('hex'));
const b64 = s => Buffer.from(s, 'utf8').toString('base64'), de = s => Buffer.from(s, 'base64').toString('utf8');
const oyentes = {};
require(path.join(__dirname, '../src/puente.js'))(sala, {
  on: (e, f) => { oyentes[e] = f; },
  responder: (id, estado, json) => console.log(`R\t${id}\t${estado}\t${b64(json)}`),
  escribir: (canal, texto) => console.log(`E\t${canal}\t${b64(texto)}`),
  cerrar: canal => console.log(`C\t${canal}`),
});
console.error = (...a) => process.stderr.write(a.join(' ') + '\n');
readline.createInterface({ input: process.stdin }).on('line', l => {
  const x = l.split('\t');
  if (x[0] === 'P') oyentes.peticion({ id: +x[1], ruta: x[2], cuerpo: de(x[3]) });
  if (x[0] === 'A') oyentes.canal({ canal: +x[1], t: de(x[2]), desde: +x[3] });
  if (x[0] === 'X') oyentes.cierre({ canal: +x[1] });
});
