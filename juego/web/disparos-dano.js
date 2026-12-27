// Qué le hace cada disparo a un vehículo. PROPUESTA de reglas sencillas, sin nada de dibujo: borra una línea de REGLAS y ese daño deja de existir;
// con REGLAS vacío, los disparos solo dejan marca. Los toques vienen de disparos-vehiculo.js, en ejes del propio vehículo.
// Cada regla: arma, zona y cara (null = cualquiera), cuántos toques hacen falta y cómo queda (daño de vehiculos-recetas.js). Vale la primera que encaje.
// Lo que no sale aquí aguanta: fusil y ametralladora siempre, y el frente del casco y de la torreta con cualquier arma.
export const REGLAS = [
  { arma: 'canon',   zona: 'rodaje', cara: null, toques: 3, dano: 'oruga' },
  { arma: 'canon',   zona: 'motor',  cara: ['detras', 'arriba'], toques: 4, dano: 'quemado' },
  { arma: 'canonHE', zona: 'rodaje', cara: null, toques: 4, dano: 'oruga' },
  { arma: 'carro',   zona: 'rodaje', cara: null, toques: 1, dano: 'oruga' },
  { arma: 'carro',   zona: 'motor',  cara: null, toques: 1, dano: 'quemado' },
  { arma: 'carro',   zona: 'casco',  cara: ['lado', 'detras', 'arriba'], toques: 1, dano: 'torreta' },
  { arma: 'carro',   zona: 'torre',  cara: ['lado', 'detras', 'arriba'], toques: 1, dano: 'abierto' },
  { arma: 'carroHE', zona: 'rodaje', cara: null, toques: 1, dano: 'oruga' },
  { arma: 'carroHE', zona: 'motor',  cara: ['arriba'], toques: 1, dano: 'quemado' },
  { arma: 'cohete',  zona: 'rodaje', cara: null, toques: 1, dano: 'oruga' },
  { arma: 'cohete',  zona: 'motor',  cara: null, toques: 1, dano: 'quemado' },
  { arma: 'cohete',  zona: 'casco',  cara: ['lado', 'detras'], toques: 1, dano: 'quemado' },
  { arma: 'cohete',  zona: 'casco',  cara: ['arriba'], toques: 1, dano: 'torreta' },
  { arma: 'cohete',  zona: 'torre',  cara: ['detras'], toques: 1, dano: 'quemado' },
  { arma: 'cohete',  zona: 'torre',  cara: ['arriba'], toques: 1, dano: 'torreta' },
];
const GRAVE = { oruga: 1 }, grave = d => d ? GRAVE[d] || 2 : 0;   // un carro inmovilizado todavía se puede destruir; uno destruido, ya no
export const ZONAS = { rodaje: 'el rodaje', motor: 'el motor', casco: 'el casco', torre: 'la torreta', canon: 'el cañón', optica: 'una óptica', resto: 'un resto' }, CARAS = { frente: 'de frente', lado: 'de costado', detras: 'por detrás', arriba: 'desde arriba' };

// c: { parte: 'casco' | 'torre' | ..., l: [derecha, delante, alto] en metros desde el centro de la parte, dl: hacia dónde iba la bala en esos ejes, sup }
// Las medidas son las del T-90M; otro modelo necesita las suyas
export const zona = { t90({ parte, l: [b, a, z], sup }) {
  if (parte === 'torre') return a > 1.95 && Math.abs(b) < .35 ? 'canon' : sup === 'vidrio' ? 'optica' : 'torre';
  if (parte !== 'casco') return 'resto';
  if (sup === 'goma' || (z < .95 && Math.abs(b) > 1.1)) return 'rodaje';
  return sup === 'vidrio' ? 'optica' : a < -1.9 ? 'motor' : 'casco'; } };
export function cara({ dl: [b, a, z] }) { if (z < -.6) return 'arriba'; const g = Math.atan2(Math.abs(b), -a) * 180 / Math.PI; return g < 45 ? 'frente' : g > 135 ? 'detras' : 'lado'; }

// previos y nuevo: toques { arma, zona, cara, rebota }. ya: el daño que tiene. Da { dano } si cambia, y { van, de } si va sumando
export function juzga(previos, nuevo, ya) { if (nuevo.rebota) return null; const vale = (r, t) => !t.rebota && r.arma === t.arma && r.zona === t.zona && (!r.cara || r.cara.includes(t.cara)), r = REGLAS.find(r => vale(r, nuevo)); if (!r || grave(r.dano) <= grave(ya)) return null;
  const van = previos.filter(t => vale(r, t)).length + 1; return van >= r.toques ? { dano: r.dano, van, de: r.toques } : { van, de: r.toques }; }
