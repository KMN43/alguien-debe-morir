// Los vehículos sobre el campo, sin pantalla: dónde caben, qué pisan y qué queda al quitarlos. El vehículo es el de la escena (escena-vehiculo.js) y la trinchera, la suya (escena-terreno.js).
import { cajaDe } from '../../../juego/web/escena-terreno.js';
import { Vehiculo, LADO } from '../../../juego/web/escena-vehiculo.js';
import { TAMANO, chocan, fuera, ejes } from '../../../juego/web/escena-reglas.js';
import { W, H, PPM, ESP } from '../vegetacion/siembra.js'; import { TUMBA } from '../vegetacion/carro.js'; import { Suelo, junta, dentro } from './suelo.js';
export const MAXIMO = 12, MARGEN = 5, NADA = { ocupado: 'Aquí no cabe', resto: 'Hay un vehículo destruido', arbol: 'Hay un árbol grande', lleno: 'No caben más vehículos' };
const HUELLA = { t90: .72, bmp2: .5, ural: .45 }, esMata = p => p.esp === ESP.ROMERO || p.esp === ESP.GRIS;
export class Flota {
  // S: siembra; ter: Terreno; R: relieve de la trinchera; D: metros a ella; gama: colores de la tierra; vista(): una falsa, para probar sin pantalla
  constructor({ S, ter, R, D, gama, vista = () => undefined }) { Object.assign(this, { S, ter, R, vista, suelo: new Suelo({ S, ter, D, gama }), lista: [], n: 0, pisado: new Uint8Array(W * H), caidas: new Map(), cambios: new Map(), sucio: null, derribados: new Map(), hoyos: [] });
    this.grandes = S.plantas.filter(p => !esMata(p) && p.alto > TUMBA); this.restos = S.restos.vehiculos.map(v => ({ x: v.x, y: v.y, ang: v.ang * 180 / Math.PI, L: v.largo, W: v.ancho })); }
  // null si cabe; si no, por qué
  estorba(r, menos) { if (this.lista.some(v => v !== menos && chocan(r, v.rect))) return 'ocupado'; if (this.restos.some(q => chocan(r, q))) return 'resto'; return this.grandes.some(p => fuera(r, p.x, p.y) < .3) ? 'arbol' : null; }
  // metros. suelto: aún se está orientando y no pisa hasta acabaGiro(). Devuelve el vehículo o el motivo
  coloca(modelo, x, y, ang = 60, suelto = false) { if (this.lista.length >= MAXIMO) return 'lleno'; const lim = (v, m) => Math.round(Math.max(MARGEN, Math.min(m / PPM - MARGEN, v)) * PPM), px = lim(x, W), py = lim(y, H), no = this.estorba({ x: px / PPM, y: py / PPM, ang, ...TAMANO[modelo] }); if (no) return no;
    const v = new Vehiculo({ id: 'v' + ++this.n, modelo, px, py, ang, molde: this.n, terreno: this.ter, vista: this.vista() }); this.lista.push(v); this.lista.sort((a, b) => a.py - b.py); v.girando = suelto; if (!suelto) this.posa(v); return v; }
  empiezaGiro(v) { if (v.girando) return; v.girando = true; this.huellas(); }
  gira(v, ang) { ang = (ang % 360 + 360) % 360; if (ang === v.o.ang) return true; if (this.estorba({ ...v.rect, ang }, v)) return false; v.encara(ang); return true; }
  acabaGiro(v) { if (!v.girando) return; v.girando = false; this.posa(v); }
  quita(v) { this.lista = this.lista.filter(q => q !== v); this.huellas(); v.tira(); }
  limpia() { for (const v of this.lista) v.tira(); this.lista = []; this.huellas(); }
  posa(v) { this.hunde(v); v.apoya(); this.huellas(); }
  // la trinchera, aplastada con las reglas de la escena. No vuelve atrás al quitar el vehículo
  hunde(v) { const cae = this.ter.aplasta(v.rect); if (!cae) return; this.suelo.rehaz(junta(cajaDe([v.rect], 4.6), cae.length ? cajaDe(cae, 3.8) : null)); for (const o of this.lista) if (o !== v) o.apoya(); }
  obra(x, y) { const m = this.R.mat[(y * PPM | 0) * W + (x * PPM | 0)]; return m > 0 && m !== 15; }
  // por dónde vino: la rodada de la receta, hasta lo primero que no habría podido cruzar. Del vehículo hacia atrás: [x, y, ux, uy]
  rastro(v) { const Q = v.base.V.plan.rodadas[0], r = v.rect, l = []; if (!Q || v.andado) return l; const P = Q.pts.map(p => [p[0] + v.x0 / PPM, p[1] + v.y0 / PPM]).reverse();
    for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], L = Math.hypot(c - a, d - b), ux = (a - c) / L, uy = (b - d) / L; for (let s = 0; s < L; s += .125) { const x = a - ux * s, y = b - uy * s; if (x < 3 || y < 3 || x > W / PPM - 3 || y > H / PPM - 3) return l; if (fuera(r, x, y) > 0 && (this.obra(x, y) || this.grandes.some(p => Math.hypot(p.x - x, p.y - y) < r.W / 2 + .4) || this.restos.some(q => fuera(q, x, y) < r.W / 2) || this.lista.some(o => o !== v && fuera(o.rect, x, y) < r.W / 2))) return l; l.push([x, y, ux, uy]); } } return l; }
  // rodadas, mies chafada, matas y árboles pequeños caídos: siempre los de los vehículos que hay ahora. Al quitar uno, lo suyo vuelve a su sitio
  huellas() { const P = this.pisado, antes = this.cajaPisada; this.andado ? P.set(this.andado) : P.fill(0); let caja = null; const caen = new Map(), punto = (x, y, ux, uy, w, an, medio, s0) => { const taco = (s0 * PPM | 0) % 3 === 0; for (let s = -w / 2; s <= w / 2; s += .125) { const X = Math.floor((x - uy * s) * PPM), Y = Math.floor((y + ux * s) * PPM), n = Math.abs(s) > w / 2 - an ? (taco ? 255 : 205) : medio; if (X < 0 || Y < 0 || X >= W || Y >= H || this.obra((X + .5) / PPM, (Y + .5) / PPM)) continue; const i = Y * W + X; if (P[i] < n) P[i] = n; } };
    for (const v of this.solo || this.lista) { if (v.girando || v.marcha) continue; const r = v.rect, [ux, uy] = ejes(r.ang), an = HUELLA[v.modelo], cola = this.rastro(v), l = [{ x: r.x, y: r.y }];
      for (let s = -r.L / 2 + .3; s <= r.L / 2 - .3; s += .125) punto(r.x + ux * s, r.y + uy * s, ux, uy, r.W, an, 95, s + 50); cola.forEach(([x, y, a, b], i) => { if (this.hoyos.some(q => Math.hypot(q.x - x, q.y - y) < q.R * 1.2)) return; punto(x, y, a, b, r.W, an, v.modelo === 'ural' ? 0 : 95, i / 8); if (i % 8 === 0) l.push({ x, y }); }); caja = junta(caja, cajaDe(l, 6));
      this.S.plantas.forEach((p, n) => { if (caen.has(n) || this.derribados.has(n) || this.tumbadas?.has(n) || Math.abs(p.x - r.x) > 40 || Math.abs(p.y - r.y) > 40) return; const m = esMata(p); if (!m && p.alto > TUMBA) return; let q = fuera(r, p.x, p.y) < (m ? .1 : .3) && [r.x, r.y, ux, uy]; if (!q) q = cola.find(([x, y]) => Math.hypot(p.x - x, p.y - y) < r.W / 2); if (!q) return; const lado = -(p.x - q[0]) * q[3] + (p.y - q[1]) * q[2]; caen.set(n, m ? 0 : Math.atan2(q[2] - q[3] * lado * .35, -(q[3] + q[2] * lado * .35))); }); }
    caja = caja && dentro(caja); this.cajaPisada = caja; this.sucio = junta(this.sucio, junta(antes, caja));
    for (const [n] of this.caidas) if (!caen.has(n) && !this.derribados.has(n) && !this.tumbadas?.has(n)) this.cambios.set(n, null); for (const [n, a] of caen) if (this.caidas.get(n) !== a) this.cambios.set(n, a); this.caidas = caen; }
}
// lo que se le manda a la gráfica: RGBA de la ventana; alfa 255 chapa, 128 su sombra
export function estampa(v, d = new Uint8Array(LADO * LADO * 4)) { d.set(v.buf); const m = v.vista.mat; for (let i = 0; i < LADO * LADO; i++) d[i * 4 + 3] = m[i] ? 255 : d[i * 4] < 250 ? 128 : 0; return d; }
