// Infiltración: reglas de prueba. Módulo puro y con semilla: ni pantalla, ni reloj, ni Math.random.
// La pantalla solo debe pintar lo que devuelve vista(S, k): es lo que sabe el jugador k y nada más.
import { LUGARES, IDS, VECINOS, SALIDAS, EMPIEZAN, lejos } from './lugares.js';
import T from './tabla.js';

export const NOMBRES = ['Chispas', 'Orejas'], HORAS = ['03:00', '04:00', '05:00', '06:00', '07:00'], TURNOS = 4;
export const REGLAS = {
  // de ../sim.js (prueba.mjs comprueba que siguen iguales)
  dificultad: { facil: 6, normal: 8, dificil: 10 }, huella: { radio: 2, dron: 1, baja: 2, max: 10 }, estresMax: 6,
  localizar: H => Math.min(1, (H / 10) ** 1.6), favorable: k => Math.max(.1, Math.min(.9, .45 + k / 25)),
  // propias de este modo
  lambda: 1 / 130, lambdaPatrulla: 1 / 50,      // probabilidad por segundo de que te vean a plena vista: un puesto lejano, o una patrulla que busca
  minimo: { rapido: 4, cubierto: 2 },          // siempre puede haber alguien fumando en un portal
  sabida: .35,                                 // una patrulla que tienes localizada (bulto + rumbo) pesa esto: das el rodeo
  mismoSitio: 7,                               // esperar con una patrulla en tu calle
  herida: { muere: 1, herido: 3, clavado: 5 }, // 1d6 al ser visto: 1 muerto, 2-3 herido, 4-5 clavado, 6 huye
  chuika: { sale: .6, mata: .5 }, alertaMax: 6,
};
export const MISIONES = {
  suministros: { n: 'Destruir suministros', nivel: 'fácil', dif: 'facil', solo: -4, txt: 'Un camión de munición y comida. Chispas lleva la carga y Orejas el detonador: hacéis falta los dos.' },
  operadores: { n: 'Encontrar a los operadores de drones', nivel: 'normal', dif: 'normal', solo: -2, txt: 'Tres sitios posibles. Orejas oye su señal de vídeo; Chispas puede ver la antena.' },
  posicion: { n: 'Atacar una posición', nivel: 'difícil', dif: 'dificil', solo: -4, txt: 'Una ametralladora que cubre la carretera. Está vigilada y uno solo casi no puede.' },
};
const L = k => LUGARES[k].n, ESTREMECE = { mision: 1, salida: 1, falta: 1 };
const azar = S => { let t = S.az = (S.az + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const de = (S, a) => a[Math.floor(azar(S) * a.length)], d6 = S => 1 + Math.floor(azar(S) * 6);
const mezcla = (S, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const p2d6 = t => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b >= t) c++; return c / 36; };
const tirada = p => { let m = 2, e = 9; for (let t = 2; t <= 12; t++) { const q = Math.abs(p2d6(t) - p); if (q < e) { e = q; m = t; } } return m; };
export const rumbo = (a, b) => { const A = T.sitio[a], B = T.sitio[b]; return Math.round((Math.atan2(B.x - A.x, A.y - B.y) * 180 / Math.PI + 360) % 360); };

export function crear({ semilla = 1, mision = null } = {}) {
  const S = { semilla, az: semilla >>> 0, turno: 1, fase: 'escucha', alerta: 0, hilos: [], pend: [], pats: [], bultos: [], senales: [], chuikaUsada: false, chuika: null, reunidos: 0, fin: null };
  const tipo = MISIONES[mision] ? mision : de(S, Object.keys(MISIONES));
  S.M = de(S, ['plaza', 'medico', 'pilar']);
  const cand = mezcla(S, ['colegio', 'ermita', 'medico', 'pilar'].filter(x => x !== S.M)).slice(0, 3);
  S.mision = { tipo, sitio: cand[0], candidatos: tipo === 'operadores' ? IDS.filter(x => cand.includes(x)) : [cand[0]], hecha: 0, por: [] };
  S.J = EMPIEZAN.map((pos, k) => ({ k, pos, herido: false, muerto: 0, fuera: 0, huella: 0, estres: 1, karma: 0, vendas: 0, sena: 0, bonus: 0, atado: false, callada: false, orden: null, listo: false, suceso: null, dichos: {}, volado: null, sabe: limpio(), log: [], paso: null, sitioNo: [], sitioSi: tipo !== 'operadores', visto: null }));
  S.mazo = mezcla(S, ['vecino', 'voz', 'centinela', 'vendas']);
  const libres = mezcla(S, IDS.filter(x => !EMPIEZAN.includes(x) && x !== S.M));
  S.pats = [{ id: 0, en: azar(S) < .5 ? S.M : libres.pop(), de: null }, { id: 1, en: libres.pop(), de: null }];
  escucha(S); return S;
}
const limpio = () => ({ bultos: null, rumbos: [], patrullas: null, otro: null, cita: null, antena: null });
const viva = p => !p.muerto && !p.fuera;
const junto = S => S.J.every(viva) && S.J[0].pos === S.J[1].pos;
const nota = (S, k, txt, tipo = '') => { S.J[k].log.push({ turno: S.turno, txt, tipo }); };
const hilo = (S, k, txt, clave = null) => { const h = { id: S.hilos.length, turno: S.turno, quien: k, txt, clave, contado: false, efectos: [] }; S.hilos.push(h); return h.id; };
const efecto = (S, id, txt, grave = false) => { if (id === null || id === undefined) return; const h = S.hilos[id]; if (!h.efectos.some(e => e.txt === txt && e.turno === S.turno)) h.efectos.push({ turno: S.turno, txt, grave }); };
const alerta = (S, n, id = null) => { S.alerta = Math.max(0, Math.min(REGLAS.alertaMax, S.alerta + n)); if (n > 0 && id !== null) S.alertaDe = id; };
const huella = (S, k, n) => { S.J[k].huella = Math.max(0, Math.min(REGLAS.huella.max, S.J[k].huella + n)); };
const estres = (S, k, n) => { S.J[k].estres = Math.max(0, Math.min(REGLAS.estresMax, S.J[k].estres + n)); };
function manda(S, donde, id) { const c = S.pats.filter(p => p.de === null).sort((a, b) => lejos(a.en, donde) - lejos(b.en, donde))[0] || S.pats[0]; if (!c) return; c.en = donde; c.de = id; c.fija = S.turno; }
const quita = (S, donde) => { const c = [...S.pats].sort((a, b) => lejos(a.en, donde) - lejos(b.en, donde))[0]; if (c) S.pats.splice(S.pats.indexOf(c), 1); return c; };

/* ---------- 1. Escucha ---------- */
function mira(S, k, desde) {
  const p = S.J[k], ve = T.dron[desde], cosas = new Set([...S.pats.map(q => q.en), ...S.bultos]), s = p.sabe;
  s.bultos ||= { ve: [], hay: [] }; s.bultos.ve = [...new Set([...s.bultos.ve, ...ve])]; s.bultos.hay = [...new Set([...s.bultos.hay, ...ve.filter(x => cosas.has(x))])];
  if (S.mision.tipo === 'operadores') for (const c of S.mision.candidatos) if (ve.includes(c)) sabeSitio(S, k, c);
}
function sabeSitio(S, k, c) { const p = S.J[k]; if (p.sitioSi || S.mision.tipo !== 'operadores') return; if (c === S.mision.sitio) { p.sitioSi = true; p.sabe.antena = c; } else if (!p.sitioNo.includes(c)) p.sitioNo.push(c); if (p.sitioNo.length === S.mision.candidatos.length - 1) p.sitioSi = true; }
function escucha(S) {
  S.fase = 'escucha';
  for (const c of S.pend.filter(c => c.turno <= S.turno)) { S.pend.splice(S.pend.indexOf(c), 1); vuelve(S, c, false); }
  const gente = new Set(S.pats.map(p => p.en)); S.bultos = mezcla(S, IDS.filter(x => !gente.has(x) && !SALIDAS.includes(x))).slice(0, 3);   // vecinos, perros, un coche con el motor caliente
  for (const p of S.J) {
    const pasa = p.sabe.patrullasPara === S.turno ? 1 : 0; const cita = p.sabe.cita, otro = p.sabe.otro;
    Object.assign(p, { sabe: { ...limpio(), cita, otro }, dichos: {}, volado: null, orden: null, listo: false, suceso: null, paso: null, visto: null });
    if (p.callar) { p.callada = true; p.callar = false; } else p.callada = false;
    if (!viva(p)) continue;
    if (pasa || p.soplo === S.turno) p.sabe.patrullas = S.pats.map(q => q.en);
    if (p.k === 0) mira(S, 0, p.pos);
    else { p.sabe.rumbos = S.pats.map(q => q.en === p.pos ? { cerca: true } : { desde: p.pos, r: rumbo(p.pos, q.en) }); if (S.mision.tipo === 'operadores' && !S.mision.hecha) p.sabe.rumbos.push(S.mision.sitio === p.pos ? { cerca: true, video: true } : { desde: p.pos, r: rumbo(p.pos, S.mision.sitio), video: true }); }
  }
}
export function volar(S, donde) { const p = S.J[0]; if (!viva(p) || p.volado || p.listo || !['escucha', 'ruta'].includes(S.fase) || !T.dron[donde]) return false; p.volado = donde; huella(S, 0, REGLAS.huella.dron); mira(S, 0, donde); return true; }

/* ---------- la radio: lo único que cruza de un móvil al otro ---------- */
export function mensajes(S, k) {   // qué puede contar ahora
  const p = S.J[k], o = []; if (!viva(p) || p.callada) return o;
  const cerca = junto(S), pon = (tipo, txt) => { if (!p.dichos[tipo]) o.push({ tipo, txt, coste: cerca ? 0 : REGLAS.huella.radio }); };
  if (S.fase === 'escucha' || S.fase === 'ruta') {
    if (k === 0 && p.sabe.bultos) pon('bultos', 'Contar los bultos');
    if (k === 1 && p.sabe.rumbos.length) pon('rumbos', 'Cantar los rumbos');
    if (!cerca) { pon('pos', 'Dónde estoy'); pon('cita', 'Proponer otro punto'); if (p.herido) pon('herido', 'Estoy herido'); }
  }
  if (S.fase === 'encuentro' && p.suceso?.res && !ESTREMECE[p.suceso.tipo]) pon('cuenta', 'Contárselo');
  return o;
}
export function radio(S, k, tipo, dato) {
  const m = mensajes(S, k).find(x => x.tipo === tipo); if (!m || (tipo === 'cita' && !IDS.includes(dato))) return false;
  const p = S.J[k], q = S.J[1 - k], cerca = m.coste === 0; p.dichos[tipo] = true;
  if (m.coste) { huella(S, k, m.coste); p.hiloRadio ??= {}; p.hiloRadio[S.turno] ??= hilo(S, k, `${NOMBRES[k]} habló por radio`, 'radio'); }
  let txt = '';
  if (tipo === 'pos') { txt = `estoy en ${L(p.pos)}.`; }
  if (tipo === 'cita') { txt = `nos vemos en ${L(dato)}.`; p.sabe.cita = dato; }
  if (tipo === 'herido') txt = `me han dado. Estoy en ${L(p.pos)}.`;
  if (tipo === 'bultos') txt = p.sabe.bultos.hay.length ? `el dron ve gente en ${p.sabe.bultos.hay.map(L).join(', ')}.` : 'el dron no ve a nadie.';
  if (tipo === 'rumbos') txt = `patrullas a ${p.sabe.rumbos.filter(r => !r.video).map(r => r.cerca ? 'un paso de mí' : r.r + '°').join(' y ') || 'ninguna parte'}, desde ${L(p.pos)}.`;
  if (tipo === 'cuenta') { const h = S.hilos[p.suceso.hilo]; if (h) h.contado = true; txt = p.suceso.res.cuenta; }
  nota(S, k, `${cerca ? 'Le susurras' : 'Tú, por radio'}: ${txt}`, 'mia');
  if (q.muerto || q.callada) { if (!q.muerto) S.perdido = true; return true; }
  if (['pos', 'herido', 'rumbos'].includes(tipo)) q.sabe.otro = { pos: p.pos, turno: S.turno };
  if (tipo === 'cita') q.sabe.cita = dato;
  if (tipo === 'bultos') { q.sabe.bultos = JSON.parse(JSON.stringify(p.sabe.bultos)); if (p.sabe.antena && S.mision.tipo === 'operadores') { q.sitioSi = true; q.sabe.antena = p.sabe.antena; txt += ' Y una antena en ' + L(p.sabe.antena) + '.'; } for (const c of p.sitioNo) if (!q.sitioNo.includes(c)) q.sitioNo.push(c); }
  if (tipo === 'rumbos') q.sabe.rumbos = JSON.parse(JSON.stringify(p.sabe.rumbos.map(r => r.cerca ? { ...r, en: p.pos } : r)));
  if (tipo === 'cuenta' && p.suceso.res.donde) q.sabe.aviso = { donde: p.suceso.res.donde, turno: S.turno };
  nota(S, 1 - k, `${NOMBRES[k]}${cerca ? ', al oído' : ', por radio'}: ${txt}`, 'radio');
  return true;
}

/* ---------- 2. Ruta ---------- */
const penaliza = (S, p, orden, carga) => ({ alerta: S.alerta >= 5 ? 2 : S.alerta >= 3 ? 1 : 0, claridad: S.turno === TURNOS ? 1 : 0, herido: p.herido && !carga ? 1 : 0, carga: carga ? 1 : 0, favor: -(p.sena ? 2 : 0) - p.bonus - (junto(S) ? 1 : 0) });
export function cruces(p) {   // dónde cree este jugador que hay una patrulla: un bulto del dron en el rumbo que oye el otro. Puede fallar.
  if (p.sabe.patrullas) return p.sabe.patrullas; const b = p.sabe.bultos, rs = p.sabe.rumbos.filter(r => !r.video), o = new Set();
  for (const r of rs) { if (r.cerca) { o.add(r.en || p.pos); continue; } if (b) for (const n of b.hay) if (n !== r.desde && Math.abs((rumbo(r.desde, n) - r.r + 540) % 360 - 180) <= 6) o.add(n); }
  return [...o];
}
function umbral(S, p, orden, pats, { carga = false, sinAlerta = false } = {}) {   // 2d6 ≥ umbral para que no te vean
  const m = penaliza(S, p, orden, carga); if (sinAlerta) m.alerta = 0; const mod = Object.values(m).reduce((a, b) => a + b, 0);
  if (orden.a === p.pos) return pats.some(q => q.en === p.pos) ? Math.max(2, Math.min(12, REGLAS.mismoSitio + mod)) : 0;
  const r = T.rutas[`${p.pos}>${orden.a}:${orden.modo}`]; let v = 0; for (let i = IDS.length; i < r.v.length; i++) v += r.v[i] * REGLAS.lambda; const sabe = cruces(p); for (const q of pats) v += r.v[IDS.indexOf(q.en)] * REGLAS.lambdaPatrulla * (sabe.includes(q.en) ? REGLAS.sabida : 1);
  return Math.max(2, Math.min(12, Math.max(REGLAS.minimo[orden.modo], tirada(Math.exp(-v))) + mod));
}
export function opciones(S, k) {   // a dónde puede ir y lo que sabe del riesgo: puestos fijos y patrullas que conoce de verdad
  const p = S.J[k]; if (!viva(p) || S.fase !== 'ruta') return [];
  const pats = cruces(p).map(en => ({ en })), o = [{ a: p.pos, modo: 'espera', min: 60, umbral: umbral(S, p, { a: p.pos }, pats) }]; if (p.fijo) return o;
  const sano = junto(S) && S.J[1 - k].herido && !p.herido;
  for (const a of IDS) for (const modo of ['cubierto', 'rapido']) { const r = T.rutas[`${p.pos}>${a}:${modo}`]; if (!r || (modo === 'rapido' && (p.herido || p.atado))) continue;
    for (const cargar of sano ? [false, true] : [false]) o.push({ a, modo, cargar, min: r.min, umbral: umbral(S, p, { a, modo }, pats, { carga: cargar }) }); }
  return o;
}
export function ordenar(S, k, a, modo, cargar = false) { const o = opciones(S, k).find(x => x.a === a && x.modo === modo && !!x.cargar === !!cargar); if (!o || S.J[k].listo) return false; S.J[k].orden = { a, modo, cargar: !!cargar }; return true; }
export function curar(S, k) {   // usa las vendas en uno mismo o, si están juntos, en el otro
  const p = S.J[k]; if (!viva(p) || !p.vendas || !['escucha', 'ruta', 'encuentro'].includes(S.fase)) return false; const q = p.herido ? p : junto(S) && S.J[1 - k].herido ? S.J[1 - k] : null; if (!q) return false;
  p.vendas = 0; q.herido = false; nota(S, k, q === p ? 'Te vendas. Aguanta.' : `Vendas a ${NOMBRES[q.k]}.`); if (q !== p) nota(S, q.k, `${NOMBRES[k]} te venda.`); efecto(S, p.hiloVendas, `con esas vendas siguió andando ${NOMBRES[q.k]}`); return true;
}

/* ---------- 3. Movimiento: a la vez ---------- */
function golpe(S, k, extra = 0) {   // qué pasa cuando te ven: 1d6
  const p = S.J[k], d = d6(S) - extra, h = REGLAS.herida;
  if (d <= h.muere || (p.herido && d <= h.herido)) { p.muerto = S.turno; p.donde = p.pos; return 'muerto'; }
  if (d <= h.herido) { p.herido = true; estres(S, k, 2); return 'herido'; }
  return d <= h.clavado ? 'clavado' : 'huye';
}
function movimiento(S) {
  S.fase = 'movimiento'; const antes = S.J.map(p => p.pos), estaban = junto(S), llevado = [false, false];
  for (const p of S.J) { if (!viva(p)) continue; p.orden ||= { a: p.pos, modo: 'espera' };
    if (p.estres >= REGLAS.estresMax && !p.orden.cargar) { const r = azar(S);   // se quiebra
      if (r < 1 / 3) { p.orden = { a: p.pos, modo: 'espera' }; nota(S, p.k, 'Las piernas no te responden. No te mueves.', 'mal'); p.quiebre = 'se quedó clavado'; }
      else if (r < 2 / 3 && !p.herido) { const a = de(S, VECINOS[p.pos]); p.orden = { a, modo: 'rapido' }; nota(S, p.k, 'Echas a correr sin pensar.', 'mal'); p.quiebre = 'echó a correr sin pensar'; } else nota(S, p.k, 'Respiras hondo. Puedes seguir.');
      p.estres = 3; if (p.quiebre) { for (const h of S.hilos) if (h.quien === p.k && h.pesa) efecto(S, h.id, `${NOMBRES[p.k]} no pudo más y ${p.quiebre}`); p.quiebre = null; } } }
  if (estaban) for (const p of S.J) { const q = S.J[1 - p.k]; if (p.orden.cargar && q.herido) { llevado[q.k] = true; q.orden = { a: p.orden.a, modo: p.orden.modo }; p.hiloCarga = hilo(S, p.k, `${NOMBRES[p.k]} cargó con ${NOMBRES[q.k]}`); }
    else if (q.herido && !p.herido && p.orden.a !== q.orden.a && p.orden.a !== p.pos) p.hiloDeja = hilo(S, p.k, `${NOMBRES[p.k]} dejó atrás a ${NOMBRES[q.k]}, que estaba herido`); }
  const tiros = [];
  for (const p of S.J) { if (!viva(p) || llevado[p.k]) continue;
    const q = S.J[1 - p.k], carga = llevado[q.k], o = p.orden, u = umbral(S, p, o, S.pats, { carga }), t = d6(S) + d6(S), desde = p.pos;
    const res = { desde, a: o.a, modo: o.modo, umbral: u, tirada: t, visto: t < u }; p.sena = 0;
    const van = carga ? [p.k, q.k] : [p.k];
    if (res.visto) {
      const culpa = [], sin = S.pats.filter(x => x.de === null); if (sin.length < S.pats.length && t >= umbral(S, p, o, sin, { carga })) for (const x of S.pats) if (x.de !== null) culpa.push(x.de);
      if (S.alertaDe !== undefined && t >= umbral(S, p, o, S.pats, { carga, sinAlerta: true })) culpa.push(S.alertaDe);
      if (carga && t >= umbral(S, p, o, S.pats)) culpa.push(p.hiloCarga);
      const cae = carga ? de(S, van) : p.k, r = golpe(S, cae); res.res = r; res.cae = cae; alerta(S, r === 'huye' ? 2 : 1);
      const N = NOMBRES[cae], dice = { muerto: `mataron a ${N} de camino a ${L(o.a)}`, herido: `hirieron a ${N} de camino a ${L(o.a)}`, clavado: `${N} perdió la hora, clavado en ${L(desde)}`, huye: `${N} escapó por poco, y despertó a medio pueblo` }[r];
      for (const c of new Set(culpa)) efecto(S, c, dice, r === 'muerto' || r === 'herido');
      if (!culpa.length && o.a !== desde) efecto(S, hilo(S, p.k, o.modo === 'rapido' ? `${NOMBRES[p.k]} fue deprisa a ${L(o.a)}` : `${NOMBRES[p.k]} fue a cubierto a ${L(o.a)}`), dice, r === 'muerto' || r === 'herido');
      if (!culpa.length && o.a === desde) efecto(S, hilo(S, p.k, `${NOMBRES[p.k]} esperó en ${L(desde)}`), dice, r === 'muerto' || r === 'herido');
      tiros.push({ k: cae, desde, a: o.a });
      if (r !== 'clavado') for (const w of van) S.J[w].pos = o.a;
    } else for (const w of van) S.J[w].pos = o.a;
    for (const w of van) { S.J[w].paso = { ...res, llevado: w !== p.k }; S.J[w].bonus = 0; S.J[w].atado = false; S.J[w].fijo = false; }
    if (S.J.some((x, i) => van.includes(i) && x.muerto)) { for (const w of van) S.J[w].donde = S.J[w].pos; }
  }
  // lo que se oye de lejos: un disparo puede ser cualquiera
  for (const p of S.J) if (viva(p)) { for (const t of tiros) if (t.k !== p.k && S.J[t.k].pos !== p.pos) nota(S, p.k, `Disparos, rumbo ${rumbo(p.pos, t.a === p.pos ? t.desde : t.a)}°.`, 'mal'); if (!tiros.length && azar(S) < .3) nota(S, p.k, `Disparos lejos, rumbo ${Math.floor(azar(S) * 36) * 10}°.`, 'mal'); }
  for (const p of S.J) if (viva(p)) { if (S.mision.candidatos.includes(p.pos)) sabeSitio(S, p.k, p.pos);
    for (const s of S.senales) if (s.en === p.pos && s.de !== p.k && !s.leida) { s.leida = true; p.sabe.otro = { pos: S.J[s.de].pos, turno: S.turno }; nota(S, p.k, `Tres piedras y una flecha: ${NOMBRES[s.de]} fue hacia ${L(S.J[s.de].pos)}.`, 'radio'); efecto(S, s.hilo, `${NOMBRES[p.k]} encontró la señal`); }
    for (const v of S.vacio || []) if (v.en === p.pos && v.de !== p.k && !v.leida) { v.leida = true; estres(S, p.k, 2); nota(S, p.k, 'Aquí ha habido alguien. Ya no está.', 'mal'); efecto(S, v.hilo, `${NOMBRES[p.k]} llegó y no había nadie`); } }
  for (const p of S.J) if (viva(p) && S.mision.hecha && !p.enterado && (p.pos === S.mision.sitio || junto(S))) { p.enterado = true; nota(S, p.k, junto(S) ? 'La misión ya está hecha.' : 'Aquí ya ha pasado alguien. Está hecho.', 'bien'); }
  // haber dejado atrás a un herido
  for (const p of S.J) if (p.hiloDeja !== undefined && S.J[1 - p.k].muerto === S.turno) efecto(S, p.hiloDeja, `${NOMBRES[1 - p.k]} murió solo`, true);
  if (junto(S) && !estaban) { const primera = !S.reunidos; S.reunidos ||= S.turno; for (const p of S.J) { estres(S, p.k, -1); nota(S, p.k, `${NOMBRES[1 - p.k]} está aquí${S.J[1 - p.k].herido ? ', y sangra' : ''}.`, 'bien'); } if (primera) for (const h of S.hilos) if (h.clave === 'espera') efecto(S, h.id, 'gracias a eso os encontrasteis'); }
}

/* ---------- 4. Encuentro ---------- */
export const SUCESOS = {
  vecino: { t: 'Una cortina se mueve', x: 'Un vecino te ha visto la cara. Tiene un móvil en la mano.', o: { dejar: ['Dejarlo ir', 'No pierdes tiempo.'], retener: ['Atarlo', 'La próxima hora no podrás ir deprisa.'], fiarse: ['Fiarte de él', 'Le dices a dónde vas.'] } },
  voz: { t: 'Una voz en la radio', x: '«Soy Canijo. Me han dado. ¿Hay alguien?» Es vuestra frecuencia. No sabes quién es.', o: { contestar: ['Contestar', 'Marca tu posición: huella +3.'], callar: ['Escuchar y callar', 'Estrés +2.'], apagar: ['Apagar la radio', 'Huella a cero. Una hora sin oír a nadie.'] } },
  centinela: { t: 'Un centinela dormido', x: 'Es un crío. La radio le asoma del chaleco.', o: { dejar: ['Pasar de largo', 'Hoy no cuesta nada.'], robar: ['Quitarle la radio', 'Sin despertarlo: 2d6, 7 o más.'], matar: ['Matarlo', 'Una patrulla menos. Estrés +2.'] } },
  vendas: { t: 'Un sótano con luz', x: 'Una madre y un niño con fiebre. Tienen vendas y antibiótico.', o: { coger: ['Llevártelo', 'Vendas para uno de los dos.'], pedir: ['Pedírselo', 'Puede decir que no: 2d6, 8 o más.'], dejar: ['Apagar y salir', 'Te vas sin nada.'] } },
  falta: { t: 'Aquí no hay nadie', x: 'Es el punto acordado. Falta el otro.', o: { esperar: ['Esperar una hora', 'No te moverás. Buen escondite: +2.'], senal: ['Irte y dejar una señal', 'La puede leer cualquiera.'], irse: ['Irte sin dejar nada', 'Si llega, no sabrá nada.'] } },
  salida: { t: 'El camino está libre', x: 'Detrás de esa acequia están los vuestros.', o: { salir: ['Salir ya', 'Para ti se acaba. No hay vuelta.'], quedarse: ['Quedarte', 'Hasta el alba, si llega.'] } },
  suministros: { t: 'El camión', x: 'Munición delante. Detrás, la comida del pueblo.', o: { a: ['Volarlo todo', 'Alerta +3.'], b: ['Solo la munición', 'Más difícil: −1. Alerta +2. El conductor vivirá.'], no: ['Ahora no', 'Esperar mejora la próxima tirada: +1.'] } },
  operadores: { t: 'Los operadores', x: 'Tres chavales con gafas de vídeo, riéndose. No te han oído.', o: { a: ['Matarlos', 'Sin ruido. Estrés +2.'], b: ['Quemar los drones y que corran', 'Más difícil: −1. Alerta +1.'], no: ['Ahora no', 'Esperar mejora la próxima tirada: +1.'] } },
  posicion: { t: 'La ametralladora', x: 'Dos dentro, uno fuera. La carretera es suya.', o: { a: ['Al asalto', 'Alerta +3.'], b: ['Entrar por detrás', '+1 a la tirada, pero la próxima hora no podrás ir deprisa.'], no: ['Ahora no', 'Esperar mejora la próxima tirada: +1.'] } },
};
export function probMision(S) {   // qué hace falta sacar, con lo que saben quienes están allí
  const m = MISIONES[S.mision.tipo], ahi = S.J.filter(p => viva(p) && p.pos === S.mision.sitio); if (!ahi.length) return null;
  return { dif: REGLAS.dificultad[m.dif], mod: (ahi.length === 2 ? 3 : m.solo) - (S.alerta >= 4 ? 1 : 0) - ahi.filter(p => p.herido).length + (S.mision.paciencia || 0) };
}
function encuentro(S) {
  S.fase = 'encuentro'; const hay = junto(S), pide = [];
  for (const p of S.J) { if (!viva(p)) continue;
    if (p.pos === S.mision.sitio && !S.mision.hecha) p.suceso = { tipo: 'mision', carta: S.mision.tipo };
    else if (SALIDAS.includes(p.pos) && S.turno < TURNOS) p.suceso = { tipo: 'salida', carta: 'salida' };
    else if (p.pos === S.M && !hay && !S.reunidos && S.turno < TURNOS) p.suceso = { tipo: 'falta', carta: 'falta' };
    else if (S.turno < TURNOS) pide.push(p); }
  let q = hay && pide.length ? [de(S, pide)] : mezcla(S, pide); const forzar = S.turno === 1 || !S.hilos.some(h => h.clave === 'dilema');
  q.forEach((p, i) => { if (!S.mazo.length || !(i === 0 && forzar || azar(S) < .5)) return; let j = S.mazo.findIndex(c => c !== 'voz' || (p.k === 1 && !p.callada)); if (j < 0) return; const c = S.mazo.splice(j, 1)[0]; p.suceso = { tipo: c, carta: c }; });
}
export function decidir(S, k, op) {
  const p = S.J[k], s = p.suceso; if (S.fase !== 'encuentro' || !s || s.op || !SUCESOS[s.carta].o[op]) return false;
  s.op = op; const N = NOMBRES[k], t = S.turno, aqui = p.pos, pon = (txt, d) => { s.hilo = hilo(S, k, txt, 'dilema'); S.hilos[s.hilo].tipo = s.tipo; if (d) S.pend.push({ tipo: s.tipo, op, k, aqui, hilo: s.hilo, turno: t + 1, ...d }); }, res = (txt, cuenta) => { s.res = { txt, cuenta, donde: aqui }; };
  if (s.tipo === 'vecino') {
    if (op === 'dejar') { pon(`${N} dejó ir a un vecino que le había visto`, { mal: azar(S) < .35 + (.45 - REGLAS.favorable(p.karma)) + .15 }); res('Cierra la cortina. No sabes a quién llama.', `me ha visto un vecino en ${L(aqui)}. Lo he dejado ir.`); }
    if (op === 'retener') { p.karma--; estres(S, k, 1); p.ata = true; pon(`${N} ató a un vecino en su cocina`, { turno: t + 2, mal: azar(S) < .5 }); S.hilos[s.hilo].pesa = true; res('Aprietas los nudos. Te mira todo el rato.', `he atado a un vecino en ${L(aqui)}. Lo echarán en falta.`); }
    if (op === 'fiarse') { pon(`${N} se fio de un vecino`, { bien: azar(S) < REGLAS.favorable(p.karma + 2), meta: S.reunidos ? S.mision.sitio : S.M }); res('Asiente. Dice que volverá con noticias.', `un vecino de ${L(aqui)} nos va a ayudar. Sabe a dónde vamos.`); }
  }
  if (s.tipo === 'voz') { const cierto = azar(S) < 2 / 3;
    if (op === 'contestar') { huella(S, k, 3); p.karma += 2; pon(`${N} contestó a la voz de la radio`, { cierto }); res('Le dices que aguante. Tu señal ha estado medio minuto en el aire.', 'hay un herido en la radio, Canijo. Le he contestado.'); }
    if (op === 'callar') { estres(S, k, 2); p.karma--; pon(`${N} oyó pedir ayuda y no contestó`, { cierto }); S.hilos[s.hilo].pesa = true; res('Repite el nombre de su madre. Luego, ruido.', 'alguien pide ayuda en nuestra frecuencia. No he contestado.'); }
    if (op === 'apagar') { p.huella = 0; p.callar = true; p.callada = true; pon(`${N} apagó la radio`, { cierto }); res('Silencio. Tampoco oirás a quien te necesite.', ''); }
  }
  if (s.tipo === 'centinela') {
    if (op === 'dejar') { pon(`${N} pasó de largo junto a un centinela dormido`, { mal: azar(S) < .45 }); res('Ronca. Tú sigues.', `hay un centinela dormido en ${L(aqui)}. Lo he dejado.`); }
    if (op === 'robar') { const d = d6(S) + d6(S), ok = d >= 7; pon(`${N} intentó quitarle la radio a un centinela`, ok ? { bien: true } : null); if (ok) { p.soplo = t + 1; res(`Sacas un ${d}. La tienes. La próxima hora oirás dónde están todos.`, `tengo una radio suya, de ${L(aqui)}. Sabré dónde están.`); } else { alerta(S, 1, s.hilo); manda(S, aqui, s.hilo); efecto(S, s.hilo, 'el centinela se despertó y gritó'); res(`Sacas un ${d}. Abre los ojos y grita.`, `me ha visto un centinela en ${L(aqui)}. Vienen hacia allí.`); } }
    if (op === 'matar') { p.karma -= 3; estres(S, k, 2); quita(S, aqui); pon(`${N} mató a un centinela dormido`, { turno: t + 2 }); S.hilos[s.hilo].pesa = true; res('No hace ruido. En la cartera lleva una foto.', `he matado a un centinela en ${L(aqui)}. A la hora del relevo lo sabrán.`); }
  }
  if (s.tipo === 'vendas') {
    if (op === 'coger') { p.vendas = 1; p.karma -= 2; estres(S, k, 1); pon(`${N} se llevó las medicinas de un niño`, { mal: azar(S) < .5 }); S.hilos[s.hilo].pesa = true; p.hiloVendas = s.hilo; res('La madre no grita. Todavía.', `llevo vendas. Las he cogido en un sótano de ${L(aqui)}.`); }
    if (op === 'pedir') { const d = d6(S) + d6(S), ok = d + (p.karma > 0 ? 1 : 0) >= 8; if (ok) p.vendas = 1; p.karma++; pon(`${N} pidió vendas a una madre`, { bien: azar(S) < REGLAS.favorable(p.karma + 3) }); p.hiloVendas = s.hilo; res(ok ? `Sacas un ${d}. Te da la mitad.` : `Sacas un ${d}. Niega con la cabeza.`, `una familia de ${L(aqui)} me ha visto.${ok ? ' Me han dado vendas.' : ''}`); }
    if (op === 'dejar') { p.karma++; pon(`${N} dejó las medicinas al niño`, {}); res('Bajas la luz y cierras la puerta.', `hay una familia escondida en ${L(aqui)}. Tienen vendas. No las he cogido.`); }
  }
  if (s.tipo === 'falta') {
    if (op === 'esperar') { p.fijo = true; p.bonus = 2; s.hilo = hilo(S, k, `${N} esperó una hora en ${L(aqui)}`, 'espera'); res('Te metes bajo una escalera. El reloj no espera.', ''); }
    if (op === 'senal') { s.hilo = hilo(S, k, `${N} dejó una señal en ${L(aqui)}`); S.senales.push({ en: aqui, de: k, hilo: s.hilo }); S.pend.push({ tipo: 'senal', k, aqui, hilo: s.hilo, turno: t + 2, mal: azar(S) < .4 }); res('Tres piedras y una flecha. Ojalá la lea quien debe.', ''); }
    if (op === 'irse') { s.hilo = hilo(S, k, `${N} no dejó nada en ${L(aqui)}`); (S.vacio ||= []).push({ en: aqui, de: k, hilo: s.hilo }); res('Borras tus huellas y te vas.', ''); }
  }
  if (s.tipo === 'salida') { if (op === 'salir') { s.hilo = hilo(S, k, `${N} salió antes de tiempo`, 'salir'); p.saldra = true; res('Cruzas la acequia. No miras atrás.', ''); } else res('Te tumbas en la cuneta y miras el pueblo.', ''); }
  if (s.tipo === 'mision') { s.espera = true; res('', ''); s.res = null; }
  return true;
}
function resuelveMision(S) {
  const ahi = S.J.filter(p => viva(p) && p.suceso?.tipo === 'mision'); if (!ahi.length) return; const van = ahi.filter(p => p.suceso.op && p.suceso.op !== 'no'), M = S.mision, tipo = M.tipo;
  if (!van.length) { M.paciencia = Math.min(2, (M.paciencia || 0) + 1); for (const p of ahi) nota(S, p.k, 'Miráis y esperáis. Aprendes sus turnos.'.replace('Miráis y esperáis', ahi.length > 1 ? 'Miráis y esperáis' : 'Miras y esperas')); return; }
  const op = van.some(p => p.suceso.op === 'a') ? 'a' : 'b', manda1 = van.find(p => p.suceso.op === op), dos = van.length === 2, pr = probMision(S), falta = !dos && ahi.length === 2 ? MISIONES[tipo].solo - 2 : 0;
  const mod = pr.mod + falta + (op === 'b' ? (tipo === 'posicion' ? 1 : -1) : 0), d = d6(S) + d6(S), ok = d + mod >= pr.dif, quien = dos ? 'Los dos' : NOMBRES[manda1.k];
  const verbo = { suministros: { a: ['volaron todo el camión', 'voló todo el camión'], b: ['quemaron solo la munición', 'quemó solo la munición'] }, operadores: { a: ['mataron a los operadores', 'mató a los operadores'], b: ['quemaron los drones y dejaron huir a los operadores', 'quemó los drones y dejó huir a los operadores'] }, posicion: { a: ['asaltaron la ametralladora', 'asaltó la ametralladora'], b: ['entraron por detrás', 'entró por detrás'] } }[tipo][op][dos ? 0 : 1];
  const id = hilo(S, dos ? 2 : manda1.k, `${quien} ${ok ? verbo : 'lo ' + (dos ? 'intentaron' : 'intentó') + ' y salió mal'}`, 'mision'); M.ultimo = { d, mod, dif: pr.dif, ok, op };
  const cuenta = `Sacáis un ${d}${mod ? (mod > 0 ? ' +' : ' −') + Math.abs(mod) : ''}; hacía falta un ${pr.dif}. `.replace('Sacáis', dos ? 'Sacáis' : 'Sacas');
  if (ok) {
    M.hecha = S.turno; M.op = op; M.por = van.map(p => p.k); for (const p of ahi) p.enterado = true; S.hilos[id].efectos.push({ turno: S.turno, txt: 'la misión quedó cumplida', grave: false });
    alerta(S, { suministros: { a: 3, b: 2 }, operadores: { a: 0, b: 1 }, posicion: { a: 3, b: 2 } }[tipo][op], id);
    for (const p of van) { if (op === 'a' && tipo !== 'posicion') { p.karma -= tipo === 'operadores' ? 3 : 2; if (tipo === 'operadores') { estres(S, p.k, 2); S.hilos[id].pesa = true; } } if (op === 'b' && tipo !== 'posicion') p.karma += 2; if (op === 'b' && tipo === 'posicion') p.ata = true; }
    if (op === 'b' && tipo !== 'posicion') S.pend.push({ tipo: 'mision', op: tipo, k: manda1.k, aqui: M.sitio, hilo: id, turno: S.turno + 1, mal: azar(S) < .5 });
    if (op === 'a' && tipo === 'suministros') S.pend.push({ tipo: 'hambre', hilo: id, turno: 9 });
  } else { alerta(S, 2, id); }
  let dice = ok ? 'Hecho.' : 'Sale mal. Os han visto.';
  if (!ok || (tipo === 'posicion' && d + mod < pr.dif + 2)) { const c = de(S, van).k, r = golpe(S, c); const caido = r === 'muerto' || r === 'herido'; if (caido) { efecto(S, id, `${r === 'muerto' ? 'murió' : 'cayó herido'} ${NOMBRES[c]}`, true); S.J[c].donde = S.J[c].pos; for (const p of ahi) nota(S, p.k, p.k === c ? (r === 'muerto' ? '' : 'Te han dado.') : `${NOMBRES[c]} ${r === 'muerto' ? 'ha muerto a tu lado' : 'está herido'}.`, 'mal'); for (const p of ahi) if (r === 'muerto' && p.k !== c) p.seguro = true; } }
  for (const p of ahi) nota(S, p.k, cuenta + dice, ok ? 'bien' : 'mal');
  if (S.J.some(p => viva(p) && !ahi.includes(p)) && ((tipo !== 'operadores') || !ok)) for (const p of S.J) if (viva(p) && !ahi.includes(p)) nota(S, p.k, `Una explosión, rumbo ${rumbo(p.pos, M.sitio)}°.`, 'mal');
}

/* ---------- lo que vuelve ---------- */
function vuelve(S, c, epilogo) {
  const p = S.J[c.k], N = p ? NOMBRES[c.k] : '', ef = (t, g) => efecto(S, c.hilo, t, g), vive = p && viva(p), sabe = (t, tipo) => { if (vive && !epilogo) nota(S, c.k, t, tipo); };
  const patrulla = (donde, txt) => { ef(txt); if (!epilogo) manda(S, donde, c.hilo); };
  if (c.tipo === 'vecino') {
    if (c.op === 'dejar') { if (c.mal) { patrulla(c.aqui, `llamó: mandaron una patrulla a ${L(c.aqui)}`); if (!epilogo) alerta(S, 1, c.hilo); } else ef('no dijo nada a nadie'); }
    if (c.op === 'retener') { if (c.mal) { ef('su hermana lo encontró y avisó'); if (!epilogo) alerta(S, 2, c.hilo); } else ef('lo encontraron por la mañana, con las muñecas negras'); }
    if (c.op === 'fiarse') { if (c.bien) { ef('volvió con el sitio de cada patrulla'); if (vive && !epilogo) { p.soplo = S.turno; sabe('El vecino ha vuelto. Te señala las patrullas en el mapa.', 'bien'); } } else { const m = c.meta; patrulla(m, `os vendió: pusieron una patrulla en ${L(m)}`); if (!epilogo) alerta(S, 1, c.hilo); } }
  }
  if (c.tipo === 'voz') {
    if (c.op === 'contestar') { if (c.cierto) { ef('Canijo le dio la contraseña de la noche'); if (vive && !epilogo) { p.sena = 1; sabe('Canijo susurra una contraseña: +2 en tu próxima ruta. Luego ya no habla.', 'bien'); } } else { ef('era un cebo: lo situaron por la señal'); if (vive && !epilogo) { if (!S.chuikaUsada && !S.sinDrones) S.quiereChuika = { k: c.k, hilo: c.hilo }; else manda(S, p.pos, c.hilo); } } }
    if (c.op === 'callar') { if (c.cierto) { ef('una patrulla fue a por Canijo y os dejó el paso libre'); if (!epilogo && S.pats.length > 1) quita(S, vive ? p.pos : S.M); sabe('La voz se ha callado. Un disparo.', 'mal'); } else ef('era un cebo, y nadie picó'); }
    if (c.op === 'apagar') ef(S.perdido ? `${NOMBRES[1 - c.k]} le habló y no le oyó` : c.cierto ? 'Canijo estuvo llamando hasta las cuatro y media' : 'era un cebo, y nunca lo supo');
  }
  if (c.tipo === 'centinela') { if (c.op === 'dejar') { if (c.mal) patrulla(c.aqui, `se despertó y dio el aviso en ${L(c.aqui)}`); else ef('no se enteró de nada'); } if (c.op === 'robar') { ef('oyó dónde estaba cada patrulla'); S.pend.push({ tipo: 'canal', hilo: c.hilo, turno: S.turno + 1 }); } if (c.op === 'matar') { ef('encontraron el cuerpo en el relevo'); if (!epilogo) alerta(S, 2, c.hilo); } }
  if (c.tipo === 'canal') { ef('echaron de menos la radio y cambiaron de canal'); if (!epilogo) alerta(S, 1, c.hilo); }
  if (c.tipo === 'vendas') { if (c.op === 'coger') { if (c.mal) patrulla(c.aqui, `la madre salió a pedir ayuda y vino una patrulla a ${L(c.aqui)}`); ef('el niño no llegó al domingo', true); } if (c.op === 'pedir') { if (c.bien) { ef('mintió por vosotros a una patrulla, que se fue'); if (!epilogo && S.pats.length > 1) quita(S, c.aqui); } else ef('no se lo contó a nadie'); } if (c.op === 'dejar') ef('el niño amaneció sin fiebre'); }
  if (c.tipo === 'senal') { if (c.mal) { const d = vive ? p.pos : c.aqui; patrulla(d, 'una patrulla también supo leer la señal'); } else ef('nadie más se fijó en las piedras'); }
  if (c.tipo === 'mision') { if (c.op === 'operadores') { ef('pidieron otro dron por radio'); if (!epilogo) { const v = S.J.filter(viva); if (v.length) { const b = de(S, v).k; if (!S.chuikaUsada) S.quiereChuika = { k: b, hilo: c.hilo }; else manda(S, S.J[b].pos, c.hilo); } } } else if (c.mal) { const v = S.J.find(viva), e = v ? [...SALIDAS].sort((a, b) => lejos(v.pos, a) - lejos(v.pos, b))[0] : SALIDAS[0]; patrulla(e, `el conductor habló: cerraron ${L(e)}`); } else ef('el conductor no quiso hablar'); }
  if (c.tipo === 'hambre') ef('el pueblo se quedó sin comida esa semana', true);
}

/* ---------- 5. Rastro ---------- */
function rastro(S) {
  resuelveMision(S);
  for (const p of S.J) { if (p.ata) { p.atado = true; p.ata = false; } if (viva(p) && (p.saldra || (S.turno === TURNOS && SALIDAS.includes(p.pos)))) p.fuera = S.turno; }
  if (S.mision.hecha && S.mision.tipo === 'operadores' && S.mision.op === 'a') S.sinDrones = true;
  for (const q of S.pats) { if (q.fija === S.turno) continue; q.de = null; const m = S.reunidos ? S.mision.sitio : S.M; const v = VECINOS[q.en].filter(x => !EMPIEZAN.includes(x)); q.en = azar(S) < .35 && q.en !== m ? v.sort((a, b) => lejos(a, m) - lejos(b, m))[0] : azar(S) < .75 ? de(S, v) : q.en; }
  const pide = S.quiereChuika; S.quiereChuika = null; let va = pide && viva(S.J[pide.k]) ? pide : null;
  for (const p of S.J) { if (!viva(p)) continue; if (azar(S) < REGLAS.localizar(p.huella)) { const h = p.hiloRadio?.[S.turno] ?? [...S.hilos].reverse().find(x => x.quien === p.k && (x.clave === 'radio' || x.txt.includes('contestó')))?.id ?? hilo(S, p.k, `${NOMBRES[p.k]} voló el dron`);
      if (!va && !S.chuikaUsada && !S.sinDrones && azar(S) < REGLAS.chuika.sale) va = { k: p.k, hilo: h }; else { manda(S, p.pos, h); efecto(S, h, `siguieron la señal hasta ${L(p.pos)}`); } }
    p.huella = Math.max(0, p.huella - REGLAS.huella.baja); }
  if (S.alerta >= 3 && S.pats.length < 3 || S.alerta >= 5 && S.pats.length < 4) S.pats.push({ id: 9 + S.turno, en: de(S, IDS.filter(x => !EMPIEZAN.includes(x) && !SALIDAS.includes(x))), de: S.alertaDe ?? null, fija: S.turno });
  if (va && S.turno < TURNOS) { S.chuikaUsada = true; const dos = junto(S); S.chuika = { blanco: va.k, hilo: va.hilo, juntos: dos, claro: dos ? (azar(S) < .5 ? 0 : 1) : azar(S) < .5 ? va.k : null, video: viva(S.J[1]), dichos: 0, semilla: Math.floor(azar(S) * 1e9) }; S.fase = 'chuika'; return; }
  S.fase = 'rastro';
}
// La pantalla (o la simulación) juega la Chuika con ../dos-moviles/chuika.js y trae el resultado: { tipo: 'impacto' | 'pasa' | 'derribado', quien }
export function avisar(S, orden) { const c = S.chuika; if (!c || c.juntos || c.blanco !== 0 || c.dichos || !viva(S.J[1])) return false; c.dichos = orden; huella(S, 1, REGLAS.huella.radio); const id = hilo(S, 1, `Orejas avisó a Chispas del dron: «${orden === 'corre' ? 'corre' : 'quieto'}»`, 'radio'); c.aviso = id; nota(S, 0, `Orejas, por radio: ${orden === 'corre' ? '¡corre!' : '¡no te muevas!'}`, 'radio'); return true; }
export function resolverChuika(S, fin) {
  const c = S.chuika; if (S.fase !== 'chuika') return false; S.fase = 'rastro';
  if (c.video && !c.juntos && c.blanco === 0 && !c.dichos && fin.tipo === 'impacto') c.calla = hilo(S, 1, 'Orejas vio el dron sobre Chispas y no avisó');
  if (fin.tipo === 'impacto') { const p = S.J[fin.quien], N = NOMBRES[fin.quien], m = p.herido || azar(S) < REGLAS.chuika.mata; if (m) { p.muerto = S.turno; p.donde = p.pos; } else { p.herido = true; estres(S, p.k, 2); nota(S, p.k, 'La metralla te ha abierto la pierna.', 'mal'); } for (const h of [c.hilo, c.aviso, c.calla]) efecto(S, h, `el dron ${m ? 'mató' : 'hirió'} a ${N}`, true); if (c.juntos) nota(S, 1 - p.k, m ? `${N} ha muerto a tu lado.` : `${N} está herido.`, 'mal'); if (c.juntos && m) S.J[1 - p.k].seguro = true; }
  else if (fin.tipo === 'derribado') { alerta(S, 2, c.hilo); efecto(S, c.hilo, `vino un dron y ${NOMBRES[fin.quien]} lo derribó a tiros`); nota(S, fin.quien, 'Le has dado. Lo ha oído todo el pueblo.', 'mal'); }
  else { efecto(S, c.hilo, 'vino un dron y pasó de largo'); for (const p of S.J) if (viva(p) && (c.juntos || p.k === c.blanco)) nota(S, p.k, 'El zumbido se aleja.', 'bien'); }
  if (!S.J.some(viva)) acaba(S);
  return true;
}

/* ---------- el paso de una fase a otra ---------- */
export function listo(S, k) {
  const p = S.J[k]; if (S.fin || S.fase === 'chuika' || !viva(p) || p.listo) return false;
  if (S.fase === 'ruta' && !p.orden) return false; if (S.fase === 'encuentro' && p.suceso && !p.suceso.op) return false;
  p.listo = true; if (S.J.every(q => !viva(q) || q.listo)) sigue(S); return true;
}
function sigue(S) {
  for (const p of S.J) p.listo = false;
  if (S.fase === 'escucha') { S.fase = 'ruta'; for (const p of S.J) if (viva(p) && p.fijo) p.orden = { a: p.pos, modo: 'espera' }; }
  else if (S.fase === 'ruta') movimiento(S); else if (S.fase === 'movimiento') encuentro(S); else if (S.fase === 'encuentro') rastro(S);
  else if (S.fase === 'rastro') { if (S.turno === TURNOS || !S.J.some(viva)) return acaba(S); S.turno++; escucha(S); }
  if (!S.J.some(viva)) { if (S.fase === 'encuentro' || S.fase === 'movimiento') { S.fase = 'rastro'; } if (S.fase !== 'chuika') acaba(S); }
}
export const FINALES = {
  dosSi: ['Los dos en casa', 'Misión cumplida y nadie se ha quedado allí.'], dosNo: ['Vivos, con las manos vacías', 'Mañana mandarán a otros a hacer lo que no hicisteis.'],
  unoSi: ['Vuelve uno', 'La misión salió. En el parte no pone lo que costó.'], unoNo: ['Vuelve uno, y sin nada', 'Nadie pregunta. Eso es lo peor.'],
  nadieSi: ['Salió bien', 'Eso dirán. A ninguno de los dos os lo podrán contar.'], nadieNo: ['Nadie contesta', 'A las siete apagan vuestra frecuencia.'],
};
function acaba(S) {
  S.fase = 'fin'; for (const c of [...S.pend]) vuelve(S, c, true); for (const c of S.pend.filter(c => c.tipo === 'canal')) vuelve(S, c, true); S.pend = [];
  const fuera = S.J.filter(p => p.fuera), clave = (fuera.length === 2 ? 'dos' : fuera.length ? 'uno' : 'nadie') + (S.mision.hecha ? 'Si' : 'No');
  for (const h of S.hilos) if (h.clave === 'salir') { const q = S.J[1 - h.quien]; if (!q.fuera) efecto(S, h.id, `${NOMBRES[q.k]} se quedó allí`, true); else if (!h.efectos.length) efecto(S, h.id, 'salió con vida'); }
  S.fin = { clave, titulo: FINALES[clave][0], texto: FINALES[clave][1], quien: S.J.map(p => p.muerto ? `Muerto en ${L(p.donde || p.pos)}, hora ${p.muerto}` : p.fuera ? (p.herido ? 'Salió herido' : 'Salió') : `Amaneció en ${L(p.pos)}. Desaparecido`), karma: S.J.map(p => p.karma) };
}

/* ---------- lo que ve cada uno ---------- */
export function vista(S, k) {
  const p = S.J[k], base = { k, turno: S.turno, hora: HORAS[S.turno - 1], fase: S.fase, mision: { tipo: S.mision.tipo, ...MISIONES[S.mision.tipo], candidatos: S.mision.candidatos.filter(c => !p.sitioNo.includes(c)), segura: p.sitioSi }, punto: S.M, muerto: !!p.muerto, fuera: !!p.fuera, log: p.log.filter(l => l.txt), listo: p.listo, fin: null };
  if (S.fin) return { ...base, fin: { ...S.fin, hilos: S.hilos.filter(h => h.efectos.length || h.clave === 'dilema').map(({ turno, quien, txt, contado, clave, efectos }) => ({ turno, quien, txt, contado, clave, efectos })), mision: !!S.mision.hecha } };
  if (p.muerto) return { ...base, log: [], mision: null };
  const j = junto(S), q = S.J[1 - k];
  const v = { ...base, alerta: S.alerta, hecha: !!p.enterado, yo: { pos: p.pos, herido: p.herido, huella: p.huella, estres: p.estres, vendas: p.vendas, sena: !!p.sena, atado: p.atado, callada: p.callada, fijo: !!p.fijo, orden: p.orden, volado: p.volado }, junto: j, companero: j ? { herido: q.herido } : p.seguro ? { muerto: true } : null,
    sabe: p.sabe, cruces: cruces(p), mensajes: p.listo ? [] : mensajes(S, k), opciones: opciones(S, k), paso: S.fase === 'movimiento' ? p.paso && (({ cae, ...r }) => ({ ...r, caigo: cae === k }))(p.paso) : null, suceso: null, chuika: null };
  if (p.suceso && (S.fase === 'encuentro' || S.fase === 'rastro')) { const c = SUCESOS[p.suceso.carta]; v.suceso = { tipo: p.suceso.tipo, titulo: c.t, texto: c.x, op: p.suceso.op || null, res: p.suceso.res?.txt || (p.suceso.op && p.suceso.tipo === 'mision' ? 'Decidido. A la de tres.' : null), opciones: Object.entries(c.o).map(([id, [n, paga]]) => ({ id, n, paga })) }; if (p.suceso.tipo === 'mision') v.suceso.prob = probMision(S); }
  if (S.fase === 'chuika') { const c = S.chuika; if (!c.juntos && c.blanco !== k && !(k === 1 && c.video)) { v.fase = 'rastro'; v.listo = true; v.mensajes = []; return v; } v.chuika = { soyBlanco: c.juntos || c.blanco === k, video: k === 1 && c.video, juntos: c.juntos, oigo: c.juntos || c.blanco === k, puedoAvisar: k === 1 && !c.juntos && c.blanco === 0 && !c.dichos, dicho: k === 1 ? c.dichos : 0 }; }
  return v;
}
