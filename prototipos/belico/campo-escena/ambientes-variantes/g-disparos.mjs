const I = `var P = prototipo, F = P.flota; window.anda = s => { for (let i = 0; i < Math.round(s * 60); i++) P.anda(1 / 60); }; var pon = (m, x, y, a) => { for (let r = 0; r < 14; r += 1.5) for (let k = 0; k < 12; k++) { const v = P.pon(m, x + r * Math.cos(k * .524), y + r * Math.sin(k * .524), a); if (/^v\\d/.test(v)) return F.dame(v); } };`;
export const pasos = [
 ['base', I + `window.t9 = pon('t90', 128, 96, 100); window.bm = pon('bmp2', 168, 124, 280); P.mira(150, 110, 3); 1`],
 ['ametra', `F.desdeFuera('ametralladora', 150 * 4, 122 * 4); anda(.35); F.sims.length`],
 ['fusil', `anda(9); F.desdeFuera('fusil', 146 * 4, 118 * 4); anda(.1); F.sims.length`],
 ['canon', `anda(9); F.apunta(bm, 140 * 4, 124 * 4); for (let i = 0; i < 900 && bm.orden; i++) P.anda(1 / 60); anda(.12); F.sims.length`],
 ['carro', `anda(9); F.apunta(t9, 160 * 4, 104 * 4); for (let i = 0; i < 900 && t9.orden; i++) P.anda(1 / 60); P.anda(1 / 60); P.anda(1 / 60); F.sims.length`],
 ['impacto', `anda(.25); F.sims.length`] ];
