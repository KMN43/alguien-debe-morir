// Junta terreno, vehículos y disparos. Lleva el tiempo, lo que cada impacto provoca y el dibujo de un trozo cualquiera. No sabe de botones ni de dedos.
import { IMPACTOS } from './vehiculos-3d.js';
import { toque, senala, desdeDonde } from './disparos-vehiculo.js';
import { tanda } from './disparos-recorrido.js';
import { cuerpo as cuerpoDisparos, brillo as brilloDisparos } from './disparos-pintor.js';
import { cuerpoFuego, brilloFuego } from './vehiculos-fuego.js';
import { receta } from './explosiones-recetas.js';
import { pintaCuerpo, pintaBrillo } from './explosiones-pintor.js';
import { SUBE } from './fortificaciones-pintor.js';
import { tine, tineNoche } from './war-assets-temas.js';
import { Terreno, W, H, PPM, TAM, cajaDe } from './escena-terreno.js';
import { Vehiculo, LADO, GOLPE } from './escena-vehiculo.js';
import { nueva, ordena, paso, giro, PASO } from './escena-marcha.js';
import { TAMANO, VEHICULOS, MARCHA, ejes, zona, cara, juzga, estadoDe, desgasta, chocan, fuera, sufre, socava, giraHacia, corto, rumbo } from './escena-reglas.js';
export const VIENTO = [2, -1], MARGEN = 5, MAXIMO = 12, ESTALLIDOS = 6, REJA = 16;   // REJA: el trozo dibujado empieza en múltiplos de esto, para que el grano del humo no baile al mover
// La noche de explosiones-pintor.js (pintaNoche), con el mismo resultado pero mucho más rápida: casi todo está sin alumbrar y ahí basta una tabla.
// Solo sirve sin edificios que corten la luz, como aquí
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), OSCURO = [.2, .24, .36].map(f => Uint8ClampedArray.from({ length: 256 }, (_, v) => v * f)); let LUZ = new Float32Array(0);
export function anochece(d, w, h, luces) { const n = w * h; if (LUZ.length < n) LUZ = new Float32Array(n); else LUZ.fill(0, 0, n); const L = LUZ, [r, g, b] = OSCURO;
  for (const [cx, cy, R, I] of luces) { const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(w - 1, cx + R), y1 = Math.min(h - 1, cy + R), RR = R * R; for (let y = Math.max(0, Math.floor(cy - R)); y <= y1; y++) { const dy = (y - cy) ** 2; if (dy >= RR) continue; for (let x = x0; x <= x1; x++) { const q = ((x - cx) ** 2 + dy) / RR; if (q < 1) L[y * w + x] += I * (1 - q) ** 2; } } }
  for (let y = 0, i = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, i++, j += 4) { const l = L[i]; if (l === 0) { d[j] = r[d[j]]; d[j + 1] = g[d[j + 1]]; d[j + 2] = b[d[j + 2]]; continue; } const v = Math.min(1.25, Math.floor(l * 6 + BAYER[(y & 3) * 4 + (x & 3)]) / 6); d[j] *= .2 + v; d[j + 1] *= .24 + v * .82; d[j + 2] *= .36 + v * .5; } }
// Hasta dónde llega el humo de una explosión que ya ha pasado lo gordo, en metros desde su centro: [izquierda, arriba, derecha, abajo]. Las mismas cuentas que pintaCuerpo
function humo(rec, t) { let a = -14, b = -14, c = 14, e = 14; for (const q of rec.brasas) { const D = q.D + 12; a = Math.min(a, -D); b = Math.min(b, -D - q.H - q.sube); c = Math.max(c, D); e = Math.max(e, D); }
  for (const q of rec.bolas) { const u = t - q.t0; if (u <= 0 || u >= q.vida) continue; const k = Math.min(1, u / q.crece), fr = 1 - Math.exp(-1.9 * u), arr = Math.max(0, u - .5) * q.viento * Math.min(1, u / 3), r = q.r0 + (q.r1 - q.r0) * (1 - (1 - k) ** 3) + u * .12, hh = q.h + q.sube * q.vida * .6 * (1 - Math.exp(-u / (q.vida * .6))), x = q.x + q.vx * fr + VIENTO[0] * arr, y = q.y + q.vy * fr + VIENTO[1] * arr, m = r * (q.fuego && u < q.fuego ? 5 : 1) + 4; a = Math.min(a, x - m); b = Math.min(b, y - hh - m); c = Math.max(c, x + hh + m); e = Math.max(e, y + hh + m); }
  for (const q of rec.destellos) if (Math.abs(t - q.t - .25) < .4) { const D = q.R * 9 + 2; a = Math.min(a, q.x - D); b = Math.min(b, q.y - D); c = Math.max(c, q.x + D); e = Math.max(e, q.y + D); }
  return [a, b, c, e]; }
const junta = (a, b) => !a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];

export class Mundo {
  // avisa(que, datos): 'dano' { v, estado }, 'trinchera' { x, y }. vista(): una vista falsa, para probar sin pantalla
  constructor({ amb, avisa = () => {}, vista = () => undefined }) { Object.assign(this, { t: 0, avisa, vista, lista: [], sims: [], estallidos: [], cola: [], sucio: [], n: 0, semilla: 1 }); this.terreno = new Terreno(amb); this.quieto = new Uint8ClampedArray(W * H * 4).fill(255); this.fy = new Float32Array(W * H); this.ocupa = new Uint8Array(W * H); this.ensucia([0, 0, W, H]); }
  ensucia(c) { if (c) this.sucio.push(c); }
  dame(id) { return this.lista.find(v => v.id === id); }
  ambiente(amb) { this.terreno.ambiente(amb); for (const v of this.lista) { v.o.suelo = amb.suelo; v.apoya(); } this.ensucia([0, 0, W, H]); }

  // fuera todo: vehículos, disparos y lo que haya en el suelo. Se queda el ambiente
  limpia() { for (const v of this.lista) v.tira(); Object.assign(this, { lista: [], sims: [], estallidos: [], cola: [], zonasAntes: [] }); this.terreno.limpia(); this.ensucia([0, 0, W, H]); }

  // ---- colocar, girar y quitar ----
  cabe(r, menos) { return !this.lista.some(v => v !== menos && chocan(r, v.rect)); }
  // x, y en metros. Devuelve el vehículo, o por qué no: 'ocupado', 'lleno'
  // suelto: aún se está orientando; no pisa el suelo hasta acabaGiro()
  coloca(modelo, x, y, ang = 60, suelto = false) { if (this.lista.length >= MAXIMO) return 'lleno'; const px = Math.round(Math.max(MARGEN, Math.min(TAM[0] - MARGEN, x)) * PPM), py = Math.round(Math.max(MARGEN, Math.min(TAM[1] - MARGEN, y)) * PPM); if (!this.cabe({ x: px / PPM, y: py / PPM, ang, ...TAMANO[modelo] })) return 'ocupado';
    const v = new Vehiculo({ id: 'v' + ++this.n, modelo, px, py, ang, molde: this.n, terreno: this.terreno, vista: this.vista() }); this.lista.push(v); this.lista.sort((a, b) => a.py - b.py); if (suelto) { v.girando = true; v.antes = null; v.apoya(); } else this.posa(v); return v; }
  // lo que pisa y deja en el suelo. antes: el trozo que había que rehacer ya
  posa(v, antes) { this.terreno.aplasta(v.rect); v.pisado = v.receta(this.t); this.terreno.pon(v.id, v.pisado, v.x0 / PPM, v.y0 / PPM); this.rehaz(junta(antes, this.pisada(v)), .3); v.apoya(); this.ensucia(this.ventana(v)); }
  pisada(v) { const p = this.terreno.puestos.get(v.id), l = [{ x: v.px / PPM, y: v.py / PPM }]; if (!p) return null; for (const Q of p.plan.rodadas) l.push(...Q.pts.map(q => ({ x: q[0], y: q[1] }))); return junta(cajaDe(l, 3), cajaDe(l.slice(0, 1), 13)); }
  ventana(v) { return [v.x0, v.y0, v.x0 + LADO, v.y0 + LADO]; }
  rehaz(caja, dura = 0) { if (caja) this.ensucia(this.terreno.rehaz(caja, this.t, dura)); }
  // mientras se gira no hay rodadas; al soltar, pisa lo que tenga debajo
  empiezaGiro(v) { if (v.girando) return; this.detiene(v); v.girando = true; v.antes = this.pisada(v); this.terreno.pon(v.id, null); this.rehaz(v.antes); v.orden = null; }
  gira(v, ang) { ang = (ang % 360 + 360) % 360; if (!this.cabe({ ...v.rect, ang }, v)) return false; v.encara(ang); return true; }
  acabaGiro(v) { if (!v.girando) return; v.girando = false; if (v.apunto != null) v.apunto = v.o.ang + v.giro; this.posa(v, v.antes); }
  quita(v) { this.detiene(v); const c = junta(v.girando ? v.antes : this.pisada(v), null); this.lista = this.lista.filter(q => q !== v); this.terreno.pon(v.id, null); this.rehaz(c, .3); this.ensucia(this.ventana(v)); v.tira(); }

  // ---- avanzar ---- de momento, solo el T-90. Devuelve por qué no, si no puede. Otra orden en marcha cambia el destino sin pararlo
  avance(v, px, py) { if (v.modelo !== 't90') return 'Este no avanza'; if (v.golpe) return estadoDe(v.dano); if (v.girando) return 'Espera'; const m = MARGEN + 1, x = Math.max(m, Math.min(TAM[0] - m, px / PPM)), y = Math.max(m, Math.min(TAM[1] - m, py / PPM)), S = v.marcha || nueva(v.px / PPM, v.py / PPM, v.o.ang); if (Math.hypot(x - S.x, y - S.y) < MARCHA.cerca) return 'Demasiado cerca';
    // las rodadas con las que se colocó son por donde vino: pasan a ser del terreno, y las nuevas siguen desde ahí
    if (!v.andado) { this.terreno.fijas.push(...(this.terreno.puestos.get(v.id)?.plan.rodadas || [])); v.andado = true; v.base.V.plan.rodadas = []; this.terreno.pon(v.id, null); }
    if (!v.marcha) Object.assign(S, { resto: 0, caja: null, dibuja: this.t, suelo: this.t, hx: -99, hy: -99, trozos: this.restos(v) }); v.marcha = ordena(S, x, y); return null; }
  // frenar, a la orden; y detener: en seco, donde esté (al darle, al girarlo a mano, al quitarlo)
  para(v) { if (v.marcha) v.marcha.parar ||= 'para'; }
  detiene(v) { const S = v.marcha; if (!S) return; v.marcha = null; const antes = this.ventana(v); v.lleva(S.x, S.y, S.ang); this.mantiene(v, S); this.surcos(S); this.pisaZanja(v, S); v.pisado = v.receta(this.t); this.terreno.pon(v.id, v.pisado, v.x0 / PPM, v.y0 / PPM); v.apoya(); this.lista.sort((a, b) => a.py - b.py); this.ensucia(antes); this.ensucia(this.ventana(v)); }
  // lo que no se puede atravesar, además de los vehículos: las torretas que han saltado lejos
  restos(menos) { return this.lista.filter(v => v !== menos && v.destruido).flatMap(v => v.receta(this.t).marcos.filter(f => f.torre && Math.hypot(f.x - v.x, f.y - v.y) > 2).map(f => ({ x: f.x + v.x0 / PPM, y: f.y + v.y0 / PPM, ang: f.ang * 180 / Math.PI, L: 3, W: 3 }))); }
  // la torreta que ya ha apuntado a algo guarda su rumbo aunque el casco gire
  mantiene(v, S) { if (v.apunto != null && !v.orden) v.giro = corto(v.apunto - v.o.ang); }
  surcos(S) { if (S.caja) this.rehaz([S.caja[0] - 3, S.caja[1] - 3, S.caja[2] + 3, S.caja[3] + 3]); S.caja = null; }
  pisaZanja(v, S) { S.hx = S.x; S.hy = S.y; S.ha = S.ang; const r = { ...TAMANO[v.modelo], x: S.x, y: S.y, ang: S.ang }, cae = this.terreno.aplasta(r); if (!cae) return; this.rehaz(junta(cajaDe([r], 4.6), cae.length ? cajaDe(cae, 3.8) : null)); if (cae.length) { this.avisa('trinchera', cae[0]); } }
  // qué velocidad admite lo que hay delante: la trinchera se cruza despacio
  lento(x, y, ang, v) { const [ux, uy] = ejes(ang); let m = Infinity; for (const T of this.terreno.tramos) { const dx = T.x - x, dy = T.y - y, a = dx * ux + dy * uy; if (a < -4.5 || a > 34 || Math.abs(-dx * uy + dy * ux) > 3.4) continue; m = Math.min(m, Math.sqrt(MARCHA.zanja ** 2 + 2 * MARCHA.frena * .7 * Math.max(0, a - 4.5))); } return m; }
  // deudas: lo que puede esperar un poco (rodadas y repaso del dibujo) se reparte entre fotogramas; primero, lo más atrasado
  anda(dt) { let movido = false; const deudas = []; for (const v of this.lista.filter(q => q.marcha)) { const S = v.marcha; if (v.golpe) { this.detiene(v); continue; } const T = TAMANO[v.modelo], libre = (x, y, ang) => { const r = { x, y, ang, ...T }; return this.cabe(r, v) && !S.trozos.some(q => chocan(r, q)); }, lento = (...p) => this.lento(...p); let fin = null; S.resto += dt;
      while (!fin && S.resto >= PASO - 1e-9) { S.resto -= PASO; fin = paso(S, libre, lento); const c = this.terreno.rueda(S, giro(S), PASO); S.caja = junta(S.caja, c); if (Math.hypot(S.x - S.hx, S.y - S.hy) > .5 || Math.abs(corto(S.ang - (S.ha ?? 999))) > 6) this.pisaZanja(v, S); }
      if (fin) { this.detiene(v); if (fin === 'bloqueado') this.avisa('marcha', { v, estado: 'No puede pasar' }); movido = true; continue; }
      // el rumbo se dibuja de grado en grado: medio grado en la punta del casco son 3 cm
      const antes = this.trozo(v), q = v.lleva(S.x, S.y, Math.round(S.ang) % 360); if (q) { this.mantiene(v, S); this.ensucia(antes); movido = true; if (q === 'gira') { S.dibuja = this.t; v.cambia = true; } else { this.ensucia(this.trozo(v)); const cada = v.accidentado ? .2 : 1; if (this.t - S.dibuja > cada) deudas.push([(this.t - S.dibuja) / cada, () => { v.apoya(); S.dibuja = this.t; }]); } }
      if (this.t - S.suelo > .1) deudas.push([(this.t - S.suelo) / .1, () => { S.suelo = this.t; this.surcos(S); }]); }
    deudas.sort((a, b) => b[0] - a[0]); for (const [, f] of deudas.slice(0, Math.ceil(deudas.length / 4))) f();
    if (movido) this.lista.sort((a, b) => a.py - b.py); }
  trozo(v) { const [a, b, c, e] = v.caja || [0, 0, LADO, LADO]; return [v.x0 + a, v.y0 + b, v.x0 + c, v.y0 + e]; }
  // al recibir daño en marcha se queda donde estaba
  rompe(v, ...golpe) { this.detiene(v); v.rompe(...golpe); }

  // ---- disparar ----
  formas(menos) { return this.lista.filter(v => v !== menos).flatMap(v => v.forma(this.t)); }
  // qué hay bajo un punto de la pantalla (píxeles del terreno)
  bajo(px, py, F = this.formas()) { const W0 = this.terreno.mundo(), q = senala(F, W0, px, py, PPM); return { ...q, v: q.cuerpo && this.dame(q.cuerpo.parte.split('|')[0]) }; }
  // desde fuera: un arma, y donde se toca es donde da
  desdeFuera(arma, px, py) { const W0 = this.terreno.mundo(), F = this.formas(), q = senala(F, W0, px, py, PPM), M = { ...W0, choca: (...p) => toque(F, ...p) }, s = ++this.semilla * 31; let sim; for (let i = 0; i < 5; i++) { const de = desdeDonde(F, q, null, s + i * 997, W0); sim = tanda(M, arma, de, q.p, { semilla: s, clava: 1 }); const e = sim.tiros[0].sucesos[0]; if (e && Math.hypot(e.x - q.p[0], e.y - q.p[1], e.z - q.p[2]) < .4) break; } return this.lanza(sim); }
  // una explosión en el punto que se toca. Se ven a la vez las ESTALLIDOS últimas
  estalla(tipo, px, py) { const q = senala(this.formas(), this.terreno.mundo(), px, py, PPM), [x, y] = q.p, rec = receta(tipo, 'tierra', ++this.semilla * 31), e = { tipo, rec, x, y, t0: this.t }; this.estallidos.push(e); if (this.estallidos.length > ESTALLIDOS) this.apaga(this.estallidos.shift()); this.cola.push({ t: this.t + .09, e }); this.cola.sort((a, b) => a.t - b.t); return e; }
  // al acabar deja de pintar sus terrones caídos, que ya están en el suelo: hay que repintar hasta donde llegaron
  apaga({ rec, x, y }) { this.ensucia(cajaDe([{ x, y }], Math.max(4, ...[...rec.eyecta, ...rec.brasas].map(q => q.D), ...rec.picado.map(q => Math.hypot(q.x, q.y))) + 2)); }
  arrasa({ tipo, rec, x, y }) { const { tocados, cae } = socava(this.terreno.tramos, tipo, x, y); for (const c of this.terreno.revienta(rec, x, y, this.t, tocados)) this.ensucia(c); if (cae.length) this.avisa('trinchera', cae[0]);
    for (const v of this.lista) { const m = fuera(v.rect, x, y), dano = sufre(tipo, v.modelo, m, v.dano); if (dano) { this.rompe(v, dano, ++this.semilla * 7, this.t, 1); if (v.destruido) v.orden = null; } if (dano || !m) this.avisa('dano', { v, estado: estadoDe(v.dano), nuevo: !!dano }); if (rec.crater && m < rec.crater.R * 2.4) v.apoya(); } }
  // desde un carro: gira la torreta hacia el punto y, al llegar, dispara. Devuelve por qué no, si no puede
  apunta(v, px, py) { if (!v.arma3) return 'Sin torreta'; if (v.destruido) return 'Destruido'; const F = this.formas(v), q = senala(F, this.terreno.mundo(), px, py, PPM), [x, y] = v.eje(this.t), b = v.boca(this.t); if (Math.hypot(q.p[0] - x, q.p[1] - y) < Math.hypot(b[0] - x, b[1] - y) + 1) return 'Demasiado cerca'; v.orden = { p: q.p, rumbo: rumbo(x, y, q.p[0], q.p[1]) }; return null; }
  rumboTorre(v) { const tr = v.receta(this.t).marcos.find(f => f.torre); return (tr ? tr.ang * 180 / Math.PI : v.o.ang) + v.giro; }
  torretas(dt) { for (const v of this.lista) { const O = v.orden; if (!O) continue; if (v.destruido) { v.orden = null; continue; } if (v.marcha) O.rumbo = rumbo(...v.eje(this.t), O.p[0], O.p[1]); const base = this.rumboTorre(v) - v.giro, r = giraHacia(this.rumboTorre(v), O.rumbo, dt); v.giro = corto(r.ang - base); v.apunto = r.ang; v.cambia = true; if (!r.listo) continue; v.orden = null;
      const F = this.formas(v), M = { ...this.terreno.mundo(), choca: (...p) => toque(F, ...p) }; this.lanza(tanda(M, v.arma3, v.boca(this.t), O.p, { semilla: ++this.semilla * 31, clava: 1 })); } }
  lanza(sim) { const t0 = this.t; for (const s of sim.sucesos) { if (s.cuerpo) { const [id, parte] = s.cuerpo.parte.split('|'); s.quien = id; s.cuerpo = { ...s.cuerpo, parte }; } this.cola.push({ t: t0 + s.t, s, arma: sim.arma }); } this.cola.sort((a, b) => a.t - b.t); this.sims.push({ sim, t0 }); return sim; }
  // lo que provoca cada impacto, cuando llega
  llega({ s, arma }) { if (s.cuerpo) { const v = this.dame(s.quien); if (!v) return; v.marca(s, this.t); const k = { arma, zona: zona[v.modelo](s.cuerpo), cara: cara(s.cuerpo), rebota: !!s.rebota }, dano = juzga(v.modelo, v.toques, k, v.dano); v.toques.push(k); if (dano) { this.rompe(v, dano, ++this.semilla * 7, this.t, s.cuerpo.l[0]); if (v.destruido) v.orden = null; } this.avisa('dano', { v, estado: estadoDe(v.dano), nuevo: !!dano }); return; }
    if (s.receta.marca) this.ensucia(this.terreno.impacta(s)); if (s.sup !== 'tierra' || s.salida || s.rebota) return;
    const r = desgasta(this.terreno.tramos, arma, s.x, s.y); if (!r?.tocados.length) return; this.rehaz(cajaDe(r.tocados, 3.8), .2); if (r.cae.length) this.avisa('trinchera', r.cae[0]); }

  // ---- el tiempo ----
  avanza(dt) { this.t += dt; this.anda(dt); this.torretas(dt); while (this.cola.length && this.cola[0].t <= this.t) { const q = this.cola.shift(); q.e ? this.arrasa(q.e) : this.llega(q); } this.estallidos = this.estallidos.filter(e => this.t < e.t0 + e.rec.fin || this.apaga(e)); this.sims = this.sims.filter(q => this.t < q.t0 + q.sim.fin + 4);
    for (const v of this.lista) { if (v.girando || v.marcha) continue; const V = v.receta(this.t), a = v.pisado; if (V === a) continue; const igual = a && V.quemadura === a.quemadura && V.plan.manchas.length === a.plan.manchas.length && V.dano === a.dano; v.pisado = V; if (igual) continue; this.terreno.pon(v.id, V, v.x0 / PPM, v.y0 / PPM); const c = { x: v.px / PPM, y: v.py / PPM }; this.rehaz(cajaDe([c], 13), V.dano === a.dano ? 1.4 : .4); v.apoya(); }
    for (const c of this.terreno.funde(this.t)) this.ensucia(c); }
  // ¿hay algo en marcha? 2: disparos o movimiento; 1: solo humo y fuego; 0: quieto
  activo() { return this.sims.length || this.estallidos.some(e => this.t < e.t0 + 8) || this.cola.length || this.terreno.fundidos.length || this.lista.some(v => v.marcha || v.orden || v.cambia || v.seMueve(this.t)) ? 2 : this.estallidos.length || this.lista.some(v => v.humea(this.t)) ? 1 : 0; }

  // ---- dibujar ----
  prepara() { const noche = this.terreno.amb.noche; for (const v of this.lista) if (v.pide(this.t, noche)) { v.dibuja(this.t, noche); this.ensucia(v.marcha ? this.trozo(v) : this.ventana(v)); } const l = this.sucio; this.sucio = []; this.tocado = l; if (l.length > 1 && l.some(c => c[0] <= 0 && c[1] <= 0 && c[2] >= W && c[3] >= H)) this.compone([0, 0, W, H]); else for (const c of l) this.compone(c); return l.length > 0; }
  // el terreno con los vehículos encima, de norte a sur. fy: qué fila del suelo se ve en cada píxel, para que el humo sepa qué lo tapa
  compone(c) { const x0 = Math.max(0, Math.floor(c[0])), y0 = Math.max(0, Math.floor(c[1])), x1 = Math.min(W, Math.ceil(c[2])), y1 = Math.min(H, Math.ceil(c[3])), { quieto: d, fy, ocupa } = this, K = SUBE * PPM; if (x1 <= x0) return;
    for (let y = y0; y < y1; y++) { const a = y * W + x0, b = y * W + x1; d.set(this.terreno.d.subarray(a * 4, b * 4), a * 4); fy.fill(y, a, b); ocupa.fill(0, a, b); }
    for (const v of this.lista) { const { mat, alt } = v.vista, B = v.buf; if (!mat) continue; for (let y = Math.max(y0, v.y0); y < Math.min(y1, v.y0 + LADO); y++) for (let x = Math.max(x0, v.x0); x < Math.min(x1, v.x0 + LADO); x++) { const j = (y - v.y0) * LADO + x - v.x0, i = y * W + x, q = j * 4, p = i * 4; if (mat[j]) { d[p] = B[q]; d[p + 1] = B[q + 1]; d[p + 2] = B[q + 2]; ocupa[i] = 1; fy[i] = y + alt[j] * K; } else if (B[q] < 255 && !ocupa[i]) { d[p] *= B[q] / 255; d[p + 1] *= B[q + 1] / 255; d[p + 2] *= B[q + 2] / 255; } } } }
  // los trozos de una vista donde puede haber cambiado algo (también donde lo había en el fotograma anterior), en múltiplos de REJA y sin solaparse;
  // null: toda. Los márgenes cuentan la luz de noche, el humo que se lleva el viento y las piezas que saltan
  // el origen va a saltos de 128 px porque el grano del humo depende de él: así no baila a cada paso
  zonas(x0, y0, w, h) { const l = this.tocado.map(c => [...c]), t = this.t, de = (x, y, m) => { l.push([x - m * PPM, y - m * PPM, x + m * PPM, y + m * PPM]); };
    for (const v of this.lista) if (v.golpe && v.humea(t)) de(v.px, v.py, v.reloj(t) < 4 ? 70 : 42); else if (v.orden || (v.cambia && !v.marcha)) de(v.px, v.py, 20);
    for (const { sim } of this.sims) for (const T of sim.tiros) { const p = [T.de, ...T.puntos.map(q => q.slice(1)), ...sim.sucesos.map(s => [s.x, s.y])].map(([x, y]) => ({ x, y })); l.push(cajaDe(p, 36)); }
    for (const e of this.estallidos) { if (t - e.t0 > 3.5) { const [a, b, c, f] = humo(e.rec, t - e.t0); l.push([Math.floor((e.x + a) * PPM / 128) * 128, Math.floor((e.y + b) * PPM / 128) * 128, (e.x + c) * PPM, (e.y + f) * PPM]); continue; } const R = e.rec, m = Math.max(40, ...R.destellos.map(q => Math.abs(t - e.t0 - q.t - .25) < .4 ? Math.hypot(q.x, q.y) + q.R * 9 + 2 : 0), ...R.eyecta.map(q => q.D + q.H), ...R.chispas.map(q => q.D + q.H), ...R.brasas.map(q => q.D + q.H), ({ bomba: 130, pesada: 100, municion: 100, artilleria: 80 }[e.tipo] || 50)); de(e.x * PPM, e.y * PPM, m); }
    const antes = this.zonasAntes || []; this.zonasAntes = l.map(c => [...c]); l.push(...antes); let q = l.map(c => [Math.max(0, Math.floor((c[0] - x0) / REJA) * REJA), Math.max(0, Math.floor((c[1] - y0) / REJA) * REJA), Math.min(w, Math.ceil((c[2] - x0) / REJA) * REJA), Math.min(h, Math.ceil((c[3] - y0) / REJA) * REJA)]).filter(c => c[2] > c[0] && c[3] > c[1]);
    for (let otra = true; otra;) { otra = false; for (let i = 0; i < q.length && !otra; i++) for (let j = i + 1; j < q.length; j++) { const a = q[i], b = q[j]; if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) { q[i] = junta(a, b); q.splice(j, 1); otra = true; break; } } }
    return q.reduce((s, c) => s + (c[2] - c[0]) * (c[3] - c[1]), 0) > w * h * .8 ? null : q; }
  // un tiro, en ejes del trozo que se dibuja
  corrido(q, ox, oy) { const S = q.sim; if (q.c?.ox === ox && q.c.oy === oy) return q.c.sim; const p = s => ({ ...s, x: s.x - ox, y: s.y - oy }), v = ([x, y, ...r]) => [x - ox, y - oy, ...r]; q.c = { ox, oy, sim: { ...S, sucesos: S.sucesos.map(p), tiros: S.tiros.map(T => ({ ...T, de: v(T.de), puntos: T.puntos.map(([t, x, y, ...r]) => [t, x - ox, y - oy, ...r]) })) } }; return q.c.sim; }
  // d: w × h píxeles a partir de (x0, y0), múltiplos de REJA
  pinta(d, x0, y0, w, h, cuadro = 1 / 60) { const { amb } = this.terreno, { noche, suelo, tema } = amb, t = this.t; if (this.fyv?.length !== w * h) this.fyv = new Float32Array(w * h); const fy = this.fyv;
    for (let y = 0; y < h; y++) { const a = (y + y0) * W + x0; d.set(this.quieto.subarray(a * 4, (a + w) * 4), y * w * 4); if (this.sims.length) for (let x = 0; x < w; x++) fy[y * w + x] = this.fy[a + x] - y0; }
    const op = { ppm: PPM, estilo: 'altura', suelo, viento: VIENTO, noche, llamas: 'ratos' }, luces = [], fuegos = [], ex = [];
    for (const v of this.lista) { const g = v.golpe; if (!g || !v.humea(t)) continue; const u = v.reloj(t), k = v.faseEn(u), X = v.px - x0, Y = v.py - y0, R = 26 * PPM; if (X < -R || Y < -R || X > w + R || Y > h + R) continue; const vs = []; for (let i = Math.max(0, k - 1); i <= k; i++) vs.push({ V: v.fase(i).V, x: X, y: Y, desde: g.fases[i][1] + (i ? 0 : .3), hasta: g.fases[i + 1]?.[1] });
      const F = cuerpoFuego(d, w, h, vs, u, { ...op }); luces.push(...F.luces); fuegos.push(F);
      for (const q of g.golpes) { const b = u - q.t0, te = b * (b < .5 ? 1 : q.ritmo) - (b < .5 ? 0 : .5 * (q.ritmo - 1)); if (te < 0 || te > q.rec.fin) continue; const l = [{ rec: q.rec, x: X, y: Y - PPM, t: te }], oe = { ...op, ppm: PPM * q.escala, viento: VIENTO.map(n => n / q.escala / q.ritmo) }, r = pintaCuerpo(d, w, h, l, oe); luces.push(...r.luces); ex.push([l, r.calientes, oe]); } }
    if (this.estallidos.length) { const l = this.estallidos.map(e => ({ rec: e.rec, x: e.x * PPM - x0, y: e.y * PPM - y0, t: t - e.t0 })), r = pintaCuerpo(d, w, h, l, op); luces.push(...r.luces); ex.push([l, r.calientes, op]); }
    const Q = { w, h, suelo, fy }, od = { variante: 'dron', noche, viento: VIENTO, traza: 'rojo', cuadro, marcas: false }, vivos = this.sims.map(q => ({ sim: this.corrido(q, x0 / PPM, y0 / PPM), t: t - q.t0 })), C = vivos.length ? cuerpoDisparos(d, Q, vivos, od) : null; if (C) luces.push(...C.luces);
    tine(d, tema); if (noche) { anochece(d, w, h, luces); tineNoche(d, tema); } for (const F of fuegos) brilloFuego(d, w, h, F); for (const e of ex) pintaBrillo(d, w, h, ...e); if (C) brilloDisparos(d, Q, vivos, od, C); }
  // tiembla un poco la imagen con lo gordo
  sacudida() { let a = 0; for (const { sim, t0 } of this.sims) for (const s of sim.sucesos) { const e = this.t - t0 - s.t; if (e >= 0 && e < .35) a = Math.max(a, ({ carro: 4, carroHE: 4, cohete: 4 }[sim.arma] || 0) * (1 - e / .35)); } for (const { tipo, t0 } of this.estallidos) { const e = this.t - t0; if (e < .6) a = Math.max(a, ({ bomba: 9, pesada: 7, municion: 6, artilleria: 5, mortero: 3 }[tipo] || 1.5) * (1 - e / .6)); } for (const v of this.lista) if (v.destruido) { const e = v.reloj(this.t); if (e >= 0 && e < .7) a = Math.max(a, 6 * (.7 - e)); } const n = Math.floor(this.t * 30), q = i => { const s = Math.sin(n * 127.1 + i * 311.7) * 43758.5453; return Math.round((s - Math.floor(s) - .5) * a); }; return a > .3 ? [q(1), q(2)] : [0, 0]; } }
export { IMPACTOS, GOLPE };
