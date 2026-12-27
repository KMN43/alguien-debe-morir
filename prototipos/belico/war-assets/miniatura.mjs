// lo llama miniatura.py: fotogramas RGBA de la ficha de «Otros proyectos»
import { writeFileSync } from 'node:fs'; import * as M from '../../../juego/web/war-assets-motor.js';
const w = 150, h = 84, o = []; for (const [c, dano, impacto, s] of [['carro', 'torreta', 'dron', 41], ['camion', 'partido', 'artilleria', 8]]) { const S = M.vehiculo(c, { w, h, suelo: 'caliza', ang: 60, molde: 2 }), pon = t => { const d = new Uint8ClampedArray(w * h * 4); M.pintaVehiculo(d, S, t, { viento: [3, -1] }); o.push(Buffer.from(d.buffer)); }; for (let i = 0; i < 8; i++) pon(0); M.ataca(S, { dano, impacto, semilla: s }); for (let i = 0; i < 50; i++) pon(i * .1); }
writeFileSync(process.argv[2], Buffer.concat(o)); console.log(w, h, o.length);
