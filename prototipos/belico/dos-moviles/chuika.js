// La Chuika: el vídeo del dron enemigo, visto por quien lo intercepta. Mockup, sin reglas definitivas.
// El suelo y el blindado que arde salen de ../vehiculos/; aquí se levantan los árboles y se mira todo desde el dron.
import { escena, planoVacio } from '../vehiculos/escena.js';
import { pintaFuego } from '../vehiculos/fuego.js';
import { ruido, hash } from '../fortificaciones/relieve.js';

export const LADO = 110, PPM = 4;                       // metros de escena y píxeles por metro
export const BOSQUE = { x: 42, y: 71 };                 // centro de la arboleda
export const SITIOS = {
  abierto: { x: 63, y: 68, a: { x: 47, y: 72 } },      // en el campo; si corre, llega a los árboles
  arboles: { x: 41.6, y: 68.2, a: { x: 57, y: 61 } },  // en la sombra, al borde de las copas; si corre, sale al claro
};
const ARBOLES = [[35, 66, 3.4], [36, 61, 2.6], [47, 66, 2.9], [37, 72, 3.2], [42, 71, 3.6], [47, 73, 3.1], [40, 77, 3.3], [45, 78, 2.8], [33, 78, 3], [30, 71, 2.8], [80, 34, 3], [85, 37, 2.6], [22, 40, 3.2], [92, 80, 3], [26, 95, 3.4], [33, 98, 2.9]];

export function crearEscena(semilla = 5) {
  const plano = planoVacio([LADO, LADO], { semilla, crateres: [{ x: 76, y: 74, radio: 2.6 }, { x: 54, y: 88, radio: 1.8 }, { x: 84, y: 58, radio: 3.1 }] });
  const E = escena('bmp', 'quemado', semilla, { plano, x: 67, y: 47, ang: 35, estado: 'ardiendo' });
  const { w, h } = E, base = E.d, copa = new Float32Array(w * h), verde = new Uint8Array(w * h);
  for (const [ax, ay, r] of ARBOLES) {
    const R = Math.ceil(r * 1.3 * PPM), cx = ax * PPM, cy = ay * PPM;
    for (let y = Math.max(0, cy - R | 0); y < Math.min(h, cy + R); y++) for (let x = Math.max(0, cx - R | 0); x < Math.min(w, cx + R); x++) {
      const q = Math.hypot(x - cx, y - cy) / PPM / r + (ruido(x * .16 + ax, y * .16 + ay) - .5) * .5, i = y * w + x;
      if (q < 1) { const z = 2.2 + 3.6 * Math.sqrt(1 - Math.max(0, q) ** 2); if (z > copa[i] && hash(x, y) > .07) { copa[i] = z; verde[i] = 60 + 60 * ruido(x * .4, y * .4) + 26 * hash(x >> 1, y >> 1); } }
      const s = Math.hypot(x - cx - 7, y - cy - 6) / PPM / r; if (s < 1.05) { const j = i * 4; base[j] *= .72; base[j + 1] *= .74; base[j + 2] *= .8; }   // sombra en el suelo
    }
  }
  // dónde puede haber una copa entre el dron y el suelo: evita buscarla en el campo abierto
  const G = LADO / 2 | 0, cerca = new Uint8Array(G * G);
  for (const [ax, ay, r] of ARBOLES) for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (Math.hypot(x * 2 + 1 - ax, y * 2 + 1 - ay) < r * 1.3 + 9) cerca[y * G + x] = 1;
  const suelo = new Uint8ClampedArray(base.length);
  return { E, w, h, base, suelo, copa, verde, cerca, G };
}

// Un soldado visto desde arriba, por piezas: devuelve su gris, o 0 si ahí no hay nada. Un poco más grande que de verdad, para que se lea.
const TALLA = 1.3;
function soldado(p, x, y, z) {
  const a = (x - p.x) / TALLA, b = (y - p.y) / TALLA; z /= TALLA;
  if (p.gesto === 'quieto') {   // cuerpo a tierra
    if (z > .36) return 0; if (Math.hypot(a + .74, b) < .19) return 74; if (Math.abs(a + .2) < .42 && Math.abs(b) < .27) return 40;
    if (a > .1 && a < 1.05 && Math.abs(Math.abs(b) - .1 - a * .17) < .1) return 50; return Math.abs(b + .34) < .06 && a > -1.1 && a < 0 ? 22 : 0;
  }
  if (z > 1.42) return z < 1.75 && Math.hypot(a, b) < .19 ? 78 : p.gesto === 'mano' && z < 2 && Math.hypot(x - p.bx, y - p.by) < .3 ? 96 : 0;
  if (z > .8) { if (Math.hypot(a / .36, b / .25) < 1) return 42; return p.gesto === 'mano' && z > 1.1 && Math.hypot(x - (p.x + p.bx) / 2, y - (p.y + p.by) / 2) < .28 ? 60 : p.gesto === 'dispara' && z < 1.3 && Math.abs(a) < .06 && b < 0 && b > -.9 ? 22 : 0; }
  const paso = p.gesto === 'corre' ? .45 * p.f : 0; return Math.hypot(a - .14 - paso, b) < .15 || Math.hypot(a + .14 + paso, b) < .15 ? 48 : 0;
}

// cam: { x, y (a dónde apunta), h (altura), rumbo }. gente: [{ x, y, gesto: 'quieto'|'corre'|'mano'|'dispara' }]. mal: 0-1, lo mala que es la señal.
export function pintaVideo(S, img, cam, gente, t, mal) {
  const { w: SW, h: SH, copa, verde, suelo, E, cerca, G: GL } = S, W = img.width, H = img.height, d = img.data;
  suelo.set(S.base);
  pintaFuego(suelo, SW, SH, [{ V: E.V, x: E.x, y: E.y }], t, { ppm: PPM, viento: [2, -1] });
  const cab = .84, sc = Math.sin(cab), cc = Math.cos(cab), ux = Math.sin(cam.rumbo), uy = -Math.cos(cam.rumbo), rx = -uy, ry = ux;
  const atras = cam.h * cc / sc, X0 = cam.x - ux * atras, Y0 = cam.y - uy * atras, foco = 1.35 / H, franja = (t * 37) % (H * 1.6), q10 = Math.floor(t * 12);
  const cuerpo = gente.map(p => ({ ...p, alto: p.gesto === 'quieto' ? .5 : 2.5, luz: bajoArboles(p) ? .62 : 1, bx: p.x + .95 * Math.cos(t * 9), by: p.y + .25 + .5 * Math.sin(t * 9), f: Math.sin(t * 13) }));
  for (let py = 0; py < H; py++) {
    const rota = hash(q10, py >> 3) < mal * .35, desvio = Math.round((hash(q10 + 3, py >> 2) - .5) * (rota ? 46 * mal : 1.5)), v = (H / 2 - py) * foco, enFranja = Math.abs(py - franja) < 7;
    for (let px = 0; px < W; px++) {
      const u = (px + desvio - W / 2) * foco, ade = cc + v * sc, baja = sc - v * cc, j = (py * W + px) * 4; let r = 176, g = 180, b = 178;
      if (baja > .06) {
        const dx = ux * ade + rx * u, dy = uy * ade + ry * u; let hecho = false;
        const kS = cam.h / baja, sx = X0 + dx * kS, sy = Y0 + dy * kS, cel = sx >= 0 && sy >= 0 && sx < LADO && sy < LADO && cerca[(sy >> 1) * GL + (sx >> 1)];
        if (cel) for (let z = 6; z >= 2.2 && !hecho; z -= .4) { if (cam.h < z) continue; const k = (cam.h - z) / baja, x = (X0 + dx * k) * PPM | 0, y = (Y0 + dy * k) * PPM | 0; if (x < 0 || y < 0 || x >= SW || y >= SH) continue; const i = y * SW + x; if (copa[i] >= z) { const n = verde[i] * (.55 + z * .1); r = n * .82; g = n; b = n * .55; hecho = true; } }
        if (!hecho) for (const p of cuerpo) { if (Math.abs(sx - p.x) > 5 || Math.abs(sy - p.y) > 5) continue; for (let z = p.alto; z > 0 && !hecho; z -= .16) { if (z >= cam.h) continue; const k = (cam.h - z) / baja, l = soldado(p, X0 + dx * k, Y0 + dy * k, z) * p.luz; if (l) { r = l + 26 * p.luz; g = l * 1.08 + 28 * p.luz; b = l * .84 + 18 * p.luz; hecho = true; } } }
        if (!hecho) { const k = cam.h / baja, x = X0 + dx * k, y = Y0 + dy * k, dentro = x >= 0 && y >= 0 && x < LADO && y < LADO, i = ((dentro ? y : ((y % LADO) + LADO) % LADO) * PPM | 0) * SW + ((dentro ? x : ((x % LADO) + LADO) % LADO) * PPM | 0);
          const F = dentro ? suelo : S.base; r = F[i * 4]; g = F[i * 4 + 1]; b = F[i * 4 + 2];
          for (const p of cuerpo) { const q = p.gesto === 'quieto'; if (p.luz === 1 && Math.hypot((x - p.x - (q ? .2 : .9)) / (q ? 1.3 : 1.2), (y - p.y - (q ? .25 : .6)) / (q ? .55 : .5)) < 1) { r *= .62; g *= .64; b *= .7; } } }
        const lejos = Math.min(.55, cam.h / baja / 190); r += (176 - r) * lejos; g += (180 - g) * lejos; b += (178 - b) * lejos;
      }
      // vídeo analógico: poco color, contraste, líneas y nieve
      const lu = r * .3 + g * .59 + b * .11, color = rota ? 0 : .38, n = (Math.random() - .5) * (22 + 130 * mal) + (enFranja ? 26 : 0) - (py & 1 ? 13 : 0);
      let R = (lu + (r - lu) * color - 118) * 1.22 + 112 + n, G = (lu + (g - lu) * color - 118) * 1.22 + 116 + n, B = (lu + (b - lu) * color - 118) * 1.22 + 114 + n;
      if (rota && Math.random() < mal * .6) R = G = B = Math.random() * 235;
      d[j] = R; d[j + 1] = G; d[j + 2] = B; d[j + 3] = 255;
    }
  }
}
export function pintaNieve(img) { const d = img.data, W = img.width; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 150 + ((i / 4 / W | 0) & 1 ? 0 : 22); d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255; } }

// Qué hace el dron. Reglas de prueba: fija a quien se mueve o está al descubierto; si lo pierde bajo los árboles, pasa de largo.
export const DURA = 24, FIJA = 12;
export function crearAtaque(alDescubierto, azar = Math.random) {   // alDescubierto: 0 o 1, a quién le ha tocado el claro
  const gente = [0, 1].map(k => { const s = k === alDescubierto ? SITIOS.abierto : SITIOS.arboles; return { x: s.x, y: s.y, sitio: s, gesto: 'quieto', orden: 'quieto', hasta: 0 }; });
  return { t: 0, gente, alDescubierto, blanco: null, cam: { x: 70, y: 30, h: 34, rumbo: 2.6 }, fin: null, azar };
}
export const bajoArboles = p => Math.hypot(p.x - BOSQUE.x, p.y - BOSQUE.y) < 7.5;
export function ordena(A, quien, orden) { const p = A.gente[quien]; if (A.fin) return; p.orden = orden; p.gesto = orden; p.hasta = orden === 'mano' ? A.t + 1.8 : orden === 'dispara' ? A.t + 2.5 : 0;
  if (orden === 'dispara' && A.t > FIJA && A.azar() < 1 / 3) A.fin = { tipo: 'derribado', quien }; }
export function avanza(A, dt) {
  if (A.fin) return; A.t += dt; const t = A.t;
  for (const p of A.gente) {
    if (p.gesto === 'corre') { const dx = p.sitio.a.x - p.x, dy = p.sitio.a.y - p.y, q = Math.hypot(dx, dy), v = 4.2 * dt; if (q <= v) { p.gesto = p.orden = 'quieto'; } else { p.x += dx / q * v; p.y += dy / q * v; } }
    else if (p.hasta && t > p.hasta) { p.gesto = p.orden = 'quieto'; p.hasta = 0; }
  }
  const seVe = p => p.gesto !== 'quieto' || !bajoArboles(p);
  if (t > FIJA) { const mueve = A.gente.findIndex(p => p.gesto !== 'quieto'), claro = A.gente.findIndex(seVe);
    if (A.blanco === null || !seVe(A.gente[A.blanco])) A.blanco = mueve >= 0 ? mueve : claro >= 0 ? claro : null; }
  // la mirada del dron: busca, y luego se clava en el blanco
  const b = A.blanco === null ? null : A.gente[A.blanco], c = A.cam;
  const meta = b || (t < FIJA ? { x: 53 + 3 * Math.sin(t * .7), y: Math.min(66, 44 + t * 7) } : { x: 50 - (t - FIJA) * 2, y: 72 + (t - FIJA) * 3 }), k = 1 - Math.exp(-dt * (b ? 1.9 : 1));
  c.x += (meta.x - c.x) * k; c.y += (meta.y - c.y) * k; c.rumbo += (2.95 + .28 * Math.sin(t * .6) - c.rumbo) * k * .8;
  const alto = b ? Math.max(1.6, 14 * (1 - (t - FIJA) / (DURA - FIJA)) ** .8) : Math.max(14, 32 - t * 3.6); c.h += (alto - c.h) * (1 - Math.exp(-dt * 2.4));
  if (t >= DURA) A.fin = b ? { tipo: 'impacto', quien: A.blanco } : { tipo: 'pasa' };
}
