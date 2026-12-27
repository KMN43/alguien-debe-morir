// Disparos, daño y vehículos ardiendo sobre el campo, sin pantalla. Las reglas y la puntería son las de la escena: los métodos que no tocan el suelo se toman de su Mundo.
import { Mundo } from '../../../juego/web/escena-mundo.js'; import { cajaDe } from '../../../juego/web/escena-terreno.js';
import { zona, cara, juzga, estadoDe, desgasta } from '../../../juego/web/escena-reglas.js'; import { Flota } from './flota.js'; import { PPM } from '../vegetacion/siembra.js';
export class Combate extends Flota {
  // avisa(que, datos): 'dano' { v, estado }, 'trinchera' { x, y }
  constructor(op) { super(op); Object.assign(this, { terreno: op.ter, avisa: op.avisa || (() => {}), t: 0, sims: [], estallidos: [], cola: [], semilla: 1 }); }
  empiezaGiro(v) { if (v.girando) return; v.orden = null; this.suelo.quema(v.id, null); v.quemado = null; super.empiezaGiro(v); }
  acabaGiro(v) { if (v.girando && v.apunto != null) v.apunto = v.o.ang + v.giro; super.acabaGiro(v); }
  quita(v) { this.suelo.quema(v.id, null); super.quita(v); }
  limpia() { for (const v of this.lista) this.suelo.quema(v.id, null); super.limpia(); this.sims = []; this.cola = []; }
  rompe(v, ...golpe) { v.rompe(...golpe); if (v.destruido) v.orden = null; }
  llega({ s, arma }) { if (s.cuerpo) { const v = this.dame(s.quien); if (!v) return; v.marca(s, this.t); const k = { arma, zona: zona[v.modelo](s.cuerpo), cara: cara(s.cuerpo), rebota: !!s.rebota }, dano = juzga(v.modelo, v.toques, k, v.dano); v.toques.push(k); if (dano) this.rompe(v, dano, ++this.semilla * 7, this.t, s.cuerpo.l[0]); this.avisa('dano', { v, estado: estadoDe(v.dano), nuevo: !!dano }); return; }
    if (s.receta.marca) this.suelo.marca(s); if (s.sup !== 'tierra' || s.salida || s.rebota) return;
    const r = desgasta(this.ter.tramos, arma, s.x, s.y); if (!r?.tocados.length) return; this.suelo.rehaz(cajaDe(r.tocados, 3.8)); for (const v of this.lista) if (r.tocados.some(T => Math.hypot(T.x - v.px / PPM, T.y - v.py / PPM) < 20)) v.apoya(); if (r.cae.length) this.avisa('trinchera', r.cae[0]); }
  avanza(dt) { this.t += dt; this.torretas(dt); while (this.cola.length && this.cola[0].t <= this.t) this.llega(this.cola.shift()); this.sims = this.sims.filter(q => this.t < q.t0 + q.sim.fin + 4);
    // lo que cada destruido deja en el suelo, solo cuando cambia de fase
    for (const v of this.lista) { if (v.girando || !v.golpe) continue; const V = v.receta(this.t), a = v.quemado; if (V === a) continue; const igual = a && V.quemadura === a.quemadura && V.plan.manchas.length === a.plan.manchas.length && V.dano === a.dano; v.quemado = V; if (igual) continue; this.suelo.quema(v.id, V, v.x0 / PPM, v.y0 / PPM); v.apoya(); } }
  // 2: disparos o torretas; 1: solo humo y fuego; 0: nada en el aire
  activo() { return this.sims.length || this.cola.length || this.lista.some(v => v.orden || v.seMueve(this.t)) ? 2 : this.lista.some(v => v.humea(this.t)) ? 1 : 0; }
}
for (const k of ['dame', 'formas', 'bajo', 'desdeFuera', 'apunta', 'rumboTorre', 'torretas', 'lanza', 'corrido', 'sacudida']) Combate.prototype[k] = Mundo.prototype[k];
