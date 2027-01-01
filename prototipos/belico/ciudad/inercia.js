// El peso de lo que se mueve: un valor que sigue a otro con inercia (sistema de segundo orden, como en «Giving Personality to Procedural Animations using Math», de t3ssel8r). Sin pantalla.
// f: rapidez, en vaivenes por segundo. z: 0 no para nunca, menos de 1 rebota antes de asentarse, 1 llega sin pasarse. r: 0 arranca despacio, 2 va sujeto (como una torre a su motor), más de 1 se pasa, menos de 0 coge impulso hacia atrás.
// Solo mueve lo que se ve: ni rutas, ni puntería, ni choques dependen de esto.
export const PESO = {
  mi24: { f: .5, z: .48, r: 0 }, mi8: { f: .38, z: .42, r: 0 },
  // blando: grados por cada m/s² al acelerar y frenar; curva: grados por cada m/s² de lado
  uaz: { f: 1.5, z: .26, r: 0, blando: .5, curva: .55 }, tigre: { f: 1.35, z: .32, r: 0, blando: .42, curva: .45 }, ural: { f: 1.05, z: .28, r: 0, blando: .45, curva: .55 }, btr: { f: 1.1, z: .34, r: 0, blando: .36, curva: .36 }, carro: { f: .95, z: .36, r: 0, blando: .34, curva: .28 },
  torre: { f: 1.3, z: .5, r: 2 } };
export const nace = (x = 0) => ({ x, y: x, v: 0 });
export function sigue(s, x, { f, z, r }, dt) { const w = Math.PI * 2 * f, k1 = 2 * z / w, k2 = Math.max(1 / (w * w), dt * dt / 2 + dt * k1 / 2, dt * k1), dx = (x - s.x) / dt; /* k2 se sujeta para que un cuadro lento no lo dispare */ s.x = x; s.y += dt * s.v; s.v += dt * (x + r * z / w * dx - s.y - k1 * s.v) / k2; return s.y; }
export const quieta = (s, e = .03) => Math.abs(s.y - s.x) < e && Math.abs(s.v) < e * 8;
// Casco de un vehículo: hunde el morro al frenar, lo levanta al arrancar y se echa hacia fuera en las curvas. Devuelve si aún se mueve
export function bambolea(u, dt) { const m = PESO[u.k]; if (!m || !m.blando || !(dt > 0)) return false; const b = u.casco3 ??= { cab: nace(), ala: nace(), v: u.v, g: u.g }, tope = (v, a) => Math.max(-a, Math.min(a, v)), giro = Math.atan2(Math.sin(u.g - b.g), Math.cos(u.g - b.g)) / dt, a = tope((u.v - b.v) / dt, 5.5), lado = tope(u.v * giro, 7); b.v = u.v; b.g = u.g; sigue(b.cab, a * m.blando, m, dt); sigue(b.ala, lado * m.curva, m, dt); if (a || lado || !quieta(b.cab) || !quieta(b.ala)) return true; b.cab = nace(); b.ala = nace(); return false; }
