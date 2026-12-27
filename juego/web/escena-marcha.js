// Cómo anda un carro de orugas: solo números, sin dibujo ni mundo. Mismo sitio, misma orden y mismos pasos dan el mismo recorrido. Metros, segundos y grados (0 = norte).
// Las dos orugas van cada una a lo suyo y nunca hacia atrás: girar es frenar una, y girar en el sitio, pivotar sobre la que está parada. Así gira el T-72 y su familia.
import { MARCHA as K, corto, ejes, rumbo } from './escena-reglas.js';
const RAD = Math.PI / 180, lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const PASO = 1 / 60;
// iz, de: velocidad de cada oruga; siz, sde: metros que lleva andados cada una
export const nueva = (x, y, ang) => ({ x, y, ang, iz: 0, de: 0, siz: 0, sde: 0, meta: null, pivota: false, parar: false, parado: 0, cerca: Infinity, sinAvanzar: 0 });
export const ordena = (S, x, y) => Object.assign(S, { meta: [x, y], parar: false, parado: 0, cerca: Infinity, sinAvanzar: 0, pivota: false });
export const velocidad = S => (S.iz + S.de) / 2, giro = S => (S.iz - S.de) / K.via;   // m/s; radianes por segundo, positivo a la derecha
export const frenada = v => v * v / (2 * K.frena);

// un paso de PASO segundos. libre(x, y, ang): ¿cabe ahí? lento(x, y, ang, v): velocidad máxima por lo que hay delante (la trinchera)
// Devuelve null mientras anda; al acabar, 'llega', 'para' o 'bloqueado'
export function paso(S, libre = () => true, lento = () => Infinity) {
  const h = PASO, v = velocidad(S), dx = S.meta[0] - S.x, dy = S.meta[1] - S.y, d = Math.hypot(dx, dy), e = d > .01 ? corto(rumbo(S.x, S.y, ...S.meta) - S.ang) : 0, E = Math.abs(e);
  const pasado = d < 1.5 && E > 90, hecho = S.parar || d < .2 || pasado; let quiere = 0, vira = 0;
  if (hecho) S.parar ||= !S.parar && 'llega'; else {
    // de cara, arranca; muy de lado, primero pivota
    if (E > K.pivota) S.pivota = true; else if (E < K.sale) S.pivota = false;
    if (d > 1 && E > .2) vira = Math.sign(e) * Math.min(K.giro * RAD, E * RAD * 1.4, v > .5 ? K.lateral / v : 9);
    quiere = S.pivota ? 0 : Math.min(K.campo, Math.sqrt(2 * K.frena * .8 * d), lento(S.x, S.y, S.ang, v), E > 6 && d > 1 ? Math.max(2, K.campo * (1 - E / 50)) : 99, E > 3 && d > 1 ? K.giro * RAD * .7 * d / (2 * Math.sin(E * RAD)) : 99);
    // algo delante: frena para no llegar a tocarlo
    const [ux, uy] = ejes(S.ang), ve = frenada(v) + 1.5; let hueco = ve; for (let q = .25; q <= ve; q += .25) if (!libre(S.x + ux * q, S.y + uy * q, S.ang)) { hueco = q - .25; break; } if (hueco < ve) quiere = Math.min(quiere, Math.sqrt(2 * K.frena * .8 * Math.max(0, hueco - .1))); }
  // de lo que se quiere a cada oruga: la de dentro no baja de cero, la de fuera no pasa del máximo
  const medio = Math.abs(vira) * K.via / 2; let dentro = Math.max(0, quiere - medio), fuera = dentro + 2 * medio; if (fuera > K.campo) { dentro -= fuera - K.campo; fuera = K.campo; }
  const lleva = (q, m) => m > q ? Math.min(m, q + K.arranca * (1 - q / K.campo) * h) : Math.max(m, q - K.frena * h);
  const iz = lleva(S.iz, vira >= 0 ? fuera : dentro), de = lleva(S.de, vira >= 0 ? dentro : fuera), w = (iz - de) / K.via, ang = S.ang + w * h / RAD, [ux, uy] = ejes(S.ang + w * h / RAD / 2), V = (iz + de) / 2, x = S.x + ux * V * h, y = S.y + uy * V * h;
  if ((V > 0 || w) && !libre(x, y, ang)) { S.iz = S.de = 0; return 'bloqueado'; }
  Object.assign(S, { iz, de, x, y, ang: (ang % 360 + 360) % 360, siz: S.siz + iz * h, sde: S.sde + de * h });
  if (hecho && !iz && !de) return S.parar === 'llega' ? 'llega' : 'para';
  if (d < S.cerca - .1) { S.cerca = d; S.sinAvanzar = 0; } else if (V > .05 && !S.pivota) S.sinAvanzar += h;
  S.parado = V < .05 && Math.abs(w) < .02 ? S.parado + h : 0; return S.parado > 1 || S.sinAvanzar > 15 ? 'bloqueado' : null; }
