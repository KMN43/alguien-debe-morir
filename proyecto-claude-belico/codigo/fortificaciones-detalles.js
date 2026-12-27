// Detalles de uso: basura, munición, deterioro y rodadas. Nada cae al azar: cada resto sale de lo que se hace en ese sitio.
// Lee los focos del plano (refugio, cañón, nido...) y añade objetos, rodadas y manchas en metros. `uso` va de 0 (nadie) a 1 (semanas de combate).
export const RODADAS = {   // vía: distancia entre huellas; huella: ancho de cada una; hondo: en tierra seca
  coche: { nombre: 'Coche', via: 1.5, huella: .25, hondo: .04 },
  camion: { nombre: 'Camión', via: 2, huella: .5, hondo: .1 },
  oruga: { nombre: 'Tanque u oruga', via: 2.7, huella: .6, hondo: .14, tacos: true },
};
const PI = Math.PI;
export const DETALLES = {   // cuántos por foco con uso = 1. De dónde sale cada uno, en sistema.md
  refugio: { basura: 24, lona: .7, tablas: 3, cajas: 2, pisoteo: 3.2 },
  nido: { casquillos: 16, cajas: 3, basura: 8, pisoteo: 1.6 },
  puesto: { casquillos: 5, basura: 4, pisoteo: 0 },
  mortero: { cajas: 9, tubos: 8, basura: 6, pisoteo: 3 },
  canon: { vainas: 14, cajas: 12, tubos: 6, basura: 8, pisoteo: 6.5, bidones: 2 },
  vehiculo: { vainas: 8, cajas: 6, basura: 6, pisoteo: 4, bidones: 3 },
};
export function viste(P, uso, r, zanjas = P.zanjas) {
  if (!uso) return P; const pon = (t, x, y, m = {}) => P.objetos.push({ t, x, y, ang: r() * PI * 2, tono: r(), ...m }), cuantos = n => Math.floor(n * uso * (.7 + r() * .6) + r());
  const lejos = (a, b) => a + (b - a) * r() * r();   // casi todo cae cerca
  for (const f of P.focos) { const D = DETALLES[f.t], ux = Math.sin(f.ang), uy = -Math.cos(f.ang), g = (a, b) => [f.x + ux * a - uy * b, f.y + uy * a + ux * b], R = f.radio || 1.5, boca = f.t === 'refugio' ? 1 : -1;   // la vida se hace por la boca del refugio y por detrás de las armas
    const tira = (t, n, d0, d1, ab, lado = 0, m) => { for (let i = cuantos(n); i > 0; i--) { const a = lado + (r() - .5) * ab, d = lejos(R + d0, R + d1), [x, y] = g(boca * Math.cos(a) * d, Math.sin(a) * d); pon(t, x, y, m?.(a)); } };
    const corro = g(boca * (R + 1.8), (r() - .5) * 3.5); for (let i = cuantos(D.basura * .6); i > 0; i--) pon('basura', corro[0] + (r() + r() - 1) * 1.3, corro[1] + (r() + r() - 1) * 1.3); tira('basura', D.basura * .4, .6, 5.5, 2.6);   // un corro donde se tira y algo suelto
    if (D.casquillos) tira('casquillo', D.casquillos, .1, 1.6, 1.3, .9);   // salen por la derecha del arma
    if (D.tubos) tira('tubo', D.tubos, .9, 4.5, 2, .3); if (D.tablas) tira('tabla', D.tablas, 1, 4, 2.4);
    if (D.vainas) { const c = g(-R - 2.4, 3.2); for (let i = cuantos(D.vainas); i > 0; i--) { const q = r() < .75 ? .9 : 2.8; pon('vaina', c[0] + (r() - .5) * 2 * q, c[1] + (r() - .5) * 2 * q); } }   // montón a un lado, y alguna suelta
    if (D.cajas) { const n = cuantos(D.cajas), c = g(-R - 1.6, -2.6), a0 = f.ang + (r() - .5) * .4; for (let i = 0; i < n; i++) if (i < n * .35) pon('cajon', c[0] + (i % 2) * .5, c[1] + (i >> 1) * .55, { ang: a0, alto: .35 + .25 * (i % 3 === 0) });   // las llenas, apiladas; las vacías, tiradas y abiertas
      else { const a = (r() - .5) * 2.6, d = R + 1.4 + r() * 5, [x, y] = g(-Math.cos(a) * d, Math.sin(a) * d); pon('cajon', x, y, { abierto: r() < .75 }); } }
    if (D.bidones) for (let i = cuantos(D.bidones); i > 0; i--) { const [x, y] = g(-R - 3 - r() * 3, (r() - .5) * 9); pon('bidon', x, y); }
    if (D.lona && r() < D.lona * uso) { const [x, y] = g(R + .5, (r() - .5) * 1.4); pon('lona', x, y, { ang: f.ang + (r() - .5) * .7, l: 2.2 + r(), a: 1.5 + r() * .6 }); }
    if (D.pisoteo) P.manchas.push({ t: 'pisoteo', x: f.x - ux * (f.t === 'refugio' ? -R - 1 : R * .5), y: f.y - uy * (f.t === 'refugio' ? -R - 1 : R * .5), radio: D.pisoteo * (.7 + .4 * uso) }); }
  // a lo largo de la zanja: lo que se tira por encima del parapeto de atrás, tierra que se desprende y ramas
  for (const Z of zanjas) { if (Z.clase === 'puesto' || Z.clase === 'antitanque') continue; const p = Z.pts; let acum = r() * 5, sig = 3;
    for (let k = 1; k < p.length; k++) { const [ax, ay] = p[k - 1], [bx, by] = p[k], L = Math.hypot(bx - ax, by - ay); if (!L) continue; acum += L; if (acum < sig) continue; sig = acum + 2.5 + r() * 4; let nx = -(by - ay) / L, ny = (bx - ax) / L; if (ny < 0) { nx = -nx; ny = -ny; }
      if (r() < .45 * uso) { const d = 2.2 + r() * 2.6; for (let i = 1 + r() * r() * 7 * uso | 0; i > 0; i--) pon('basura', ax + nx * d + (r() + r() - 1) * 1.1, ay + ny * d + (r() + r() - 1) * 1.1); }
      if (r() < .32 * uso) P.derrumbes.push({ x: ax + nx * .5 * (r() < .5 ? 1 : -1), y: ay + ny * .5 * (r() < .5 ? 1 : -1), radio: .7 + r() * .8 });
      if (r() < .3 * uso) pon('rama', ax + (r() - .5) * 7, ay + (r() - .5) * 8, { l: 1.6 + r() * 3.4 });
      if (Z.clase === 'combate' && r() < .1 * uso) pon('lona', ax, ay, { ang: Math.atan2(by - ay, bx - ax), l: 1.8, a: 1.9 }); } }
  // alrededor: ramas, chatarra junto a los impactos y una hoguera de basura quemada (la mancha blanca de ref-2)
  const S = P.tam[0] * P.tam[1] / 1000; for (let i = cuantos(1.1 * S); i > 0; i--) pon('rama', r() * P.tam[0], r() * P.tam[1], { l: 1.2 + r() * 3 });
  for (const c of P.crateres) for (let i = cuantos(3); i > 0; i--) { const a = r() * 2 * PI, d = c.radio * (1.2 + r() * 2.4); pon('metralla', c.x + Math.cos(a) * d, c.y + Math.sin(a) * d); }
  const ref = P.focos.find(f => f.t === 'refugio'); if (ref && P.tam[0] > 60 && uso > .3) { const x = ref.x + 6 + r() * 3, y = ref.y + 4 + r() * 3; P.manchas.push({ t: 'ceniza', x, y, radio: 1.7 }); for (let i = 0; i < 7; i++) pon('basura', x + (r() - .5) * 4, y + (r() - .5) * 4); }
  return P; }
