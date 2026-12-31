/* Pantalla de «Alguien debe morir». Las reglas están en motor.js */
{
const $ = id => document.getElementById(id), A = ADM, R = ARTE, E = ESTILO, RED = !!window.RED;
const URL_ = {}, cara = of => window.CARAS?.[of] ?? (URL_['c' + of] ??= E.retrato(of).toDataURL()), obj = c => URL_['o' + c] ??= E.sprite(c).toDataURL();
let YO = 0, repaso = false;
const { CARTAS, LUGARES, OFICIOS, METAS, PIEZAS } = A;
let G, yo, cur = null, sel = new Set(), lugarSel = null, habla = null, rapido = false, sitio = 'base', sentados = [];
const notas = {};
/* fases a la vez: recuento de votos y listos en directo; motor = el ui que comparte el motor (para jugar cartas fuera de turno) */
let recuento = null, listos = null, motorUI = null, pideSeq = null;
/* corte: el vehículo se completó mientras te preparabas; las preguntas que queden se cierran solas */
let corte = false;
/* solo cambia cuánto duran en pantalla los avisos y las animaciones: ni la dificultad ni las reglas */
const RITMOS = [['Tranquilo', .7], ['Normal', 1], ['Rápido', 2.5]];
const ritmo = () => ({ .7: 'Los textos y los dados duran más, para leer con calma.', 1: 'Los textos duran lo justo para leerlos.', 2.5: 'Los textos pasan deprisa, si ya conoces el juego.' }[op.vel] || '') + ' No cambia la dificultad.';
const op = { of: null, n: 5, vel: 1, mapa: 'barrio', estilo: 'Original' };
try { Object.assign(op, JSON.parse(localStorage.adm || '{}')); } catch {}

/* ---------- textos ---------- */
const COLOR = { arma: '#8db5b0', gasto: '#cf8a66', defensa: '#c9a56b', cura: '#a9b87f', equipo: '#d8bd87', truco: '#c39bb0', nada: '#b9ac8a', pieza: '#e0ae3c' };
const nom = c => CARTAS[c].n, min = c => nom(c).toLowerCase(), of = p => p.i === YO ? 'Tú' : OFICIOS[p.of].n;
const ART = ['el policía', 'el bombero', 'la prostituta', 'el profesor', 'la mecánica', 'la médica'];
const el = p => ART[p.of], El = p => el(p)[0].toUpperCase() + el(p).slice(1), a = p => ('a ' + el(p)).replace('a el ', 'al '), de = p => ('de ' + el(p)).replace('de el ', 'del ');
const lista = xs => xs.length > 1 ? xs.slice(0, -1).join(', ') + ' y ' + xs.at(-1) : xs[0] || '';
const una = xs => xs[window.TUTORIAL ? 0 : Math.random() * xs.length | 0];
const FR = {
  nada: ['«Nada útil. Un desastre.»', '«Polvo y latas vacías.»', '«No había nada que mereciera la pena.»', '«Mejor no preguntes. Nada.»'],
  /* una lista por tipo de carta: lo que se dice siempre encaja con lo que se trae */
  armas: ['«Traigo con qué defendernos.»', '«Esta noche pegamos más fuerte.»', '«Ya no voy con las manos vacías.»'],
  gasto: ['«Algo de un solo uso, pero pega fuerte.»', '«Esto se gasta una vez. Y se nota.»', '«Lo guardo para cuando se ponga feo.»'],
  defensa: ['«Algo para reforzar la barricada.»', '«Con esto les costará más entrar.»', '«Material para tapar huecos.»'],
  cura: ['«He encontrado algo para las heridas.»', '«Del botiquín, algo queda.»', '«Esto le puede salvar la vida a alguien.»'],
  equipo: ['«Equipo para salir ahí fuera.»', '«Algo útil para la próxima salida.»', '«No es un arma, pero me lo quedo puesto.»'],
  truco: ['«Una cosa curiosa. Ya veréis.»', '«Ni arma ni comida, pero tiene su uso.»', '«Algo para enterarse de cosas.»'],
  sobra: ['«Una pieza que ya tenemos. Algo haremos con ella.»', '«Otra repetida para la furgoneta.»'],
  acusar: ['«Yo no me fío de esa cara.»', '«¿Nadie más ve que esconde algo?»', '«Algo se guarda. Se le nota.»', '«Cuando falten armas, ya sabéis a quién mirar.»'],
  poner: ['«Una menos.»', '«Ya casi se puede oír el motor.»', '«Para todos. Que conste.»'],
  no: ['«Lo siento. No me queda.»', '«Cada uno que cargue con lo suyo.»', '«Ojalá pudiera ayudarte.»'],
};

/* ---------- dibujo ---------- */
const img = (src, alt = '') => `<img src="${src}" alt="${alt}">`;
const texto = c => G && A.sobra(G, c) ? `Sobra. ${A.SOBRAS[c].x}` : PIEZAS.includes(c) && G?.furgo.includes(c) ? 'Repetida, ya está puesta' : CARTAS[c].x;
const carta = (c, extra = '') => `<button class="card" ${extra} style="--c:${COLOR[CARTAS[c].t]}"><span class="art">${img(obj(c))}</span><b>${nom(c)}</b><small>${texto(c).replace('. Defensa', '<br>Defensa')}</small></button>`;
const peon = p => R.spr('pawn', R.ROLES[p.of].c, R.ROLES[p.of].d);
const mini = n => obj('m_' + n);
/* Lo que sabes de cada jugador, como icono: ojo = le viste cartas; diana = conoces su objetivo */
const aviso = t => !t ? '' : t.startsWith('Le viste') ? 'ojo' : t === 'Tiene la correa' ? 'correa' : t.startsWith('Intentó') ? 'peligro' : 'diana';
/* Fase 6: en qué fase de la ronda estáis (barra, ambiente del mapa, marcas y cartel al cambiar) */
const FASE6 = [['amanecer', 'Amanecer'], ['manana', 'Preparación'], ['voto', 'Votación'], ['defensa', 'Defensa'], ['saqueo', 'Saqueo'], ['noche', 'Noche']];
const FASES_NOCHE = ['defensa', 'saqueo', 'noche'];
const faseDe = f => ({ amanecer: 'amanecer', manana: 'manana', voto: 'voto', aportar: 'defensa', saqueo: 'saqueo', noche: 'noche' })[f] || null;
const QUE = { amanecer: () => 'Lee lo que pasa hoy.', manana: () => 'Usa, da o pon cartas. Pulsa «Listo» cuando acabes.', voto: () => 'Vota un lugar y quién sale. Pulsa «Listo».',
  defensa: () => 'Pon cartas boca abajo en la barricada.', saqueo: () => G.fuera.includes(YO) ? 'Sales: pelea y saquea.' : 'Los que salen pelean. Tú esperas en el refugio.', noche: () => 'Llega la horda. No se juegan cartas.' };
let faseVista = null, cartelT;
function pintaFase() {
  if (!$('fases')) return;
  const k = faseDe(G.fase), i = FASE6.findIndex(x => x[0] === k);
  if ($('fases').dataset.k !== String(k)) { $('fases').dataset.k = k;
    $('fases').innerHTML = FASE6.map(([c, n], j) => `<span class="${i < 0 ? '' : j < i ? 'pas' : j === i ? 'hoy' : ''}" ${j === i ? 'aria-current="step"' : ''}><img src="${E.FASES[c]}" alt="${j === i ? '' : n}">${j === i ? n : ''}</span>`).join(''); }
  for (const c of ['amanecer', 'defensa', 'saqueo']) $('map').classList.toggle('f-' + c, k === c);
  if (k && k !== faseVista && faseVista !== undefined && !repaso && !rapido && !G.fin) {
    let c = $('cartel'); if (!c) { c = document.createElement('div'); c.id = 'cartel'; c.setAttribute('aria-hidden', 'true'); $('map').append(c); }
    c.innerHTML = `<img src="${E.FASES[k]}" alt=""><b>${FASE6[i][1].toUpperCase()}</b><small>${QUE[k]()}</small>`;
    clearTimeout(cartelT); requestAnimationFrame(() => { c.classList.add('ve'); clearTimeout(cartelT); cartelT = setTimeout(() => c.classList.remove('ve'), 1500); });   // el reloj empieza cuando se ve, aunque el navegador retrase el dibujo
    so(k === 'amanecer' ? 'amanecer' : FASES_NOCHE.includes(k) && musicaQuiere !== 'noche' ? 'sirena' : 'fase');   // sirena en la primera fase de combate (la Defensa, o el Saqueo si no la hay)
  }
  musicaFase(k);
  window.Mapa?.noche(FASES_NOCHE.includes(k));   // el mapa: de día en Amanecer, Preparación y Votación; de noche en Defensa, Saqueo y Noche
  faseVista = k;
}
/* música: al empezar la Defensa, primero la sirena (en el cartel) y, cuando acaba, la música de asedio,
   que sigue sin cortes por Saqueo y Noche; Amanecer, Preparación y Votación llevan la de día */
let musicaQuiere = null, nocheT;
function musicaFase(k) {
  if (!k || G.fin || rapido) return;
  const quiere = FASES_NOCHE.includes(k) ? 'noche' : 'dia';
  if (quiere === musicaQuiere) return;
  musicaQuiere = quiere; clearTimeout(nocheT);
  if (quiere === 'noche' && !repaso) { window.SONIDO?.musica(null); nocheT = setTimeout(() => { if (musicaQuiere === 'noche' && !G.fin) window.SONIDO?.musica('noche'); }, 2800); }
  else window.SONIDO?.musica(quiere);
}
/* marca de cada jugador: ✓ listo, ... pensando (fases a la vez), ↗ fuera */
const marcaDe = p => { if (!p.vivo || G.fin) return null; const f = G.fase, vv = recuento || listos;
  if ((f === 'manana' || f === 'voto') && vv) return vv.ya?.includes(p.i) ? 'listo' : 'piensa';
  if (['aportar', 'saqueo'].includes(f) && G.fuera.includes(p.i)) return 'fuera'; return null; };
const SIGNO = { listo: '✓', piensa: '...', fuera: '↗' };
function pinta() {
  const ola = A.ola(G), v = A.vivos(G), max = A.AJUSTES.base;
  const firmaL = [G.noche, ola].join(); if ($('linea').dataset.f !== firmaL) { $('linea').dataset.f = firmaL;
    const hoy = Math.max(1, G.noche), desde = Math.max(1, hoy - 5);
    $('linea').innerHTML = `<span class="rt">Noches</span><span class="casillas" aria-label="Noche ${hoy}">${Array.from({ length: 8 }, (_, k) => { const n = desde + k; return `<i class="${n < hoy ? 'pasada' : n === hoy ? 'hoy' : ''}">${n < hoy ? '×' : n}</i>`; }).join('')}</span>`
      + `<span class="horda" title="Fuerza de la oleada de esta noche"><img src="${R.spr('zombie')}" alt="Horda">${Math.max(0, ola + 1)}-${Math.max(0, ola + 6)}</span>`; }
  $('vida').className = 'vida ' + (G.base <= 3 ? 'baja' : G.base <= 6 ? 'media' : ''); $('vida').setAttribute('aria-label', `Refugio: ${G.base} de ${max}`);
  $('vida').innerHTML = '<span class="rt">Refugio</span><span class="tramos">' + Array.from({ length: max }, (_, i) => `<i class="${i < G.base ? 'ok' : ''}"></i>`).join('') + `</span><b>${G.base}<small>/${max}</small></b>`;
  { const h = puedoHuir(); $('veh').classList.toggle('escapa', h); $('veh').setAttribute('aria-label', h ? 'Ver el vehículo. Puedes planear la huida: quédate en la base' : 'Ver el vehículo'); }
  const firmaV = G.furgo.join() + G.plazas; if ($('veh').dataset.f !== firmaV) { $('veh').dataset.f = firmaV; if (!$('hfurgo').hidden) pintaFurgo(); if (!$('hrefugio').hidden) pintaRefugio();
    $('veh').innerHTML = img(E.furgoMini, 'Vehículo') + `<div class="pz">${PIEZAS.map(c => `<img class="${G.furgo.includes(c) ? 'ok' : ''}" src="${E.PIEZA16[c] || obj(c)}" alt="${nom(c)}${G.furgo.includes(c) ? ', puesta' : ', falta'}" title="${nom(c)}">`).join('')}<span title="Plazas">${G.plazas}</span><img src="${mini('plaza')}" alt="plazas" style="width:12px;filter:none"></div>`; }
  let h = ''; for (let i = 0; i < Math.min(Math.max(ola, 1) + 2, 34); i++) { const t = i * 2.4, d = 1.05 + i % 4 * .2; h += `<img class="z" alt="" src="${R.spr('zombie')}" style="left:${R.BASE[0] + Math.cos(t) * 9 * d}%;top:${R.BASE[1] + Math.sin(t) * (R.BASE[1] > 70 ? 11 : 15) * d}%">`; }
  const fuera = p => sitio === 'calle' && G.fuera.includes(p.i), cuad = ps => ps.map(p => `<i class="${p.i === YO ? 'yo' : ''}"></i>`).join('');
  h += `<button type="button" class="base" data-base style="left:${R.BASE[0]}%;top:${R.BASE[1]}%" aria-label="Ver el refugio: ${v.filter(p => !fuera(p)).length} de ${v.length} dentro"><span class="cuad">${v.map(p => `<i class="${fuera(p) ? '' : 'dentro'} ${p.i === YO ? 'yo' : ''}"></i>`).join('')}</span><span class="et"><i class="casa"></i>Refugio</span></button>`;
  const vl = i => recuento?.l?.[i] || 0, vmax = recuento ? Math.max(0, ...Object.values(recuento.l || {})) : 0, vq = j => recuento?.q?.[j] || 0;
  h += R.PLACES.map((p, i) => { const n = G.mazos[i].length, pe = LUGARES[i].peligro;
    return `<button class="place ${G.lugar === i && G.fase === 'saqueo' ? 'aqui' : ''}" data-l="${i}" aria-pressed="${lugarSel === i}" style="left:${p[1]}%;top:${p[2]}%" aria-label="${LUGARES[i].n}, ${n} cartas, peligro ${pe}${vl(i) ? `, ${vl(i)} votos` : ''}"><span class="n ${n ? '' : 'cero'}">${n}</span>${vl(i) ? `<span class="votos ${vl(i) === vmax ? 'gana' : ''}">${vl(i)}</span>` : ''}${sitio === 'calle' && G.lugar === i && G.fuera.length ? `<span class="quien" aria-hidden="true">${cuad(v.filter(fuera))}</span>` : ''}<span class="t">${LUGARES[i].n}</span>${pe ? `<span class="pe">${img(mini('peligro')).repeat(pe)}</span>` : ''}</button>`; }).join('');
  /* sin fichas: quién está dentro lo dicen los cuadrados del refugio, y quién ha salido, los del lugar */
  $('pins').innerHTML = h; encuadra(); pintaFase();
  /* en las fases a la vez: cuántos han terminado */
  const vv = recuento || listos, ban = $('envivo') || (() => { const d = document.createElement('div'); d.id = 'envivo'; $('ops').before(d); return d; })();
  ban.hidden = !vv || !!G.fin || vv.listos >= vv.de && !recuento; if (vv) ban.textContent = `${recuento ? 'Votación' : 'Preparación'} · listos ${vv.listos} de ${vv.de}`;
  $('map').classList.toggle('elige', !!cur?.mapa);
  $('grupo').innerHTML = G.jug.map(p => { const av = aviso(notas[p.i]), nombre = OFICIOS[p.of].n + (p.i === YO ? ' (tú)' : '');
    const info = [G.turno === p.i && p.vivo && !G.fin ? 'su turno' : '', nombre, p.vivo ? `${p.vida} vidas, ${p.mano.length} cartas` : 'muerto', p.inf && p.vivo ? 'infectado' : '', G.fuera.includes(p.i) && p.vivo ? 'fuera' : '', G.garantia === p.i ? 'con plaza garantizada' : '', notas[p.i] || ''].filter(Boolean).join('. ');
    return `<button class="jug ${p.i === YO ? 'yo' : ''} ${p.vivo ? '' : 'muerto'} ${habla === p.i ? 'habla' : ''} ${G.turno === p.i && p.vivo && !G.fin ? 'turno' : ''} ${p.inf && p.vivo ? 'inf' : ''}" data-j="${p.i}" title="${info}" aria-label="${info}${vq(p.i) ? `. ${vq(p.i)} votos para salir` : ''}">${img(cara(p.of))}${vq(p.i) ? `<span class="votos">${vq(p.i)}</span>` : ''}${marcaDe(p) ? `<span class="est ${marcaDe(p)}" aria-hidden="true">${SIGNO[marcaDe(p)]}</span>` : ''}<span class="d">${p.vivo ? `<span class="pips">${Array.from({ length: A.AJUSTES.vida }, (_, i) => `<i class="${i < p.vida ? '' : 'x'}"></i>`).join('')}</span>` : ''}<span class="c">${img(mini('carta'))}${p.mano.length}<span class="av">${G.fuera.includes(p.i) && p.vivo ? img(mini('fuera')) : ''}${G.garantia === p.i ? img(mini('plaza')) : ''}${av ? img(av === 'correa' ? obj('correa') : mini(av)) : ''}</span></span></span></button>`; }).join('');
  const m = METAS[yo.meta];
  $('objetivo').innerHTML = img(mini('diana')) + m.n.replace(/^El |^La /, '');
  $('objetivo').title = yo.amor != null ? `Ganas si escapáis tú y ${el(G.jug[yo.amor])}.` : m.x;
  pintaMano();
}
let furgoURL = null, avisoT;
/* El refugio por dentro: quién está, quién ha salido y con qué se defiende */
/* Lo que se recuerda de la barricada entre eventos: cuántas cartas llegaron en el último aporte y qué se rompió anoche */
let nuevasN = 0, rotasAnoche = [];
const URL_B = {};
const cartaBarr = (c, r, roto) => { const k = c + '|' + r + '|' + (roto ? 1 : 0); return URL_B[k] ??= E.desgaste(E.anverso({ id: c, n: nom(c), t: CARTAS[c].t, v: ['arma', 'gasto'].includes(CARTAS[c].t) ? CARTAS[c].d : null, x: CARTAS[c].x }), r, A.def(c), roto).toDataURL(); };
function pintaRefugio() {
  if (!G) return; const v = A.vivos(G), dentro = v.filter(p => !G.fuera.includes(p.i)), fuera = v.filter(p => G.fuera.includes(p.i)), muertos = G.jug.filter(p => !p.vivo);
  const ola = A.ola(G), muro = A.muro(G), pres = A.presencia(G, dentro), total = muro + pres, max = A.AJUSTES.base;
  const aguanta = Math.max(0, Math.min(6, total - ola)), noche = $('map').classList.contains('noche');
  const [cls, ver] = aguanta >= 6 ? ['bien', 'Aguanta pase lo que pase'] : aguanta > 0 ? ['duda', `Puede caer: aguanta si el dado saca ${aguanta === 1 ? 'un 1' : `del 1 al ${aguanta}`}`] : ['mal', 'Caerá si no se aporta más'];
  const top = Math.max(total, ola + 6) + 2, pct = x => Math.min(100, x / top * 100);
  const fondo = E.refugioFondos[G.base <= 3 ? 2 : G.base <= 6 ? 1 : 0];
  const barr = G.barricada || [], nuevas = Math.min(nuevasN, barr.length);
  const carta = (c, r, et) => { const d = A.def(c), roto = et === 'rota';
    return `<div class="bc ${et || ''}">${et === 'nueva' ? '<span class="tag">NUEVA</span>' : ''}<img src="${cartaBarr(c, r, roto)}" alt="${nom(c)}">${roto ? '<span class="sello">ROTA</span>' : ''}<span class="pips">${Array.from({ length: d }, (_, k) => `<i class="${k < r ? '' : 'no'}"></i>`).join('')}</span><span class="resto">${roto ? 'rota' : `${r}/${d}`}</span></div>`; };
  const cartas = rotasAnoche.map(c => carta(c, 0, 'rota')).join('') + barr.map((x, k) => carta(x.c, x.resto, k >= barr.length - nuevas ? 'nueva' : '')).join('');
  const quien = (p, est) => `<li class="${est} ${p.inf && p.vivo ? 'inf' : ''}"><img src="${cara(p.of)}" alt=""><span><b>${OFICIOS[p.of].n}${p.i === YO ? ' (tú)' : ''}</b><small>${est === 'muerto' ? 'Muerto' : est === 'fuera' ? `Fuera, en ${G.lugar != null ? LUGARES[G.lugar].n : 'la calle'}` : `Dentro <em>+${A.presencia(G, [p])}</em>`}${p.vivo && p.of === 1 ? `<span class="traje">${p.trajeRoto ? 'Traje roto' : 'Traje intacto'}</span>` : ''}${p.inf && p.vivo ? '<span class="infe">Infectado</span>' : ''}</small></span></li>`;
  $('refugio').innerHTML = `<div class="foto"><img src="${fondo}" alt="Dentro del refugio">${noche ? '<i class="oscuro"></i>' : ''}</div>`
    + `<div class="balanza"><div class="nums"><div class="def"><b>${total}</b><small>defensa</small></div><div class="vs">contra</div><div class="hor"><b>${ola + 1}–${ola + 6}</b><small>horda según el dado</small></div></div>`
    + `<div class="regla"><i class="d" style="width:${pct(total)}%"></i><i class="h" style="left:${pct(ola + 1)}%;width:${pct(ola + 6) - pct(ola + 1)}%"></i></div>`
    + `<div class="veredicto ${cls}">${ver}</div>`
    + `<div class="desglose"><span>Barricada <b>${muro}</b></span><span>Gente <b>${pres}</b></span><span>Horda <b>dado</b></span>${A.cuentaOla(G).map(([n, v]) => `<span class="${n === 'Ruido' ? 'ruido' : ''}">${n === 'Ruido' ? 'Ruido de ser seis' : n} <b>${v < 0 ? '−' : '+'}${Math.abs(v)}</b></span>`).join('')}<span>Refugio <b>${G.base}/${max}</b></span></div></div>`
    + `<h3>La barricada <b>${muro}</b></h3>${cartas ? `<div class="bcartas">${cartas}</div>` : '<p>Vacía.</p>'}<p class="nota">${rotasAnoche.length ? `Anoche se rompió ${lista(rotasAnoche.map(min))}. ` : ''}Lo que se aporta se queda hasta que los zombis lo rompen, empezando por lo más viejo.</p>`
    + `<h3>Quién está <b>${dentro.length} dentro</b></h3><ul>${dentro.map(p => quien(p, 'dentro')).join('')}${fuera.map(p => quien(p, 'fuera')).join('')}${muertos.map(p => quien(p, 'muerto')).join('')}</ul>`;
}
/* La furgoneta en grande: qué piezas tiene y cuáles faltan */
function pintaFurgo() {
  if (!G) return; const faltan = PIEZAS.filter(c => !G.furgo.includes(c));
  $('furgo').innerHTML = `<img class="grande" src="${E.furgoPNG}" alt="El vehículo">`
    + `<p>${faltan.length ? `Faltan ${faltan.length} de ${PIEZAS.length} piezas para arrancar.` : 'Tiene todas las piezas: puede arrancar.'} Hay ${G.plazas} plazas para ${A.vivos(G).length} vivos.</p>`
    + `<ul>${PIEZAS.map(c => { const ok = G.furgo.includes(c); return `<li class="${ok ? 'ok' : 'falta'}"><img src="${obj(c)}" alt=""><span><b>${nom(c)}</b><small>${CARTAS[c].x}</small></span><span class="est">${ok ? 'Puesta' : 'Falta'}</span></li>`; }).join('')}</ul>`;
}
/* Tocar un jugador o el objetivo cuenta lo que sabes, encima de la mano */
const cuenta = t => { $('aviso-mano').hidden = false; $('aviso-mano').textContent = t; $('aviso-mano').dataset.fijo = 1; clearTimeout(avisoT); avisoT = setTimeout(() => { delete $('aviso-mano').dataset.fijo; pintaMano(); }, 3500); };
$('grupo').addEventListener('click', e => { const b = e.target.closest('[data-j]'); if (b) cuenta(b.title); });
$('objetivo').addEventListener('click', e => { e.stopPropagation(); cuenta(METAS[yo.meta].n + '. ' + $('objetivo').title); });
$('veh').addEventListener('click', () => { pintaFurgo(); $('hfurgo').hidden = false; });
/* con todo lo que falta en la mano late la furgo; las cartas laten en morado solo cuando se puede planear la huida: en la defensa y quedándote en la base */
const puedoHuir = () => !!(G && yo && yo.vivo && !G.fin && A.puedeRobar(G, yo));
const planeable = c => cur?.fase === 'aportar' && !G.fuera.includes(YO) && puedoHuir() && A.faltan(G).includes(c);
$('map').addEventListener('click', e => { if (e.target.closest('[data-base]')) { pintaRefugio(); $('hrefugio').hidden = false; } });
/* botón de sonido: altavoz con ondas o tachado */
const pintaSonido = () => { const on = window.SONIDO?.on !== false; $('versonido').classList.toggle('no', !on); $('versonido').setAttribute('aria-pressed', String(on)); $('versonido').title = on ? 'Quitar el sonido' : 'Poner el sonido'; };
if ($('versonido')) { $('versonido').onclick = () => { window.SONIDO?.pon(!window.SONIDO.on); pintaSonido(); }; pintaSonido(); }
for (const [b, h] of [['verdiario', 'hdiario'], ['verayuda', 'hayuda']]) $(b).onclick = () => { $(h).hidden = !$(h).hidden; if (h === 'hayuda') medir(); if (h === 'hdiario') $('diario').scrollTop = 1e6; };
document.querySelectorAll('[data-cierra]').forEach(b => b.onclick = () => b.closest('.hoja').hidden = true);

/* ---------- la mano en abanico ---------- */
/* Qué se puede hacer ahora con cada carta: la etiqueta amarilla la marca como jugable. */
/* Fuera de turno (fase 3): curarse y poner piezas valen siempre, salvo en combate o con la defensa activa */
const NO_LIBRE = ['aportar', 'saqueo', 'noche', 'huida', 'fin'];
const necesita = (q, c) => q?.vivo && (c === 'vendas' ? q.vida < A.AJUSTES.vida : c === 'medicinas' && q.inf);
/* a quién puede curar esta carta: a ti primero y luego a los demás que lo necesiten */
const curables = c => CARTAS[c]?.t === 'cura' ? A.vivos(G).filter(q => necesita(q, c)).sort((x, y) => (y.i === YO) - (x.i === YO)) : [];
const libre = c => !!G && !G.fin && yo?.vivo && !cur?.mano && !NO_LIBRE.includes(G.fase) && (A.faltan(G).includes(c) || curables(c).length > 0);
/* fuera de turno nada se juega de un toque: siempre sale la confirmación, y al aceptar, el aviso de que está hecho */
function hazLibre(c) {
  const pieza = A.faltan(G).includes(c), qs = pieza ? [] : curables(c), h = $('hcarta');
  const ops = pieza ? [{ t: 'Ponerla en el vehículo', k: 'r', x: { a: 'poner', c } }]
    : qs.map(q => ({ q, x: { a: 'usar', c, j: q.i === YO ? null : q.i } }));
  $('hcarta-t').firstChild.textContent = (pieza ? 'PONER EN EL VEHÍCULO' : c === 'vendas' ? 'USAR LAS VENDAS' : 'USAR LAS MEDICINAS') + ' ';
  $('hcarta-c').innerHTML = `<img src="${cartaURL(c)}" alt="${nom(c)}"><div class="que"><p>${pieza ? `¿Pones ${min(c)} en el vehículo? Ya no podrás usarla para otra cosa.` : `¿A quién ${c === 'vendas' ? 'vendas (recupera 1 vida)' : 'curas la infección'}?`}</p><div class="bots">${ops.map((o, i) => o.q ? `<button class="cara" data-i="${i}">${img(cara(o.q.of))}${o.q.i === YO ? 'Curarte' : 'Curar ' + a(o.q)}</button>` : `<button class="ticket r" data-i="${i}">${o.t}</button>`).join('')}<button class="ticket p" data-i="-1">Cancelar</button></div></div>`;
  h.hidden = false;
  $('hcarta-c').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; h.hidden = true; const o = ops[+b.dataset.i]; if (!o) return;
    if (!libre(c) || !yo.mano.includes(c)) { eco('Ya no se puede usar ahora.'); return; }
    if (RED) api('libre', { x: o.x }); else motorUI?.libre?.(YO, o.x);
    eco(pieza ? `✓ Puesto en el vehículo: ${min(c)}.` : o.q.i === YO ? `✓ Usas ${min(c)}.` : `✓ Usas ${min(c)} con ${el(o.q)}.`); };
}
function verbo(c, i) {
  if (!cur?.mano) return libre(c) ? (A.faltan(G).includes(c) ? 'PONER' : 'CURAR') : null;
  if (cur.mano(i) === false) return null;
  if (planeable(c)) return 'HUIR';
  if (cur.fase === 'dia') { const t = CARTAS[c].t;
    if (A.faltan(G).includes(c)) return 'PONER'; if (A.sobra(G, c)) return 'AL GRUPO';
    if (CARTAS[c].t === 'cura' && curables(c).length) return 'CURAR';
    return t === 'truco' ? 'USAR' : null; }
  if (cur.fase === 'aportar') return 'DEFENSA +' + A.def(c);
  if (cur.fase === 'pelea') return 'GASTAR +' + (CARTAS[c].d || 0);
  return 'ELEGIR';
}
/* ?tactil en el enlace: se juega a toques aunque haya ratón (para el simulador de móvil) */
const TACTIL = new URLSearchParams(location.search).has('tactil'); if (TACTIL) document.documentElement.classList.add('tactil');
const tactil = () => TACTIL || matchMedia('(hover: none)').matches;
let destacada = null, encima = null, firmaMano = '';
const cartaURL = c => { const k = c + '|' + texto(c); return URL_['k' + k] ??= E.anverso({ id: c, n: nom(c), t: CARTAS[c].t, v: ['arma', 'gasto'].includes(CARTAS[c].t) ? CARTAS[c].d : null, x: texto(c) }).toDataURL(); };
function pintaMano() {
  const caja = $('mano'), mm = $('mesa-mano'), cs = yo.vivo ? yo.mano : [];
  const W = mm.clientWidth || 600, cw = innerWidth >= 900 ? 160 : innerHeight < 720 ? 96 : 120, ch = cw * 1.4, n = cs.length;
  const firma = cs.map(c => c + texto(c)).join('|') + '|' + W;
  if (firma !== firmaMano) { firmaMano = firma; destacada = encima = null;
    caja.innerHTML = cs.map((c, i) => `<div class="carta" data-c="${i}">${img(cartaURL(c), nom(c) + '. ' + texto(c))}<span class="verbo" hidden></span></div>`).join(''); }
  const paso = n > 1 ? Math.min(cw * .78, (W - cw - 24) / (n - 1)) : 0, abre = Math.min(8, 56 / Math.max(n, 1));
  const decide = !!cur?.mano;
  caja.querySelectorAll('.carta').forEach((el, i) => { const c = cs[i], k = i - (n - 1) / 2, v = verbo(c, i), sirve = decide && cur.mano(i) !== false, alta = destacada === i || encima === i;
    el.classList.toggle('juega', !!v); el.classList.toggle('marcada', sel.has(i)); el.classList.toggle('escapa', planeable(c)); el.classList.toggle('apagada', decide && !sirve && !alta); el.classList.toggle('alta', alta);
    const t = el.querySelector('.verbo'); t.hidden = !v && !sel.has(i); t.textContent = sel.has(i) ? '✓ ' + (v || '') : v || '';
    el.style.transformOrigin = ''; el.style.zIndex = alta ? 40 : planeable(c) ? 30 : i; el.style.transform = `translateX(${k * paso}px) translateY(${k * k * 2 - (alta ? 30 : sel.has(i) ? 22 : v ? 10 : 0)}px) rotate(${alta ? 0 : k * abre}deg)`; });
  const ia = destacada ?? encima, lu = $('lupa');
  if (ia == null || !cs[ia]) lu.hidden = true;
  else { const c = cs[ia], v = verbo(c, ia), r = caja.children[ia].getBoundingClientRect(), mr = mm.getBoundingClientRect(), lw = Math.max(160, Math.floor(Math.min(innerWidth * .72, 320, (mr.top - 16) / 1.4 + 40) / 40) * 40);
    lu.hidden = false; lu.querySelector('img').src = cartaURL(c); lu.style.width = lw + 'px';
    lu.style.left = Math.max(8, Math.min(innerWidth - lw - 8, r.left + r.width / 2 - lw / 2)) + 'px'; lu.style.bottom = Math.max(8, innerHeight - mr.top + 6) + 'px';
    const t = lu.querySelector('.verbo'); t.hidden = !v && !sel.has(ia); t.textContent = sel.has(ia) ? '✓ ' + (v || '') : v || ''; lu.classList.toggle('juega', !!v); lu.classList.toggle('marcada', sel.has(ia)); }
  const d = destacada != null && cs[destacada];
  if ($('aviso-mano').dataset.fijo) return; $('aviso-mano').hidden = encima != null; $('aviso-mano').textContent = d ? (decide && cur.mano(destacada) !== false || !decide && libre(d) ? 'Otro toque: jugar' : 'No sirve ahora') : !decide || !cs.length ? '' : cs.some((c, i) => verbo(c, i)) ? 'Rojas: jugables' : cs.some((c, i) => cur.mano(i) !== false) ? '' : 'Ninguna sirve';
}
$('mano').addEventListener('pointerover', e => { const b = e.target.closest('[data-c]'); if (b && e.pointerType === 'mouse' && !TACTIL && encima !== +b.dataset.c) { encima = +b.dataset.c; pintaMano(); } });
$('mano').addEventListener('pointerout', e => { const b = e.target.closest('[data-c]'); if (b && e.pointerType === 'mouse' && !b.contains(e.relatedTarget)) { encima = null; pintaMano(); } });
$('mano').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; e.stopPropagation(); const i = +b.dataset.c;
  if (tactil() && destacada !== i) { destacada = i; pintaMano(); return; }
  destacada = null; if (cur?.toca && cur.mano?.(i) !== false) { cur.toca(i); if (cur) { botones(); pinta(); } else pintaMano(); } else if (libre(yo.mano[i])) { hazLibre(yo.mano[i]); pintaMano(); } else pintaMano(); });
$('lupa').addEventListener('click', e => { e.stopPropagation(); if (destacada != null) $('mano').children[destacada]?.click(); });
$('mesa-mano').addEventListener('click', () => { if (destacada != null) { destacada = null; pintaMano(); } });
/* alto libre de verdad: la ventana menos las barras del sistema (arriba la de estado y la cámara,
   abajo los botones o la barra de gestos). Según lo que quede, la mesa se aprieta un poco o mucho */
function medir() {
  let m = $('medida'); if (!m) { m = document.createElement('div'); m.id = 'medida'; m.setAttribute('aria-hidden', 'true');
    m.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;width:calc(var(--sal) + var(--sar));height:calc(var(--sat) + var(--sab));padding:0;'; document.body.append(m); }
  const barras = m.getBoundingClientRect().height, libre = innerHeight - barras, raiz = document.documentElement.classList;
  raiz.toggle('compacto', libre < 720); raiz.toggle('mini', libre < 600);
  const p = $('medidas'); if (p) p.textContent = `Pantalla ${innerWidth}×${innerHeight} · barras del sistema ${Math.round(barras)} px (arriba y abajo) · libre ${Math.round(libre)} px${raiz.contains('mini') ? ' · modo apretado' : raiz.contains('compacto') ? ' · modo compacto' : ''}${window.Mapa?.listo ? ` · mapa ${Math.round(Mapa.ms)} ms por fotograma` : ''}`;
}
medir(); setTimeout(medir, 400); setTimeout(medir, 1500);
/* en el modo apretado, si lo que hay que hacer no cabe en el panel (la votación con muchos jugadores),
   la mano y el mapa ceden sitio mientras dure */
function cabePanel() {
  const raiz = document.documentElement.classList, p = $('panel'); if (!p) return;
  /* al planear la huida el panel crece lo que necesite (hay un botón por defensor) y el mapa cede el sitio */
  const planea = !!p.querySelector('.huye,.planeada'); if (planea || raiz.contains('planeando')) requestAnimationFrame(() => { if (G) encuadra(); }); raiz.toggle('planeando', planea);
  if (!raiz.contains('mini')) { raiz.remove('lleno', 'votando'); return; }
  raiz.toggle('votando', !!G && faseDe(G.fase) === 'voto');   // al votar no se juegan cartas: en el apretado, la mano se esconde y el mapa (donde se vota) recupera sitio
  const antes = raiz.contains('lleno'); raiz.remove('lleno');
  const sobra = p.scrollHeight > p.clientHeight + 2;
  raiz.toggle('lleno', sobra); if (sobra !== antes && G) requestAnimationFrame(() => { pintaMano(); encuadra(); });
}
let cabeT = 0; new MutationObserver(() => { cancelAnimationFrame(cabeT); cabeT = requestAnimationFrame(cabePanel); }).observe($('panel'), { childList: true, subtree: true, characterData: true });
new MutationObserver(medir).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });   // Android pasa las barras como estilo de la raíz
addEventListener('resize', () => { medir(); cabePanel(); if (G) { pintaMano(); encuadra(); } });
/* El plano llena su recuadro (lo que sobra se recorta), centrado en la zona de los lugares.
   Las etiquetas de los lugares que caen fuera se quedan pegadas al borde, para que siempre se puedan tocar. */
function encuadra() {
  const m = $('map'), c = m.querySelector('.capa'), bw = m.clientWidth, bh = m.clientHeight; if (!bw || !bh) return;
  const k = Math.max(bw / 888, bh / 497), cw = 888 * k, ch = 497 * k;
  const xs = R.PLACES.map(p => p[1]).concat(R.BASE[0]), ys = R.PLACES.map(p => p[2]).concat(R.BASE[1]);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 200, my = (Math.min(...ys) + Math.max(...ys)) / 200;
  const ox = Math.min(0, Math.max(bw - cw, bw / 2 - mx * cw)), oy = Math.min(0, Math.max(bh - ch, bh / 2 - my * ch));
  Object.assign(c.style, { width: cw + 'px', height: ch + 'px', left: ox + 'px', top: oy + 'px' });
  const puestos = [];
  [...m.querySelectorAll('.place')].map(el => {
    const p = R.PLACES[+el.dataset.l], w = el.offsetWidth / 2 + 3, h = el.offsetHeight / 2 + 2;
    return { el, w, h, x: Math.min(Math.max(p[1] / 100 * cw + ox, w), bw - w), y: Math.min(Math.max(p[2] / 100 * ch + oy, h), bh - h) };
  }).sort((a, b) => a.y - b.y).forEach(e => {
    /* si se pisa con una etiqueta ya puesta, baja (o sube, si no cabe) lo justo */
    for (const o of puestos) if (Math.abs(e.x - o.x) < e.w + o.w && Math.abs(e.y - o.y) < e.h + o.h) e.y = o.y + o.h + e.h > bh - e.h ? o.y - o.h - e.h : o.y + o.h + e.h;
    e.y = Math.min(Math.max(e.y, e.h), bh - e.h); puestos.push(e);
    e.el.style.left = (e.x - ox) + 'px'; e.el.style.top = (e.y - oy) + 'px';
  });
}
function di(t, { p = null, foto = null, n = false } = {}) {
  habla = p?.i ?? null;
  /* con una pregunta tuya abierta (fases a la vez), lo de los demás sale como aviso corto encima de la mesa */
  if (cur && !repasoPropio) { eco(t); const l = document.createElement('p'); l.textContent = t.replace('\n', ' '); $('diario').append(l); $('diario').scrollTop = 1e6; pinta(); return; }
  $('voz').innerHTML = (foto ? `<img class="d" src="${foto}" alt="">` : p ? img(cara(p.of)) : '') + `<div>${t.split('\n').map(x => `<p>${x}</p>`).join('')}</div>`;
  const l = document.createElement('p'); l.textContent = t.replace('\n', ' ').replace(/<[^>]+>/g, ''); if (n) l.className = 'n';
  $('diario').append(l); $('diario').scrollTop = 1e6;
  if (!cur) $('ops').innerHTML = '<p class="espera">Juegan los demás…</p>';
  pinta();
}
const pausa = ms => new Promise(r => setTimeout(r, repaso ? 0 : rapido ? 25 : cur ? Math.min(ms, 700) / op.vel : ms / op.vel));
let repasoPropio = false, ecoT;
function eco(t) { let e = $('eco'); if (!e) { e = document.createElement('div'); e.id = 'eco'; e.setAttribute('role', 'status'); $('map').append(e); }
  e.textContent = t.split('\n')[0]; e.hidden = false; clearTimeout(ecoT); ecoT = setTimeout(() => { e.hidden = true; }, 2600); }

/* La tirada: el dado sale desde abajo girando, cae en el centro del mapa, se aplasta y destella, y debajo queda el cartel con la cuenta.
   En pareja cada móvil anima la misma tirada, que le llega del anfitrión. */
const quitaDado = () => $('dado')?.remove();
/* sonido: nada al repasar la partida ni en las pruebas rápidas */
const so = k => { if (!repaso && !rapido) window.SONIDO?.suena(k); };
async function tirada(color, n, { t, v, ok, si, no, cuenta = null }) {
  quitaDado(); if (repaso || rapido) return;
  const m = $('map').getBoundingClientRect(), caja = document.createElement('div'); caja.id = 'dado';
  caja.innerHTML = `<i class="velo"></i><i class="som"></i><img alt="Dado: ${n}"><div class="cartel">${t}<small>${v}</small><b class="${ok ? 'si' : 'no'}">${ok ? si : no}</b></div>`;
  /* las fichas necesitan un alto mínimo: si el mapa es más bajo, tapan un poco lo de debajo */
  const alto = cuenta ? Math.max(m.height, 206) : m.height;
  caja.style.cssText = `left:${m.left}px;top:${m.top}px;width:${m.width}px;height:${alto}px`;
  caja.onclick = quitaDado; document.body.append(caja);
  const im = caja.querySelector('img'), som = caja.querySelector('.som'), cx = m.width / 2 - 48, cy = Math.max(2, Math.min(m.height / 2 - 70, m.height - caja.querySelector('.cartel').offsetHeight - 110)), y0 = innerHeight - m.top;
  const cara = k => E.DADOS[color][k - 1], pon = (x, y, e = '') => { const tr = `translate(${x | 0}px,${y | 0}px)`; im.style.setProperty('--p', tr); im.style.transform = tr + ' ' + e; };
  som.style.left = (cx + 16) + 'px'; som.style.top = (cy + 92) + 'px';
  const ri = op.vel > 3 ? op.vel : Math.min(op.vel, 1.6), pasos = 18, ms = 42 / ri; // ritmos del menú hasta 1.6x; las pruebas van muy rápido
  for (let k = 0; k <= pasos; k++) {
    if (!caja.isConnected) return;
    const q = k / pasos, y = y0 - (y0 - cy) * q - Math.sin(q * Math.PI) * 120, x = cx + Math.sin(q * Math.PI * 2) * 30 * (1 - q);
    im.src = k % 2 ? E.DADOS.rueda[color] : cara(1 + Math.floor(Math.random() * 6)); pon(x, y, `rotate(${k * 60}deg) scale(${1.5 - .5 * q})`); som.style.opacity = q * .8;
    await new Promise(r => setTimeout(r, ms));
  }
  im.src = cara(n); pon(cx, cy); void im.offsetWidth; im.classList.add('cae'); so('dado');
  await new Promise(r => setTimeout(r, 280 / ri));
  if (!cuenta) { caja.querySelector('.cartel').classList.add('ve'); return; }
  await new Promise(r => setTimeout(r, 450 / ri)); await fichas(caja, cuenta, { ok, si, no }, ri, cara(n));
}
/* Las fichas que suman: tras el dado, cada cosa cae con su dibujo y el número grande va cambiando.
   cuenta: [{ n: de quién, l: [[nombre, valor]], total }], primero los zombis; un valor null es una carta que no se puede ver */
const ICONO = { Noche: () => E.FASES.noche, 'Calles infestadas': () => E.FASES.noche, Ruido: () => R.spr('zombie'), Focos: () => obj('bateria'), 'Barrera de fuego': () => obj('combustible'), Barricada: () => obj('tablones'), Gente: () => cara(A.vivos(G).find(p => !G.fuera.includes(p.i))?.of ?? 0), 'Mecánica': () => cara(4), 'Policía': () => cara(0) };
const icono = n => { const c = Object.keys(CARTAS).find(k => CARTAS[k].n === n); return c ? obj(c) : ICONO[n] ? ICONO[n]() : LUGARES.some(l => l.n === n) ? mini('peligro') : E.FASES.amanecer; };
async function fichas(caja, cuenta, { ok, si, no }, ri, dado) {
  if (!caja.isConnected) return;
  caja.querySelectorAll('img,.som,.cartel').forEach(x => x.remove());
  const c = document.createElement('div'); c.className = 'cuenta';
  c.innerHTML = cuenta.map((q, i) => `<div class="fila"><div class="quien">${q.n}</div><div class="chips"></div><div class="tot">0</div></div>`).join('') + '<b class="fin"></b>'; caja.append(c);
  const salta = e => { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }, filas = [...c.querySelectorAll('.fila')];
  for (const [i, q] of cuenta.entries()) {
    let s = 0; const tot = filas[i].querySelector('.tot');
    for (const [n, v] of q.l) {
      if (!caja.isConnected) return;
      const primero = !s, f = document.createElement('div'); f.className = `chip pop ${v != null && (v < 0) === !i ? 'bueno' : i ? '' : 'malo'}`;
      f.innerHTML = `<img src="${n === 'Dado' ? dado : v == null ? mini('carta') : icono(n)}" alt=""><b>${v == null ? '?' : primero ? v : (v < 0 ? '−' : '+') + Math.abs(v)}</b><span>${n}</span>`;
      filas[i].querySelector('.chips').append(f); s = v == null ? q.total : s + v; tot.textContent = s; salta(tot);
      await new Promise(r => setTimeout(r, 380 / ri));
    }
    if (s !== q.total) { tot.textContent = q.total; salta(tot); }
  }
  if (!caja.isConnected) return;
  filas[ok ? 1 : 0].classList.add('gana'); filas[ok ? 0 : 1].classList.add('tiembla');
  const f = c.querySelector('.fin'); f.className = `fin pop ${ok ? 'si' : 'no'}`; f.textContent = ok ? si : no;
}

/* recuento y listos en directo (llegan sin esperar a nadie) */
function enVivo(t, d) {
  if (t === 'recuento') { recuento = d; listos = null; } else if (t === 'listos') listos = d;
  if (!G) return; if (cur?.fase === 'voto') botones(); pinta();
}
/* Pregunta con botones. mapa(i) y mano(i) permiten responder tocando el plano o una carta. */
function elige(t, ops, { p = null, mapa = null, mano = null, foto = null, fase = null } = {}) {
  if (corte) return Promise.resolve(null);
  if (repaso) return Promise.resolve((typeof ops === 'function' ? ops() : ops)[0]?.v);
  return new Promise(res => {
    cur = { mapa, mano, fase, fin(v) { cur = null; $('ops').innerHTML = ''; destacada = null; res(v); } };
    if (t != null) { habla = p?.i ?? null; $('voz').innerHTML = (foto ? `<img class="d" src="${foto}" alt="">` : p ? img(cara(p.of)) : '') + `<div>${t.split('\n').map((x, i) => i ? `<small>${x}</small>` : `<p>${x}</p>`).join('')}</div>`; }
    cur.ops = ops; botones(); pinta();
  });
}
function botones() {
  const ops = typeof cur.ops === 'function' ? cur.ops() : cur.ops;
  $('ops').innerHTML = ops.map((o, i) => o.j != null ? `<button class="cara" data-o="${i}" ${o.s != null ? `aria-pressed="${o.s}"` : ''}>${img(cara(G.jug[o.j].of))}${o.t || of(G.jug[o.j])}</button>` : `<button class="ticket ${o.sig ? 'seguir' : o.k || ''}" data-o="${i}" ${o.no ? 'disabled' : ''}>${o.t}</button>`).join('');
  cur.vis = ops;
}
$('ops').onclick = e => { const b = e.target.closest('[data-o]'); if (!b || !cur) return; const o = cur.vis[b.dataset.o]; if (o.f) { o.f(); botones(); pinta(); } else cur.fin(o.v); };
addEventListener('keydown', e => { if (e.key === 'Enter' && cur && !e.target.closest('button,input,select')) { const b = $('ops').querySelector('.seguir:not(:disabled)'); if (b) { e.preventDefault(); b.click(); } } });
$('pins').onclick = e => { const b = e.target.closest('[data-l]'); if (b && cur?.mapa) { cur.mapa(+b.dataset.l); if (cur) { botones(); pinta(); } } };
const sigue = (t, o) => rapido || repaso || cur ? pausa(cur ? 900 : 1) : mirando() ? pausa(1800) : elige(t, [{ t: 'Seguir', v: 1, sig: 1 }], o);
/* muerto: mira la partida sin botones (en red no se le espera; jugando solo, si eligió verla) */
const mirando = () => !!(yo && !yo.vivo && G && !G.fin);
const otros = (f = () => true) => A.vivos(G).filter(p => p.i !== YO && f(p));
const quien = (t, ps, volver = 'Volver') => elige(t, [...ps.map(p => ({ j: p.i, v: p.i })), ...(volver ? [{ t: volver, k: 'p', v: null }] : [])]);
/* elegir varias cartas de la mano */
function marca(t, vale, ops, fase, extra = null) { sel = new Set(); const pr = elige(t, ops, { mano: i => vale(yo.mano[i]) || !!extra?.vale(yo.mano[i]), fase }); if (cur) cur.toca = i => { if (extra?.vale(yo.mano[i])) extra.toca(); else if (vale(yo.mano[i])) sel.has(i) ? sel.delete(i) : sel.add(i); }; return pr.then(v => { const r = v === 'no' ? [] : [...sel].map(i => yo.mano[i]); sel = new Set(); return r; }); }

/* ---------- decisiones del humano ---------- */
const PIDE = {
  async dia() {
    for (;;) {
      const f = A.faltan(G), ops = [];
      if (yo.mano.includes('correa') && f.length === 1 && !yo.pidioHoy) ops.push({ t: 'Exigir plaza a cambio de la correa', k: 'r', v: 'trato' });
      if (yo.inf && !yo.pidioMed && !yo.mano.includes('medicinas')) ops.push({ t: 'Pedir medicinas', k: 'p', v: 'pedir' });
      if (!yo.acusoHoy && otros().length) ops.push({ t: 'Acusar a alguien', k: 'p', v: 'acusar' });
      ops.push({ t: 'Listo', v: 'fin', sig: 1 });
      const pr = elige(`Preparación: todos a la vez. Cuando acabes, pulsa «Listo».\nToca una carta para jugarla o darla. Dar cartas solo se puede ahora.`, ops, { p: yo, mano: () => true, fase: 'dia' });
      if (cur) cur.toca = i => cur.fin({ c: yo.mano[i] });
      const v = await pr;
      if (v === 'fin' || v == null) return null;
      if (v === 'trato' || v === 'pedir') return { a: v };
      if (v === 'acusar') { const j = await quien('¿De quién quieres que sospechen?\nSi no se fían de ti, te harán menos caso.', otros()); if (j != null) return { a: 'acusar', j }; continue; }
      const c = v.c, t = CARTAS[c].t, o = [];
      if (f.includes(c)) o.push({ t: 'Ponerla en el vehículo', v: 'poner' });
      if (A.sobra(G, c)) o.push({ t: `${A.SOBRAS[c].n}, para todos`, v: 'grupo', no: !!A.SOBRAS[c].base && G.base >= A.AJUSTES.base });
      /* las curas se usan directamente: en ti o en quien lo necesite; no se dan */
      if (t === 'cura') { o.push({ t: c === 'vendas' ? 'Curarte (+1 vida)' : 'Curarte la infección', v: 'usar', no: !necesita(yo, c) }); for (const q of otros(q => necesita(q, c))) o.push({ j: q.i, t: 'Curar ' + a(q), v: 'cura' + q.i }); }
      if (t === 'truco') o.push({ t: 'Usarla', v: 'usar' });
      if (otros().length && t !== 'cura') o.push({ t: 'Dársela a alguien', k: 'p', v: 'dar' });
      o.push({ t: 'Volver', k: 'p', v: 0 });
      const x = await elige(`${nom(c)}. ${texto(c)}.${c === 'correa' && f.includes(c) ? '\nSi la pones ya, pierdes la baza para negociar tu plaza.' : ''}`, o, { foto: obj(c) });
      if (!x) continue;
      if (typeof x === 'string' && x.startsWith('cura')) return { a: 'usar', c, j: +x.slice(4) };
      if (x === 'dar') { const j = await quien(`¿A quién le das: ${min(c)}?`, otros()); if (j == null) continue; return { a: 'dar', c, j }; }
      if (x === 'usar' && c === 'plano') { const l = await elige('¿Qué mazo quieres mirar? Toca un lugar del plano.', [{ t: 'Volver', k: 'p', v: null }], { mapa: i => cur.fin(i) }); if (l == null) continue; return { a: 'usar', c, l }; }
      if (x === 'usar' && t === 'truco') { const j = await quien(c === 'whisky' ? '¿A quién invitas a beber?' : '¿De quién es el diario que lees?', otros()); if (j == null) continue; return { a: 'usar', c, j }; }
      return { a: x, c };
    }
  },
  sonsacar: () => quien('¿A quién le sonsacas una carta?\nVerás una de su mano al azar.', otros(p => p.mano.length), 'A nadie'),
  curar: () => elige('¿A quién intentas curar? Necesitas un 4 o más.', [...A.vivos(G).filter(p => p.inf).map(p => ({ j: p.i, v: p.i })), { t: 'A nadie', k: 'p', v: null }], { p: yo }),
  pedir: (p, q) => elige(`${El(q)} te pide medicinas.\nNadie sabe que las tienes.`, [{ t: 'Curarle', v: true }, { t: 'Callarte', k: 'p', v: false }], { p: q }),
  async voto(p, k) {
    const s = new Set(), vv = A.vivos(G), quedan = G.mazos.some(m => m.length); lugarSel = null;
    /* cada cambio cuenta en el recuento en directo de todos, sin decir de quién es */
    const manda = () => { const b = { l: lugarSel, quien: [...s] }; if (RED) api('provisional', { seq: pideSeq, v: b }); else motorUI?.alVotar?.(YO, b); };
    const r = await elige(`Votación a la vez: vota un lugar y quién sale (${k}).\nLos números del mapa son los votos de todos, en directo. Los demás defienden la base.${k === 1 && A.vivos(G).length > 1 && A.AJUSTES.salen(G.noche, G.n, 99) === 1 ? '\nCon las calles así, solo sale una persona.' : ''}`, () => [
      ...vv.map(q => ({ j: q.i, s: s.has(q.i), t: of(q) + (recuento?.q?.[q.i] ? ` · ${recuento.q[q.i]}` : ''), f() { s.has(q.i) ? s.delete(q.i) : s.size < k && s.add(q.i); manda(); } })),
      { t: lugarSel == null ? 'Elige un lugar' : s.size < k ? `${k - s.size > 1 ? 'Faltan' : 'Falta'} ${k - s.size} por elegir` : 'Listo', no: lugarSel == null || s.size < k, v: 1, sig: 1 }], { mapa: i => { if (G.mazos[i].length || !quedan) lugarSel = i; manda(); }, fase: 'voto' });
    const l = lugarSel; lugarSel = null; return { l, quien: [...s], r };
  },
  async aportar() {
    const sale = G.fuera.includes(YO), def = otros(q => !G.fuera.includes(q.i)), hay = A.presencia(G, A.vivos(G).filter(q => !G.fuera.includes(q.i))), o = A.ola(G);
    const puede = !sale && puedoHuir(), lleva = new Set(), max = G.plazas - 1; let plan = false;
    const cambia = () => { plan = !plan; if (!plan) lleva.clear(); };
    const dados = () => { const n = A.tiradasHuida(def.length - lleva.size, lleva.size); return `${n} ${n > 1 ? 'dados' : 'dado'}, ${Math.round(100 * ((7 - A.AJUSTES.huye) / 6) ** n)} %`; };
    const oleada = `${Math.max(0, o + 1)} a ${Math.max(0, o + 6)}`, suman = `los que se quedan suman ${hay}${A.muro(G) ? ` y la barricada ${A.muro(G)}` : ''}`;
    const cs = await marca(puede ? `¡Puedes planear la huida!\nEn secreto, si el refugio aguanta la noche. Más de 3 en cada dado o mueres.\nOleada de ${oleada}; ${suman}.`
      : `Defensa para la base, boca abajo.\nOleada de ${oleada}${A.ruido(G) ? ` (con +${A.ruido(G)} por el ruido)` : ''}; ${suman}. Lo que pongas se queda en la barricada hasta romperse. ${sale ? 'Tú sales: guárdate un arma.' : 'Tú te quedas.'}`, c => A.def(c) > 0,
      () => { const t = [...sel].reduce((x, i) => x + A.def(yo.mano[i]), 0); return [
        ...(puede ? [{ t: plan ? `Huida planeada: ${dados()}` : 'Planear huida', k: plan ? 'planeada' : 'r huye', f: cambia }] : []),
        ...(plan ? def.map(q => ({ j: q.i, s: lleva.has(q.i), t: of(q) + (lleva.has(q.i) ? ' · viene' : ''), f: () => { if (lleva.has(q.i)) lleva.delete(q.i); else if (lleva.size < max) lleva.add(q.i); } })) : []),
        { t: sel.size ? `Dar ${t} de defensa` : 'No dar nada', v: 1, sig: 1 }]; }, 'aportar', puede ? { vale: planeable, toca: cambia } : null);
    return plan ? { cs, huida: [...lleva] } : cs;
  },
  pelea() {
    const l = LUGARES[G.lugar], mods = A.cuentaCalle(G, yo), x = A.total(mods);
    const riesgo = at => { const d = at ? at - x + 1 : 1; return d > 6 ? 'no pueden morderte' : d <= 1 ? 'te muerden seguro' : `te muerden con ${d === 6 ? 'un 6' : d + '+'}`; };
    return marca(`Entras: ${l.n}.\nZombis: dado${mods.map(m => ' ' + signo(m)).join('')}\nTú: ${suma(A.cuentaAtaque(yo)) || 'sin armas, 0'}. Solo cuenta tu mejor arma. Si empatas, te salvas.`, c => CARTAS[c].t === 'gasto',
      () => { const at = A.ataque(yo, [...sel].map(i => yo.mano[i])); return [{ t: `Entrar con ${at}: ${riesgo(at)}`, v: 1, sig: 1 }]; }, 'pelea');
  },
  elegir: (p, cs) => elige(`Miras ${cs.length} cartas. ¿Cuál te llevas?`, cs.map((c, i) => ({ t: nom(c), k: 'p', v: i })), { p: yo }),
  declarar: (p, cs) => elige(`Te llevas: ${lista(cs.map(min))}.\n${cs.includes('correa') ? '¡Es la única correa! ' : ''}Los demás solo han visto que cargas ${cs.length} ${cs.length > 1 ? 'cartas' : 'carta'}. ¿Qué les dices?`, [{ t: 'La verdad', v: 'verdad' }, { t: '«Nada útil»', k: 'p', v: 'nada' }, { t: '«Traigo armas»', k: 'p', v: 'armas' }], { foto: obj(cs.includes('correa') ? 'correa' : cs[0]) }),
  trato: (p, q) => elige(`${El(q)} tiene la correa. La pone si le garantizáis una plaza.\nSi aceptáis, nadie podrá votar contra ${q.of === 2 || q.of > 3 ? 'ella' : 'él'}.`, [{ t: 'Aceptar', v: true }, { t: 'Negarse', k: 'r', v: false }], { p: q }),
  expulsar: (p, cand) => elige(`Hay ${cand ? cand.length : A.vivos(G).length} personas y ${G.plazas} plazas. ¿Quién se queda?\nTu voto vale ${1 + yo.puestas}: uno, y uno más por cada pieza que pusiste.`, otros(q => q.i !== G.garantia && (!cand || cand.includes(q.i))).map(p => ({ j: p.i, v: p.i }))),
};

/* ---------- avisos del motor ---------- */
const mio = p => p.i === YO;
/* «Dado 4 + Comisaría 2 − Linterna 1»: de dónde sale cada número */
const signo = ([n, v]) => `${v < 0 ? '−' : '+'} ${n} ${Math.abs(v)}`, suma = l => l.map((x, i) => i ? signo(x) : `${x[0]} ${x[1]}`).join(' ');
const EV = {
  async inicio() { const m = METAS[yo.meta]; di(`Eres ${el(yo)}. ${OFICIOS[yo.of].x}\nTu objetivo secreto: ${m.n.toLowerCase()}. ${yo.amor != null ? `Ganas si escapáis tú y ${el(G.jug[yo.amor])}.` : m.x}`, { p: yo }); await sigue(null, { p: yo }); },
  async dia() { sitio = 'base'; $('map').classList.remove('noche'); for (const q of G.jug) if (q.i !== YO && notas[q.i]?.startsWith('Le viste')) delete notas[q.i]; di(`Noche ${G.noche}`, { n: true }); di(`Amanece. ${G.suceso.n}.\n${G.suceso.x}`); const v = A.vivos(G).length, hoy = A.AJUSTES.salen(G.noche, G.n, v); if (v > 1 && G.noche > 1 && hoy < A.AJUSTES.salen(G.noche - 1, G.n, v)) di(`Las calles están cada vez más infestadas. Desde hoy solo ${hoy === 1 ? 'puede salir una persona' : 'pueden salir ' + hoy + ' personas'}.`); await sigue(null); },
  async paquete({ p, c }) { if (mio(p)) { di(`En el paquete te toca: ${min(c)}.`, { foto: obj(c) }); await sigue(null); } },
  async rata({ p, c }) { di(mio(p) ? `Las ratas se llevan: ${min(c)}.` : `Las ratas le quitan una carta ${a(p)}.`, { p }); await pausa(1100); },
  async sonsaca({ p, q, c }) { if (mio(p)) { notas[q.i] = `Le viste: ${min(c)}`; di(`${El(q)} tiene: ${min(c)}.`, { foto: obj(c) }); await sigue(null); } else { di(mio(q) ? `${El(p)} te sonsaca. Ha visto: ${min(c)}.` : `${El(p)} le sonsaca una carta ${a(q)}.`, { p }); await pausa(1300); } },
  async medica({ p, q, d, ok }) { await tirada('hueso', d, { t: `${mio(p) ? 'Sacas' : El(p) + ' saca'} un ${d}`, v: 'Necesita 4 o más', ok, si: 'Infección curada', no: 'La infección sigue' }); di(`${mio(p) ? 'Sacas' : El(p) + ' saca'} un ${d}. ${ok ? `Infección curada: ${mio(q) ? 'estás a salvo' : el(q)}.` : 'La infección sigue.'}`, { foto: E.DADOS.hueso[d - 1] }); await pausa(1600); quitaDado(); },
  async poner({ p, c, tarde }) { so('tuercas'); di(mio(p) ? `Pones en el vehículo: ${min(c)}.` : `${El(p)} pone en el vehículo: ${min(c)}. ${una(FR.poner)}${tarde ? '\nY hasta ahora no había dicho que la tenía.' : ''}`, { p }); await pausa(1700); },
  async grupo({ p, c }) { di(`${mio(p) ? 'Usas' : El(p) + ' usa'} para todos: ${min(c)}. ${A.SOBRAS[c].n}.\n${A.SOBRAS[c].x}.`, { p }); await pausa(1800); },
  async hallada({ p, c }) { di(`Al registrar el cuerpo ${de(p)} aparece: ${min(c)}. Va directa al vehículo.`, { foto: obj(c) }); await sigue(null); },
  async dar({ p, q, c }) { di(mio(p) ? `Le das ${a(q)}: ${min(c)}.` : mio(q) ? `${El(p)} te da: ${min(c)}.` : `${El(p)} le da una carta ${a(q)}.`, { p }); await pausa(1400); },
  async cura({ p, q = p }) { di(q.i === p.i ? (mio(p) ? 'Te has curado la infección.' : `${El(p)} usa medicinas y se cura.`) : mio(p) ? `Curas la infección ${a(q)}.` : mio(q) ? `${El(p)} te cura la infección.` : `${El(p)} cura la infección ${a(q)}.`, { p }); await pausa(1200); },
  async venda({ p, q = p }) { di(q.i === p.i ? (mio(p) ? 'Te vendas: recuperas una vida.' : `${El(p)} se venda y recupera una vida.`) : mio(p) ? `Vendas ${a(q)}: recupera una vida.` : mio(q) ? `${El(p)} te venda: recuperas una vida.` : `${El(p)} venda ${a(q)}: recupera una vida.`, { p }); await pausa(1200); },
  async plano({ p, l, cs }) { if (mio(p)) { di(`En el mazo de ${LUGARES[l].n} hay: ${lista(cs.map(min)) || 'nada'}.`, { foto: obj('plano') }); await sigue(null); } else { di(`${El(p)} estudia un plano: ${LUGARES[l].n}.`, { p }); await pausa(1300); } },
  async whisky({ p, q, cs }) { if (mio(p)) { notas[q.i] = 'Le viste: ' + (lista(cs.map(min)) || 'nada'); di(`Con dos copas, ${el(q)} te enseña todo: ${lista(cs.map(min)) || 'nada'}.`, { p: q }); await sigue(null); } else { di(mio(q) ? `${El(p)} te invita a whisky. Te ha visto toda la mano.` : `${El(p)} emborracha ${a(q)} y le mira la mano.`, { p }); await pausa(1600); } },
  async diario({ p, q }) { if (mio(p)) { notas[q.i] = METAS[q.meta].n; di(`Lees el diario ${de(q)}. Es ${METAS[q.meta].n.toLowerCase()}.${q.amor != null ? ` Su amor: ${mio(G.jug[q.amor]) ? 'tú' : el(G.jug[q.amor])}.` : ''}`, { p: q }); await sigue(null); } else { di(mio(q) ? `${El(p)} ha leído tu diario. Conoce tu objetivo.` : `${El(p)} lee el diario ${de(q)}.`, { p }); await pausa(1600); } },
  async acusar({ p, q }) { di(mio(p) ? `Acusas ${a(q)} delante de todos.` : `${El(p)} ${mio(q) ? 'te acusa' : 'acusa ' + a(q)}. ${una(FR.acusar)}`, { p }); await pausa(1800); },
  async pedir({ p }) { di(mio(p) ? 'Pides medicinas al grupo.' : `${El(p)} pide medicinas.`, { p }); await pausa(1000); },
  async nadie({ p }) { di(mio(p) ? `Nadie te da medicinas. ${una(FR.no)}` : 'Nadie responde.', { p }); await sigue(null); },
  async trato({ p }) { di(mio(p) ? 'Enseñas la correa y exiges una plaza.' : `${El(p)} enseña la correa. «La pongo si me garantizáis una plaza.»`, { p }); await pausa(1900); },
  async tratoFin({ p, ok, si, no }) { di(`${si} votos a favor y ${no} en contra. ${ok ? `Plaza garantizada: ${mio(p) ? 'la tuya' : el(p)}.` : 'No hay trato, y ahora todos saben quién tiene la correa.'}`, { p }); if (!ok) notas[p.i] = 'Tiene la correa'; else delete notas[p.i]; await sigue(null); },
  async votado({ papeletas }) {
    recuento = null; listos = null;
    sitio = 'calle'; const n = papeletas.filter(b => b.l === G.lugar).length;
    di(`Gana: ${LUGARES[G.lugar].n}, con ${n} de ${papeletas.length} votos. ${G.fuera.length > 1 ? 'Salen' : 'Sale'}: ${lista(G.fuera.map(i => i === YO ? 'tú' : el(G.jug[i])))}.`); await sigue(null); sitio = 'base'; },
  async saco({ saco, suma, hay, corto }) { if (saco.length) so('barricada'); nuevasN = saco.length; rotasAnoche = []; di(`${saco.length ? `A la barricada van: ${lista(saco.map(min))}.` : 'Nadie pone nada en la barricada.'} La barricada suma ${suma}, y con los que se quedan, ${hay}.${corto > 0 ? '\nEs poco. Alguien se está guardando algo.' : ''}`); sitio = 'calle'; await sigue(null); },
  async robo({ p, conmigo, tiradas, ok, mata }) {
    const N = A.AJUSTES.huye - 1, yo_ = mio(p), con = conmigo.length ? ` con ${lista(conmigo.map(q => mio(q) ? 'contigo' : el(q)))}`.replace('con contigo', 'contigo') : '';
    sitio = 'base'; di(`¡¡${yo_ ? 'Intentas' : El(p) + ' intenta'} escapar${con}!!`, { p }); await pausa(1900);
    for (const x of tiradas) {
      await tirada('hueso', x.d, { t: x.q ? `${yo_ ? 'Tú' : El(p)} contra ${mio(x.q) ? 'ti' : el(x.q)}` : 'Arrancar la furgoneta', v: `Necesita más de ${N}`, ok: x.ok, si: x.q ? 'Se zafa' : 'El motor arranca', no: x.q ? 'Le mata' : 'No arranca' }); await pausa(1300);
    }
    sentados = ok ? [p.i, ...conmigo.map(q => q.i)] : [];
    di(ok ? `${yo_ ? 'Escapas' : El(p) + ' escapa'}${con}. El motor arranca y no mira atrás.` : mata ? `${mio(mata) ? 'Paras' : El(mata) + ' para'} la huida ${de(p)} a la fuerza.` : `La furgoneta no arranca. No hay escapatoria.`, { p });
    await sigue(null); quitaDado();
  },
  async recoge({ q, cs, mata }) { const c = lista(cs.map(min)); di(mio(q) ? `Te quedas con: ${c}.${mata ? '' : ' Nadie más lo sabe.'}` : mata ? `${El(q)} se queda con: ${c}.` : `Uno de los supervivientes recoge en secreto: ${c}.`, { foto: obj(cs[0]) }); if (mata && !mio(q) && cs.includes('correa')) notas[q.i] = 'Tiene la correa'; await sigue(null); },
  async pelea({ p, d, z, at, zs, ats }) {
    const m = mio(p), muerde = z > at, lz = `Zombis ${z}: ${suma(zs)}${A.total(zs) < z ? ' (mínimo 1)' : ''}`, lt = m ? `Tú ${at}: ${suma(ats) || 'sin armas'}` : `Ataque ${de(p)}: ${at}`;
    so('golpe'); await tirada('rojo', d, { t: `Zombis ${z} contra ${m ? 'ti' : el(p)} ${at}`, v: `${suma(zs)}${m && ats.length ? `<br>Tú: ${suma(ats)}` : ''}`, ok: !muerde, si: z === at ? 'Empate: a salvo' : m ? 'Los repeles' : 'Los repele', no: m ? 'Te muerden' : 'Le muerden', cuenta: [{ n: 'Zombis', l: zs, total: z }, { n: m ? 'Tú' : OFICIOS[p.of].n, l: m ? ats : at ? [['Su ataque', null]] : [], total: at }] });
    di(`${lz}.\n${lt}.\n${muerde ? `${z} supera a ${at}: ${m ? 'te' : 'le'} muerden.` : z === at ? `Empate a ${z}: ${m ? 'te salvas' : 'se salva'}.` : `${z} no supera a ${at}: ${m ? 'sales' : 'sale'} sin un rasguño.`}`, { foto: E.DADOS.rojo[d - 1] }); m ? await sigue(null) : await pausa(1700); quitaDado();
  },
  async chaleco({ p }) { di(mio(p) ? 'El chaleco te salva y se rompe.' : `El chaleco salva ${a(p)} y se rompe.`, { p }); await pausa(1300); },
  async herida({ p, causa, nueva, traje }) { so(nueva ? 'mordisco' : 'herida'); di(`${mio(p) ? 'Pierdes' : El(p) + ' pierde'} una vida${causa === 'base' ? ' defendiendo la base' : ''}${nueva ? ' y coge la infección'.replace('coge', mio(p) ? 'coges' : 'coge') : ''}${traje ? ', pero el traje evita la infección (solo la primera vez)' : ''}.`, { p }); mio(p) ? await sigue(null) : await pausa(1500); },
  async botin({ p, cs }) { if (!cs.length) { di(mio(p) ? 'Aquí ya no queda nada.' : `${El(p)} vuelve con las manos vacías.`, { p }); await pausa(1200); } },
  async declara({ p, piezas, tipos, num }) { const t = [...(piezas.length ? [`«He encontrado: ${lista(piezas.map(min))}.»`] : []), ...tipos.map(x => una(FR[x]))].join(' ') || una(FR.nada); di(mio(p) ? `Dices al grupo: ${t}` : `${El(p)} vuelve con ${num} ${num > 1 ? 'cartas' : 'carta'}. ${t}`, { p }); await pausa(1700 + 900 * Math.max(0, tipos.length + (piezas.length ? 1 : 0) - 1)); },
  async noche({ dz, fuerza, total, dif, zs, ds, rotas, barricada }) { rotasAnoche = rotas || []; nuevasN = 0; sitio = 'base'; $('map').classList.add('noche'); so('horda'); await tirada('rojo', dz, { t: `Horda ${fuerza} contra defensa ${total}`, v: `${suma(zs)}<br>Defensa: ${suma(ds) || 'nadie'}`, ok: dif <= 0, si: 'La base aguanta', no: `Entran: la base pierde ${dif}`, cuenta: [{ n: 'Horda', l: zs, total: fuerza }, { n: 'Defensa', l: ds, total }] }); di(`Horda ${fuerza} contra defensa ${total}.\n${dif > 0 ? `Entran: ${fuerza} − ${total} = la base pierde ${dif}, y muerden a un defensor al azar.` : 'La base resiste.'}${rotas?.length ? `\n${rotas.length > 1 ? 'Se rompen' : 'Se rompe'}: ${lista(rotas.map(min))}.` : ''}`, { foto: E.DADOS.rojo[dz - 1] }); await sigue(null); quitaDado(); },
  async infeccion({ p }) { di(`La infección avanza: ${mio(p) ? 'pierdes' : el(p) + ' pierde'} una vida.`, { p }); mio(p) ? await sigue(null) : await pausa(1400); },
  async muerte({ p, causa }) {
    so('muerte');
    di(mio(p) ? 'Has muerto. Alguien tenía que hacerlo.' : `${El(p)} ha muerto${causa === 'infeccion' ? ' por la infección' : causa === 'huida' ? ' en la huida' : causa === 'calle' ? ' en la calle. Lo que llevaba se queda allí' : ''}.`, { p });
    if (mio(p)) { const v = await elige(null, [{ t: 'Ver cómo acaba', v: 0 }, { t: 'Ir directo al final', k: 'p', v: 1 }]); rapido = !!v; } else await sigue(null);
  },
  async cae() { di('La base ha caído. No queda nadie para contarlo.'); await sigue(null); },
  async listo() { $('map').classList.remove('noche'); di(`El vehículo está listo. ${A.vivos(G).length <= G.plazas ? 'Cabéis todos los que seguís con vida.' : 'Y sobra alguien.'}`); await sigue(null); },
  async expulsion({ det, votos, j, empate }) { sentados = A.vivos(G).filter(p => p.i !== j).map(p => p.i); di(`${det.map(x => `${of(G.jug[x.p])} ${x.p === YO ? 'votas' : 'vota'} contra ${x.j === YO ? 'ti' : el(G.jug[x.j])}${x.peso > 1 ? ` (vale ${x.peso})` : ''}`).join('. ')}.\n${j === YO ? 'Te quedas fuera.' : `Se queda fuera: ${el(G.jug[j])}.`} ${empate ? `Empate a ${votos[j]}: lo ha decidido la suerte` : `Con ${votos[j]} en contra`}.`); await sigue(null); },
  async fin(f) {
    rapido = false; pinta(); clearTimeout(nocheT); musicaQuiere = null; window.SONIDO?.musica(null);
    if (!repaso) { const r = yo.gana ? 'ganar' : 'perder'; if (f.tipo === 'huida' || f.tipo === 'robo') { so('motor'); setTimeout(() => so(r), 1800); } else so(r); }
    const c = G.furgo.includes('correa') ? 'La correa acabó en el vehículo.' : (() => { const q = G.jug.find(p => p.mano.includes('correa')), l = G.mazos.findIndex(m => m.includes('correa')); return q ? `La correa la tenía ${mio(q) ? 'tú' : el(q)}.`.replace('la tenía tú', 'la tenías tú') : `La correa seguía en un mazo: ${LUGARES[l].n}.`; })();
    const t = yo.gana ? 'Has ganado' : f.dentro.includes(YO) ? 'Escapas, pero no ganas' : 'Has perdido';
    $('fin').innerHTML = `<div class="sheet"><div class="tit">FIN DE LA PARTIDA</div><div class="cuerpo">${(an => `<div class="final ${an === E.FINALES.huida ? 'h' : 'c'}" role="img" aria-label="${an === E.FINALES.huida ? 'La furgoneta se aleja por el barrio en ruinas' : 'La horda entra por la ventana'}" style="background-image:url(${an.src});--t:${an.n / an.fps}s"></div>`)(['huida', 'robo'].includes(f.tipo) ? E.FINALES.huida : E.FINALES.caida)}<h2>${t}</h2><p>${{ huida: `El vehículo sale la mañana ${G.noche} con ${f.dentro.length} a bordo.`, robo: `Robaron el vehículo en la noche ${G.noche}.`, cae: `La base cayó en la noche ${G.noche}.`, muertos: `No queda nadie con vida tras la noche ${G.noche}.` }[f.tipo]} ${c}</p><div class="res">${G.jug.map(p => `<div class="q ${p.gana ? 'g' : ''} ${f.dentro.includes(p.i) ? '' : 'm'}">${img(cara(p.of))}<div><b>${OFICIOS[p.of].n}${mio(p) ? ' (tú)' : ''}</b>${METAS[p.meta].n}${p.amor != null ? `, de ${mio(G.jug[p.amor]) ? 'ti' : el(G.jug[p.amor])}`.replace('de el ', 'del ') : ''}.<br>${f.dentro.includes(p.i) ? 'Escapó' : p.vivo ? 'Se quedó atrás' : `Murió la noche ${p.murio}`}${p.gana ? ' y gana' : ''}. Dio ${p.dio || 0} de defensa.</div></div>`).join('')}</div><div><button class="ticket r" onclick="location.reload()">Otra partida</button></div></div></div>`;
    { const h = $('fin').querySelector('.final.h'), F = E.FINALES.huida; let vuelta = 0; const k = 4 + (Math.random() < 0.5 ? 1 : 0);
      /* la animación CSS avisa al acabar cada vuelta: ahí se cambia la tira sin salto (normal, atropello una vez, y manchada para siempre) */
      if (h && F.atropello) h.addEventListener('animationiteration', () => { vuelta++; if (vuelta === k) h.style.backgroundImage = `url(${F.atropello})`; else if (vuelta === k + 1) h.style.backgroundImage = `url(${F.manchada})`; }); }
    if (RED) $('fin').querySelector('button').onclick = async () => { await api('otra'); location.reload(); };
    $('fin').hidden = false; if (!repaso) $('fin').querySelector('button').focus();
  },
};

/* ---------- arranque ---------- */
// los barrios reales (mapas.js) y la ciudad inventada; 'barrio' es Las Fuentes
const MAPAS_MENU = [...(window.MAPAS || []).map(m => [m.titulo, m.id]), ['Ciudad inventada', 'inventada']];
// el estilo del mapa (lo elige quien crea la partida) y su vista previa: la imagen de día de ese mapa en ese estilo
const ESTILOS = ['Original', 'Ceniza', 'Óxido', 'Enfermizo'], NOTA_ESTILO = { 'Original': 'Colores de siempre.', 'Ceniza': 'Gris y frío.', 'Óxido': 'Atardecer, sombras largas.', 'Enfermizo': 'Verdoso, con neblina.' };
function pintaEstilos(mapa, estilo, activo = true) {
  const m = (window.MAPAS || []).find(x => x.id === mapa);
  $('estilos').innerHTML = m ? '<h2>Estilo del mapa</h2>' + ESTILOS.map((e, i) => `<button data-v="${i}" style="width:auto;padding:0 14px" aria-pressed="${estilo === e}" ${activo ? '' : 'disabled'}>${e}</button>`).join('')
    + `<span>${NOTA_ESTILO[estilo] || ''}</span><img class="previa" alt="Vista previa: ${m.titulo}, estilo ${estilo}">` : '';
  if (m && window.Mapa) Mapa.previa(m, estilo).then(u => { const i = $('estilos').querySelector('.previa'); if (i && i.alt.endsWith(estilo)) i.src = u; });
}
function portada() {
  $('ofis').innerHTML = `<button class="ofi" data-v="-1" aria-pressed="${op.of == null}"><span class="q">?</span><b>Al azar</b><span>Que decida la suerte.</span></button>` + OFICIOS.map((o, i) => `<button class="ofi" data-v="${i}" aria-pressed="${op.of === i}">${img(cara(i))}<b>${o.n}</b><span>${o.x} Carga ${o.carga}.</span></button>`).join('');
  $('nums').innerHTML = '<h2>Jugadores</h2>' + [3, 4, 5, 6].map(n => `<button data-v="${n}" aria-pressed="${op.n === n}">${n}</button>`).join('') + `<span>Tú y ${op.n - 1} IA, ${op.n - 1} plazas.</span>`;
  $('mapas').innerHTML = '<h2>Mapa</h2>' + MAPAS_MENU.map(([t, v], i) => `<button data-v="${i}" style="width:auto;padding:0 14px" aria-pressed="${op.mapa === v}">${t}</button>`).join('');
  $('vels').innerHTML = '<h2>Velocidad de los avisos</h2>' + RITMOS.map(([t, v]) => `<button data-v="${v}" style="width:auto;padding:0 14px" aria-pressed="${op.vel === v}">${t}</button>`).join('') + `<span>${ritmo()}</span>`;
  pintaEstilos(op.mapa, op.estilo);
}
const pulsa = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { f(+b.dataset.v); portada(); } });
pulsa('ofis', v => op.of = v < 0 ? null : v); pulsa('nums', v => op.n = v); pulsa('vels', v => op.vel = v); pulsa('mapas', v => op.mapa = MAPAS_MENU[v][1]); pulsa('estilos', v => op.estilo = ESTILOS[v]);
$('salir').onclick = () => { if (G?.fin || confirm('¿Dejar esta partida?')) location.reload(); };
function mesa(mapa, estilo = 'Original', fuegos = null) {   // fuegos: semilla visual de los incendios, aparte de la del motor
  $('inicio').hidden = true; $('mesa').hidden = false; scrollTo(0, 0); R.ponMapa(mapa, $('city'), estilo, fuegos); $('cred').hidden = mapa === 'inventada';
  $('map').style.setProperty('--bx', R.BASE[0] + '%'); $('map').style.setProperty('--by', R.BASE[1] + '%'); encuadra();
}
if (!RED) $('jugar').onclick = async () => {
  try { localStorage.adm = JSON.stringify(op); } catch {}
  const semilla = +new URLSearchParams(location.search).get('semilla') || Date.now();
  G = A.nueva({ n: op.n, yo: YO, oficioYo: op.of, semilla }); yo = G.jug[YO];
  G.suceso = A.SUCESOS[9]; window.PARTIDA = G;
  mesa(op.mapa, op.estilo, Math.floor(Math.random() * 2 ** 32)); await EV.inicio();
  motorUI = { ev: (t, d) => EV[t]?.(d), pide: (p, t, ...x) => { corte = false; return PIDE[t](p, ...x); }, vivo: enVivo, corta: () => { corte = true; cur?.fin(null); setTimeout(() => { corte = false; }, 0); } };
  await A.jugar(G, motorUI);
};
$('ayuda').innerHTML = `<div><h2>Cada ronda</h2><ol><li>De día usas cartas, acusas o pones piezas.</li><li>Se vota adónde ir y quién sale. Cada 4 noches las calles se infestan más y pueden salir menos. Siempre se queda alguien en el refugio.</li><li>Todos aportan defensa boca abajo. Se queda en la barricada hasta que los zombis la rompen.</li><li>Los que salen pelean y se llevan cartas. Pueden mentir sobre ellas.</li><li>Por la noche, la oleada es un dado más una fuerza que no para de crecer.</li><li>Si te infectas, pierdes una vida cada dos noches hasta curarte.</li></ol></div>
<div><h2>Objetivos</h2><ul>${Object.values(METAS).map(m => `<li><b>${m.n}:</b> ${m.x}</li>`).join('')}</ul><h2 style="margin-top:16px">Cartas</h2><ul><li>El ataque cuenta al salir; la defensa, al aportar a la base.</li><li>Si el vehículo ya tiene combustible, batería o llave inglesa, las que sobren se usan de día para ayudar a todos.</li></ul><p style="margin-top:8px">Puede faltar cualquiera de ellos, y puede haber varios supervivientes o enamorados.</p></div>
<div><h2>Cómo se pelea</h2><ul><li><b>En la calle, los zombis:</b> un dado, más el peligro del lugar (${LUGARES.filter(l => l.peligro).map(l => `${l.n} +${l.peligro}`).join(', ')}) y +1 cada 4 noches. La niebla suma 1; un día tranquilo resta 1; la linterna en tu mano resta 1; los focos restan 2.</li><li><b>Tú:</b> tu mejor arma (las demás no suman), +1 si eres policía, más el molotov o la adrenalina que gastes.</li><li>Te muerden si te superan: pierdes una vida y te infectas. Si empatáis, te salvas.</li><li><b>De noche, la horda:</b> un dado más la fuerza de esa noche. <b>La defensa:</b> la barricada, +1 por persona dentro y +2 si está la mecánica. La diferencia la pierde el refugio, y muerden a un defensor al azar.</li><li>El chaleco para un mordisco y se rompe. El traje del bombero evita la primera infección.</li></ul></div>
<div><h2>La huida</h2><ul><li>Con las cuatro piezas puestas, el vehículo sale.</li><li>Si sobra alguien, se vota quién se queda. Cada pieza que pusiste suma un voto.</li><li>Con la correa en la mano puedes exigir una plaza.</li><li>Si tienes la última pieza (o todas las que faltan) y te quedas en la base, puedes planear la huida en secreto al poner la defensa, y elegir a quién te llevas. Si el refugio aguanta la noche, tiras un dado contra cada defensor que no va contigo y, si llevas a alguien o estás solo, otro para arrancar. Hace falta más de 3 en todos. Si fallas, mueres con los tuyos; la pieza se la queda quien te mata o, si fue al arrancar, un superviviente al azar. Si estabas solo, queda puesta en el vehículo para el resto.</li></ul></div>`;
/* ---------- en pareja: la partida corre en servidor.js; aquí solo se ve y se responde ---------- */
let api;
async function enRed() {
  const s = window.SALA, clave = 'adm-t' + (new URLSearchParams(location.search).get('p') || '') + (s ? '-' + s : ''); // s: código de la sala, si el servidor lleva varias
  let t = localStorage[clave], sala = null, gid = null;
  api = (r, b = {}) => fetch('/api/' + r, { method: 'POST', body: JSON.stringify({ t, s, ...b }) }).then(x => x.json()).catch(() => ({ error: 'Sin conexión con el anfitrión.' }));
  const aviso = x => { $('sala').innerHTML = x; };
  $('salir').hidden = true; document.querySelector('#inicio .sub').textContent = 'Cada uno con su móvil. Los huecos los ocupan jugadores IA.';
  if (!t || !(await api('hola')).ok) { const r = await api('unirse', { of: op.of, k: s ? localStorage['adm-k-' + s] : undefined }); if (r.error) { $('ofis').innerHTML = ''; $('jugar').hidden = true; return aviso(r.error + ' <a href="">Reintentar</a>'); } t = localStorage[clave] = r.t; }
  const lobby = () => {
    const yo_ = sala.gente[sala.yo], ocup = sala.gente.filter(h => !h.yo).map(h => h.of), host = sala.anfitrion, mia = yo_?.of;
    $('ofis').innerHTML = `<button class="ofi" data-v="-1" aria-pressed="${mia == null}"><span class="q">?</span><b>Al azar</b><span>Que decida la suerte.</span></button>` + OFICIOS.map((o, i) => `<button class="ofi" data-v="${i}" aria-pressed="${mia === i}" ${ocup.includes(i) ? 'disabled' : ''}>${img(cara(i))}<b>${o.n}</b><span>${ocup.includes(i) ? 'Ya lo ha cogido otra persona.' : o.x + ' Carga ' + o.carga + '.'}</span></button>`).join('');
    const p = sala.gente.length;
    $('nums').innerHTML = '<h2>Jugadores</h2>' + [3, 4, 5, 6].map(n => `<button data-v="${n}" aria-pressed="${sala.n === n}" ${!host || n < p ? 'disabled' : ''}>${n}</button>`).join('') + `<span>${p} ${p > 1 ? 'personas' : 'persona'} y ${sala.n - p} IA, ${sala.n - 1} plazas.</span>`;
    $('mapas').innerHTML = '<h2>Mapa</h2>' + MAPAS_MENU.map(([x, v], i) => `<button data-v="${i}" style="width:auto;padding:0 14px" aria-pressed="${sala.mapa === v}" ${host ? '' : 'disabled'}>${x}</button>`).join('');
    pintaEstilos(sala.mapa, sala.estilo || 'Original', host);
    $('vels').innerHTML = '<h2>Velocidad de los avisos</h2>' + RITMOS.map(([x, v]) => `<button data-v="${v}" style="width:auto;padding:0 14px" aria-pressed="${op.vel === v}">${x}</button>`).join('') + `<span>${ritmo()} Cada persona elige la suya.</span>`;
    aviso(`${s ? `Sala <span style="color:#e0ae3c">${s}</span> · <a href="/qr?s=${s}" target="_blank">ver el QR</a><br>` : ''}En la sala: ${sala.gente.map(h => (h.yo ? 'tú' : 'otra persona') + ` (${h.of == null ? 'al azar' : OFICIOS[h.of].n.toLowerCase()})${h.conectado ? '' : ', desconectada'}`).join(', ')}.${host ? (s ? '<br>Mandas tú: elige jugadores, mapa y modo, y empieza cuando estéis.' : '') : sala.dueno ? '<br>La prepara y la empieza quien creó la sala.' : '<br>La prepara y la empieza quien entró primero.'}${sala.gente.some(h => !h.conectado) ? '<br>Quien esté desconectado al empezar se queda fuera.' : ''}`);
    $('jugar').disabled = !host; $('jugar').textContent = host ? 'Empezar la partida' : 'Esperando a que empiece';
  };
  const cambia = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b && !b.disabled && sala?.estado === 'espera') f(+b.dataset.v); }, true);
  for (const id of ['ofis', 'nums', 'mapas', 'estilos', 'vels']) $(id).replaceWith($(id).cloneNode());
  cambia('ofis', v => { op.of = v < 0 ? null : v; guarda(); api('sala', { of: op.of }); });
  cambia('nums', v => api('sala', { n: v })); cambia('mapas', v => api('sala', { mapa: MAPAS_MENU[v][1] })); cambia('estilos', v => api('sala', { estilo: ESTILOS[v] }));
  cambia('vels', v => { op.vel = v; guarda(); lobby(); });
  const guarda = () => { try { localStorage.adm = JSON.stringify(op); } catch {} };
  $('jugar').onclick = () => api('empezar');

  /* cola de mensajes: se atienden de uno en uno, en orden */
  const cola = []; let ocupado = false, quieto;
  const vive = x => Array.isArray(x) ? x.map(vive) : x && typeof x === 'object' ? (x.$j != null ? (Object.keys(x).length > 1 ? Object.assign({}, G.jug[x.$j], x) : G.jug[x.$j]) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, vive(v)]))) : x;
  const esperando = x => { $('ops').innerHTML = `<p class="vt espera">${x}</p>`; };
  async function atiende(m) {
    if (m.k === 'sala') {
      if (gid != null && (m.gid !== gid || m.estado === 'espera')) return location.reload();
      sala = m; if (m.estado === 'espera') lobby(); else if (gid == null) aviso('Hay una partida en marcha. Entrando…');
      return;
    }
    if (gid == null) { gid = m.gid; YO = m.yo; mesa(sala?.mapa || 'barrio', sala?.estilo || 'Original', sala?.fuegos); }
    if (m.gid !== gid) return location.reload();
    G = m.v; yo = G.jug[YO]; window.PARTIDA = G; clearTimeout(quieto);
    if (!$('ops').querySelector('button')) $('ops').innerHTML = '';
    if (m.k === 'espera') { if (!cola.length) { pinta(); esperando('Esperando a los demás…'); } return; }
    let v = null; repaso = !!m.hecho;
    if (m.k === 'ev') await EV[m.t]?.(vive(m.d));
    else if (!m.hecho) { navigator.vibrate?.(60); pideSeq = m.seq; abierta = m; corte = false;
      /* los avisos que ya esperaban en la cola se ven de lado, sin cerrar esta pregunta */
      for (let i = 0; i < cola.length;) if (cola[i].lado) lado(cola.splice(i, 1)[0]); else i++;
      v = await PIDE[m.t](...[yo, ...vive(m.a)]); abierta = null; }
    repaso = false;
    if (!m.hecho && !m.mira) { m.hecho = true; await api('resp', { seq: m.seq, v }); quieto = setTimeout(() => { if (!cola.length && !$('ops').querySelector('button')) esperando('Esperando a los demás…'); }, 500); }
  }
  let abierta = null;
  /* un aviso mientras tienes una pregunta abierta: se ve sin cerrarla */
  async function lado(m) {
    if (m.gid !== gid) return; G = m.v; yo = G.jug[YO]; window.PARTIDA = G;
    try { await EV[m.t]?.(vive(m.d)); } catch (e) { console.error(e); }
    if (cur) botones(); pinta();
  }
  async function bucle() { if (ocupado) return; ocupado = true; try { while (cola.length) await atiende(cola.shift()); } catch (e) { console.error(e); aviso('Algo ha fallado: ' + e.message); } ocupado = false; }
  const es = new EventSource('/api/eventos?t=' + t + (s ? '&s=' + s : ''));
  es.onmessage = e => { const m = JSON.parse(e.data);
    if (m.k === 'vivo') { if (m.gid === gid) enVivo(m.t, m.d); return; }
    if (m.k === 'cierra') { if (abierta?.seq === m.seq) { corte = true; cur?.fin(null); setTimeout(() => { corte = false; }, 0); } return; }
    if (m.lado && abierta) { lado(m); return; }
    cola.push(m); bucle(); };
  es.onerror = () => { if (s && es.readyState === 2) return void setTimeout(() => location.reload(), 1500); /* la sala ya no está: al recargar, el servidor lo cuenta */ if (gid == null && !sala) aviso('Sin conexión con el anfitrión. Reintentando…'); };
}
window.SONIDO?.musica('menu'); // la otra versión de la música de día, hasta que empieza la partida
/* la partida de prueba de la web (tutorial.js): el mismo juego, con un guion y un solo mapa */
const enPrueba = async () => { op.vel = 1; $('inicio').hidden = true; const mapa = await fetch('/mapa/barrio-original.json').then(r => r.json()).catch(() => null); if (mapa) window.MAPAS = [mapa];
  window.TUTORIAL({ EV, PIDE, mesa, pinta, enVivo, mapa: mapa ? mapa.id : 'inventada', pon: g => { G = g; yo = g.jug[YO]; window.PARTIDA = g; corte = false; }, corta: () => { corte = true; cur?.fin(null); setTimeout(() => { corte = false; }, 0); } }); };
if (RED) enRed(); else if (window.TUTORIAL) enPrueba(); else portada();
}
