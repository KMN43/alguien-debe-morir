// El tablero de dibujo: gestos, zoom, deshacer y reparto de cuadros entre obreros. El entramado lo calcula war-assets-trazado.js
import { TAM, PPM, LADO, NX, NY, LINEAS, POSICIONES, construye, rasgos, cuadros, encargo, cuece, tocado, cerca, explosion } from './war-assets-trazado.js';
import { suelo as campo } from './fortificaciones-pintor.js';
import { TIPOS } from './explosiones-recetas.js';
import { pintaNoche, pintaCuerpo, pintaBrillo } from './explosiones-pintor.js';
import { tine, tineNoche, cubre, TONOS } from './war-assets-temas.js';
const W = TAM[0] * PPM, H = TAM[1] * PPM, CLAVE = 'war-assets-dibujo', MAX = 160, lim = (v, a, b) => Math.max(a, Math.min(b, v));
// caja: donde va; op(): { suelo, tema, agua, noche, frente, auto, viento: [x, y] m/s, vel, calma }; obrero: dirección del trabajador; cambia(): algo se ha puesto o quitado; avisa(texto)
export function tablero(caja, { op, obrero, cambia, avisa }) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), guia = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), hilo = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); cv.width = W; cv.height = H; guia.setAttribute('viewBox', `0 0 ${TAM[0]} ${TAM[1]}`); guia.append(hilo); caja.append(cv, guia);
  let els = [], pila = [], plan = null, viejos = new Map(), tierra = null, sello = '', util = 'combate', vivo = null, foco = [TAM[0] / 2, TAM[1] / 2], V = null, num = 1;
  try { const j = JSON.parse(localStorage[CLAVE] || '[]'); if (Array.isArray(j)) els = j.filter(e => Number.isInteger(e?.id) && (e.t === 'impacto' ? TIPOS[e.tipo] && Number.isFinite(e.x + e.y + e.semilla) : e.t === 'pieza' ? POSICIONES[e.tipo] && Number.isFinite(e.x + e.y) : LINEAS[e.clase] && e.raw?.length > 1 && e.raw.every(p => Number.isFinite(p[0] + p[1])))).slice(0, MAX); } catch {}
  num = Math.max(0, ...els.map(e => e.id)) + 1; const guarda = () => { try { localStorage[CLAVE] = JSON.stringify(els); } catch {} };

  // ---- lo que se ve: el terreno se guarda siempre de día (dia) y aquí se le echa la noche y las explosiones en marcha ----
  const dia = new Uint8ClampedArray(W * H * 4); let ex = [], ult = 0, zona = '', eraNoche = null, bomba = 'mortero';   // ex: { id, rec, x, y (píxeles), t, fija }
  const trozo = (x, y, w, h) => { const d = new Uint8ClampedArray(w * h * 4); for (let j = 0; j < h; j++) { const i = ((y + j) * W + x) * 4; d.set(dia.subarray(i, i + w * 4), j * w * 4); } return d; };
  function muestra(x = 0, y = 0, w = W, h = H) { const o = op(), d = trozo(x, y, w, h); if (o.noche) { pintaNoche(d, w, h, []); tineNoche(d, o.tema); } g.putImageData(new ImageData(d, w, h), x, y); }
  function cuadro(a) { if (!ex.length) return; requestAnimationFrame(cuadro); if (a - ult < 32) return; const o = op(), dt = Math.max(0, Math.min(.1, (a - ult) / 1000)) * (o.vel || 1); ult = a; let acaba = false;
    for (const q of ex) { q.t += dt; if (q.t > q.rec.fin && !q.fija) q.fija = acaba = true; } if (acaba) pon(); if (!pend.size && !fuego.size) ex = ex.filter(q => !q.fija); if (!ex.length || !V) { zona = ''; muestra(); return; }
    const m = v => Math.floor(v / 4) * 4, x0 = lim(m(-V.x / V.z), 0, W - 4), y0 = lim(m(-V.y / V.z), 0, H - 4), x1 = lim(m((caja.clientWidth - V.x) / V.z) + 4, x0 + 4, W), y1 = lim(m((caja.clientHeight - V.y) / V.z) + 4, y0 + 4, H), w = x1 - x0, h = y1 - y0, z = [x0, y0, x1, y1].join(); if (z !== zona) { zona = z; muestra(); }   // solo se anima lo que se ve; en múltiplos de 4, para que la trama no baile
    const d = trozo(x0, y0, w, h), l = ex.map(q => ({ rec: q.rec, x: q.x - x0, y: q.y - y0, t: q.t })), e = { ppm: PPM, estilo: 'altura', suelo: o.suelo, viento: o.viento, noche: o.noche, tono: TONOS[o.tema] }, r = pintaCuerpo(d, w, h, l, e); if (o.noche) { pintaNoche(d, w, h, r.luces); tineNoche(d, o.tema); } pintaBrillo(d, w, h, l, r.calientes, e); g.putImageData(new ImageData(d, w, h), x0, y0); }
  function explota(x, y) { const e = { id: num++, t: 'impacto', tipo: bomba, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, semilla: Math.floor(Math.random() * 1e9) }; apunta(); els = [...els, e];
    if (!op().calma) { const vivas = ex.filter(q => !q.fija); if (vivas.length > 7) vivas[0].fija = true; ex.push({ id: e.id, rec: explosion(e.tipo, e.semilla), x: e.x * PPM, y: e.y * PPM, t: 0, fija: false }); if (ex.length === 1) { ult = performance.now(); zona = ''; requestAnimationFrame(cuadro); } } hecho(); }

  // ---- cocina: cada cuadro va a un obrero libre; si uno cambia mientras se cuece, se repite ----
  const pend = new Set(), fuego = new Set(), libres = []; let solo = false, vez = 0;
  const llega = ({ k, o, vez: v }) => { fuego.delete(k); if (v !== vez) { pend.add(k); return; } const n = LADO * PPM, x = k % NX * n, y = Math.floor(k / NX) * n; for (let j = 0; j < n; j++) dia.set(o.subarray(j * n * 4, (j + 1) * n * 4), ((y + j) * W + x) * 4); if (!ex.length) muestra(x, y, n, n); };
  const enCasa = () => { if (solo) return; solo = true; for (const k of fuego) pend.add(k); fuego.clear(); reparte(); };   // sin obreros se cuece aquí, de uno en uno
  for (let i = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); i > 0; i--) try { const w = new Worker(obrero, { type: 'module' }); w.onmessage = e => { llega({ ...e.data, vez: w.vez }); libres.push(w); reparte(); }; w.onerror = enCasa; libres.push(w); } catch { solo = true; }
  const saca = () => { let b = -1, bd = 1e9; for (const k of pend) { if (fuego.has(k)) continue; const d = Math.hypot((k % NX + .5) * LADO - foco[0], (Math.floor(k / NX) + .5) * LADO - foco[1]); if (d < bd) { bd = d; b = k; } } if (b >= 0) { pend.delete(b); fuego.add(b); } return b; };
  let turno = 0; function reparte() { if (solo) { if (!turno && pend.size) turno = setTimeout(() => { turno = 0; const k = saca(); if (k >= 0) llega({ ...cuece(encargo(plan, k, tierra, op().tema)), vez }); reparte(); }, 0); return; }
    while (libres.length) { const k = saca(); if (k < 0) return; const w = libres.pop(), q = encargo(plan, k, tierra, op().tema); w.vez = vez; w.postMessage(q, [q.d.buffer]); } }
  function pon() { const o = op(), s = [o.suelo, o.tema, o.agua].join(), todo = s !== sello; if (todo) tierra = cubre(campo(W, H, o.suelo, 5), W, H, o.tema);
    plan = construye(vivo ? [...els, vivo] : els, { ...o, vivo: vivo?.id, aire: new Set(ex.filter(q => !q.fija).map(q => q.id)) }); const ahora = rasgos(plan); if (todo) { sello = s; vez++; dia.set(tierra); tine(dia, o.tema); viejos = new Map(); } if (todo || eraNoche !== o.noche) { eraNoche = o.noche; muestra(); }
    for (const k of cuadros(viejos, ahora)) pend.add(k); viejos = ahora; reparte(); }
  const hecho = () => { ex = ex.filter(q => els.some(e => e.id === q.id)); if (!ex.length) { zona = ''; muestra(); } guarda(); pon(); cambia(); }, apunta = () => { pila.push(els); if (pila.length > 60) pila.shift(); };

  // ---- vista: z, píxeles de pantalla por píxel del terreno ----
  const zmin = () => Math.max(caja.clientWidth / W, caja.clientHeight / H), aplica = () => { const cw = caja.clientWidth, ch = caja.clientHeight, w = W * V.z, h = H * V.z; V.x = w <= cw ? (cw - w) / 2 : lim(V.x, cw - w, 0); V.y = h <= ch ? (ch - h) / 2 : lim(V.y, ch - h, 0); for (const e of [cv, guia]) { e.style.width = w + 'px'; e.style.height = h + 'px'; e.style.transform = `translate(${Math.round(V.x)}px,${Math.round(V.y)}px)`; } };
  const zoom = (z, cx = caja.clientWidth / 2, cy = caja.clientHeight / 2, wx = (cx - V.x) / V.z, wy = (cy - V.y) / V.z) => { V.z = lim(z, zmin(), 14); V.x = cx - wx * V.z; V.y = cy - wy * V.z; aplica(); };
  let mide = ''; function ajusta() { const cw = caja.clientWidth, ch = caja.clientHeight; if (!cw || !ch || mide === cw + 'x' + ch) return; mide = cw + 'x' + ch; if (V) return zoom(V.z); V = { z: 1, x: 0, y: 0 }; zoom(Math.max(cw / (75 * PPM), zmin()), cw / 2, ch / 2, W / 2, H / 2); }
  new ResizeObserver(ajusta).observe(caja);
  const metros = e => { const b = caja.getBoundingClientRect(); return [(e.clientX - b.left - V.x) / V.z / PPM, (e.clientY - b.top - V.y) / V.z / PPM]; }, dentro = p => [lim(p[0], 1, TAM[0] - 1), lim(p[1], 1, TAM[1] - 1)];

  // ---- gestos: un dedo o el botón izquierdo usan la herramienta; dos dedos, el botón derecho o el central mueven ----
  const ps = new Map(); let modo = '', ini = null, pinza = null, espera = 0, espacio = false; const xy = e => { const b = caja.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const dibuja = () => { hilo.setAttribute('points', vivo ? vivo.raw.map(p => p.join()).join(' ') : ''); }, pronto = () => { if (!espera) espera = setTimeout(() => { espera = 0; if (vivo) pon(); }, 70); };
  const suelta = () => { vivo = null; dibuja(); }, agarra = () => { const [a, b] = [...ps.values()], cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; pinza = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: V.z, wx: (cx - V.x) / V.z, wy: (cy - V.y) / V.z }; };
  function anade(e) { for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = dentro(metros(q)), u = vivo.raw.at(-1); if (Math.hypot(p[0] - u[0], p[1] - u[1]) > .4) vivo.raw.push([Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]); } foco = vivo.raw.at(-1); dibuja(); pronto(); }
  caja.addEventListener('pointerdown', e => { if (e.target.closest('button') || !V) return; e.preventDefault(); try { caja.setPointerCapture(e.pointerId); } catch {} ps.set(e.pointerId, xy(e));
    if (ps.size > 1) { if (vivo) { suelta(); pon(); } modo = 'pinza'; agarra(); return; } ini = { ...xy(e), vx: V.x, vy: V.y };
    if (e.button > 0 || espacio || util === 'mover') modo = 'mueve'; else if (LINEAS[util]) { if (els.length >= MAX) { modo = 'mueve'; avisa('No caben más: borra algo antes'); return; } modo = 'traza'; vivo = { id: num, t: 'linea', clase: util, raw: [dentro(metros(e)).map(v => Math.round(v * 100) / 100)] }; } else modo = 'toque'; caja.classList.toggle('mueve', modo === 'mueve'); });
  caja.addEventListener('pointermove', e => { if (!ps.has(e.pointerId)) return; const p = xy(e); ps.set(e.pointerId, p); if (modo === 'pinza' && ps.size > 1) { const [a, b] = [...ps.values()]; zoom(pinza.z * Math.hypot(a.x - b.x, a.y - b.y) / pinza.d, (a.x + b.x) / 2, (a.y + b.y) / 2, pinza.wx, pinza.wy); return; }
    if (modo === 'toque' && Math.hypot(p.x - ini.x, p.y - ini.y) > 9) modo = 'mueve'; if (modo === 'mueve') { V.x = ini.vx + p.x - ini.x; V.y = ini.vy + p.y - ini.y; aplica(); } if (modo === 'traza') anade(e); });
  const fin = (e, vale) => { if (!ps.delete(e.pointerId)) return; caja.classList.remove('mueve'); if (modo === 'pinza') { if (ps.size > 1) agarra(); else if (!ps.size) modo = ''; else modo = 'espera'; return; } if (ps.size) return; const m = modo; modo = '';
    if (m === 'traza' && vivo) { if (vale) anade(e); const l = vivo; suelta(); let L = 0; for (let i = 1; i < l.raw.length; i++) L += Math.hypot(l.raw[i][0] - l.raw[i - 1][0], l.raw[i][1] - l.raw[i - 1][1]); if (vale && L >= 5) { apunta(); els = [...els, l]; num++; hecho(); } else { pon(); if (vale) avisa('Arrastra para trazar la zanja'); } }
    if (m === 'toque' && vale) toca(...dentro(metros(e))); };
  caja.addEventListener('pointerup', e => fin(e, true)); caja.addEventListener('pointercancel', e => fin(e, false)); caja.addEventListener('contextmenu', e => e.preventDefault());
  caja.addEventListener('wheel', e => { e.preventDefault(); if (!V || modo === 'traza') return; const p = xy(e), paso = lim(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120); zoom(V.z * Math.exp(-paso * (e.ctrlKey ? .01 : .0022)), p.x, p.y); }, { passive: false });
  addEventListener('keydown', e => { if (e.code === 'Space' && caja.clientWidth && !e.target.closest('button,input')) { espacio = true; e.preventDefault(); } }); addEventListener('keyup', e => { if (e.code === 'Space') espacio = false; }); addEventListener('blur', () => { espacio = false; });
  function toca(x, y) { foco = [x, y]; if (util === 'borrar') { const e = tocado(els, plan, x, y, Math.max(2.5, 14 / V.z / PPM)); if (!e) return avisa('Ahí no hay nada tuyo que borrar'); apunta(); els = els.filter(q => q !== e); return hecho(); }
    if (els.length >= MAX) return avisa('No caben más: borra algo antes'); if (util === 'explosion') return explota(x, y); if (util === 'cubierta' && !(cerca(plan.lineas.filter(l => l.e.clase !== 'antitanque'), x, y)?.d < 8)) return avisa('La cubierta va encima de una trinchera');
    apunta(); els = [...els, { id: num++, t: 'pieza', tipo: util, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }]; hecho(); }
  return { pon, ajusta, usa: (u, tipo) => { util = u; if (tipo) bomba = tipo; caja.dataset.util = u; }, acerca: k => V && zoom(V.z * k), deshaz() { if (!pila.length) return; els = pila.pop(); hecho(); }, limpia() { if (!els.length) return; apunta(); els = []; hecho(); },
    get puede() { return { deshacer: !!pila.length, limpiar: !!els.length }; }, get els() { return els; }, get vista() { return V; }, get faltan() { return pend.size + fuego.size; }, get ex() { return ex; }, get solo() { return solo; }, get plan() { return plan; } }; }
