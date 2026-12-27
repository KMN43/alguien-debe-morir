// La pantalla de la escena: botones, dedos y cámara. Variante A · Modos del boceto. Lo que pasa en el terreno está en mundo.js.
import { suelo as campo } from './fortificaciones-pintor.js';
import { luzDe, particulas } from './war-assets-temas.js';
import { alPerder } from './vehiculos-3d.js';
import { AMBIENTES, CENTRO, W, H, PPM } from './escena-terreno.js';
import { Mundo, REJA } from './escena-mundo.js';
import { Vehiculo, LADO, CX, CY } from './escena-vehiculo.js';
import { VEHICULOS, ARMAS_FUERA, EXPLOSIONES, fuera, rumbo, ejes } from './escena-reglas.js';
const $ = i => document.getElementById(i), P = new URLSearchParams(location.search), CALMA = matchMedia('(prefers-reduced-motion: reduce)'), ancho = () => innerWidth >= 900, ARRASTRA = P.get('avance') === 'arrastrar',   // las dos maneras de mandar avanzar: con su botón o, con ?avance=arrastrar, tirando del carro
  MODO = { colocar: 'Colocar', ...(!ARRASTRA && { avanzar: 'Avanzar' }), disparar: 'Disparar', mirar: 'Mirar' }, COLOR = { normal: '#b9b07a', ceniza: '#dfe1e8', oxido: '#dd8644' };
const LARGO = 420, QUIETO = 10, LEJOS = 26;   // ms para que cuente como mantener; px que puede temblar el dedo; px desde el centro para empezar a girar
const ICO = {
  vuelve: '............|.....##.....|....##......|...##.......|..##........|.##########.|.##########.|..##........|...##.......|....##......|.....##.....|............',
  dia: '.....##.....|.#...##...#.|..#......#..|....####....|...######...|##.######.##|##.######.##|...######...|....####....|..#......#..|.#...##...#.|.....##.....',
  noche: '....####....|..####......|.####.......|.###........|####........|####........|####.......#|#####.....##|.######..##.|.##########.|..########..|....####....',
  colocar: '.....##.....|.....##.....|.....##.....|..########..|...######...|....####....|.....##.....|............|##........##|##........##|############|############',
  avanzar: '.....##.....|....####....|...######...|..########..|.....##.....|.....##.....|............|.##......##.|............|.##......##.|............|.##......##.',
  disparar: '.....##.....|.....##.....|...######...|..##.##.##..|.##......##.|####.##.####|####.##.####|.##......##.|..##.##.##..|...######...|.....##.....|.....##.....',
  mirar: '............|............|...######...|.##......##.|##...##...##|#...####...#|#...####...#|##...##...##|.##......##.|...######...|............|............',
  ametralladora: '............|.#...#...#..|###.###.###.|###.###.###.|###.###.###.|............|###.###.###.|###.###.###.|###.###.###.|###.###.###.|###.###.###.|............',
  canon: '.....##.....|....####....|....####....|...######...|...######...|...######...|............|...######...|...######...|...######...|...######...|..########..',
  fusil: '............|............|............|.....##.....|....####....|....####....|....####....|............|....####....|....####....|....####....|............',
  canonHE: '.....##.....|....####....|...######...|...#....#...|...######...|...######...|............|...######...|...######...|...######...|...######...|..########..',
  carro: '.....##.....|.....##.....|.....##.....|.....##.....|...######...|...######...|.....##.....|.....##.....|.....##.....|.....##.....|...#.##.#...|...######...',
  carroHE: '.....##.....|....####....|...######...|..########..|..#......#..|..########..|..########..|..#......#..|..########..|..########..|............|..########..',
  cohete: '.....##.....|....####....|...######...|..########..|...######...|....####....|....####....|....####....|...######...|.##########.|.##.####.##.|.##..##..##.',
  limpia: '..........##|.........##.|........##..|.......##...|......##....|...####.....|..######....|.#######....|########....|#.##.###....|#.#..##.....|..#..#......',
  quita: '....####....|############|############|............|.##########.|.##.#..#.##.|.##.#..#.##.|.##.#..#.##.|.##.#..#.##.|.##.#..#.##.|.##########.|..########..' };
const dib = s => `<svg viewBox="0 0 12 12" aria-hidden="true">${s.split('|').map((f, y) => [...f.matchAll(/#+/g)].map(m => `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1"/>`).join('')).join('')}</svg>`;
const E = { amb: Math.max(0, AMBIENTES.findIndex(a => a.id === P.get('amb'))), modo: 'colocar', cosa: 't90', cosas: { colocar: 't90', avanzar: '', disparar: '', mirar: '' }, mandado: null, flecha: null, tirador: null, edita: null, ang: 60, nuevo: null, z: 3, x: 318 + CENTRO[0] * PPM, y: 214 + CENTRO[1] * PPM, ms: [] };
let M, d, img, trozo = null, falta = true, voz = 0, rotulo = null;
const lienzo = $('lienzo'), g = lienzo.getContext('2d'), RED = {};

// ---- cámara ---- E.x, E.y: el píxel del terreno que queda en el centro; E.z: píxeles de pantalla por píxel del dibujo
const zMin = () => Math.max(1, innerWidth / W, innerHeight / H);
function encaja() { E.z = Math.max(zMin(), Math.min(Math.max(7, zMin()), E.z)); const a = innerWidth / E.z / 2, b = innerHeight / E.z / 2; E.x = Math.max(a, Math.min(W - a, E.x)); E.y = Math.max(b, Math.min(H - b, E.y)); }
const enPantalla = (x, y) => [(x - E.x) * E.z + innerWidth / 2, (y - E.y) * E.z + innerHeight / 2], enTerreno = (x, y) => [(x - innerWidth / 2) / E.z + E.x, (y - innerHeight / 2) / E.z + E.y];
function acerca(z, cx = innerWidth / 2, cy = innerHeight / 2) { const [X, Y] = enTerreno(cx, cy), antes = E.z; E.z = z; encaja(); if (E.z === antes) return; E.x = X - (cx - innerWidth / 2) / E.z; E.y = Y - (cy - innerHeight / 2) / E.z; encaja(); hojas(); }
// el trozo que se dibuja: lo que se ve y un poco más, para no repetirlo a cada paso al mover
function ventana() { const x0 = Math.max(0, Math.floor((E.x - innerWidth / E.z / 2) / REJA) * REJA), y0 = Math.max(0, Math.floor((E.y - innerHeight / E.z / 2) / REJA) * REJA), w = Math.min(W - x0, (Math.ceil(innerWidth / E.z / REJA) + 1) * REJA), h = Math.min(H - y0, (Math.ceil(innerHeight / E.z / REJA) + 1) * REJA); return { x0, y0, w, h }; }

// ---- un fotograma ----
let ant = 0, debe = 0, aireT = -9;
function cuadro(ahora) { requestAnimationFrame(cuadro); const dt = Math.min(.1, (ahora - ant) / 1000); ant = ahora; const a = M.activo(); debe += dt; if (a !== 1 || debe >= .038) { pasa(a ? Math.min(.1, debe) : 0); debe = 0; } aire(ahora / 1000); }
function pasa(dt) { const h = performance.now(), activo = M.activo(); if (dt) M.avanza(dt); encaja(); const v = ventana(), otro = !trozo || v.x0 !== trozo.x0 || v.y0 !== trozo.y0 || v.w !== trozo.w || v.h !== trozo.h, cambia = M.prepara();
  if (activo || cambia || otro || falta) { if (!trozo || v.w !== trozo.w || v.h !== trozo.h) { lienzo.width = v.w; lienzo.height = v.h; img = g.createImageData(v.w, v.h); d = img.data; } trozo = v; const zonas = M.zonas(v.x0, v.y0, v.w, v.h), todo = otro || falta || !zonas, paso = Math.min(.05, dt || 1 / 60); falta = false; if (todo) { M.pinta(d, v.x0, v.y0, v.w, v.h, paso); g.putImageData(img, 0, 0); } else for (const [a, b, c, e] of zonas) { const T = g.createImageData(c - a, e - b); M.pinta(T.data, v.x0 + a, v.y0 + b, c - a, e - b, paso); g.putImageData(T, a, b); } E.ms.push(performance.now() - h); if (E.ms.length > 600) E.ms.shift(); }
  const [sx, sy] = CALMA.matches ? [0, 0] : M.sacudida(), [X, Y] = enPantalla(trozo.x0, trozo.y0); lienzo.style.transform = `translate(${Math.round(X) + sx * E.z}px,${Math.round(Y) + sy * E.z}px) scale(${E.z})`; encima(); }
// lo que hay en el aire: luz rasante con Óxido; copos o polvo
function hojas() { const { tema, noche } = AMBIENTES[E.amb], L = $('luz'), A = $('aire'), w = Math.ceil(innerWidth / E.z), h = Math.ceil(innerHeight / E.z); L.hidden = tema !== 'oxido'; A.hidden = tema === 'normal'; if (tema === 'oxido') { L.width = w; L.height = h; L.getContext('2d').putImageData(new ImageData(luzDe(w, h, tema, noche), w, h), 0, 0); } if (tema !== 'normal') { A.width = w; A.height = h; aireT = -9; } for (const c of [L, A]) { c.style.width = w * E.z + 'px'; c.style.height = h * E.z + 'px'; } }
function aire(t) { const { tema, noche } = AMBIENTES[E.amb], A = $('aire'); if (tema === 'normal' || t - aireT < 1 / 15 || (CALMA.matches && aireT > 0)) return; aireT = t; const q = A.getContext('2d'); q.clearRect(0, 0, A.width, A.height); particulas(q, A.width, A.height, CALMA.matches ? 0 : t, tema, noche, 8); }

// ---- lo que va encima ----
const pon = (e, x, y) => { e.style.left = x + 'px'; e.style.top = y + 'px'; };
function encima() { const v = E.edita?.v || E.tirador, s = $('elegido'); s.hidden = !v; if (v) { const [x, y] = enPantalla(v.px, v.py - 3); pon(s, x, y); s.style.width = Math.max(60, 42 * E.z) + 'px'; s.style.height = Math.max(56, 38 * E.z) + 'px'; }
  const m = $('morro'), q = $('quita'); m.hidden = !E.edita; q.hidden = !E.edita || E.edita.gira; if (E.edita) { const [ux, uy] = ejes(v.o.ang), [x, y] = enPantalla(v.px, v.py), R = Math.max(44, 29 * E.z), [mx, my] = [x + ux * R, y + uy * R]; pon(m, mx, my); const abajo = $('abajo').getBoundingClientRect().top - 36, alto = 19 * E.z + 40; let qx = x, qy = y + alto; if (qy > abajo || Math.hypot(qx - mx, qy - my) < 50) qy = y - 3 * E.z - alto; if (qy < 90 || Math.hypot(qx - mx, qy - my) < 50) { qy = y; qx = x + (x > innerWidth / 2 ? -1 : 1) * (21 * E.z + 40); } pon(q, Math.max(34, Math.min(innerWidth - 34, qx)), Math.max(94, Math.min(abajo, qy))); }
  const f = E.flecha, S = E.mandado?.marcha, a = $('meta'), b = $('guia'), al = f ? [f.x, f.y] : S && !S.parar ? enPantalla(S.meta[0] * PPM, S.meta[1] * PPM) : null; a.hidden = !al; b.hidden = !f; if (al) pon(a, ...al); if (f) { const [x, y] = enPantalla(f.v.px, f.v.py); pon(b, x, y); b.style.width = Math.hypot(f.x - x, f.y - y) + 'px'; b.style.transform = `rotate(${Math.atan2(f.y - y, f.x - x)}rad)`; }
  const r = $('dano'); if (rotulo && performance.now() > rotulo.hasta) rotulo = null; r.hidden = !rotulo; if (rotulo) pon(r, ...enPantalla(rotulo.x, rotulo.y)); }
function dice(x, y, t) { rotulo = { x, y, hasta: performance.now() + 2000 }; $('dano').textContent = t; $('dano').style.color = t === 'Destruido' ? '#ff8d7e' : t === 'Inmovilizado' || t === 'Derrumbada' ? 'var(--amarillo)' : 'var(--crema)'; }
const deEl = (v, t) => dice(v.px, v.py - 20, t), di = (t, dura = 1500) => { clearTimeout(voz); $('voz').textContent = t; $('voz').hidden = !t; voz = setTimeout(() => $('voz').hidden = true, dura); };

// ---- botones ----
const cara = k => k in VEHICULOS ? `<canvas width="${ancho() ? 40 : 30}" height="28" data-m="${k}" style="width:${ancho() ? 80 : 60}px"></canvas><small>${VEHICULOS[k].nombre}</small>` : k in EXPLOSIONES ? `<img src="${new URL(`explosion-${k}.png`, import.meta.url)}" width="40" height="40" alt="" draggable="false">` : dib(ICO[k]) + (MODO[k] ? `<small>${MODO[k]}</small>` : ''), boton = (k, si, nombre) => `<button data-k="${k}" aria-pressed="${si}" aria-label="${nombre}" title="${nombre}">${cara(k)}</button>`;
const nombre = k => (VEHICULOS[k] || EXPLOSIONES[k])?.nombre || ARMAS_FUERA[k];
function botones() { const A = AMBIENTES[E.amb]; $('ambiente').innerHTML = dib(ICO[A.noche ? 'noche' : 'dia']) + `<i style="background:${COLOR[A.tema]}"></i>`; $('ambiente').setAttribute('aria-label', `Ambiente: ${A.nombre}. Cambiar`);
  const l = E.modo === 'colocar' ? Object.keys(VEHICULOS) : E.modo === 'disparar' ? [...Object.keys(ARMAS_FUERA), ...Object.keys(EXPLOSIONES)] : []; $('cosas').className = 'fila' + (E.modo === 'disparar' ? ' tiros' : ''); $('cosas').hidden = !l.length; $('cosas').innerHTML = l.map(k => (k === 'mortero' ? '<i></i>' : '') + boton(k, E.cosa === k, nombre(k))).join(''); $('modos').innerHTML = Object.keys(MODO).map(k => boton(k, E.modo === k, MODO[k])).join(''); $('campo').className = E.modo === 'mirar' ? 'mira' : ''; for (const m of document.querySelectorAll('canvas[data-m]')) retrato(m); }
// la cara de cada vehículo, sacada del motor una sola vez
function retrato(m) { const k = m.dataset.m; if (!RED[k]) { const v = new Vehiculo({ id: 'cara', modelo: k, px: CX, py: CY, ang: 60, molde: 2, terreno: { amb: AMBIENTES[0], trozo: (x, y, w, h) => ({ w, h, z: new Float32Array(w * h) }) } }), f = campo(LADO, LADO, 'caliza', 5, 1 / PPM); v.dibuja(0, false); for (let i = 0; i < LADO * LADO; i++) for (let c = 0; c < 3; c++) f[i * 4 + c] = v.vista.mat[i] ? v.buf[i * 4 + c] : f[i * 4 + c] * v.buf[i * 4 + c] / 255; v.tira(); RED[k] = new ImageData(f, LADO, LADO); } m.getContext('2d').putImageData(RED[k], Math.round(m.width / 2 - CX - (k === 'ural' ? 0 : 3)), Math.round(m.height / 2 - CY + 4)); }
const anda = v => v.modelo === 't90' && !v.golpe, suelta = () => { E.tirador = null; cierra(); };
$('cosas').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; suelta(); E.cosa = E.modo === 'disparar' && E.cosa === k ? '' : k; if (E.modo === 'colocar') E.cosas.colocar = k; botones(); if (E.cosa) di(nombre(k)); };
$('modos').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; const v = E.tirador; suelta(); E.modo = k; E.cosa = E.cosas[k];
  // el carro elegido sigue elegido entre «Avanzar» y «Disparar»; y si solo hay un T-90 que pueda andar, «Avanzar» ya lo elige
  if (k === 'avanzar') { const l = M.lista.filter(anda); E.tirador = l.includes(v) ? v : l.length === 1 ? l[0] : null; } else if (k === 'disparar' && v && !v.destruido) E.tirador = v;
  botones(); di(k === 'disparar' ? (E.tirador ? 'Toca un punto y dispara' : 'Elige un arma o toca un carro') : k === 'avanzar' ? (E.tirador ? 'Toca un punto y avanza' : 'Toca un T-90') : MODO[k], k === 'disparar' || k === 'avanzar' ? 2600 : 1500); };
$('ambiente').onclick = () => { E.amb = (E.amb + 1) % AMBIENTES.length; botones(); di(AMBIENTES[E.amb].nombre); clearTimeout(E.espera); E.espera = setTimeout(() => { M.ambiente(AMBIENTES[E.amb]); hojas(); falta = true; }, 30); };
// limpiar no se puede deshacer: el primer toque lo pone en rojo y el segundo limpia
const calma = () => { clearTimeout(E.seguro); E.seguro = 0; $('limpia').className = ''; };
$('limpia').onclick = () => { if (!E.seguro) { $('limpia').className = 'accion'; di('Toca otra vez para limpiar todo', 3000); E.seguro = setTimeout(calma, 3000); return; } calma(); di('Limpiando…'); E.edita = E.tirador = E.mandado = E.flecha = rotulo = null; setTimeout(() => { M.limpia(); falta = true; di('Limpio'); }, 30); };
$('quita').onclick = () => { const v = E.edita?.v; if (!v) return; E.edita = null; if (E.tirador === v) E.tirador = null; M.quita(v); };

// ---- dedos y ratón ----
const cercano = (px, py) => { const x = px / PPM, y = py / PPM + .8; return M.lista.map(v => [fuera(v.rect, x, y), v]).filter(q => q[0] < Math.max(.6, 10 / E.z / PPM)).sort((a, b) => a[0] - b[0])[0]?.[1]; };
function cierra() { if (E.edita?.gira || E.edita?.nuevo) M.acabaGiro(E.edita.v); E.edita = null; }
function edita(v) { M.para(v); E.tirador = null; rotulo = null; E.edita = { v, gira: false }; }
function hazlo(cx, cy) { const [x, y] = enTerreno(cx, cy); if (x < 0 || y < 0 || x >= W || y >= H) return; const v = cercano(x, y);
  if (ARRASTRA && v?.marcha && !v.marcha.parar && E.modo !== 'mirar' && (E.modo === 'colocar' || !E.cosa)) { M.para(v); return deEl(v, 'Alto'); }
  if (E.modo === 'colocar') { const q = M.coloca(E.cosa, x / PPM, y / PPM, E.ang); if (q === 'ocupado') dice(x, y - 8, 'Aquí no cabe'); else if (q === 'lleno') di('No caben más vehículos'); return; }
  if (E.modo === 'avanzar') { const s = E.tirador; if (v && v === s) { if (v.marcha && !v.marcha.parar) { M.para(v); deEl(v, 'Alto'); } else E.tirador = null; return; } if (v && anda(v)) { E.tirador = v; return; } if (s) return manda(s, x, y); return v ? deEl(v, v.modelo === 't90' ? M.avance(v, x, y) : 'Este no avanza') : di('Toca un T-90', 2600); }
  if (E.modo !== 'disparar') return; if (E.cosa in EXPLOSIONES) { M.estalla(E.cosa, x, y); return; } if (E.cosa) { M.desdeFuera(E.cosa, x, y); return; }
  if (E.tirador) { if (v === E.tirador) { E.tirador = null; return; } const no = M.apunta(E.tirador, x, y); if (no) deEl(E.tirador, no); return; }
  if (!v) return di('Elige un arma o toca un carro', 2600); if (!v.arma3) return deEl(v, 'Sin torreta'); if (v.destruido) return deEl(v, 'Destruido'); E.tirador = v; }
function manda(v, x, y) { const no = M.avance(v, x, y); if (no) deEl(v, no); else E.mandado = v; }
// colocar y orientar: al pulsar en un sitio libre y arrastrar, el vehículo aparece y mira hacia el dedo; al soltar se queda. Un toque suelto lo pone como el último
function orienta(cx, cy) { const [x, y] = enTerreno(cx, cy); if (x < 0 || y < 0 || x >= W || y >= H) return false; const v = M.coloca(E.cosa, x / PPM, y / PPM, E.ang, true); if (typeof v === 'string') { v === 'lleno' ? di('No caben más vehículos') : dice(x, y - 8, 'Aquí no cabe'); return false; } rotulo = null; E.edita = { v, gira: true, nuevo: true }; return true; }
const dedos = new Map(), C = $('campo'); let andado = 0, sep = 0, z0 = 3, varios = false, espera = 0, desde = null;
C.onpointerdown = e => { if (e.button > 0) return; try { C.setPointerCapture(e.pointerId); } catch {} dedos.set(e.pointerId, [e.clientX, e.clientY]); clearTimeout(espera);
  if (dedos.size === 1) { andado = 0; varios = false; desde = [e.clientX, e.clientY]; const q = [e.clientX, e.clientY]; if (!E.edita) espera = setTimeout(() => { const v = dedos.size === 1 && andado < QUIETO && cercano(...enTerreno(...q)); if (v) { edita(v); E.edita.recien = true; } }, LARGO); } else { varios = true; E.flecha = null; if (E.edita?.nuevo) { M.quita(E.edita.v); E.edita = null; } if (E.edita?.gira) { M.acabaGiro(E.edita.v); E.edita.gira = false; } const l = [...dedos.values()]; sep = Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) || 1; z0 = E.z; } };
C.onpointermove = e => { const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; andado += Math.hypot(dx, dy); dedos.set(e.pointerId, [e.clientX, e.clientY]); const l = [...dedos.values()];
  if (E.flecha && l.length === 1 && !varios) { E.flecha.x = e.clientX; E.flecha.y = e.clientY; return; }
  if (ARRASTRA && l.length === 1 && !varios && !E.edita && E.modo !== 'mirar' && desde && andado >= QUIETO) { const v = cercano(...enTerreno(...desde)); if (v && anda(v)) { desde = null; clearTimeout(espera); E.flecha = { v, x: e.clientX, y: e.clientY }; return; } }
  if (l.length === 1 && !varios && !E.edita && E.modo === 'colocar' && desde && andado >= QUIETO) { const q = desde; desde = null; clearTimeout(espera); if (!orienta(...q)) return; }
  if (l.length === 1 && !varios && E.edita) { const v = E.edita.v, [x, y] = enPantalla(v.px, v.py); if (andado >= QUIETO && Math.hypot(e.clientX - x, e.clientY - y) > LEJOS) { if (!E.edita.gira) { E.edita.gira = true; M.empiezaGiro(v); } M.gira(v, Math.round(rumbo(x, y, e.clientX, e.clientY) / 3) * 3); } return; }
  if (l.length === 1 && (andado < QUIETO || varios || E.modo !== 'mirar')) return; if (l.length > 2) return;
  if (l.length === 2) { const s = Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]), z = Math.round(z0 * s / sep); if (z !== E.z && Math.abs(z0 * s / sep - E.z) > .7) acerca(z, (l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2); }
  E.x -= dx / E.z / l.length; E.y -= dy / E.z / l.length; encaja(); C.classList.add('mueve'); };
C.onpointerup = C.onpointercancel = e => { if (!dedos.delete(e.pointerId)) return; clearTimeout(espera); if (dedos.size) return; C.classList.remove('mueve'); const toque = !varios && andado < QUIETO && e.type === 'pointerup';
  if (E.flecha) { const f = E.flecha; E.flecha = null; if (e.type === 'pointerup' && !varios) { const [x, y] = enTerreno(f.x, f.y); if (cercano(x, y) === f.v) { M.para(f.v); return; } manda(f.v, x, y); } return; }
  if (E.edita?.nuevo) { const v = E.edita.v; E.ang = v.o.ang; M.acabaGiro(v); E.edita = null; return; } if (E.edita) { if (E.edita.gira) { M.acabaGiro(E.edita.v); E.edita.gira = false; } else if (toque && !E.edita.recien) cierra(); if (E.edita) E.edita.recien = false; return; } if (toque) hazlo(e.clientX, e.clientY); };
C.onwheel = e => { e.preventDefault(); const t = performance.now(); if (t - (E.rueda || 0) < 90) return; E.rueda = t; acerca(E.z + (e.deltaY < 0 ? 1 : -1), e.clientX, e.clientY); };
addEventListener('contextmenu', e => e.preventDefault()); let era = ancho(); addEventListener('resize', () => { encaja(); hojas(); falta = true; if (ancho() !== era) { era = ancho(); botones(); } });

// ---- arranque ----
$('vuelve').innerHTML = dib(ICO.vuelve); $('quita').innerHTML = dib(ICO.quita); $('limpia').innerHTML = dib(ICO.limpia);
await document.fonts.load("20px 'ADM Pixel'").catch(() => {}); await new Promise(r => setTimeout(r, 30));
try { M = new Mundo({ amb: AMBIENTES[E.amb], avisa: (q, x) => { if (q === 'dano') { deEl(x.v, x.estado); if (E.tirador === x.v && (x.v.destruido || (E.modo === 'avanzar' && x.v.golpe))) E.tirador = null; } else if (q === 'marcha') deEl(x.v, x.estado); else dice(x.x * PPM, x.y * PPM - 12, 'Derrumbada'); } }); botones(); hojas(); alPerder(() => di('La tarjeta gráfica se ha parado: recarga la página', 1e9)); $('voz').hidden = true; window.ESCENA = { trozo: () => trozo, M, E, pasa, enPantalla, enTerreno, acerca }; requestAnimationFrame(t => { ant = t; cuadro(t); }); }
catch (e) { console.error(e); di('Este navegador no puede dibujar los vehículos (hace falta WebGL)', 1e9); }
