/* Partida de prueba: siempre la misma. Las reglas son las de motor.js, sin tocar; aquí se fijan el reparto, los mazos, los
   sucesos, los dados y lo que hace cada personaje, y se guía a quien juega con ventanas que señalan qué tocar.
   La primera parte (el guion) no usa pantalla: la comprueba prueba-tutorial.js. */
(root => {
'use strict';
const A = root.ADM || require('./motor.js');
const TU = 0, BOMBERO = 1, MEDICA = 2, SUPER = 'superviviente';
const lugar = n => A.LUGARES.findIndex(l => l.n === n), suceso = n => A.SUCESOS.find(s => s.n === n);

/* ---------- el guion ---------- */
const GUION = {
  oficios: [0, 1, 5], metas: [SUPER, SUPER, 'heroe'],
  manos: [['pistola', 'tablones', 'whisky'], ['hacha', 'molotov', 'vendas'], ['hacha', 'bate', 'tablones']],
  /* se roba por la izquierda; los demás lugares llevan sus cartas de siempre */
  mazos: { Gasolinera: ['combustible', 'linterna', 'correa', 'bate'], Desguace: ['bateria', 'alambrada', 'bateria', 'trasto'], 'Ferretería': ['tablones', 'alambrada', 'llave', 'linterna'] },
  noches: [
    { lugar: 'Gasolinera', salen: [TU, BOMBERO], calle: { [TU]: 3, [BOMBERO]: 1 }, horda: 4, aporta: { [TU]: ['tablones'], [MEDICA]: ['bate'] }, dice: { [BOMBERO]: 'nada' }, dia: [] },
    { suceso: 'Niebla', lugar: 'Desguace', salen: [TU, MEDICA], calle: { [TU]: 5, [MEDICA]: 1 }, horda: 5, aporta: { [MEDICA]: ['tablones'] },
      dia: [{ a: 'poner', c: 'combustible' }, { a: 'usar', c: 'whisky', j: BOMBERO }, { a: 'acusar', j: BOMBERO }] },
    { suceso: 'Día tranquilo', lugar: 'Ferretería', salen: [BOMBERO, MEDICA], calle: { [BOMBERO]: 2, [MEDICA]: 3 }, horda: 3, medica: 5, aporta: { [TU]: ['alambrada'], [BOMBERO]: ['molotov'] },
      dia: [{ a: 'poner', c: 'bateria' }], despues: { [MEDICA]: [{ a: 'grupo', c: 'bateria' }] } },
    { suceso: 'Reparaciones', dia: [], antes: { [MEDICA]: [{ a: 'poner', c: 'llave' }] }, despues: { [BOMBERO]: [{ a: 'trato' }] } },
  ],
};

function nueva() {
  const G = A.nueva({ n: 3, humanos: GUION.oficios, semilla: 1 });
  G.jug.forEach((p, i) => { p.meta = GUION.metas[i]; p.amor = null; p.mano = GUION.manos[i].slice(); p.sosp = p.sosp.map(() => .3); });
  G.mazos = A.LUGARES.map(l => GUION.mazos[l.n]?.slice() || l.m.split(' ').slice(0, A.AJUSTES.cartas(3) - l.p.length).concat(l.p));
  G.correaEn = lugar('Gasolinera'); G.sucesos = GUION.noches.slice(1).map(n => suceso(n.suceso)).reverse(); G.suceso = suceso('Silencio');
  /* los dados salen del guion según la fase; lo demás que el motor deja al azar, siempre igual */
  let en = null; G.saca = p => { en = p; };
  G.r = () => { const n = GUION.noches[G.noche - 1], d = G.fase === 'manana' ? n?.medica : G.fase === 'saqueo' ? n?.calle[en] : G.fase === 'noche' ? n?.horda : null; return d ? (d - .5) / 6 : 0; };
  G.baraja = a => a.slice();
  return G;
}

/* Lo que responde cada uno. jugador(t, datos): enseña la pregunta en pantalla y espera; la respuesta que vale es la del guion */
function guia(G, { jugador = async () => {}, ev = async () => {}, vivo, corta } = {}) {
  let noche = 0, hechas, antes, listo, avisaListo, antesHechas;
  const abre = () => { if (noche === G.noche) return; noche = G.noche; const n = GUION.noches[noche - 1]; hechas = 0;
    antes = Object.fromEntries(G.jug.map(p => [p.i, (n.antes?.[p.i] || []).slice()])); listo = new Promise(r => { avisaListo = r; });
    const otros = A.vivos(G).filter(p => p.i !== TU); let faltan = otros.length; antesHechas = {}; antesHechas.todas = new Promise(r => { for (const p of otros) antesHechas[p.i] = () => { antesHechas[p.i] = () => {}; if (!--faltan) r(); }; });
    antesHechas.luego = Object.fromEntries(otros.map(p => [p.i, (n.despues?.[p.i] || []).slice()])); };
  const copia = x => x && structuredClone(x);
  const responde = {
    /* primero lo que hacen los demás antes, luego quien juega y al final lo que queda: así el orden no depende de lo que se tarde */
    async dia(p) { abre(); const n = GUION.noches[G.noche - 1];
      if (p.i !== TU) { if (antes[p.i].length) return antes[p.i].shift(); antesHechas[p.i](); await listo; return antesHechas.luego[p.i].shift() || null; }
      await antesHechas.todas; const x = copia(n.dia[hechas] || null); await jugador('dia', { x, paso: hechas++ }); if (!x) avisaListo(); return x; },
    async curar() { return TU; },
    async voto(p, k) { const n = GUION.noches[G.noche - 1], x = { l: lugar(n.lugar), quien: n.salen.slice(0, k) }; if (p.i === TU) await jugador('voto', { x, a: [k] }); return x; },
    async aportar(p) { const x = (GUION.noches[G.noche - 1].aporta[p.i] || []).slice(); if (p.i === TU) await jugador('aportar', { x }); return x; },
    async pelea(p) { if (p.i === TU) await jugador('pelea', { x: [] }); G.saca(p.i); return []; },
    async declarar(p, cs) { const x = GUION.noches[G.noche - 1].dice?.[p.i] || 'verdad'; if (p.i === TU) await jugador('declarar', { x, a: [cs] }); return x; },
    async trato(p, q) { if (p.i === TU) await jugador('trato', { x: true, a: [q] }); return true; },
    async expulsar(p, cand) { const x = p.i === MEDICA ? TU : MEDICA; if (p.i === TU) await jugador('expulsar', { x, a: [cand] }); return x; },
    async robar() { return false; }, async dejar() { return false; },
  };
  return { ev, vivo, corta, pide: (p, t, ...a) => { if (!responde[t]) throw Error('El guion no prevé: ' + t); return responde[t](p, ...a); } };
}
/* todos responden por guion: ni la IA ni su azar intervienen */
const juega = (G, ui) => { for (const p of G.jug) p.bot = false; return A.jugar(G, guia(G, ui)); };

if (typeof module !== 'undefined') { module.exports = { GUION, nueva, juega }; return; }

/* ---------- la guía en pantalla ---------- */
const $ = id => document.getElementById(id), espera = ms => new Promise(r => setTimeout(r, ms));
const css = document.createElement('style'); css.textContent = `
#foco{position:fixed;z-index:10000;pointer-events:none;border:4px solid var(--amarillo);box-shadow:0 0 0 200vmax #0f0b09b3}
#foco.nada{border:0}
#guia{position:fixed;z-index:10001;width:min(380px,calc(100vw - 20px));max-height:calc(100vh - 20px);overflow:auto;background:var(--tinta2);box-shadow:0 0 0 2px var(--tinta),0 0 0 4px var(--arena2),0 0 0 6px var(--tinta)}
#guia .cuerpo{padding:10px 14px 14px;display:grid;gap:10px}#guia .fila{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}#guia .toca{color:var(--amarillo)}
#guia .tit button{margin-left:auto;min-height:30px;padding:0 6px;color:var(--tinta)}#guia .tit::after{display:none}#guia.no{animation:no .25s steps(4)}@keyframes no{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
#fin .saltos{display:flex;flex-wrap:wrap;gap:14px;margin-top:14px}#fin .saltos a{display:inline-block;text-decoration:none;padding-top:7px}
@media(prefers-reduced-motion:reduce){#guia.no{animation:none}}`; document.head.append(css);

const visible = e => e && e.getClientRects().length ? e : null;
let activo = null;   // el paso en pantalla: { en, toca, hecho, fin }
const metas = () => { const x = activo?.en?.(); return (Array.isArray(x) ? x : [x]).filter(visible); };
/* con un paso abierto solo responde lo que se señala */
const filtra = e => {
  if (!activo || e.target.closest?.('#guia')) return;
  if (activo.toca && metas().some(m => m.contains(e.target))) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.type === 'click') { const g = $('guia'); g?.classList.remove('no'); void g?.offsetWidth; g?.classList.add('no'); }
};
addEventListener('click', filtra, true);
function coloca() {
  const g = $('guia'), f = $('foco'); if (!activo || !g) return;
  const m = metas()[0], W = innerWidth, H = innerHeight, w = g.offsetWidth, h = g.offsetHeight, M = 10;
  f.classList.toggle('nada', !m);
  if (!m) { Object.assign(f.style, { left: W / 2 + 'px', top: H / 2 + 'px', width: 0, height: 0 }); Object.assign(g.style, { left: (W - w) / 2 + 'px', top: Math.max(M, (H - h) / 2) + 'px' }); return; }
  /* si lo señalado queda fuera de la pantalla, se va hasta ello */
  const v = m.getBoundingClientRect(); if ((v.top < 0 || v.bottom > H) && v.height < H) m.scrollIntoView({ block: v.top < 0 ? 'start' : 'end' });
  const r = m.getBoundingClientRect(), x0 = Math.max(2, r.left - 5), y0 = Math.max(2, r.top - 5), x1 = Math.min(W - 2, r.right + 5), y1 = Math.min(H - 2, r.bottom + 5);
  Object.assign(f.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
  const entre = (v, a, b) => Math.max(a, Math.min(b, v)), cx = entre((x0 + x1) / 2 - w / 2, M, W - w - M), cy = entre((y0 + y1) / 2 - h / 2, M, H - h - M);
  /* debajo, encima o a un lado: donde quepa sin tapar lo señalado; si no cabe en ninguno, en el lado con más sitio */
  const [x, y] = y1 + M + h <= H - 4 ? [cx, y1 + M] : y0 - M - h >= 4 ? [cx, y0 - M - h] : x1 + M + w <= W - 4 ? [x1 + M, cy] : x0 - M - w >= 4 ? [x0 - M - w, cy] : [cx, y0 > H - y1 ? M : H - h - M];
  Object.assign(g.style, { left: x + 'px', top: y + 'px' });
}
setInterval(() => { if (activo?.hecho?.()) activo.fin(); else coloca(); }, 80); addEventListener('resize', coloca);
/* un paso: texto y qué señala. Con «hecho» hay que tocar lo señalado hasta que se cumpla; sin él, se pasa con «Seguir» */
async function paso(texto, en = null, hecho = null, orden = '') { // devuelve true
  for (let i = 0; en && i < 60 && !visible([].concat(en())[0]); i++) await espera(50);
  await new Promise(fin => {
    let f = $('foco'); if (!f) { f = document.createElement('div'); f.id = 'foco'; document.body.append(f); }
    let g = $('guia'); if (!g) { g = document.createElement('div'); g.id = 'guia'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Partida de prueba'); document.body.append(g); }
    f.hidden = g.hidden = false;
    g.innerHTML = `<div class="tit">PARTIDA DE PRUEBA<button type="button" data-sale>Salir</button></div><div class="cuerpo"><p>${texto}</p>${hecho ? `<p class="toca">${orden}</p>` : '<div class="fila"><button type="button" class="ticket r" data-sigue>Seguir</button></div>'}</div>`;
    activo = { en, toca: !!hecho, hecho, fin() { activo = null; f.hidden = g.hidden = true; fin(); } };
    g.querySelector('[data-sale]').onclick = () => { location.href = '/'; };
    const s = g.querySelector('[data-sigue]'); if (s) s.onclick = () => activo?.fin(); coloca(); s?.focus({ preventScroll: true });
  });
  return true;
}

/* ---------- los textos y lo que señala cada uno ---------- */
const nom = c => A.CARTAS[c].n;
root.TUTORIAL = ({ EV, PIDE, mesa, enVivo, corta, pon, pinta, mapa }) => {
  const G = nueva(), yo = G.jug[TU]; pon(G);
  const boton = t => () => [...$('ops').querySelectorAll('button')].find(b => b.textContent.trim().startsWith(t));
  const persona = i => () => [...$('ops').querySelectorAll('.cara')][i];
  const cartaDe = c => $('mano').querySelector(`[data-c="${yo.mano.indexOf(c)}"]`);
  /* con el dedo, el primer toque levanta la carta (y sale en grande) y el segundo la juega */
  const carta = c => () => [cartaDe(c), $('lupa')];
  const tocable = matchMedia('(hover: none)').matches || new URLSearchParams(location.search).has('tactil');
  const tocaCarta = c => `Toca la carta: ${nom(c)}.${tocable ? ' Un toque la levanta y otro la juega.' : ''}`;
  const pulsa = (t, texto) => { let e = null; return paso(texto, () => e = boton(t)() || e, () => e && !e.isConnected, `Pulsa «${t}».`); };
  const juegaCarta = (c, texto, sale) => paso(texto, carta(c), () => visible(boton(sale)()), tocaCarta(c));
  const eligeA = (i, t, texto) => { let e = null; return paso(texto, () => e = boton(t)() || e, () => e && !e.isConnected, `Toca: ${t}.`); };

  const DIA = [
    async () => { await pulsa('Listo', 'Es la Preparación: aquí se usan cartas, se dan, se ponen piezas y se acusa. Hoy no tienes nada urgente.'); },
    async x => {
      if (x?.a === 'poner') { await paso('Hay niebla: hoy los zombis sacan 1 más en la calle.', () => $('panel')); await juegaCarta('combustible', 'Tienes una pieza. Cada pieza que pongas te dará un voto más al decidir quién se queda sin plaza.', 'Ponerla en el vehículo'); await pulsa('Ponerla en el vehículo', 'La ven todos.'); }
      else if (x?.a === 'usar') { await juegaCarta('whisky', 'El bombero volvió con dos cartas y dijo que no traía nada útil. El whisky te deja mirar la mano de alguien.', 'Usarla'); await pulsa('Usarla', 'Solo tú verás sus cartas.'); await eligeA(BOMBERO, 'Bombero', '¿A quién invitas?'); }
      else if (x?.a === 'acusar') { await pulsa('Acusar', 'Mentía: tiene la correa, y solo hay una. Puedes acusar a alguien una vez al día para que los demás sospechen.'); await eligeA(BOMBERO, 'Bombero', 'No es una prueba. Si no se fían de ti, te harán menos caso.'); }
      else await pulsa('Listo', 'No te queda nada más que hacer hoy.');
    },
    async x => {
      if (x) { await paso('La médica te ha curado la infección: cada mañana puede intentarlo con un dado, y necesita un 4 o más.', () => $('grupo')); await juegaCarta('bateria', 'Pon también la batería.', 'Ponerla en el vehículo'); await pulsa('Ponerla en el vehículo', 'Con esta llevas dos piezas puestas.'); }
      else await pulsa('Listo', 'La médica tiene otra batería. Una pieza repetida sirve para ayudar a todos durante ese día.');
    },
    async () => { await pulsa('Listo', 'La médica ha puesto la llave inglesa. Solo falta la correa, y ya sabes quién la tiene.'); },
  ];
  const VOTO = ['Se vota un lugar del mapa y quién sale. El número es cuántas cartas quedan; las calaveras, el peligro. En la gasolinera hay combustible.', 'En el desguace hay baterías. Hoy votamos que salgáis la médica y tú.', 'Falta la llave inglesa, y en la ferretería hay una. Esta vez te quedas tú defendiendo.'];
  const pasos = {
    dia: d => DIA[G.noche - 1](d.x),
    async voto({ x }) {
      const n = A.LUGARES[x.l].n; await paso(VOTO[G.noche - 1], () => $('pins').querySelector(`[data-l="${x.l}"]`), () => $('pins').querySelector(`[data-l="${x.l}"]`)?.ariaPressed === 'true', `Toca en el mapa: ${n}.`);
      for (const j of x.quien) await paso(j !== x.quien[0] ? 'Y la segunda persona.' : G.noche === 1 ? 'Ahora, quién sale. Salen los más votados y los demás defienden el refugio.' : 'Quién sale.', persona(j), () => persona(j)()?.ariaPressed === 'true', `Toca: ${j === TU ? 'Tú' : A.OFICIOS[G.jug[j].of].n}.`);
      await pulsa('Listo', G.noche === 1 ? 'Mientras se vota, los números enseñan los votos de todos, sin decir de quién son.' : 'Confirma tu voto.');
    },
    async aportar({ x }) {
      const T = ['Cada carta suma su defensa en la barricada. Se pone boca abajo: nadie sabe quién ha dado qué.', 'Hoy solo te queda la pistola, y la necesitas para salir. Puedes no dar nada; los demás tampoco sabrán que has sido tú.', 'Tú te quedas en el refugio. La alambrada defiende 5.'][G.noche - 1];
      if (!x.length) return pulsa('No dar nada', T);
      for (const c of x) await paso(T, carta(c), () => cartaDe(c)?.classList.contains('marcada'), tocaCarta(c));
      await pulsa('Dar', G.noche === 1 ? 'Lo que pones se queda en la barricada hasta que los zombis lo rompen.' : 'Confirma.');
    },
    pelea: () => pulsa('Entrar', ['Al salir peleas: tu mejor arma, la pistola, da 4 y ser policía suma 1. Los zombis tiran un dado y suman el peligro del lugar. Si te superan, te hieren.', 'La niebla suma 1 a los zombis. La linterna que encontraste les resta 1.'][G.noche - 1]),
    declarar: () => pulsa('La verdad', G.noche === 1 ? 'Los demás ven cuántas cartas traes, pero no cuáles. Puedes decir la verdad o mentir. Esta vez, sé sincero.' : 'Has encontrado una batería. Decirlo te quita sospechas.'),
    trato: () => pulsa('Aceptar', 'El bombero enseña la correa y exige una plaza segura. Si aceptáis, la pone y nadie podrá votar contra él. Si no, el vehículo no sale.'),
    expulsar: async () => { await paso('El vehículo está listo, pero hay 3 personas y 2 plazas. Se vota quién se queda. Tu voto vale 3: uno, y uno más por cada pieza que pusiste.', () => $('voz')); await eligeA(MEDICA, 'Médica', 'El bombero tiene la plaza garantizada. Solo queda ella, que te curó. Alguien debe morir.'); },
  };
  /* explicaciones que acompañan a un aviso del juego, cuando ya se ve en pantalla */
  const TRAS = {
    votado: () => G.noche === 1 && paso('Empates aparte, manda la mayoría. Los que salen pelean por cartas; quien se queda suma defensa.', () => $('voz')),
    declara: d => d.p.i === BOMBERO && G.noche === 1 && paso('Ha cargado con dos cartas y dice que no traía nada útil. Puede ser verdad. O no.', () => $('voz')),
    herida: d => d.p.i === TU ? paso('Has perdido una vida y te has infectado. La infección te quitará otra cada dos noches hasta que te curen. Las medicinas y la médica la curan.', () => $('grupo').querySelector('.yo')) : d.traje && paso('Cuando la oleada supera a la defensa, el refugio pierde la diferencia y hiere a alguien de dentro. El traje del bombero evita su primera infección.', () => $('vida')),
    noche: d => d.dif <= 0 && G.noche === 1 && paso('La oleada es un dado más una fuerza que crece cada noche. Habéis aguantado, pero la barricada se ha roto en parte.', () => $('voz')),
    poner: d => d.p.i === MEDICA && paso('Otra pieza. La médica también gana un voto.', () => $('veh')),
    grupo: () => paso('Con los focos encendidos, los zombis sacan 2 menos en la calle hoy.', () => $('voz')),
  };
  /* solo un número para las estadísticas; con ?prueba no cuenta */
  const cuenta = b => { if (!new URLSearchParams(location.search).has('prueba')) fetch('/api/tutorial', { method: 'POST', body: JSON.stringify(b) }).catch(() => {}); };
  const presenta = async () => {
    await paso('Vas a jugar una partida corta, siempre la misma, para aprender. Dura unos minutos. Toca lo que se ilumina.');
    cuenta({});
    await paso('Este es el vehículo. Le faltan cuatro piezas. Sois 3 y tiene 2 plazas: siempre hay una menos que personas.', () => $('veh'));
    await paso('El refugio. Cada noche llega una oleada, y si su vida baja a cero, perdéis todos.', () => $('vida'));
    await paso('La fuerza de la oleada de esta noche: entre estos dos números, según el dado.', () => $('linea').querySelector('.horda'));
    await paso('El grupo: tú, el bombero y la médica, con sus vidas y cuántas cartas llevan.', () => $('grupo'));
    await paso('Tu mano. Solo la ves tú. Un arma ataca si sales con ella; si la das, defiende el refugio.', () => $('mano'));
    await paso('Tu objetivo es secreto, y el de los demás también. El tuyo es fácil: ganas si escapas.', () => $('objetivo'));
  };
  /* el motor espera a la pantalla: primero sale la pregunta de verdad y encima la guía */
  const jugador = async (t, d) => {
    pon(G); const pide = PIDE[t](yo, ...(d.a || [])); await espera(60); await pasos[t](d); await pide;
  };
  const ev = async (t, d) => {
    const sale = Promise.resolve(EV[t]?.(d));
    if (t === 'fin') { cuenta({ acaba: true }); const c = $('fin').querySelector('.cuerpo > div:last-child'); c.className = 'saltos'; c.innerHTML = '<a class="ticket r" href="/qr">Crear una sala</a><a class="ticket" href="/tutorial">Repetir la prueba</a><a class="ticket" href="/">Volver al inicio</a>'; }
    /* la explicación sale cuando el aviso ya se lee (tras el dado, si lo hay), y su «Seguir» vale por los dos */
    if (TRAS[t]) { let fuera = false; sale.then(() => { fuera = true; }); while (!fuera && !boton('Seguir')()) await espera(60); if (await TRAS[t](d)) boton('Seguir')()?.click(); }
    await sale;
  };
  (async () => {
    mesa(mapa, 'Original', 1); pon(G); G.noche = 1; pinta(); await presenta(); G.noche = 0;
    await juega(G, { jugador, ev, vivo: enVivo, corta });
  })();
  /* el sonido pesa: llega mientras se lee la presentación */
  const mete = (f, luego) => { const s = document.createElement('script'); s.src = window.VERSION?.[f] || f; if (luego) s.onload = luego; document.head.append(s); }; mete('sonido-datos.js', () => mete('sonido.js'));
};
})(typeof window !== 'undefined' ? window : globalThis);
