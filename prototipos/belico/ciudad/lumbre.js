// La luz de los incendios, sin pantalla: cuánto alumbra cada fuego en cada momento, por dónde anda su origen y las columnas de chispas que suben de vez en cuando.
// Todo sale del número del fuego y de la hora: el mismo instante da siempre lo mismo, y dos fuegos no van a la vez.
export const LUZ = { nombre: 'Luz del fuego', intensidad: 1, alcance: 1, vaiven: 1, parpadeo: 1, baila: 1, chispas: 1, alto: 1 };
const az = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (i, t) => { const k = Math.floor(t), f = t - k, s = f * f * (3 - 2 * f); return az(i, k) * (1 - s) + az(i, k + 1) * s; };
// Cuándo le toca a este fuego soltar una columna: [empieza, cuánto dura, semilla], de las que pueden verse a esa hora
const CADA = 9, brotes = (i, t) => [1, 0].map(q => Math.floor(t / CADA) - q).filter(k => k >= 0 && az(i + 71, k) < .4 * LUZ.chispas).map(k => [(k + az(i + 72, k) * .55) * CADA, 1.1 + az(i + 73, k) * 1.5, i * 53 + k]);
// [cuánto alumbra, y el origen movido al este, al norte y hacia arriba, en metros]
export function pulso(i, t, x = 0, y = 0) {
  const lento = ruido(i * 3, t * 1.7) * .55 + ruido(i * 3 + 1, t * 3.9) * .3 + ruido(i * 3 + 2, t * 8.7) * .15 - .5, racha = Math.max(0, ruido(9001, (t - (x + y) / 60) / 2.6) - .55) * 1.8 - .1; // las ráfagas cruzan la calle: llegan antes a unos fuegos que a otros
  const rapido = ruido(i * 7 + 400, t * 11) - .5, cae = Math.max(0, .3 - ruido(i * 7 + 401, t * 2.6)) / .3; // temblor continuo y, a ratos, un bajón
  let v = 1 + LUZ.vaiven * (1.1 * lento + .8 * racha) + LUZ.parpadeo * (.42 * rapido - .45 * cae); for (const [t0, d] of brotes(i, t)) if (t > t0 && t < t0 + d + .6) v += .45 * Math.min(1, (t - t0) * 6) * Math.max(0, 1 - (t - t0) / (d + .6)); // al soltar chispas, aviva
  const baila = k => LUZ.baila * ((ruido(i * 11 + k, t * 2.3) - .5) * 1.5 + (ruido(i * 11 + k + 5, t * 6.1) - .5) * .6);
  return [Math.max(.18, v) * LUZ.intensidad, baila(300), baila(301), baila(302) * .9];
}
// Las chispas de un fuego en [x, y, z] a esa hora: [x, y, z, tamaño, edad de 0 a 1]. viento: metros por segundo, al este y al norte
export function columna(i, t, [x, y, z], viento = [0, 0], fuerza = 1) {
  const L = []; for (const [t0, d, s] of brotes(i, t)) { const n = Math.round((26 + az(s, 1) * 26) * fuerza), alto = (8 + az(s, 2) * 8) * LUZ.alto;
    for (let k = 0; k < n; k++) { const vida = 1.5 + az(s + 5, k) * 1.7, u = t - t0 - k / n * d; if (u <= 0 || u >= vida) continue; const e = u / vida, sube = alto * (.55 + .6 * az(s + 6, k)) * (1 - Math.exp(-1.5 * u)), a = az(s + 7, k) * 6.283 + u * (2 + az(s + 8, k) * 2.5), r = .2 + sube * .06, va = .13 * Math.max(0, u - .15) * (1 + u * .5);
      L.push([x + Math.cos(a) * r + viento[0] * va, y + Math.sin(a) * r + viento[1] * va, z + sube, (.17 + az(s + 9, k) * .15) * (1 - e * .55), e * (.75 + .25 * az(s + 10, k))]); } }
  return L;
}
