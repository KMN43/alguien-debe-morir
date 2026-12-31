/* Alguien debe morir: reglas y jugadores IA. Sin pantalla: lo usan index.html y prueba.js.
   Los bots solo miran su mano, lo público y sus propias sospechas; nunca la mano de otro. */
(function (root) {
'use strict';

/* ---------- datos (aquí se ajusta el juego) ---------- */
const AJUSTES = {
  base: 12, vida: 4, huye: 4, manoInicial: 3, cartas: n => [0, 0, 0, 4, 5, 6, 6][n],
  /* dificultad: que escape alguien como mucho en el 65 % de las partidas, con cualquier número de jugadores */
  oleada: (noche, n) => Math.round((1 + noche * 2.1) * n * 0.2),
  salen: (noche, n, vivos) => Math.max(1, Math.min(vivos - 1, Math.ceil((n + 1) / 2) - Math.floor((noche - 1) / 4))) || 1,
  extraZombie: noche => Math.floor((noche - 1) / 4),
  /* ruido: seis supervivientes atraen más zombis; en cuanto muere uno, se acaba */
  ruido: (noche, vivos) => Math.max(0, vivos - 5) * (noche + 2),
};
/* t: tipo. d: daño al salir. b: lo que suma en la base. */
const CARTAS = {
  cuchillo:   { n: 'Cuchillo', t: 'arma', d: 2, b: 1, x: 'Ataque 2. Defensa 1' },
  bate:       { n: 'Bate', t: 'arma', d: 1, b: 3, x: 'Ataque 1. Defensa 3' },
  hacha:      { n: 'Hacha', t: 'arma', d: 3, b: 2, x: 'Ataque 3. Defensa 2' },
  pistola:    { n: 'Pistola', t: 'arma', d: 4, b: 1, x: 'Ataque 4. Defensa 1' },
  escopeta:   { n: 'Escopeta', t: 'arma', d: 3, b: 5, x: 'Ataque 3. Defensa 5' },
  molotov:    { n: 'Molotov', t: 'gasto', d: 4, b: 6, x: 'Ataque +4 una vez, o defensa 6' },
  adrenalina: { n: 'Adrenalina', t: 'gasto', d: 3, b: 0, x: 'Ataque +3 una vez' },
  tablones:   { n: 'Tablones', t: 'defensa', b: 4, x: 'Defensa 4' },
  alambrada:  { n: 'Alambrada', t: 'defensa', b: 5, x: 'Defensa 5' },
  medicinas:  { n: 'Medicinas', t: 'cura', x: 'Cura la infección' },
  vendas:     { n: 'Vendas', t: 'cura', x: 'Recupera 1 vida' },
  linterna:   { n: 'Linterna', t: 'equipo', x: 'Al salir, los zombies sacan 1 menos' },
  mochila:    { n: 'Mochila', t: 'equipo', x: 'Al salir, llevas 1 carta más' },
  chaleco:    { n: 'Chaleco', t: 'equipo', x: 'Evita una herida y se rompe' },
  plano:      { n: 'Plano', t: 'truco', x: 'Mira entero el mazo de un lugar' },
  whisky:     { n: 'Whisky', t: 'truco', x: 'Mira la mano de un jugador' },
  diario:     { n: 'Diario', t: 'truco', x: 'Descubre el objetivo de un jugador' },
  trasto:     { n: 'Trasto', t: 'nada', x: 'No sirve para nada' },
  combustible:{ n: 'Combustible', t: 'pieza', x: 'Pieza del vehículo' },
  bateria:    { n: 'Batería', t: 'pieza', x: 'Pieza del vehículo' },
  llave:      { n: 'Llave inglesa', t: 'pieza', x: 'Pieza del vehículo' },
  correa:     { n: 'Correa de distribución', t: 'pieza', x: 'Solo hay una' },
};
/* Piezas repetidas: si el vehículo ya tiene la suya, sirven al grupo durante ese día. */
const SOBRAS = {
  combustible: { n: 'Barrera de fuego', x: 'La oleada de hoy pierde 4', ola: -4 },
  bateria: { n: 'Encender los focos', x: 'Hoy los zombies sacan 2 menos en la calle', calle: -2 },
  llave: { n: 'Reparar la base', x: 'La base recupera 3', base: 3 },
};
/* Cada carta inicial sale al azar de aquí: habrá quien empiece armado y quien no. */
const INICIO = 'cuchillo cuchillo bate bate hacha pistola escopeta molotov adrenalina tablones tablones alambrada medicinas vendas linterna mochila chaleco whisky plano diario trasto'.split(' ');
const PIEZAS = ['combustible', 'bateria', 'llave', 'correa'];
const LUGARES = [
  { n: 'Hospital', peligro: 2, m: 'medicinas medicinas medicinas vendas vendas adrenalina adrenalina cuchillo', p: [] },
  { n: 'Bomberos', peligro: 1, m: 'hacha hacha hacha linterna chaleco vendas tablones', p: ['llave'] },
  { n: 'Colegio', peligro: 0, m: 'bate bate mochila mochila trasto diario plano tablones', p: [] },
  { n: 'Comisaría', peligro: 2, m: 'pistola pistola pistola escopeta escopeta chaleco chaleco plano', p: [] },
  { n: 'Gasolinera', peligro: 1, m: 'molotov molotov whisky cuchillo bate trasto linterna', p: ['combustible', 'combustible'] },
  { n: 'Súper', peligro: 0, m: 'cuchillo cuchillo vendas whisky whisky mochila medicinas trasto linterna', p: [] },
  { n: 'Ferretería', peligro: 1, m: 'tablones tablones tablones alambrada alambrada hacha linterna', p: ['llave'] },
  { n: 'Desguace', peligro: 1, m: 'alambrada alambrada hacha trasto escopeta molotov', p: ['bateria', 'bateria'] },
];
const OFICIOS = [
  { n: 'Policía', carga: 2, x: '+1 de ataque al salir.' },
  { n: 'Bombero', carga: 2, x: 'Su traje: la primera herida no le infecta.' },
  { n: 'Prostituta', carga: 2, x: 'Cada mañana sonsaca una carta de otra mano.' },
  { n: 'Profesor', carga: 1, x: 'Mira 4 cartas del mazo y elige 1.' },
  { n: 'Mecánica', carga: 2, x: '+2 de defensa si se queda en la base.' },
  { n: 'Médica', carga: 1, x: 'Cada mañana puede curar una infección con un 4 o más.' },
];
const METAS = {
  psicopata: { n: 'El psicópata', x: 'Ganas si escapas tú solo.' },
  enamorado: { n: 'El enamorado', x: 'Ganas si escapáis tú y tu amor.' },
  heroe: { n: 'El héroe', x: 'Ganas si escapas y no queda ni una plaza vacía.' },
  superviviente: { n: 'El superviviente', x: 'Ganas si escapas.' },
};
const SUCESOS = [
  { n: 'Día tranquilo', x: 'Los zombies sacan 1 menos en la calle.', calle: -1 },
  { n: 'Niebla', x: 'Los zombies sacan 1 más en la calle.', calle: 1 },
  { n: 'Lluvia', x: 'La oleada de esta noche pierde 2.', ola: -2 },
  { n: 'Luna llena', x: 'La oleada de esta noche suma 2.', ola: 2 },
  { n: 'La horda', x: 'La oleada de esta noche suma 3.', ola: 3 },
  { n: 'Grietas en el muro', x: 'La base pierde 2.', base: -2 },
  { n: 'Reparaciones', x: 'La base recupera 3.', base: 3 },
  { n: 'Paquete del ejército', x: 'Cada uno recibe una carta.', carta: 1 },
  { n: 'Ratas', x: 'Alguien pierde una carta al azar.', rata: 1 },
  { n: 'Silencio', x: 'Hoy no pasa nada. Y eso da miedo.' },
];

/* ---------- partida ---------- */
function azar(semilla) { let s = semilla >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* humanos: oficio (o null, al azar) de cada persona; ocupan los primeros asientos. yo/oficioYo: atajo para una sola persona. */
function nueva({ n = 5, yo = null, oficioYo = null, humanos = null, semilla = Date.now() } = {}) {
  humanos = humanos ?? (yo != null ? [oficioYo] : []);
  if (n < 3 || n > 6) throw Error("De 3 a 6 jugadores");
  const r = azar(semilla), baraja = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const G = { r, baraja, n, plazas: n - 1, noche: 0, base: AJUSTES.base, furgo: [], barricada: [], aporto: {}, fin: null, garantia: null, sucesos: [], suceso: null, fuera: [], stats: {} };
  let libres = baraja([0, 1, 2, 3, 4, 5]); const of = humanos.map(o => o != null && libres.includes(o) ? (libres = libres.filter(x => x !== o), o) : null);
  for (let i = 0; i < n; i++) if (of[i] == null) of[i] = libres.shift();
  const metas = baraja(['psicopata', 'enamorado', 'heroe', 'superviviente', 'superviviente', 'enamorado', 'superviviente']);
  G.jug = Array.from({ length: n }, (_, i) => ({ i, of: of[i], meta: metas[i], amor: null, vida: AJUSTES.vida, inf: false, vivo: true, mano: [], bot: i >= humanos.length, sosp: Array.from({ length: n }, () => 0.25 + r() * 0.15), sabe: {}, puestas: 0, dijo: null, mentira: false, exigio: false }));
  for (const p of G.jug) if (p.meta === 'enamorado') p.amor = baraja(G.jug.filter(q => q !== p))[0].i;
  G.mazos = LUGARES.map(l => { const m = baraja(l.m.split(' ')).slice(0, AJUSTES.cartas(n) - l.p.length); return baraja(m.concat(l.p)); });
  G.correaEn = r() * LUGARES.length | 0;
  const m = G.mazos[G.correaEn]; m.splice(m.findIndex(c => CARTAS[c].t !== 'pieza'), 1); /* mismo tamaño que los demás: el contador no la delata */
  m.splice(Math.ceil(m.length / 2) + (r() * (m.length / 2) | 0), 0, 'correa');
  G.hoy = { ola: 0, calle: 0 };
  for (const p of G.jug) p.mano = Array.from({ length: AJUSTES.manoInicial }, () => INICIO[r() * INICIO.length | 0]);
  return G;
}
const vivos = G => G.jug.filter(p => p.vivo);
const faltan = G => PIEZAS.filter(x => !G.furgo.includes(x));
const d6 = G => 1 + (G.r() * 6 | 0);
const def = c => CARTAS[c].b || 0;
/* cuentas a la vista: listas de [nombre, valor]. Las reglas suman estas mismas listas, así la pantalla nunca enseña otra cosa */
const total = l => l.reduce((s, x) => s + x[1], 0);
const cuentaAtaque = (p, gasto = []) => {
  const arma = p.mano.filter(c => CARTAS[c].t === 'arma').sort((a, b) => CARTAS[b].d - CARTAS[a].d)[0];
  return [...(arma ? [[CARTAS[arma].n, CARTAS[arma].d]] : []), ...(p.of === 0 ? [['Policía', 1]] : []), ...gasto.map(c => [CARTAS[c].n, CARTAS[c].d])];
};
const ataque = (p, gasto = []) => total(cuentaAtaque(p, gasto));
const carga = p => OFICIOS[p.of].carga + (p.mano.includes('mochila') ? 1 : 0);
const presencia = (G, ps) => ps.reduce((s, p) => s + 1 + (p.of === 4 ? 2 : 0), 0);
const quita = (p, c) => { const k = p.mano.indexOf(c); if (k >= 0) p.mano.splice(k, 1); return k >= 0; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function sospecha(G, j, dx, menos = []) { for (const p of G.jug) if (p.i !== j && !menos.includes(p.i)) p.sosp[j] = clamp(p.sosp[j] + dx); }
/* con todo lo que falta en la mano (basta la última pieza, sea cual sea) puede planear la huida si se queda en la base */
const puedeRobar = (G, p) => faltan(G).length > 0 && faltan(G).every(x => p.mano.includes(x));
/* tiradas de la huida: una por cada defensor que no va con él y, si lleva a alguien o está solo, otra para arrancar */
const tiradasHuida = (rivales, conmigo) => rivales + (conmigo || !rivales ? 1 : 0);
const ruido = G => AJUSTES.ruido(G.noche, vivos(G).length);
const ola = G => total(cuentaOla(G));
const cuentaOla = G => [['Noche', AJUSTES.oleada(G.noche, G.n)], ['Ruido', ruido(G)], [G.suceso?.n, G.suceso?.ola || 0], ['Barrera de fuego', G.hoy.ola]].filter((x, i) => !i || x[1]);
/* lo que suman los zombis al dado en la calle, contra esa persona */
const cuentaCalle = (G, p) => [[LUGARES[G.lugar].n, LUGARES[G.lugar].peligro], ['Calles infestadas', AJUSTES.extraZombie(G.noche)], [G.suceso?.n, G.suceso?.calle || 0], ['Focos', G.hoy.calle], ['Linterna', p.mano.includes('linterna') ? -1 : 0]].filter(x => x[1]);
/* al decir la verdad se cuenta de qué tipo es lo que se trae, sin nombrar la carta. Las piezas que faltan van aparte, con su nombre */
const TIPOS = ['armas', 'gasto', 'defensa', 'cura', 'equipo', 'truco', 'sobra'];
const tiposDe = (G, cs) => { const t = cs.filter(c => !faltan(G).includes(c)).map(c => ({ arma: 'armas', pieza: 'sobra' })[CARTAS[c].t] || CARTAS[c].t); return TIPOS.filter(x => t.includes(x)); };
const cuentaBase = (muro, ps) => [['Barricada', muro], ['Gente', ps.length], ['Mecánica', ps.some(p => p.of === 4) ? 2 : 0]].filter(x => x[1]);
const calle = G => (G.suceso?.calle || 0) + G.hoy.calle;
const sobra = (G, c) => !!SOBRAS[c] && G.furgo.includes(c);
/* barricada: lo aportado se queda; cada carta guarda la defensa que le queda (resto) */
const muro = G => G.barricada.reduce((s, x) => s + x.resto, 0);

/* ---------- jugadores IA ---------- */
const IA = {
  /* acciones del día: devuelve una acción o null para acabar */
  dia(G, p) {
    const f = faltan(G), psico = p.meta === 'psicopata', otros = vivos(G).filter(q => q !== p);
    if (p.inf && p.mano.includes('medicinas')) return { a: 'usar', c: 'medicinas' };
    if (p.vida < AJUSTES.vida && p.mano.includes('vendas')) return { a: 'usar', c: 'vendas' };
    /* piezas */
    for (const c of p.mano) if (c !== 'correa' && f.includes(c)) {
      /* el psicópata guarda la última pieza común si aún no tiene la correa; con la correa, deja que el resto avance */
      if (psico && !p.mano.includes('correa') && f.filter(x => x !== 'correa').length === 1 && G.noche < 7) continue;
      if (psico && puedeRobar(G, p)) continue;
      return { a: 'poner', c };
    }
    if (p.mano.includes('correa')) {
      const ultima = f.length === 1, urge = G.base <= 4 || G.noche >= 8;
      if (p.meta === 'heroe') return { a: 'poner', c: 'correa' };
      if (ultima && !psico && !p.pidioHoy) return vivos(G).length <= G.plazas ? { a: 'poner', c: 'correa' } : { a: 'trato' };
      if (ultima && psico && urge && vivos(G).length === 1) return { a: 'poner', c: 'correa' };
    }
    const extra = p.mano.find(c => sobra(G, c) && (!SOBRAS[c].base || G.base <= AJUSTES.base - SOBRAS[c].base));
    if (extra && G.noche > 1 && (!psico || G.base <= 6)) return { a: 'grupo', c: extra };
    /* ayudar */
    if (p.mano.includes('medicinas')) {
      const q = otros.filter(q => q.inf && (q.i === p.amor || p.meta === 'heroe' || p.mano.filter(c => c === 'medicinas').length > 1 && !psico))[0];
      if (q) return { a: 'usar', c: 'medicinas', j: q.i };
    }
    /* trucos, al más sospechoso que no conozca */
    const duda = otros.filter(q => !p.sabe[q.i]).sort((a, b) => p.sosp[b.i] - p.sosp[a.i])[0];
    if (duda && p.mano.includes('diario')) return { a: 'usar', c: 'diario', j: duda.i };
    if (duda && p.mano.includes('whisky') && G.noche > 1) return { a: 'usar', c: 'whisky', j: duda.i };
    if (p.mano.includes('plano')) return { a: 'usar', c: 'plano', l: IA.lugar(G, p) };
    /* acusar */
    if (!p.acusoHoy) {
      const s = otros.slice().sort((a, b) => p.sosp[b.i] - p.sosp[a.i])[0];
      if (s && s.i !== p.amor && (p.sosp[s.i] > 0.55 && G.r() < 0.6 || psico && G.r() < 0.25)) return { a: 'acusar', j: s.i };
    }
    return null;
  },
  sonsacar(G, p) { return vivos(G).filter(q => q !== p).sort((a, b) => p.sosp[b.i] - p.sosp[a.i])[0]?.i; },
  curar(G, p) { const e = vivos(G).filter(q => q.inf); if (!e.length) return null; return (e.find(q => q === p) || e.find(q => q.i === p.amor) || e.sort((a, b) => p.sosp[a.i] - p.sosp[b.i])[0]).i; },
  pedir(G, p, q) { if (q.i === p.amor || p.meta === 'heroe') return true; if (p.meta === 'psicopata') return false; return p.mano.filter(c => c === 'medicinas').length > 1 || G.r() < 0.45 - p.sosp[q.i]; },
  lugar(G, p) {
    /* cuenta lo que se puede sacar de verdad: un mazo con una carta da una carta, salga quien salga */
    const f = faltan(G), L0 = AJUSTES.cartas(G.n), saca = Math.max(2, (G.k || 1) * 2);
    /* la correa está en la mitad de abajo de un mazo al azar: probabilidad de que salga en esta salida en cada lugar, sabiendo que aún no ha salido */
    const hueco = L0 - 1, sitios = []; for (let t = 0; t < hueco - Math.ceil(hueco / 2); t++) sitios.push(Math.ceil(hueco / 2) + t);
    const queda = i => { const a = L0 - G.mazos[i].length; return sitios.filter(x => x >= a).length; };
    const sale = i => { const a = L0 - G.mazos[i].length; return sitios.filter(x => x >= a && x < a + saca).length; };
    const buscaCorrea = f.includes('correa') && !G.jug.some(q => q.mano.includes('correa')) ? G.mazos.reduce((t, m, i) => t + queda(i), 0) : 0;
    let mejor = 0, alto = -99;
    LUGARES.forEach((l, i) => {
      const n = G.mazos[i].length; if (!n) return;
      const lleva = Math.min(n, saca);
      let s = G.r() * 1.5 - l.peligro * (ataque(p) < 4 ? 0.6 : 0.2) + lleva * 0.3;
      for (const x of f) if (x !== 'correa' && !p.mano.includes(x)) s += 3 * l.p.filter(y => y === x).length * lleva / L0;
      if (buscaCorrea) s += (f.length === 1 ? 8 : 3) * sale(i) / buscaCorrea;
      /* lo visto con el plano, solo lo que sigue en el mazo (se roba por arriba) */
      if (p.visto?.[i]) for (const c of p.visto[i].slice(-n).slice(0, saca)) if (f.includes(c)) s += c === 'correa' ? 6 : 2;
      if (vivos(G).some(q => q.inf) && i === 0) s += p.inf ? 3 : 1;
      if (G.base < 7 && (i === 6 || i === 3)) s += 1.2;
      if (s > alto) { alto = s; mejor = i; }
    });
    return mejor;
  },
  voto(G, p, k) {
    const pts = vivos(G).map(q => {
      let s = G.r() * 0.8 + OFICIOS[q.of].carga * 0.3 - p.sosp[q.i] * 1.5 - (q.inf ? 0.5 : 0) - (q.vida === 1 ? 1 : 0) - (q.of === 4 ? 0.5 : 0);
      if (q === p) { s += p.meta === 'psicopata' ? 0.8 : 0.2; if (p.vida === 1) s -= 2; if (ataque(p) >= 4) s += 0.5; if (p.meta !== 'heroe' && puedeRobar(G, p)) s -= 5; }
      if (q.i === p.amor) s -= q.vida < 3 ? 1 : 0;
      return [s, q.i];
    }).sort((a, b) => b[0] - a[0]);
    return { l: IA.lugar(G, p), quien: pts.slice(0, k).map(x => x[1]) };
  },
  aportar(G, p) {
    const sale = G.fuera.includes(p.i), enBase = vivos(G).filter(q => !G.fuera.includes(q.i));
    const hace = Math.max(0, ola(G) + 4 - presencia(G, enBase) - muro(G));
    let gener = { heroe: 1.35, superviviente: 1, enamorado: 1, psicopata: 0.45 }[p.meta];
    if (G.base <= 5) gener += 0.5;
    let cuota = hace / vivos(G).length * gener * 1.25, da = [];
    const armas = p.mano.filter(c => CARTAS[c].t === 'arma').sort((a, b) => CARTAS[b].d - CARTAS[a].d), guarda = sale || G.base > 5 ? armas[0] : null;
    const pos = p.mano.filter(c => def(c)); if (guarda) pos.splice(pos.indexOf(guarda), 1);
    pos.sort((a, b) => (def(b) - (CARTAS[b].d || 0)) - (def(a) - (CARTAS[a].d || 0)));
    for (const c of pos) { if (cuota <= 0.4) break; da.push(c); cuota -= def(c); }
    const huida = !sale && puedeRobar(G, p) && IA.planear(G, p, enBase.filter(q => q !== p).map(q => q.i));
    return huida ? { cs: da, huida } : da;
  },
  /* planear la huida: false, o la lista de defensores que se lleva consigo */
  planear(G, p, otros) {
    if (p.meta === 'heroe') return false;
    if (p.meta === 'psicopata') return G.base <= 6 || G.r() < 0.6 / Math.max(1, otros.length) ? [] : false;
    /* llevárselos a todos deja una sola tirada */
    const todos = otros.slice().sort((a, b) => (b === p.amor) - (a === p.amor)).slice(0, G.plazas - 1);
    if (p.meta === 'enamorado') return otros.includes(p.amor) && G.base <= 4 ? todos : false;
    return p.exigio && G.base <= 4 || p.vida === 1 && p.inf ? todos : false;
  },
  pelea(G, p) { const z = LUGARES[G.lugar].peligro + AJUSTES.extraZombie(G.noche) + calle(G) + 4; return p.mano.filter(c => CARTAS[c].t === 'gasto').slice(0, ataque(p) < z ? 1 : 0); },
  elegir(G, p, cs) { const f = faltan(G); const v = c => f.includes(c) ? 20 + (c === 'correa' ? 5 : 0) : c === 'medicinas' ? (p.inf ? 18 : 5) : def(c) || (sobra(G, c) ? 4 : 2); return cs.map((c, i) => [v(c), i]).sort((a, b) => b[0] - a[0])[0][1]; },
  declarar(G, p, cs) {
    const pieza = cs.some(c => faltan(G).includes(c)), correa = cs.includes('correa');
    if (p.meta === 'heroe') return 'verdad';
    if (p.meta === 'psicopata') return pieza ? 'nada' : G.r() < 0.5 ? 'verdad' : 'nada';
    if (correa) return G.r() < 0.65 ? 'nada' : 'verdad';
    return G.r() < 0.85 ? 'verdad' : 'nada';
  },
  trato(G, p, q) { if (p.meta === 'psicopata') return G.base <= 5; const miedo = (AJUSTES.base - G.base) / AJUSTES.base; return q.i === p.amor || p.sosp[q.i] < 0.6 + miedo * 0.4; },
  expulsar(G, p, cand) { return vivos(G).filter(q => q !== p && q.i !== G.garantia && (!cand || cand.includes(q.i))).map(q => [p.sosp[q.i] - q.puestas * 0.12 - (q.inf ? -0.15 : 0) - (q.i === p.amor ? 9 : 0) + G.r() * 0.2, q.i]).sort((a, b) => b[0] - a[0])[0][1]; },
};

/* ---------- bucle de juego ----------
   ui.pide(p, tipo, datos) -> promesa con la decisión del humano
   ui.ev(tipo, datos)      -> aviso para la pantalla; puede devolver una promesa para dar ritmo */
async function jugar(G, ui) {
  const ev = async (t, d = {}) => { if (ui.ev) await ui.ev(t, d); };
  /* a cada persona se le pregunta de una en una cosa (en las fases a la vez puede tener dos preguntas en cola) */
  const colas = new Map();
  const pide = (p, t, ...a) => {
    if (!G.simul) G.turno = p.i;
    if (p.bot) return Promise.resolve(IA[t](G, p, ...a));
    const r = (colas.get(p.i) || Promise.resolve()).then(() => ui.pide(p, t, ...a));
    colas.set(p.i, r.catch(() => {})); return r;
  };
  /* aviso al momento para todas las pantallas, sin esperar a nadie (recuentos en directo) */
  const vivo = (t, d) => { try { ui.vivo?.(t, d); } catch {} };
  const necesita = (q, c) => c === 'vendas' ? q.vida < AJUSTES.vida : c === 'medicinas' && q.inf;
  /* Cartas fuera de turno: curarse y poner piezas en el vehículo, salvo en combate o con la defensa activa */
  const LIBRE_NO = ['aportar', 'saqueo', 'noche', 'huida', 'fin'];
  ui.libre = async (i, x) => {
    const p = G.jug[i]; if (!p?.vivo || G.fin || LIBRE_NO.includes(G.fase) || !x) return false;
    const q = x.j != null ? G.jug[x.j] : p;
    const ok = x.a === 'poner' ? faltan(G).includes(x.c) && p.mano.includes(x.c) : x.a === 'usar' && q?.vivo && necesita(q, x.c) && p.mano.includes(x.c);
    if (!ok) return false; await accion(p, { a: x.a, c: x.c, j: x.a === 'usar' && q !== p ? q.i : null }); return true;
  };

  async function muere(p, causa) {
    if (!p.vivo) return;
    p.vivo = false; p.vida = 0; p.murio = G.noche;
    const m = p.mano.splice(0), enCalle = causa === 'calle';
    await ev('muerte', { p, causa, correa: !enCalle && m.includes('correa') });
    if (enCalle) { G.mazos[G.lugar] = G.baraja(G.mazos[G.lugar].concat(m)); return; }
    for (const c of m) { if (faltan(G).includes(c)) { G.furgo.push(c); await ev('hallada', { p, c }); } else { const v = vivos(G); if (v.length) v[G.r() * v.length | 0].mano.push(c); } }
  }
  async function herir(p, causa) {
    if (quita(p, 'chaleco')) { await ev('chaleco', { p }); return; }
    p.vida--; const traje = p.of === 1 && !p.trajeRoto && !p.inf; if (p.of === 1) p.trajeRoto = true;
    const nueva = !p.inf && !traje; if (!traje) p.inf = true; await ev('herida', { p, causa, nueva, traje });
    if (p.vida <= 0) await muere(p, causa);
  }
  function acaba(tipo, dentro) {
    G.fin = { tipo, dentro };
    for (const p of G.jug) {
      const va = dentro.includes(p.i);
      p.gana = va && (p.meta === 'superviviente' || p.meta === 'psicopata' && dentro.length === 1 || p.meta === 'enamorado' && dentro.includes(p.amor) || p.meta === 'heroe' && dentro.length === G.plazas);
    }
  }
  /* una tirada por rival; si alguna falla, muere con los suyos. Quien le mata se queda lo que faltaba; si falla al arrancar, un superviviente al azar */
  async function escapada(p, con, enBase) {
    const otros = enBase.filter(q => q.vivo && q !== p), conmigo = otros.filter(q => con.includes(q.i)).slice(0, G.plazas - 1), rivales = G.baraja(otros.filter(q => !conmigo.includes(q)));
    const tiradas = []; let ok = true;
    for (let k = 0; ok && k < tiradasHuida(rivales.length, conmigo.length); k++) { const d = d6(G); ok = d >= AJUSTES.huye; tiradas.push({ q: rivales[k] || null, d, ok }); }
    const mata = ok ? null : tiradas.at(-1).q, solo = !otros.length;
    await ev('robo', { p, conmigo, tiradas, ok, mata, solo });
    if (ok) { for (const c of faltan(G)) { quita(p, c); G.furgo.push(c); } acaba('robo', [p.i, ...conmigo.map(q => q.i)]); return; }
    sospecha(G, p.i, 0.9);
    if (solo) { await muere(p, 'huida'); return; }   /* al morir en la base, lo que faltaba queda puesto en el vehículo para el resto */
    const piezas = faltan(G).filter(c => quita(p, c)), caen = [p, ...conmigo], quedan = vivos(G).filter(q => !caen.includes(q));
    const q = mata || quedan[G.r() * quedan.length | 0];
    if (q) q.mano.push(...piezas); else G.furgo.push(...piezas);
    for (const x of caen) await muere(x, 'huida');
    if (q) await ev('recoge', { q, cs: piezas, mata: !!mata });
  }
  async function huida() {
    const v = vivos(G);
    await ev('listo');
    if (v.length <= G.plazas) return acaba('huida', v.map(p => p.i));
    const votos = {}, det = [];
    for (const p of v) { const j = await pide(p, 'expulsar', v.map(q => q.i)); const peso = 1 + p.puestas; votos[j] = (votos[j] || 0) + peso; det.push({ p: p.i, j, peso }); }
    const max = Math.max(...Object.values(votos)), emp = Object.keys(votos).filter(j => votos[j] === max).map(Number), j = emp[G.r() * emp.length | 0];
    await ev('expulsion', { det, votos, j, empate: emp.length > 1 });
    acaba('huida', v.filter(p => p.i !== j).map(p => p.i));
  }
  async function accion(p, x) {
    const q = x.j != null ? G.jug[x.j] : null;
    if (x.a === 'poner' && faltan(G).includes(x.c) && quita(p, x.c)) {
      G.furgo.push(x.c); p.puestas++; sospecha(G, p.i, x.c === 'correa' && p.mentira ? 0.05 : -0.2);
      await ev('poner', { p, c: x.c, tarde: x.c === 'correa' && p.mentira });
    } else if (x.a === 'grupo' && sobra(G, x.c) && !(SOBRAS[x.c].base && G.base >= AJUSTES.base) && quita(p, x.c)) {
      G.hoy.ola += SOBRAS[x.c].ola || 0; G.hoy.calle += SOBRAS[x.c].calle || 0; G.base = Math.min(AJUSTES.base, G.base + (SOBRAS[x.c].base || 0)); sospecha(G, p.i, -0.12);
      await ev('grupo', { p, c: x.c });
    } else if (x.a === 'dar' && CARTAS[x.c]?.t === 'cura') {
      if (q?.vivo) await accion(p, { a: 'usar', c: x.c, j: q.i });
    } else if (x.a === 'dar' && q?.vivo && q !== p && quita(p, x.c)) {
      q.mano.push(x.c); q.sosp[p.i] = clamp(q.sosp[p.i] - 0.3); sospecha(G, p.i, -0.06, [q.i]); await ev('dar', { p, q, c: x.c });
    } else if (x.a === 'usar') {
      /* las curas: a uno mismo o directamente a otro (nunca se pasa la carta) */
      const o = CARTAS[x.c]?.t === 'cura' ? (q ?? p) : null;
      if (o && o.vivo && necesita(o, x.c) && quita(p, x.c)) {
        if (x.c === 'medicinas') { o.inf = false; o.dias = 0; } else o.vida++;
        if (o !== p) { o.sosp[p.i] = clamp(o.sosp[p.i] - 0.3); sospecha(G, p.i, -0.08, [o.i]); }
        await ev(x.c === 'medicinas' ? 'cura' : 'venda', { p, q: o });
      }
      else if (x.c === 'plano' && x.l != null && quita(p, x.c)) { (p.visto ||= {})[x.l] = G.mazos[x.l].slice(); await ev('plano', { p, l: x.l, cs: G.mazos[x.l].slice() }); }
      else if (x.c === 'whisky' && q?.vivo && quita(p, x.c)) { await ev('whisky', { p, q, cs: q.mano.slice() }); if (p.bot) p.sosp[q.i] = clamp(p.sosp[q.i] + (q.mano.some(c => faltan(G).includes(c)) ? 0.4 : -0.12)); p.sabe[q.i] = 1; }
      else if (x.c === 'diario' && q?.vivo && quita(p, x.c)) { await ev('diario', { p, q }); if (p.bot) p.sosp[q.i] = q.meta === 'psicopata' ? 1 : q.meta === 'heroe' ? 0.05 : clamp(p.sosp[q.i] - 0.1); p.sabe[q.i] = 1; }
    } else if (x.a === 'acusar' && q?.vivo && !p.acusoHoy) {
      p.acusoHoy = true; for (const o of G.jug) if (o !== p && o !== q) o.sosp[q.i] = clamp(o.sosp[q.i] + 0.16 * (1 - o.sosp[p.i]));
      q.sosp[p.i] = clamp(q.sosp[p.i] + 0.18); sospecha(G, p.i, 0.02, [q.i]); await ev('acusar', { p, q });
    } else if (x.a === 'pedir' && p.inf && !p.pidioMed) {
      p.pidioMed = true; await ev('pedir', { p });
      for (const o of vivos(G)) if (o !== p && o.mano.includes('medicinas') && await pide(o, 'pedir', p)) { await accion(o, { a: 'usar', c: 'medicinas', j: p.i }); return; }
      await ev('nadie', { p });
    } else if (x.a === 'trato' && p.mano.includes('correa') && !p.pidioHoy) {
      p.pidioHoy = p.exigio = true; G.correaSabida = p.i; await ev('trato', { p });
      let si = 0, no = 0; const det = [];
      for (const o of vivos(G)) if (o !== p) { const s = await pide(o, 'trato', p), w = 1 + o.puestas; s ? si += w : no += w; det.push({ p: o.i, s: !!s }); }
      const ok = si >= no; await ev('tratoFin', { p, ok, si, no, det });
      if (ok) { G.garantia = p.i; quita(p, 'correa'); G.furgo.push('correa'); p.puestas++; await ev('poner', { p, c: 'correa' }); } else sospecha(G, p.i, 0.15);
    }
  }

  while (!G.fin) {
    G.noche++; G.hoy = { ola: 0, calle: 0 }; G.fuera = []; G.lugar = null;
    for (const p of G.jug) { p.acusoHoy = p.pidioHoy = p.pidioMed = false; }
    if (!G.sucesos.length) G.sucesos = G.baraja(SUCESOS);
    G.suceso = G.noche === 1 ? SUCESOS[9] : G.sucesos.pop();
    G.fase = 'amanecer';
    await ev('dia');
    if (G.suceso.base) G.base = Math.min(AJUSTES.base, Math.max(1, G.base + G.suceso.base));
    if (G.suceso.carta) for (const p of vivos(G)) { const c = 'cuchillo bate tablones alambrada vendas medicinas hacha'.split(' ')[G.r() * 7 | 0]; p.mano.push(c); await ev('paquete', { p, c }); }
    if (G.suceso.rata) { const v = vivos(G).filter(p => p.mano.some(c => c !== 'correa')); if (v.length) { const p = v[G.r() * v.length | 0], cs = p.mano.filter(c => CARTAS[c].t !== 'pieza'); if (cs.length) { const c = cs[G.r() * cs.length | 0]; quita(p, c); await ev('rata', { p, c }); } } }

    /* 1. Preparación: todos a la vez; cada uno acaba cuando pulsa «Listo» */
    const orden = G.jug.map((_, i) => G.jug[(i + G.noche - 1) % G.n]).filter(p => p.vivo);
    G.fase = 'manana'; G.simul = true; G.turno = null; G.listos = [];
    const avisaListos = () => vivo('listos', { fase: 'manana', listos: G.listos.length, de: vivos(G).length, ya: G.listos.slice() });
    avisaListos();
    await Promise.all(orden.map(async p => {
      if (p.of === 2 && p.vivo) { const j = await pide(p, 'sonsacar'); const q = G.jug[j]; if (q?.mano.length) { const c = q.mano[G.r() * q.mano.length | 0]; if (p.bot && faltan(G).includes(c)) p.sosp[j] = clamp(p.sosp[j] + 0.35); await ev('sonsaca', { p, q, c }); } }
      if (p.of === 5 && p.vivo && vivos(G).some(q => q.inf)) { const j = await pide(p, 'curar'); if (j != null && G.jug[j].inf) { const d = d6(G), ok = d >= 4; if (ok) { G.jug[j].inf = false; G.jug[j].sosp[p.i] = clamp(G.jug[j].sosp[p.i] - 0.2); } await ev('medica', { p, q: G.jug[j], d, ok }); } }
      for (let k = 0; k < (p.bot ? 8 : 99) && p.vivo && faltan(G).length; k++) { const x = await pide(p, 'dia'); if (!x) break; await accion(p, x); }
      G.listos.push(p.i); avisaListos();
      /* con el vehículo completo se corta la preparación de los demás */
      if (!faltan(G).length) ui.corta?.();
    }));
    G.simul = false; G.listos = [];
    if (!faltan(G).length) { G.fase = 'huida'; await huida(); break; }

    /* 2. Votación: adónde y quiénes */
    const v = vivos(G), k = v.length === 1 ? 1 : AJUSTES.salen(G.noche, G.n, v.length), bl = {}, bq = {}; G.k = k;
    /* todos votan a la vez; las pantallas ven en directo cuántos votos lleva cada lugar y cada persona, sin saber de quién son */
    G.fase = 'voto'; G.simul = true; G.turno = null;
    const prov = {}, hechos = new Set();
    const recuento = () => { const l = {}, q = {}; for (const b of Object.values(prov)) { if (b.l != null) l[b.l] = (l[b.l] || 0) + 1; for (const j of b.quien || []) q[j] = (q[j] || 0) + 1; } vivo('recuento', { l, q, listos: hechos.size, de: v.length, k, ya: [...hechos] }); };
    ui.alVotar = (i, b) => { if (!hechos.has(i) && v.some(p => p.i === i) && b && typeof b === 'object') { prov[i] = { l: Number.isInteger(b.l) && b.l >= 0 && b.l < LUGARES.length ? b.l : null, quien: (Array.isArray(b.quien) ? b.quien : []).filter(j => v.some(p => p.i === j)).slice(0, k) }; recuento(); } };
    recuento();
    const papeletas = await Promise.all(v.map(async p => { const b = await pide(p, 'voto', k); prov[p.i] = b; hechos.add(p.i); recuento(); return { p: p.i, ...b }; }));
    ui.alVotar = null; G.simul = false;
    /* se cuenta en el orden de la mesa; los empates, al azar */
    for (const b of papeletas) { bl[b.l] = (bl[b.l] || 0) + 1 + G.r() * 0.1; for (const j of b.quien) bq[j] = (bq[j] || 0) + 1 + G.r() * 0.1; }
    G.lugar = +Object.keys(bl).sort((a, b) => bl[b] - bl[a])[0];
    G.fuera = v.map(p => p.i).sort((a, b) => (bq[b] || 0) - (bq[a] || 0)).slice(0, k);
    await ev('votado', { papeletas });
    if (!faltan(G).length) { G.fase = 'huida'; await huida(); break; }

    /* 3. Aportar boca abajo */
    G.fase = 'aportar';
    let saco = []; const planes = [];   /* los planes de huida son secretos: no se guardan en G */
    for (const p of v) {
      const x = await pide(p, 'aportar'), cs = Array.isArray(x) ? x : x?.cs || [];
      for (const c of cs) if (def(c) && quita(p, c)) { saco.push(c); p.dio = (p.dio || 0) + def(c); }
      if (Array.isArray(x?.huida) && !G.fuera.includes(p.i) && puedeRobar(G, p)) planes.push({ p, con: x.huida });
    }
    /* lo aportado entra en la barricada en orden al azar (así nadie sabe de quién es) y se queda hasta romperse */
    saco = G.baraja(saco); for (const c of saco) G.barricada.push({ c, resto: def(c) });
    const enBase = v.filter(p => !G.fuera.includes(p.i)), suma = muro(G), hay = suma + presencia(G, enBase);
    const corto = ola(G) + 3 - hay;
    if (corto > 0) for (const p of v) for (const q of v) if (p !== q) p.sosp[q.i] = clamp(p.sosp[q.i] + Math.min(0.12, corto * 0.015) * (['armas', 'gasto', 'defensa'].includes(q.dijo) ? 1.8 : 1) * G.r());
    await ev('saco', { saco, suma, hay, corto, barricada: G.barricada.map(x => ({ ...x })) });

    /* 4. Saqueo */
    G.fase = 'saqueo';
    for (const i of G.fuera) {
      const p = G.jug[i]; if (!p.vivo) continue;
      /* solo cuentan las cartas que de verdad salen de su mano */ const gasto = (await pide(p, 'pelea')).filter(c => CARTAS[c].t === 'gasto' && quita(p, c)), ats = cuentaAtaque(p, gasto), at = total(ats);
      const d = d6(G), zs = [['Dado', d], ...cuentaCalle(G, p)], z = Math.max(1, total(zs));
      await ev('pelea', { p, d, z, at, zs, ats });
      if (z > at) await herir(p, 'calle');
      if (!p.vivo) continue;
      const m = G.mazos[G.lugar]; let cs;
      if (p.of === 3 && m.length) { const vis = m.splice(0, 4); const n = carga(p); cs = []; for (let t = 0; t < n && vis.length; t++) cs.push(vis.splice(await pide(p, 'elegir', vis), 1)[0]); m.push(...vis); }
      else cs = m.splice(0, carga(p));
      p.mano.push(...cs); await ev('botin', { p, cs });
      if (cs.includes('correa')) G.stats.correa = G.noche;
      if (cs.length) {
        const q = await pide(p, 'declarar', cs), util = cs.filter(c => faltan(G).includes(c)), tipos = tiposDe(G, cs);
        p.dijo = q === 'nada' ? 'nada' : q === 'armas' ? 'armas' : util.length ? 'pieza' : tipos[0] || 'nada';
        p.mentira = q !== 'verdad' && cs.includes('correa') || p.mentira;
        if (p.dijo === 'nada') sospecha(G, p.i, 0.05 + 0.02 * cs.length); else if (p.dijo === 'pieza') sospecha(G, p.i, -0.08); else sospecha(G, p.i, -0.03);
        await ev('declara', { p, dijo: p.dijo, piezas: p.dijo === 'pieza' ? util : [], tipos: q === 'nada' ? [] : q === 'armas' ? ['armas'] : tipos, num: cs.length });
      }
    }

    /* si no queda nadie con vida, no hay base que defender */
    if (!vivos(G).length) { acaba('muertos', []); break; }

    /* 5. Noche */
    G.fase = 'noche';
    const dz = d6(G), fuerza = Math.max(0, ola(G) + dz), queda = enBase.filter(p => p.vivo), ds = cuentaBase(suma, queda), defensa = total(ds), dif = fuerza - defensa;
    /* la gente aguanta su parte sin gastarse; el resto del golpe rompe la barricada empezando por lo más antiguo */
    let golpe = Math.max(0, fuerza - presencia(G, queda)); const rotas = [];
    while (golpe > 0 && G.barricada.length) { const x = G.barricada[0], q = Math.min(golpe, x.resto); x.resto -= q; golpe -= q; if (!x.resto) rotas.push(G.barricada.shift().c); }
    await ev('noche', { dz, fuerza, total: defensa, dif, zs: [['Dado', dz], ...cuentaOla(G)], ds, rotas, barricada: G.barricada.map(x => ({ ...x })) });
    if (dif > 0) {
      G.base -= dif; await ev('base', { dif });
      /* si cae, se acaba en el acto: no hace falta herir a nadie ni seguir */
      if (G.base <= 0) { G.base = 0; await ev('cae'); acaba('cae', []); break; }
      if (queda.length) await herir(queda[G.r() * queda.length | 0], 'base');
    }
    /* 6. La base ha aguantado: quien planeó la huida lo intenta */
    for (const { p, con } of G.baraja(planes)) if (!G.fin && p.vivo && puedeRobar(G, p)) await escapada(p, con, enBase);
    if (G.fin) break;
    if (!vivos(G).length) { acaba('muertos', []); break; }

    /* 7. Amanecer: la infección avanza cada dos noches */
    G.fase = 'amanecer';
    for (const p of vivos(G)) if (p.inf) { p.dias = (p.dias || 0) + 1; if (p.dias >= 2) { p.dias = 0; p.vida--; await ev('infeccion', { p }); if (p.vida <= 0) await muere(p, 'infeccion'); } } else p.dias = 0;
    if (!vivos(G).length) acaba('muertos', []);
    else if (!faltan(G).length) { G.fase = 'huida'; await huida(); }
  }
  G.fase = 'fin';
  await ev('fin', G.fin);
  return G;
}

/* ---------- lo que puede ver cada persona (juego en red) ----------
   vista: el estado sin manos, objetivos ni sospechas ajenas. redacta: un aviso sin las cartas que esa persona no ve. */
const ser = (G, x) => Array.isArray(x) ? x.map(y => ser(G, y)) : x && typeof x === 'object' ? (G.jug.includes(x) ? { $j: x.i } : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, ser(G, v)]))) : x;
function vista(G, h, todo = false) {
  const suyo = q => todo || q.i === h, tapa = a => a.map(() => '?');
  return { n: G.n, plazas: G.plazas, noche: G.noche, base: G.base, barricada: G.barricada.map(x => ({ ...x })), furgo: G.furgo.slice(), fin: G.fin, garantia: G.garantia, turno: G.turno, fase: G.fase, suceso: G.suceso, fuera: G.fuera.slice(), lugar: G.lugar, hoy: { ...G.hoy }, k: G.k,
    mazos: G.mazos.map(m => todo ? m.slice() : tapa(m)),
    jug: G.jug.map(q => ({ i: q.i, of: q.of, vida: q.vida, inf: q.inf, trajeRoto: q.trajeRoto, vivo: q.vivo, murio: q.murio, puestas: q.puestas, dio: q.dio, acusoHoy: q.acusoHoy, pidioHoy: q.pidioHoy, pidioMed: q.pidioMed, humano: !q.bot,
      mano: suyo(q) ? q.mano.slice() : tapa(q.mano), meta: suyo(q) ? q.meta : null, amor: suyo(q) ? q.amor : null, gana: G.fin ? q.gana : undefined })) };
}
const PRIVADO = { paquete: { c: ['p'] }, rata: { c: ['p'] }, sonsaca: { c: ['p', 'q'] }, whisky: { cs: ['p'] }, recoge: { q: ['q'] }, pelea: { ats: ['p'] }, plano: { cs: ['p'] }, dar: { c: ['p', 'q'] }, botin: { cs: ['p'] } };
function redacta(G, t, d, h) {
  const x = ser(G, d ?? {});
  for (const [k, ven] of Object.entries(PRIVADO[t] || {})) if (!ven.some(w => d[w]?.i === h)) x[k] = Array.isArray(x[k]) ? x[k].map(() => '?') : '?';
  if (t === 'diario' && d.p.i === h) Object.assign(x.q, { meta: d.q.meta, amor: d.q.amor });
  return x;
}

root.ADM = { total, tiposDe, cuentaAtaque, cuentaCalle, cuentaOla, cuentaBase, muro, ruido, ser, vista, redacta,  AJUSTES, SOBRAS, calle, sobra, CARTAS, PIEZAS, LUGARES, OFICIOS, METAS, SUCESOS, IA, nueva, jugar, vivos, faltan, ataque, carga, presencia, def, ola, puedeRobar, tiradasHuida };
if (typeof module !== 'undefined') module.exports = root.ADM;
})(typeof window !== 'undefined' ? window : globalThis);
