/* Datos inventados para la maqueta del radar: siempre los mismos, con la forma de /datos más las visitas */
function simulados() {
  let z = 20261227; const az = () => (z = z * 16807 % 2147483647) / 2147483647, ent = (a, b) => a + Math.floor(az() * (b - a + 1));
  const pesa = xs => { let t = az() * xs.reduce((a, x) => a + x[1], 0); for (const x of xs) if ((t -= x[1]) <= 0) return x[0]; return xs[0][0]; };
  const C = [['Zaragoza', 'ES', 41.65, -.88, 30], ['Madrid', 'ES', 40.42, -3.7, 22], ['Barcelona', 'ES', 41.39, 2.17, 15], ['Valencia', 'ES', 39.47, -.38, 7], ['Sevilla', 'ES', 37.39, -5.98, 5], ['Bilbao', 'ES', 43.26, -2.93, 5], ['Huesca', 'ES', 42.14, -.41, 4], ['Málaga', 'ES', 36.72, -4.42, 3], ['A Coruña', 'ES', 43.36, -8.41, 2], ['Palma', 'ES', 39.57, 2.65, 2], ['Murcia', 'ES', 37.99, -1.13, 2], ['Valladolid', 'ES', 41.65, -4.72, 2], ['Las Palmas', 'ES', 28.12, -15.43, 1],
    ['Toulouse', 'FR', 43.6, 1.44, 1.5], ['París', 'FR', 48.86, 2.35, 2], ['Lisboa', 'PT', 38.72, -9.14, 1.5], ['Londres', 'GB', 51.51, -.13, 2], ['Berlín', 'DE', 52.52, 13.4, 1.6], ['Milán', 'IT', 45.46, 9.19, 1], ['Ciudad de México', 'MX', 19.43, -99.13, 3], ['Buenos Aires', 'AR', -34.6, -58.38, 2.4], ['Bogotá', 'CO', 4.71, -74.07, 1.4], ['Santiago', 'CL', -33.45, -70.67, 1], ['Nueva York', 'US', 40.71, -74.01, 1.2]].map(c => [c, c[4]]);
  const horas = [1, .6, .3, .2, .1, .1, .3, .8, 1.5, 2, 2.2, 2.4, 2.6, 2.8, 3, 3, 3.2, 3.8, 4.5, 5, 5.5, 6, 5, 3].map((p, h) => [h, p]), ahora = Date.now(), visitas = [], salas = [], partidas = [], tuto = [];
  for (let d = 185; d >= 0; d--) {
    const dia = new Date(ahora); dia.setHours(0, 0, 0, 0); dia.setDate(dia.getDate() - d); const finde = [0, 5, 6].includes(dia.getDay()) ? 1.6 : 1, cuando = () => { const x = new Date(dia); x.setHours(pesa(horas), ent(0, 59), ent(0, 59)); return +x; };
    for (let i = Math.round((9 + (185 - d) * .13) * finde * (.7 + az() * .6)); i--;) {
      const [c, p, la, lo] = pesa(C), f = cuando(), m = az() < .68, de = pesa([['Directo', 52], ['Google', 18], ['Instagram', 12], ['GitHub', 7], ['Reddit', 6], ['Bing', 2]]);
      for (let j = 0, r = pesa([['/', 70], ['/sala', 14], ['/proyectos', 8], ['/tutorial', 8]]); j < ent(1, 4); j++, r = pesa([['/sala', 30], ['/tutorial', 28], ['/proyectos', 18], ['/proyectos/last-known-position', 13], ['/proyectos/explosiones', 9], ['/', 10]])) visitas.push({ f: f + j * 7e4, r, c, p, la, lo, m, de, u: !j });
    }
    for (let i = Math.round((1 + (185 - d) * .025) * finde * (.4 + az() * 1.2)); i--;) {
      const s = { f: cuando() }; salas.push(s); if (az() < .14) continue; s.entra = true; if (az() < .12) continue; s.empieza = true;
      const n = ent(4, 6), p = { f: s.f + 2e5, g: Math.min(n, pesa([[1, 20], [2, 30], [3, 19], [4, 17], [5, 9], [6, 5]])), n, mapa: pesa([['barrio', 45], ['el-gancho', 28], ['actur', 27]]), min: ent(8, 20), noches: ent(1, 3) }; partidas.push(p);
      if (az() < .7) { s.termina = true; p.fin = pesa([['huida', 58], ['robo', 14], ['cae', 18], ['muertos', 10]]); p.min += ent(12, 25); p.noches += ent(2, 4); p.esc = p.fin === 'huida' ? ent(1, p.g) : p.fin === 'robo' ? 1 : 0; } else p.deja = pesa([['amanecer', 20], ['voto', 14], ['aportar', 10], ['saqueo', 30], ['noche', 22], ['huida', 4]]);
    }
    for (let i = ent(0, 3 + (d < 90)); i--;) { const f = cuando(); tuto.push({ f }); if (az() < .6) tuto.push({ f: f + 4e5, ok: true }); }
  }
  for (const [i, c] of [[1, 0], [2, 1], [4, 5]]) { const [n, p, la, lo] = C[c][0]; visitas.push({ f: ahora - i * 6e4, r: '/', c: n, p, la, lo, m: true, de: 'Directo', u: true }); }
  const ok = xs => xs.filter(x => x.f <= ahora).sort((a, b) => a.f - b.f);
  return { ahora, desde: ahora - 185 * 864e5, fallo: null, visitas: ok(visitas), salas: ok(salas), partidas: ok(partidas), tuto: ok(tuto) };
}
