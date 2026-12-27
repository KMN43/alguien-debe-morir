// T-90M, medido sobre la planta de getoutlines.com/blueprints/18247 (escala: ancho de 3,78 m). Prueba: si gusta, pasa a vehiculos-recetas.js.
// Ejes: a = hacia delante, b = hacia su derecha, z = altura. La torreta, en los suyos, con el centro en el aro.
const caja = (a, b, la, lb, z, m = 'chapa', o) => ({ t: 'caja', a, b, la, lb, z, m, ...o }), disco = (a, b, r, z, m = 'chapa', o) => ({ t: 'disco', a, b, r, z, m, ...o }), tubo = (p, q, g = .2, m = 'metal', o) => ({ t: 'tubo', p, q, g, m, ...o });
const poli = (p, z, m = 'chapa', o) => { const a = p.reduce((s, q) => s + q[0], 0) / p.length, b = p.reduce((s, q) => s + q[1], 0) / p.length; return { t: 'poli', p, a, b, r: Math.max(...p.map(q => Math.hypot(q[0] - a, q[1] - b))), z, m, ref: [a, b], ...o }; };
const tramo = (a0, a1, b0, b1, z, m, o) => caja((a0 + a1) / 2, (b0 + b1) / 2, a1 - a0, b1 - b0, z, m, o), lados = f => [-1, 1].flatMap(f);
const tapa = (a, b, r, z, abierta) => abierta ? [disco(a, b, r, z, 'hueco', { hasta: z - .3 }), caja(a - r * 1.7, b, .18, r * 1.7, z + .4)] : [disco(a, b, r + .07, z + .1, 'chapa', { tono: -.8 }), disco(a, b, r, z + .16, 'chapa', { tono: .35 })];

export function t90(r, o) { return { L: 6.86, W: 3.78, fino: true, bajos: .75, aro: [-.35, 0, 1.05],
  casco: [...(o.orugas ?? lados(s => [caja(0, s * 1.5, 6.6, .58, .95, 'goma', { tacos: 1, lado: s })])),
    ...lados(s => [caja(-.38, s * 1.5, 6.05, .76, 1.3, 'chapa', { junta: [1.02, 0], tono: -.7 }), caja(3.03, s * 1.46, .8, .8, 1.28, 'chapa', { y: -.55, tono: .15 }), caja(-.4, s * 1.84, 5.9, .1, 1.22, 'chapa', { tono: -.9 })]),   // guardabarros, faldones
    tramo(-3.4, 1.56, -1.12, 1.12, 1.4, 'chapa', { tono: -1.5 }), tramo(1.56, 2.92, -1.04, 1.04, 1.38, 'chapa', { y: -.45, junta: [.45, .52], fase: [1.56, 0], tono: .35 }),   // casco y frontal con blindaje reactivo
    ...tapa(1.25, 0, .3, 1.38, o.abiertas), ...lados(s => [caja(2.75, s * .82, .16, .2, 1.05, 'vidrio')]),
    tramo(-3.25, -2.1, -.95, .95, 1.44, 'chapa', { lamas: .5, tono: .2 }), tramo(-3.4, -3.25, -1.1, 1.1, 1.46, 'chapa', { tono: .2 }),   // rejillas del motor
    tramo(-4, -2.5, -1.86, -1.2, 1.55, 'chapa', { junta: [.75, 0], tono: .1 }), ...lados(s => [caja(-3.85, s * .53, .56, .98, 1.85, 'chapa', { junta: [0, .49], tono: -.1 })])],   // cajón y bidones
  torre: [poli([[1.3, .62], [.1, 1.55], [-2.7, .92], [-2.7, -.92], [.1, -1.55], [1.3, -.62]], 2.05, 'chapa', { base: 1.3, tono: .5 }),
    ...lados(s => [poli([[1.76, s * .62], [.65, s * 1.85], [-.05, s * 1.4], [1.12, s * .2]], 1.88, 'chapa', { ref: [.75, s * 1], y: -.42, yb: -s * .38, junta: [.62, .5], ejes: [.742, s * .67], tono: 1.4 }),   // flecha del frontal
      poli([[.1, s * 1.78], [.1, s * 1.42], [-2.5, s * .85], [-2.5, s * 1.12]], 1.85, 'chapa', { junta: [.85, 0], tono: -.2 }), caja(-.25, s * 1.5, .3, .2, 1.98, 'metal')]),
    tramo(1.1, 2, -.42, .42, 1.98, 'chapa', { tono: -.15 }), tramo(-3.05, -2.05, -.9, .9, 2.0, 'chapa', { junta: [.5, .9], tono: .1 }), tramo(-3.35, -3.05, -.98, .98, 1.9, 'metal', { lamas: .15 }),
    tramo(-2.6, -1.6, .85, 1.28, 2.08, 'chapa', { tono: .2 }), ...tapa(-.3, .75, .37, 2.08, o.abiertas), ...tapa(-.55, -.53, .31, 2.08, o.abiertas),
    caja(.44, -.55, .42, .36, 2.35, 'chapa', { tono: .1 }), caja(.62, -.55, .14, .3, 2.36, 'vidrio'), disco(-.93, 0, .2, 2.5, 'metal'), caja(-1.8, .42, .5, .42, 2.65, 'metal'), tubo([-1.7, .42, 2.8], [-.5, .42, 2.85], .12),
    tubo([1.8, 0, 1.78], [6.3, 0, 1.85], .22, 'chapa', { tono: -.7 }), tubo([4, 0, 1.82], [4.8, 0, 1.83], .36, 'chapa', { tono: .1 }), tubo([6.1, 0, 1.85], [6.35, 0, 1.85], .3)] }; }
