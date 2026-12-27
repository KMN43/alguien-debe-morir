// Reglas de la escena sencilla, sin nada de dibujo. De Jorge: el daño va en tres pasos (aguanta, inmovilizado, destruido), un vehículo aplasta la
// trinchera y todas las armas la desgastan. Los NÚMEROS de este archivo son propuesta de Claude: se cambian aquí y en ningún otro sitio.
import { REGLAS as DEL_T90, zona as zonaT90, cara } from './disparos-dano.js';
export { cara };

// ---- vehículos ---- arma: lo que dispara su torreta
export const VEHICULOS = {
  t90: { nombre: 'T-90', arma: 'carro' },
  bmp2: { nombre: 'BMP-2', arma: 'canon' },
  ural: { nombre: 'Ural', arma: null } };
export const ARMAS_FUERA = { fusil: 'Fusil', ametralladora: 'Ametralladora', canon: 'Cañón de 25 mm, flecha', canonHE: 'Cañón de 25 mm, explosivo', carro: 'Carro, flecha', carroHE: 'Carro, explosivo', cohete: 'Cohete' };
// Explosiones: hasta cuántos metros del vehículo lo destruyen o lo inmovilizan (en el Ural, de chapa, llegan más lejos; en el T-90, menos), y cuánto
// desgastan la trinchera y hasta dónde. solo: a quién afectan
export const EXPLOSIONES = {
  mortero:    { nombre: 'Mortero', destruye: .3, para: 3, trinchera: 35, alcance: 3 },
  dron:       { nombre: 'Dron', destruye: .5, para: 1.5, trinchera: 25, alcance: 2.4 },
  aire:       { nombre: 'Estallido en el aire', destruye: 2, para: 8, trinchera: 0, alcance: 0, solo: ['ural'] },
  artilleria: { nombre: 'Artillería', destruye: 2.5, para: 6, trinchera: 90, alcance: 6 },
  pesada:     { nombre: 'Artillería pesada', destruye: 6, para: 12, trinchera: 160, alcance: 11 },
  bomba:      { nombre: 'Bomba aérea', destruye: 12, para: 22, trinchera: 250, alcance: 16 },
  fosforo:    { nombre: 'Fósforo', destruye: 5, para: 0, trinchera: 0, alcance: 0, solo: ['ural'] },
  municion:   { nombre: 'Munición que estalla', destruye: 5, para: 10, trinchera: 80, alcance: 7 } };
export const AGUANTE = { t90: .6, bmp2: 1, ural: 1.5 };
export function sufre(tipo, modelo, metros, ya) { const E = EXPLOSIONES[tipo], k = AGUANTE[modelo]; if (E.solo && !E.solo.includes(modelo)) return null; const d = metros < E.destruye * k ? (metros <= 0 && E.destruye > 2 && modelo !== 'ural' ? 'torreta' : 'quemado') : metros < E.para * k ? 'oruga' : null; return d && grave(d) > grave(ya) ? d : null; }
export function socava(tramos, tipo, x, y) { const E = EXPLOSIONES[tipo], tocados = [], cae = []; for (const T of tramos) { const f = 1 - Math.hypot(T.x - x, T.y - y) / (E.alcance || 1e-9), antes = T.dano; if (f <= 0) continue; T.dano = Math.min(TRAMO.aguante, antes + E.trinchera * Math.min(1, f * 1.5)); if (T.dano === antes) continue; tocados.push(T); if (T.dano === TRAMO.aguante) cae.push(T); } return { tocados, cae }; }

// dónde ha dado, en ejes del propio vehículo: l = [derecha, delante, alto] en metros. Las medidas salen de sus mallas (vehiculos-modelos3d.js)
export const zona = {
  t90: zonaT90.t90,
  bmp2({ parte, l: [b, a, z], sup }) {   // el motor va delante, a la derecha del conductor
    if (parte === 'torre') return a > 1.05 && Math.abs(b) < .3 ? 'canon' : sup === 'vidrio' ? 'optica' : 'torre';
    if (parte !== 'casco') return 'resto';
    if (sup === 'goma' || (z < .95 && Math.abs(b) > 1.1)) return 'rodaje';
    return a > .75 ? 'motor' : 'casco'; },
  ural({ parte, l: [, a, z], sup }) {
    if (parte !== 'casco') return 'resto';
    if (sup === 'goma' && a < 0 || sup === 'goma' && a > 1) return 'rodaje';   // la de repuesto, tras la cabina, no cuenta
    return a > 2 ? 'motor' : a > .45 ? 'cabina' : z < 1 ? 'bastidor' : 'carga'; } };

// Cada regla: arma, zonas y caras (sin ellas, cualquiera), cuántos toques hacen falta y cómo queda (rebote: cuenta aunque roce, en chapa fina). Vale la primera que encaje; lo que no sale, aguanta
const bmp2 = [
  { arma: 'canon', zona: ['rodaje'], toques: 2, dano: 'oruga' },
  { arma: 'canon', zona: ['motor', 'casco', 'torre'], cara: ['lado', 'detras', 'arriba'], toques: 3, dano: 'quemado' },
  { arma: 'canon', zona: ['motor', 'casco', 'torre'], cara: ['frente'], toques: 5, dano: 'quemado' },
  { arma: 'canonHE', zona: ['rodaje'], toques: 3, dano: 'oruga' },
  { arma: 'canonHE', zona: ['motor', 'casco', 'torre'], toques: 6, dano: 'quemado' },
  { arma: 'carro', zona: ['rodaje'], toques: 1, rebote: 1, dano: 'oruga' },
  { arma: 'carro', zona: ['motor'], toques: 1, rebote: 1, dano: 'quemado' },
  { arma: 'carro', zona: ['casco'], toques: 1, rebote: 1, dano: 'abierto' },
  { arma: 'carro', zona: ['torre'], toques: 1, rebote: 1, dano: 'torreta' },
  { arma: 'carroHE', zona: ['rodaje'], toques: 1, rebote: 1, dano: 'oruga' },
  { arma: 'carroHE', toques: 1, rebote: 1, dano: 'quemado' },
  { arma: 'cohete', zona: ['rodaje'], toques: 1, dano: 'oruga' },
  { arma: 'cohete', zona: ['motor', 'torre'], toques: 1, dano: 'quemado' },
  { arma: 'cohete', zona: ['casco'], toques: 1, dano: 'abierto' } ];
const ural = [
  { arma: 'fusil', zona: ['rodaje'], toques: 6, dano: 'oruga' },
  { arma: 'fusil', zona: ['motor'], toques: 12, dano: 'oruga' },
  { arma: 'ametralladora', zona: ['rodaje'], toques: 4, dano: 'oruga' },
  { arma: 'ametralladora', zona: ['motor'], toques: 6, dano: 'oruga' },
  { arma: 'ametralladora', zona: ['cabina', 'carga'], toques: 15, dano: 'quemado' },
  { arma: 'canon', zona: ['rodaje', 'bastidor'], toques: 1, dano: 'oruga' },
  { arma: 'canon', zona: ['motor', 'cabina', 'carga'], toques: 3, dano: 'quemado' },
  { arma: 'canonHE', zona: ['rodaje', 'bastidor'], toques: 1, dano: 'oruga' },
  { arma: 'canonHE', zona: ['motor', 'cabina', 'carga'], toques: 2, dano: 'quemado' },
  { arma: 'carro', toques: 1, rebote: 1, dano: 'quemado' },
  { arma: 'carroHE', toques: 1, rebote: 1, dano: 'quemado' },
  { arma: 'cohete', toques: 1, dano: 'quemado' } ];
export const REGLAS = { t90: DEL_T90.map(r => ({ ...r, zona: [r.zona] })), bmp2, ural };

const grave = d => !d ? 0 : d === 'oruga' ? 1 : 2;
export const ESTADO = ['Aguanta', 'Inmovilizado', 'Destruido'], estadoDe = dano => ESTADO[grave(dano)];
// previos y nuevo: toques { arma, zona, cara, rebota }. ya: el daño que tiene. Da el daño nuevo, o null si aguanta
export function juzga(modelo, previos, nuevo, ya) {
  const vale = (r, t) => (!t.rebota || r.rebote) && r.arma === t.arma && t.zona !== 'resto' && (!r.zona || r.zona.includes(t.zona)) && (!r.cara || r.cara.includes(t.cara)), r = REGLAS[modelo].find(r => vale(r, nuevo));
  return r && grave(r.dano) > grave(ya) && previos.filter(t => vale(r, t)).length + 1 >= r.toques ? r.dano : null; }

// ---- la trinchera ---- va por tramos: cada impacto le quita aguante al suyo y, si es grande, algo a los vecinos
export const TRAMO = { largo: 3, cerca: 2.4, aguante: 100 };   // metros de cada tramo; a cuántos metros del eje cuenta un impacto
export const DESGASTE = { fusil: 1.5, ametralladora: 3, canon: 10, canonHE: 12, carro: 45, carroHE: 60, cohete: 60 }, SALPICA = { carro: .3, carroHE: .4, cohete: .4 };
export function desgasta(tramos, arma, x, y) { const l = tramos.map((T, i) => [Math.hypot(T.x - x, T.y - y), i]).sort((a, b) => a[0] - b[0]); if (!l.length || l[0][0] > TRAMO.cerca) return null;
  const cae = [], quita = (T, n) => { const antes = T.dano; T.dano = Math.min(TRAMO.aguante, T.dano + n); if (antes < TRAMO.aguante && T.dano === TRAMO.aguante) cae.push(T); return T.dano !== antes; }; const tocados = [];
  if (quita(tramos[l[0][1]], DESGASTE[arma] || 0)) tocados.push(tramos[l[0][1]]);
  if (SALPICA[arma]) for (const [d, i] of l.slice(1)) { if (d > TRAMO.largo * 1.4) break; if (quita(tramos[i], DESGASTE[arma] * SALPICA[arma])) tocados.push(tramos[i]); }
  return { tocados, cae }; }

// ---- sitio que ocupa cada uno ---- rectángulo girado: { x, y, ang (grados, 0 = norte), L, W }
export const TAMANO = { t90: { L: 6.95, W: 3.59 }, bmp2: { L: 6.74, W: 3.15 }, ural: { L: 7.37, W: 2.5 } };
export const ejes = ang => { const g = ang * Math.PI / 180; return [Math.sin(g), -Math.cos(g)]; };
export function chocan(p, q, aire = .3) { const E = [ejes(p.ang), ejes(q.ang)], dx = q.x - p.x, dy = q.y - p.y;
  for (const [ux, uy] of E) for (const [nx, ny] of [[ux, uy], [-uy, ux]]) { const r = [p, q].reduce((s, o, i) => { const [a, b] = E[i]; return s + Math.abs(a * nx + b * ny) * o.L / 2 + Math.abs(-b * nx + a * ny) * o.W / 2; }, 0); if (Math.abs(dx * nx + dy * ny) > r + aire) return false; }
  return true; }
// cuánto se sale un punto del rectángulo, en metros (0 = dentro)
export function fuera(r, x, y) { const [ux, uy] = ejes(r.ang), dx = x - r.x, dy = y - r.y; return Math.hypot(Math.max(0, Math.abs(dx * ux + dy * uy) - r.L / 2), Math.max(0, Math.abs(-dx * uy + dy * ux) - r.W / 2)); }

// ---- la torreta ---- por el lado más corto; angulos en grados
export const GIRO_TORRETA = 150;   // grados por segundo
export const corto = d => ((d + 180) % 360 + 360) % 360 - 180;
export function giraHacia(ahora, meta, dt) { const d = corto(meta - ahora), m = GIRO_TORRETA * dt; return Math.abs(d) <= m ? { ang: meta, listo: true } : { ang: ahora + Math.sign(d) * m, listo: false }; }
export const rumbo = (x0, y0, x1, y1) => Math.atan2(x1 - x0, y0 - y1) * 180 / Math.PI;

// ---- la marcha del T-90 ---- metros y segundos. De dónde sale cada cifra, en escena.md
export const MARCHA = {
  via: 2.79, huella: .58, apoyo: 4.27,   // descripción técnica del T-72A: entre orugas, ancho de cada una y largo que pisa
  campo: 12.5,      // 45 km/h campo a través
  arranca: 1.29,    // de 0 a 32 km/h en 12 s, con menos empuje cuanto más corre
  giro: 36,         // grados por segundo: una vuelta entera en 10 s
  frena: 3,         // estimado
  lateral: 2.5,     // estimado: cuánto se puede cerrar un giro en marcha antes de resbalar
  zanja: 2.5,       // estimado: a qué velocidad cruza la trinchera
  pivota: 40, sale: 12,   // estimado: con el blanco a más de 40 grados pivota, y arranca cuando está a menos de 12
  cerca: 4 };       // más cerca que esto no se le puede mandar
