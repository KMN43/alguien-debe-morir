// Volumen: pone el vehículo encima del relieve de ../fortificaciones (alturas y material). La luz, la sombra y la altura en pantalla las hace su pintor.
import { hash, ruido } from './fortificaciones-relieve.js';
import { ESTADOS } from './vehiculos-recetas.js';
export const RAMPAS = {   // de sombra a sol
  oliva: [[34, 38, 26], [64, 70, 46], [94, 100, 66], [130, 134, 94]], verde: [[28, 38, 30], [52, 68, 50], [78, 96, 70], [112, 128, 98]], arena: [[74, 62, 44], [124, 106, 76], [166, 146, 108], [204, 186, 146]],
  blanco: [[96, 96, 98], [150, 150, 148], [198, 196, 188], [230, 228, 218]], gris: [[52, 56, 62], [88, 94, 100], [126, 132, 136], [168, 172, 172]], azul: [[28, 40, 58], [46, 66, 92], [72, 98, 128], [112, 138, 162]], rojo: [[62, 22, 20], [104, 36, 30], [144, 56, 44], [178, 90, 70]],
  hollin: [[17, 16, 18], [38, 35, 36], [63, 59, 58], [96, 90, 86]], oxido: [[52, 32, 24], [98, 58, 38], [146, 92, 60], [192, 138, 96]], herrumbre: [[44, 26, 22], [80, 46, 34], [118, 70, 48], [156, 102, 70]], ceniza: [[86, 82, 78], [130, 125, 118], [172, 166, 156], [208, 202, 190]],
  goma: [[14, 14, 16], [28, 28, 30], [46, 46, 48], [70, 69, 68]], metal: [[24, 25, 28], [48, 50, 54], [76, 79, 82], [114, 116, 116]], vidrio: [[18, 24, 30], [34, 46, 56], [64, 84, 96], [132, 152, 158]], hueco: [[8, 7, 8], [14, 12, 13], [22, 19, 19], [32, 27, 26]], lona: [[42, 46, 32], [72, 78, 54], [102, 108, 78], [138, 142, 108]], madera: [[52, 38, 28], [92, 70, 50], [132, 104, 74], [168, 140, 104]] };
const NOM = Object.keys(RAMPAS), ID = Object.fromEntries(NOM.map((k, i) => [k, 32 + i])), LISTA = Object.values(RAMPAS), lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const ACABADOS = {
  hollin: { nombre: 'A · Hollín', nota: 'Casi negro, como los dibujos de PixelLab de ahora.' },
  oxido: { nombre: 'B · Óxido', nota: 'Naranja en cuanto se enfría, como el blindado de ref-3.' },
  partes: { nombre: 'C · Por partes', nota: 'Donde más ardió, óxido y ceniza; luego hollín; lejos del fuego queda pintura.' } };
export const esVehiculo = m => m >= 32;

export function monta(R, V, { acabado = 'partes' } = {}) {
  const { w, h, mpp, cx, cy, z, mat, tono, vuela } = R, E = ESTADOS[V.estado], sal = V.semilla % 211; R.rampas = LISTA; const suelo = z.slice(), aro = new Uint8Array(w * h);
  const color = (q, f, a, b) => {   // material de cada punto: cuánto ha ardido aquí
    const n1 = ruido(a * .42 + sal, b * .42 + 9), n2 = ruido(a * .8 + 40, b * .8 + sal), n3 = ruido(a * 1.25 + sal, b * 1.25 + 70); let c = V.calor; if (f.calor) c = a > f.calor.a0 + (n1 - .5) * .8 ? c : .12; if (f.torre && V.dano === 'torreta') c *= .9;
    const v = V.dano === 'intacto' ? 0 : c * (.35 + .65 * E.fuego) + (n1 - .5) * .75 + (n2 - .5) * .25; let ox = V.dano === 'intacto' ? 0 : E.oxido; if (acabado === 'hollin') ox *= .12; if (acabado === 'oxido') ox = Math.min(1, ox * 1.5);
    if (q.m === 'hueco') return 'hueco'; if (q.m === 'vidrio') return v > .3 ? 'hueco' : 'vidrio'; if (q.m === 'metal') return v > .5 && n3 < ox * .8 ? 'herrumbre' : v > .45 ? 'hollin' : 'metal';
    if (q.m === 'goma') return q.rueda && c > .7 && E.fuego > .8 ? (n3 < ox * .6 ? 'herrumbre' : n3 > .62 ? 'ceniza' : 'hollin') : c > .6 && n3 < ox * .7 ? 'herrumbre' : 'goma';   // la goma se consume: quedan la llanta y el alambre
    if (q.m === 'lona' || q.m === 'madera') return v > .42 ? 'hollin' : q.m; if (q.ceniza && ox > .1) return 'ceniza';
    if (v < (acabado === 'oxido' ? .3 : .4)) return V.pintura; if (acabado === 'partes' && v > .95 && n3 > .7 && ox > .2) return 'ceniza'; if (n2 * .6 + n3 * .4 < ox * (acabado === 'partes' ? lim(v * .72, 0, .62) : .75)) return n3 < .45 ? 'oxido' : 'herrumbre'; return 'hollin'; };
  for (const f of V.marcos) { const ux = Math.sin(f.ang), uy = -Math.cos(f.ang), fx = Math.round(f.x / mpp) - cx, fy = Math.round(f.y / mpp) - cy, apoyo = f.suelto && fx >= 0 && fy >= 0 && fx < w && fy < h ? Math.max(-.6, suelo[fy * w + fx]) : 0;
    if (f.suelto && apoyo < -.25 && f.solidos[0].m !== 'goma' && !V.plan.crateres.length) continue;
    for (const q of f.solidos) { const tb = q.t === 'tubo', a0 = tb ? (q.p[0] + q.q[0]) / 2 : q.a, b0 = tb ? (q.p[1] + q.q[1]) / 2 : q.b, rad = tb ? Math.hypot(q.q[0] - q.p[0], q.q[1] - q.p[1]) / 2 + q.g + mpp : q.t === 'disco' ? q.r + mpp : Math.hypot(q.la, q.lb) / 2 + mpp, X0 = f.x + ux * a0 - uy * b0, Y0 = f.y + uy * a0 + ux * b0;
      for (let y = Math.max(0, Math.floor((Y0 - rad) / mpp) - cy); y <= Math.min(h - 1, Math.ceil((Y0 + rad) / mpp) - cy); y++) for (let x = Math.max(0, Math.floor((X0 - rad) / mpp) - cx); x <= Math.min(w - 1, Math.ceil((X0 + rad) / mpp) - cx); x++) {
        const rx = (x + cx + .5) * mpp - f.x, ry = (y + cy + .5) * mpp - f.y, a = rx * ux + ry * uy, b = -rx * uy + ry * ux, i = y * w + x; if (q.corte && (a - q.en + (hash(Math.floor(b * 2 + 50), sal) - .5) * .7) * q.corte < 0) continue; let alt, borde = 0, aire = false;
        if (tb) { const da = q.q[0] - q.p[0], db = q.q[1] - q.p[1], L2 = da * da + db * db, t = ((a - q.p[0]) * da + (b - q.p[1]) * db) / L2, tt = lim(t), d = Math.hypot(a - q.p[0] - da * tt, b - q.p[1] - db * tt); if (t < -.02 || t > 1.02 || d > Math.max(q.g / 2, mpp * .55)) continue; alt = q.p[2] + (q.q[2] - q.p[2]) * tt; aire = q.g < .5; }
        else if (q.t === 'disco') { const d = Math.hypot(a - q.a, b - q.b) / q.r; if (d > 1) continue; alt = q.z - (q.cupula ? q.cupula * d * d : 0); borde = d; }
        else { const da = (a - q.a) / (q.la / 2), db = (b - q.b) / (q.lb / 2), g = mpp * .25, ro = q.roto ? (hash(Math.floor(a * 2) + 9, Math.floor(b * 2) + sal) - .5) * .35 : 0; if (Math.abs(a - q.a) > Math.max(q.la / 2, mpp * .5) + ro || Math.abs(b - q.b) > Math.max(q.lb / 2, mpp * .5) + ro) continue; alt = q.z + (q.y || 0) * (a - q.a + (q.y < 0 ? q.la / 2 : 0)) + (q.yb || 0) * (b - q.b); borde = Math.max(Math.abs(da), Math.abs(db)); }
        const incl = f.z + f.ia * a + f.ib * b + apoyo; if (q.m === 'hueco') { if (!esVehiculo(mat[i])) continue; z[i] = Math.min(z[i], q.hasta + incl); mat[i] = ID.hueco; tono[i] = hash(x, y) < .15 ? .9 : .4; vuela[i] = 0; continue; }
        alt = Math.max(.05, alt) + incl; if (alt <= z[i] + .005) continue; if (f.ia && alt < suelo[i] + .03) continue;   // lo hundido en el cráter no se ve
        vuela[i] = aire && alt - Math.max(suelo[i], z[i]) > .5 && !esVehiculo(mat[i]) ? 1 : 0; z[i] = alt; const c = color(q, f, a, b); mat[i] = ID[c];
        let t = .5 + (q.tono || 0) * .8 + (ruido(a * 1.6 + sal, b * 1.6) - .5) * .22; if (q.tacos) t = Math.floor((tb ? Math.hypot(a - q.p[0], b - q.p[1]) + q.p[0] : a) / .5 + 100) % 2 ? .1 : .95; if (q.arcos && Math.abs(((a + 50) % 1.05) - .5) < .14) t = .95; if (q.tablas && Math.abs(((b + 50) % .5) - .25) < .1) t = .2; if (q.rueda && borde < .55) t = .8; if (!tb && q.m === 'chapa' && borde * (q.t === 'disco' ? q.r : Math.min(q.la, q.lb) / 2) > (q.t === 'disco' ? q.r : Math.min(q.la, q.lb) / 2) - mpp) t += .25; tono[i] = lim(t); } } }
  // al pie de lo que sube, un poco de sombra: separa la torreta del casco y el casco del suelo
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!esVehiculo(mat[i]) || mat[i] === ID.hueco) continue; const s = Math.max(z[i - 1], z[i + 1], z[i - w], z[i + w]) - z[i]; if (s > .3) tono[i] = Math.max(0, tono[i] - .55); }
  return R; }
