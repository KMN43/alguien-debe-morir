// Los sitios de la partida: calles y edificios reales de Pastriz, en píxeles del mapa (888 × 497). Nombres de OpenStreetMap.
export const LUGARES = {
  mejanas: { x: 302, y: 482, n: 'Casas de las Mejanas', c: 'Mejanas' },
  movera: { x: 350, y: 178, n: 'Carretera de Movera', c: 'Movera' },
  delicias: { x: 394, y: 464, n: 'Calle de las Delicias', c: 'Delicias' },
  cajal: { x: 436, y: 283, n: 'Calle Ramón y Cajal', c: 'R. y Cajal' },
  plaza: { x: 460, y: 364, n: 'Plaza España', c: 'Plaza' },
  pilar: { x: 486, y: 409, n: 'Calle Pilar', c: 'Pilar' },
  colegio: { x: 510, y: 241, n: 'Colegio La Portada', c: 'Colegio' },
  medico: { x: 529, y: 364, n: 'Centro médico', c: 'Médico' },
  ermita: { x: 551, y: 214, n: 'Ermita de Santa Ana', c: 'Ermita' },
  alfranca: { x: 610, y: 441, n: 'Camino de la Alfranca', c: 'Alfranca' },
  puebla: { x: 632, y: 182, n: 'Camino de La Puebla', c: 'La Puebla' },
};
export const IDS = Object.keys(LUGARES);
export const TRAMOS = [['mejanas', 'delicias'], ['delicias', 'pilar'], ['delicias', 'plaza'], ['movera', 'cajal'], ['movera', 'colegio'], ['cajal', 'plaza'], ['cajal', 'colegio'],
  ['plaza', 'pilar'], ['plaza', 'medico'], ['plaza', 'colegio'], ['pilar', 'medico'], ['pilar', 'alfranca'], ['colegio', 'ermita'], ['colegio', 'medico'], ['ermita', 'puebla'], ['ermita', 'medico'], ['medico', 'alfranca']];
export const VECINOS = Object.fromEntries(IDS.map(a => [a, TRAMOS.filter(t => t.includes(a)).map(t => t[0] === a ? t[1] : t[0])]));
export const lejos = (a, b) => { if (a === b) return 0; let ola = [a], d = 0; const v = new Set(ola); while (ola.length) { d++; ola = ola.flatMap(x => VECINOS[x]).filter(x => !v.has(x) && v.add(x)); if (ola.includes(b)) return d; } return 99; };
export const SALIDAS = ['alfranca', 'puebla'], EMPIEZAN = ['mejanas', 'movera'];
// Puestos fijos enemigos: los mismos que en ../terreno/movimiento.html
export const PUESTOS = [{ x: 384, y: 426, h: 7.5 }, { x: 390, y: 360, h: 7.5 }, { x: 294, y: 120, h: 7.5 }];
