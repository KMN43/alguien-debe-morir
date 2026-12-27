// Un vehículo de la escena: el motor de War Assets (vehiculos-3d.js) sin tocar, dentro de una ventana de 37,5 m que se mueve con él. Así la sombra y el corte
// a 60 m no estorban, y su dibujo se guarda: solo se repite cuando cambia. El suelo es el de terreno.js.
import * as T from './three.module.min.js';
import { Escena } from './vehiculos-3d.js';
import { vehiculo as receta, ESTADOS } from './vehiculos-recetas.js';
import { capa, forma } from './disparos-vehiculo.js';
import { PPM } from './escena-terreno.js';
import { TAMANO, VEHICULOS } from './escena-reglas.js';
export const LADO = 150, CX = LADO / 2, CY = Math.round(LADO * .56), GOLPE = .1, FUNDE = 1.4, MARCAS = 60;   // píxeles; CX, CY: dónde queda el vehículo en su ventana
const Z = new T.Vector3(0, 0, 1);

export class Vehiculo extends Escena {
  // op: { id, modelo, px, py (píxeles del terreno), ang, molde, terreno, vista (para probar sin pantalla) }
  constructor(op) { super({ modelo: op.modelo, w: LADO, h: LADO, ppm: PPM, suelo: op.terreno.amb.suelo, tema: 'normal', ang: op.ang, molde: op.molde, pintura: 'oliva', vista: op.vista, trozo: () => op.terreno.trozo(op.px - CX, op.py - CY, LADO, LADO) });
    Object.assign(this, { id: op.id, modelo: op.modelo, px: op.px, py: op.py, x0: op.px - CX, y0: op.py - CY, giro: 0, desde: 0, salta: 0, toques: [], cambia: true, ultima: -9, buf: new Uint8ClampedArray(LADO * LADO * 4) }); this.arma3 = VEHICULOS[op.modelo].arma;
    if (this.m.torre) { const G = this.m.torre.geometry.attributes.position, p = this.punta = new T.Vector3(0, -99, 0); for (let i = 0; i < G.count; i++) if (G.getY(i) > p.y) p.fromBufferAttribute(G, i); this.punta.x = 0; } }
  get rect() { return { x: this.px / PPM, y: this.py / PPM, ang: this.o.ang, ...TAMANO[this.modelo] }; }
  get dano() { return this.golpe?.dano || null; }
  get destruido() { return !!this.golpe && this.golpe.dano !== 'oruga'; }
  reloj(t) { return this.golpe ? t - this.desde + this.salta : 0; }
  // como en el motor, pero sobre el terreno común y sin pintarlo: aquí solo hacen falta las alturas
  hace(dano, semilla, estado) { const { o, M } = this; let op; const V = receta(M.clase, dano, semilla, { x: this.x, y: this.y, ang: o.ang, estado, pintura: o.pintura, molde: o.molde, modelo: (r, q) => { op = q; return { L: M.L, W: M.W, aro: M.aro, cabina: M.cabina, casco: q.orugas || [], torre: M.torre && [{ t: 'marca' }] }; } }); V.op = op;
    if (this.andado) V.plan.rodadas = []; else if (this.base) V.plan.rodadas = this.base.V.plan.rodadas; return this.asienta({ V }); }   // al recibir, las rodadas no cambian
  asienta(E) { E.R = this.o.trozo(); E.apoyo = E.R.z[Math.round(this.y * PPM) * LADO + Math.round(this.x * PPM)]; return E; }
  // ¿hay cerca algo que mueva la sombra: una zanja, un parapeto, un cráter? Las rodadas no cuentan
  get accidentado() { const E = this.base; return E.accidentado ??= E.R.z.some(z => z < -.35 || z > .35); }
  apoya() { this.base.accidentado = undefined; this.asienta(this.base); for (const E of this.golpe?.hechas || []) if (E) this.asienta(E); this.enVista = null; this.cambia = true; }
  // puesto: el suelo sobre el que está ahora, que el motor consulta para saber dónde cae la torreta. enVista: el que ya tiene la tarjeta gráfica
  coloca(t) { this.puesto = this.golpe && t >= GOLPE ? this.fase(this.faseEn(t)) : this.base; super.coloca(t); if (this.m.torre && this.giro) this.m.torre.quaternion.multiply(new T.Quaternion().setFromAxisAngle(Z, -this.giro * Math.PI / 180)); }
  encara(ang) { this.o.ang = ang; const V = this.base.V; this.base = null; this.base = this.hace('intacto', 1, 'frio'); if (this.golpe) { this.golpe.hechas = []; this.armada = -1; } this.enVista = null; this.cambia = true; return V; }
  // en marcha: cambia de sitio (píxeles enteros) y, si ha girado, de rumbo. Devuelve si hay que volver a dibujarlo: recto, basta con mover el dibujo que ya hay
  lleva(x, y, ang) { const px = Math.round(x * PPM), py = Math.round(y * PPM), va = px !== this.px || py !== this.py; Object.assign(this, { px, py, x0: px - CX, y0: py - CY }); if (ang !== this.o.ang) { this.encara(ang); return 'gira'; } return va ? 'corre' : ''; }
  // el suelo que recoge la sombra. Es Vista.terreno(), pero si ya hay uno solo le cambia las alturas, que es mucho más barato
  suelo3d(E) { const S = this.vista, p = S.t?.geometry.attributes.position; if (!p || p.count !== E.R.z.length) return S.terreno(E); const z = E.R.z, a = p.array; for (let i = 0; i < z.length; i++) a[i * 3 + 2] = z[i]; p.needsUpdate = true; }
  // a: por qué lado le ha dado (metros a su derecha), para que pierda esa oruga
  rompe(dano, semilla, t, b = 0) { if (dano === 'oruga' && b) for (let i = 0; i < 40; i++) { let q; receta(this.M.clase, dano, semilla + i, { ang: this.o.ang, molde: this.o.molde, modelo: (r, op) => { q = op; return { L: this.M.L, W: this.M.W, aro: this.M.aro, casco: op.orugas || [], torre: this.M.torre && [{ t: 'marca' }] }; } }); const lado = q.sinRueda || -(q.orugas?.find(k => k.lado)?.lado || 0); if (lado && lado === Math.sign(b)) { semilla += i; break; } }
    this.salta = this.golpe ? GOLPE : 0; this.desde = t; this.ataca({ dano, impacto: 'disparo', semilla }); capa(this).golpes.push({ golpe: this.golpe, desde: t, salta: this.salta }); this.cambia = true; }
  // la receta que hay ahora en el suelo: intacta hasta que llega el golpe
  receta(t) { const u = this.reloj(t); return (this.golpe && u >= GOLPE ? this.fase(this.faseEn(u)) : this.base).V; }
  marca(s, t) { const C = capa(this); C.sims.push({ sim: { sucesos: [{ ...s, t: 0 }] }, t0: t }); if (C.sims.length > MARCAS) C.sims.shift(); this.cambia = true; }
  arde(t) { return this.golpe && ESTADOS[this.golpe.fases[Math.max(0, this.faseEn(this.reloj(t)))][0]].arde === 1; }
  humea(t) { return !!this.golpe && this.golpe.dano !== 'oruga' && this.reloj(t) < this.fin(); }
  seMueve(t) { if (!this.golpe) return false; const u = this.reloj(t), k = this.faseEn(u); return u < 4.5 || (k > 0 && u - this.golpe.fases[k][1] < FUNDE + .1); }
  // ¿toca volver a dibujarlo? El resplandor de su propio fuego basta con refrescarlo unas doce veces por segundo
  pide(t, noche) { return this.cambia || this.seMueve(t) || (this.arde(t) && t - this.ultima > (noche ? .08 : .16)); }
  dibuja(t, noche) { const S = this.vista, u = this.reloj(t), g = this.golpe; this.coloca(u); const e = this.puesto; if (this.enVista !== e) { this.suelo3d(e); this.enVista = e; }
    const alba = g ? Math.max(0, 1 - u / .5) * 1.4 : 0, arde = this.arde(t) ? (noche ? .75 : .2) * (.8 + .2 * Math.sin(u * 23)) : 0, F = g && e.V.focos[0], f = alba > arde ? [this.x, -this.y - 1, 4] : F ? [F.x, -F.y, 3.4] : null;
    this.buf.fill(255); S.sobre(this.buf, f, Math.max(alba, arde)); if (this.capa?.sims.length) { this.capa.t = t; this.capa.enChapa(this.buf); } this.ocupado(); this.cambia = false; this.ultima = t; }
  // la caja, en su ventana, de lo que de verdad ocupa su dibujo con la sombra
  ocupado() { const { mat } = this.vista, B = this.buf; let a = LADO, b = LADO, c = 0, e = 0; for (let y = 0, i = 0; y < LADO; y++) for (let x = 0; x < LADO; x++, i++) if (B[i * 4] < 255 || mat?.[i]) { if (x < a) a = x; if (x >= c) c = x + 1; if (y < b) b = y; e = y + 1; } this.caja = c ? [a, b, c, e] : [0, 0, LADO, LADO]; }
  // sus mallas, en ejes del terreno, con su nombre delante para saber a quién se ha dado
  forma(t) { this.coloca(this.reloj(t)); const lleva = new T.Matrix4().makeTranslation(-this.x0 / PPM, this.y0 / PPM, 0); return forma(this).map(P => ({ ...P, parte: this.id + '|' + P.parte, entra: P.entra.clone().multiply(lleva) })); }
  eje(t) { this.coloca(this.reloj(t)); const K = this.m.torre; return [K.position.x + this.x0 / PPM, -K.position.y + this.y0 / PPM]; }
  boca(t) { this.coloca(this.reloj(t)); this.m.torre.updateMatrixWorld(true); const b = this.punta.clone().applyMatrix4(this.m.torre.matrixWorld); return [b.x + this.x0 / PPM, -b.y + this.y0 / PPM, b.z]; } }
