// Explosiones del juego bélico: de un tipo, una superficie y una semilla sale una RECETA (solo datos, en metros
// y segundos). No dibuja nada: eso lo hace pintor.js. Misma semilla, misma explosión en todos los móviles.

export function azar(s) {   // mulberry32
  s = Math.imul(s ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const texto = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// Cada par [mín, máx] es un rango. Los radios de cráter salen de los calibres de trincheras/index.html.
// cae / arde: probabilidad de derrumbar o incendiar un edificio. aire: altura a la que estalla (0 = en el suelo).
export const TIPOS = {
  mortero:  { nombre: 'Mortero', nota: 'Pequeño y frecuente. Tierra y polvo, sin penacho.',
    destello: 3.5, onda: { p: 0.35, R: [12, 16], fuerza: 0.45 }, eyecta: { chorros: [6, 9], n: 5, D: [7, 14], H: [4, 8] },
    nube: { n: 6, R: [2, 3.2], ancho: 3, vida: [2, 3.2], negro: 0.1 }, crater: [2, 3.2], cae: 0, arde: 0 },
  dron:     { nombre: 'Dron FPV', nota: 'Carga pequeña y dirigida: chispas hacia delante y poco humo.',
    destello: 3.2, onda: { p: 0, R: [0, 0], fuerza: 0 }, eyecta: { chorros: [3, 5], n: 4, D: [5, 12], H: [2, 5], cono: 1.1 },
    chispas: { n: 16, D: [8, 20], cono: 0.8 }, fuego: { n: 4, R: [1.2, 2], ancho: 1.2 },
    nube: { n: 5, R: [1.5, 2.6], ancho: 2, vida: [2.5, 4], negro: 0.75 }, crater: [0.9, 1.4], cae: 0, arde: 0.12 },
  aire:     { nombre: 'Estallido en el aire', nota: 'Revienta arriba: bocanada oscura y suelo picado. Sin cráter.',
    destello: 4, aire: [14, 20], onda: { p: 0.6, R: [16, 22], fuerza: 0.5 }, picado: { n: 70, R: [16, 24] },
    nube: { n: 9, R: [2.4, 4], ancho: 3.5, vida: [5, 8], negro: 0.8 }, crater: null, cae: 0, arde: 0 },
  artilleria: { nombre: 'Artillería', nota: 'Onda clara, abanico de tierra y nube baja; deja un penacho estrecho.',
    destello: 7, onda: { p: 1, R: [30, 38], fuerza: 0.8 }, eyecta: { chorros: [8, 12], n: 9, D: [16, 32], H: [10, 20] },
    nube: { n: 17, R: [3.6, 6.4], ancho: 8, vida: [7, 11], negro: 0.45 }, penacho: { vida: [16, 24], r: 3 }, crater: [4.4, 6], cae: 0.35, arde: 0.3, derrumbe: 12 },
  pesada:   { nombre: 'Artillería pesada', nota: 'Más de todo: cráter grande, mucha tierra y humo largo.',
    destello: 11, onda: { p: 1, R: [48, 60], fuerza: 1 }, eyecta: { chorros: [11, 16], n: 13, D: [24, 48], H: [16, 34] }, fuego: { n: 7, R: [3, 5], ancho: 4 },
    nube: { n: 28, R: [5, 9], ancho: 13, vida: [10, 15], negro: 0.6 }, penacho: { vida: [30, 42], r: 4.6 }, crater: [8.5, 12], cae: 0.75, arde: 0.45, derrumbe: 20 },
  bomba:    { nombre: 'Bomba aérea', nota: 'La esfera de aire manda: enorme, y el polvo del suelo la sigue.',
    destello: 15, onda: { p: 1, R: [78, 92], fuerza: 1.5 }, eyecta: { chorros: [12, 17], n: 13, D: [28, 60], H: [20, 42] }, fuego: { n: 12, R: [5, 8], ancho: 7 },
    nube: { n: 36, R: [6, 11], ancho: 18, vida: [12, 18], negro: 0.7 }, penacho: { vida: [30, 45], r: 5.5 }, crater: [11, 14], cae: 0.95, arde: 0.4, derrumbe: 27 },
  fosforo:  { nombre: 'Fósforo', nota: 'Estalla arriba y llueven brasas blancas con su hilo de humo. Sin cráter ni onda.',
    destello: 3, aire: [24, 30], onda: { p: 0, R: [0, 0], fuerza: 0 }, brasas: { n: [26, 40], D: [8, 36], cae: [1.6, 2.8], arde: [4, 11] },
    nube: { n: 6, R: [2, 3.6], ancho: 4, vida: [4, 7], blanco: 1 }, crater: null, cae: 0, arde: 0.65 },
  municion: { nombre: 'Munición que estalla', nota: 'Bola de fuego, chispas, regueros y estallidos secundarios. Deja quemadura.',
    destello: 12, onda: { p: 1, R: [44, 54], fuerza: 1.1 }, eyecta: { chorros: [5, 8], n: 5, D: [10, 28], H: [8, 20] }, fuego: { n: 34, R: [4.5, 8], ancho: 10 },
    chispas: { n: 46, D: [16, 52] }, brasas: { n: [5, 10], D: [14, 40], cae: [1, 1.8], arde: [1, 4], arriba: 1 }, secundarias: [2, 5],
    nube: { n: 18, R: [4.5, 7.5], ancho: 9, vida: [8, 13], negro: 1 }, penacho: { vida: [30, 40], r: 5, negro: 1 }, crater: null, quemadura: [6, 8], cae: 0.5, arde: 0.7, derrumbe: 14 },
};

// La superficie decide qué sale volando, de qué color es el polvo y qué marca queda.
export const SUPERFICIES = {
  tierra:   { nombre: 'Tierra',   material: 'tierra',  cantidad: 1,    crater: 1,    polvo: 'tierra' },
  calle:    { nombre: 'Calle',    material: 'asfalto', cantidad: 0.55, crater: 0.6,  polvo: 'gris' },
  agua:     { nombre: 'Agua',     material: 'agua',    cantidad: 1,    crater: 0,    polvo: 'agua' },
  edificio: { nombre: 'Edificio', material: 'cascote', cantidad: 1,    crater: 0,    polvo: 'cascote' },
};
// El color del subsuelo es del mapa, no de la explosión (referencias/otras.md).
export const SUELOS = { caliza: 'Caliza (Pastriz)', arcilla: 'Arcilla', negra: 'Tierra negra helada' };

// ---- generar ----
// moldes: cuántas formas base hay por tipo y superficie. El molde fija la forma; la semilla solo la retoca
// (tamaño ±12 %, giro, espejo, ritmo). Con 6 moldes hay parecidos de familia, pero no copias.
export function receta(tipo, superficie, semilla, op = {}) {
  const T = TIPOS[tipo], S = SUPERFICIES[superficie]; if (!T || !S) throw new Error('No existe ' + tipo + ' / ' + superficie);
  const moldes = op.moldes ?? 6, f = azar(semilla), molde = Math.floor(f() * moldes), m = azar(texto(tipo + '/' + superficie) + molde * 7919);
  const M = (a, b) => a + m() * (b - a), en = r => M(r[0], r[1]);
  const esc = 0.88 + f() * 0.24, giro = f() * Math.PI * 2, espejo = f() < 0.5 ? -1 : 1, ritmo = 0.9 + f() * 0.2;
  const tiraCae = f(), tiraArde = f(), edif = superficie === 'edificio';
  // op.cae / op.arde: si el motor del juego ya lo ha decidido, manda él; si no, se tira aquí
  const cae = edif && (op.cae ?? tiraCae < T.cae), arde = edif && (op.arde ?? tiraArde < T.arde);
  // rasgo del molde: lo que la aparta de la media
  const rr = m(), rasgo = T.aire ? 'normal' : rr < 0.16 && !edif && !T.chispas ? 'enterrada' : rr < 0.34 ? 'ladeada' : rr < 0.46 ? 'sucia' : 'normal';
  const cant = S.cantidad * (rasgo === 'enterrada' ? 1.35 : 1) * (edif && !cae ? 0.35 : 1), eje = m() * Math.PI * 2;
  const A = a => giro + espejo * a, R = { tipo, superficie, semilla, molde, rasgo, esc, cae, arde, aire: T.aire ? en(T.aire) : 0,
    destellos: [], onda: null, eyecta: [], bolas: [], chispas: [], brasas: [], picado: [], crater: null, quemadura: 0, derrumbe: 0, ancho: T.nube.ancho * esc * 1.3, material: S.material };
  const hA = R.aire;

  R.destellos.push({ t: 0, x: 0, y: 0, R: T.destello * esc * (rasgo === 'enterrada' ? 0.6 : 1), dura: 0.17 });
  if (m() < T.onda.p) R.onda = { R: en(T.onda.R) * esc, dura: (0.32 + T.onda.R[1] / 150) * ritmo, fuerza: T.onda.fuerza * (rasgo === 'enterrada' ? 0.6 : 1), h: hA };

  // Lo que levanta el impacto. En chorros, para que al caer dibuje los rayos de la estrella del cráter.
  if (T.eyecta) { const E = T.eyecta, n = Math.round(M(...E.chorros) * Math.sqrt(cant)), cono = E.cono ?? (rasgo === 'ladeada' ? 2.6 : Math.PI * 2);
    for (let c = 0; c < n; c++) { const a = eje + (c / n + (m() - 0.5) * 0.7 / n) * cono, DD = en(E.D) * (0.7 + 0.5 * m()), HH = en(E.H);
      for (let k = 0; k < E.n; k++) { const u = (k + 1 + m() * 0.6) / (E.n + 0.6), H = HH * (1.15 - u * 0.6) * esc;
        const bloque = S.material === 'cascote' || S.material === 'asfalto';
        R.eyecta.push({ a: A(a + (m() - 0.5) * 0.16), D: DD * u * esc, H: S.material === 'agua' ? H * 1.3 : H, T: 2 * Math.sqrt(2 * H / 9.8) * 0.62 * ritmo, t0: 0.05 + m() * 0.06,
          g: bloque ? 0.7 + m() * m() * 2.2 : 0.5 + m() * 1, tono: m() }); } } }

  const bola = o => R.bolas.push({ x: 0, y: 0, vx: 0, vy: 0, h: 1, sube: 0.5, r0: 0.6, crece: 1.2, t0: 0, op: 1, negro: 0, viento: 1, ...o });
  // Polvo que levanta la onda: anillo bajo que la sigue y se queda atrás
  if (R.onda && !hA && S.material !== 'agua') { const n = Math.round(R.onda.R * 0.55 * R.onda.fuerza); for (let k = 0; k < n; k++) { const a = A(k / n * 6.283 + m() * 0.2), d = R.onda.R * (0.3 + m() * 0.32);
    bola({ x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, t0: 0.1 + d / R.onda.R * R.onda.dura * 0.6, r0: 0.5, r1: (1.2 + m() * 2) * Math.sqrt(R.onda.fuerza) * 1.3, crece: 0.7, h: 0.4, sube: 0.1, vida: 1.1 + m() * 1.3, op: 0.42, fam: S.polvo }); } }
  // Surtidor: tierra, cascote o agua en masa, que sube y se deshace pronto
  if (T.eyecta && !(edif && !cae)) { const n = Math.round(T.nube.n * (tipo === 'municion' ? 0.25 : 0.8) * cant); for (let k = 0; k < n; k++) { const a = A(m() * 6.283), d = Math.sqrt(m()) * T.nube.ancho * 0.6 * esc;
    bola({ x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * d * 1.1, vy: Math.sin(a) * d * 1.1, t0: 0.08 + m() * 0.1, r0: 0.8, r1: en(T.nube.R) * 0.8 * esc, crece: 0.45, h: 1 + m() * 3, sube: (2 + m() * 5) * esc, vida: 1.3 + m() * 1.6, op: 0.95, fam: S.material === 'agua' ? 'agua' : S.polvo }); } }
  // Fuego: nace blanco, pasa a amarillo y naranja y se vuelve hollín
  if (T.fuego && superficie !== 'agua' && rasgo !== 'enterrada') { const F = T.fuego; for (let k = 0; k < F.n; k++) { const a = A(m() * 6.283), d = Math.sqrt(m()) * F.ancho * esc, alto = m();
    bola({ x: Math.cos(a) * d * 0.5, y: Math.sin(a) * d * 0.5, vx: Math.cos(a) * d, vy: Math.sin(a) * d, t0: 0.05 + m() * (tipo === 'municion' ? 0.5 : 0.12), r0: 1.5, r1: en(F.R) * (0.6 + m() * 0.6) * esc, crece: 0.6, h: 4 + alto * 4, sube: (2 + alto * 6) * esc, vida: 2.4 + m() * 1.8, fuego: (0.5 + m() * 0.9) * (tipo === 'municion' ? 1.6 : 1), negro: 1, fam: 'humo' }); } }
  // La nube propia de la explosión
  { const N = T.nube, n = Math.round(N.n * (superficie === 'agua' ? 0.4 : 1) * 1.8), negro = Math.min(1, (N.negro || 0) + (rasgo === 'sucia' ? 0.35 : 0));
    for (let k = 0; k < n; k++) { const a = A(rasgo === 'ladeada' ? eje + (m() - 0.5) * 3 : m() * 6.283), dd = m() ** 0.6, d = dd * N.ancho * esc, alto = Math.min(1, (1 - dd) * 0.7 + m() * 0.5), mix = 1.25 - dd * 0.75 + (m() - 0.5) * 0.35;
      bola({ x: Math.cos(a) * d * 0.45, y: Math.sin(a) * d * 0.45, vx: Math.cos(a) * d * 1.2, vy: Math.sin(a) * d * 1.2, t0: (hA ? 0.06 : 0.22) + m() * 0.3, r0: 1, r1: en(N.R) * mix * esc, crece: 1 + m() * 1.4, h: hA + 1 + alto * N.ancho * 0.7, sube: hA ? 0.3 : 0.5 + alto * 1.6, vida: en(N.vida) * ritmo, negro: negro * (1.05 - alto * 0.5), fam: N.blanco ? 'blanco' : cae ? 'cascote' : 'humo' }); } }
  // Derrumbe: el polvo claro rueda a ras de calle y tapa el sitio
  if (cae) { const n = Math.round(T.derrumbe * 1.6); R.derrumbe = T.derrumbe * esc * M(0.85, 1.1);
    for (let k = 0; k < n; k++) { const a = A(m() * 6.283), v = T.derrumbe * (0.35 + m() * 0.95); bola({ vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: 0.25 + m() * 0.7, r0: 1.5, r1: T.derrumbe * (0.22 + m() * 0.2), crece: 2, h: 0.6 + m() * 3, sube: 0.25 + m() * 0.5, vida: 7 + m() * 7, op: 0.9, fam: 'cascote' }); } }
  // Penacho: cono estrecho que sale siempre del origen y se va apagando. En agua no hay; el incendio lo alarga y ennegrece.
  const P = arde ? { vida: [34, 50], r: (T.penacho?.r || 3) * 1.1, negro: 1 } : superficie === 'agua' || (edif && !cae) ? null : T.penacho;
  if (P) { const vida = en(P.vida) * ritmo, x = arde ? M(-2, 2) : 0; let t = arde ? 1.6 : 1.1; while (t < vida) { const k = Math.max(0, 1 - t / vida) ** (arde ? 0.6 : 1.4);
    bola({ x: x + (m() - 0.5) * 1.6, y: (m() - 0.5) * 1.6, t0: t, r0: 0.7, r1: P.r * (0.75 + m() * 0.6) * (0.45 + 0.55 * k), crece: 7, h: 1, sube: 2.4 + m(), vida: 7 + m() * 3, op: 0.42 + 0.5 * k, negro: (P.negro ? 0.85 : 0.25) * (0.4 + 0.6 * k), fam: 'humo', viento: 1.5, penacho: 1 }); t += 0.3 + m() * 0.16 + (1 - k) * 0.35; } }
  if (T.chispas && superficie !== 'agua') for (let k = 0; k < T.chispas.n; k++) R.chispas.push({ a: A(eje + (m() - 0.5) * (T.chispas.cono ?? 6.283)), D: en(T.chispas.D) * (0.4 + 0.7 * m()) * esc, H: 3 + m() * 14, T: 0.45 + m() * 0.9, t0: 0.05 + m() * 0.12 });
  // Material incandescente: cae despacio dejando hilo de humo y sigue ardiendo en el suelo
  if (T.brasas) { const B = T.brasas, n = Math.round(M(...B.n)); for (let k = 0; k < n; k++) { const a = A((k + m()) / n * 6.283), dura = en(B.cae) * ritmo;
    const b = { a, D: (B.D[0] + (B.D[1] - B.D[0]) * Math.sqrt(m())) * esc, H: hA, sube: B.arriba ? 12 + m() * 14 : 2 + m() * 3, T: dura, t0: 0.08 + m() * 0.1, arde: superficie === 'agua' ? 0 : en(B.arde), g: 0.8 + m() * 0.9 }; R.brasas.push(b);
    for (let j = 1; j <= 9; j++) { const u = j / 9, p = posBrasa(b, u); bola({ x: p.x, y: p.y, t0: b.t0 + u * dura, h: p.h, sube: 0.4, r0: 0.35, r1: 1 + m() * 1.1, crece: 2.2, vida: 2.4 + m() * 1.8, op: 0.62, fam: 'blanco', hilo: 1 }); }
    for (let t = 0.4; t < b.arde; t += 0.8) bola({ x: Math.cos(a) * b.D, y: Math.sin(a) * b.D, t0: b.t0 + dura + t, h: 0.3, sube: 1.1, r0: 0.4, r1: 1.3 + m() * 1.3, crece: 2, vida: 2.6 + m() * 1.6, op: 0.55 * (1 - t / b.arde * 0.6), fam: 'blanco' }); } }
  if (T.secundarias) { const n = Math.round(M(...T.secundarias)); let t = 0.5; for (let k = 0; k < n; k++) { t += 0.25 + m() * 1.1; const a = A(m() * 6.283), d = m() * 5; const x = Math.cos(a) * d, y = Math.sin(a) * d;
    R.destellos.push({ t, x, y, R: T.destello * (0.25 + m() * 0.25) * esc, dura: 0.12 }); for (let j = 0; j < 7; j++) R.chispas.push({ x, y, a: A(m() * 6.283), D: 6 + m() * 20, H: 4 + m() * 10, T: 0.4 + m() * 0.7, t0: t }); } }
  if (T.picado) for (let k = 0; k < T.picado.n; k++) { const a = A(m() * 6.283), d = Math.sqrt(m()) * en(T.picado.R) * esc; R.picado.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, t: 0.1 + d / 120, tono: m() }); }

  // Marca que queda. En un edificio que aguanta no hay cráter: solo tejado chamuscado.
  const rayos = R.eyecta.length ? [...new Set(R.eyecta.map(e => Math.round(e.a * 5) / 5))] : [];
  if (T.crater && S.crater) R.crater = { R: en(T.crater) * esc * S.crater * (rasgo === 'enterrada' ? 1.15 : 1), rayos, forma: superficie === 'calle' ? 'asfalto' : 'cuenco' };
  if (T.quemadura && superficie !== 'agua') R.quemadura = en(T.quemadura) * esc;
  else if (edif && !cae && !hA) R.quemadura = Math.min(5, T.destello * 0.6) * esc;
  R.fin = Math.max(1, ...R.bolas.map(b => b.t0 + b.vida), ...R.brasas.map(b => b.t0 + b.T + b.arde));
  return R;
}

// Posición de una brasa en su caída (u de 0 a 1): se frena de lado y acelera hacia abajo
export function posBrasa(b, u) { const d = b.D * (1 - Math.exp(-2.4 * u)) / (1 - Math.exp(-2.4)); return { x: Math.cos(b.a) * d, y: Math.sin(b.a) * d, h: b.H * (1 - u * u) + 4 * b.sube * u * (1 - u) }; }
