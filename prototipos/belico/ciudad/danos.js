// Daños de las fachadas, sin pantalla. Cada celda está ENTERA, ROTA o es un HUECO. Va aparte del plan (datos/fachadas.json no cambia):
// un Map de muro a un byte por celda; un muro que no está en el Map está entero.
export const ENTERA = 0, ROTA = 1, HUECO = 2;
export const azar = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const huella = t => [...t].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
export const manzanaDe = (p, m) => p.edificios[m.e].ref.slice(0, 5);
export const largo = m => Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]);
// centro de una celda, en metros (x este, y norte, z altura), a «fuera» metros del muro
export function centro(p, m, x, fuera = 0) { const L = largo(m), u = (x.c + .5) * L / m.n, tx = (m.b[0] - m.a[0]) / L, ty = (m.b[1] - m.a[1]) / L; return [m.a[0] + tx * u + ty * fuera, m.a[1] + ty * u - tx * fuera, m.suelo + (x.f ? p.bajo + p.planta * (x.f - .5) : p.bajo / 2)]; }

// Un impacto en [x, y, z]: hueco dentro del radio y roto alrededor, con el borde irregular. Solo daña muros que miran hacia él. Un daño nunca se repara. Devuelve los muros que han cambiado
export function impacta(p, danos, [x, y, z], radio) {
  const tocados = new Set(), R = radio * 1.9 + 2;
  for (const m of p.muros) {
    if (!m.celdas.length || Math.min(m.a[0], m.b[0]) - R > x || Math.max(m.a[0], m.b[0]) + R < x || Math.min(m.a[1], m.b[1]) - R > y || Math.max(m.a[1], m.b[1]) + R < y) continue;
    const L = largo(m); if (((x - m.a[0]) * (m.b[1] - m.a[1]) - (y - m.a[1]) * (m.b[0] - m.a[0])) / L < -.3) continue; // el impacto queda detrás
    m.celdas.forEach((c, i) => {
      const q = centro(p, m, c), d = Math.hypot(q[0] - x, q[1] - y, q[2] - z) * (.82 + .36 * ((c.s * 7919 + c.c * 31 + c.f * 17) % 97) / 97), n = d < radio ? HUECO : d < radio * 1.9 ? ROTA : ENTERA;
      if (n > (danos.get(m)?.[i] ?? 0)) { if (!danos.has(m)) danos.set(m, new Uint8Array(m.celdas.length)); danos.get(m)[i] = n; tocados.add(m); }
    });
  }
  return tocados;
}

// Un derrumbe: un mordisco en V desde el tejado hasta la planta «baja», de «ancho» metros arriba, en la fachada más cercana a [x, y]. Sigue en los tramos contiguos de la misma fachada
export function derrumba(p, danos, [x, y], ancho, baja = 0, alcance = 25) {
  let M, mejor = 1e9, U = 0; const tocados = new Set(), eje = m => { const L = largo(m); return [(m.b[0] - m.a[0]) / L, (m.b[1] - m.a[1]) / L, L]; };
  for (const m of p.muros) { if (!m.celdas.length || m.tipo === 'luces') continue; const [tx, ty, L] = eje(m), u = Math.min(L, Math.max(0, (x - m.a[0]) * tx + (y - m.a[1]) * ty)), d = Math.hypot(m.a[0] + tx * u - x, m.a[1] + ty * u - y); if (d < mejor) { mejor = d; M = m; U = u; } }
  if (!M || mejor > alcance) return tocados;
  const [tx, ty] = eje(M), X = M.a[0] + tx * U, Y = M.a[1] + ty * U, alta = M.p;
  for (const m of p.muros) { const [a, b, L] = eje(m); if (!m.celdas.length || m.tipo !== M.tipo || a * tx + b * ty < .7 || Math.hypot((m.a[0] + m.b[0]) / 2 - X, (m.a[1] + m.b[1]) / 2 - Y) > ancho + L) continue;
    m.celdas.forEach((c, i) => { const q = centro(p, m, c), u = Math.abs((q[0] - X) * tx + (q[1] - Y) * ty), f = Math.abs((q[1] - Y) * tx - (q[0] - X) * ty); if (f > 3 || c.f < baja - 1) return; const medio = ancho / 2 * Math.max(.3, (c.f - baja + 1) / (alta - baja)) + (c.s % 7 - 3) * .2, n = c.f >= baja && u < medio ? HUECO : u < medio + 4 ? ROTA : ENTERA;
      if (n > (danos.get(m)?.[i] ?? 0)) { if (!danos.has(m)) danos.set(m, new Uint8Array(m.celdas.length)); danos.get(m)[i] = n; tocados.add(m); } }); }
  return tocados;
}

// Cuánto se ha castigado un sitio, de 0 a 1: focos de unos cientos de metros, fijos en el plano. No depende de qué manzanas haya
export function castigo(semilla, x, y) {
  const L = 260, i = Math.floor(x / L), j = Math.floor(y / L), u = x / L - i, v = y / L - j, s = t => t * t * (3 - 2 * t), n = (a, b) => azar(huella(`${semilla}|${a}|${b}`))(), h = (n(i, j) * (1 - s(u)) + n(i + 1, j) * s(u)) * (1 - s(v)) + (n(i, j + 1) * (1 - s(u)) + n(i + 1, j + 1) * s(u)) * s(v);
  return s(Math.min(1, Math.max(0, (h - .42) / .36)));
}
// Daños por semilla: la misma semilla da los mismos daños en cada manzana, se mire la zona que se mire. «cuanto»: impactos por cada 100 celdas en pleno foco
export function siembra(p, semilla, { cuanto = 3.5, manzana = '', focos = true, derrumbes = true } = {}, danos = new Map()) {
  const por = new Map(); for (const m of p.muros) { const q = manzanaDe(p, m); if (m.celdas.length && m.tipo !== 'luces' && q.startsWith(manzana)) por.has(q) ? por.get(q).push(m) : por.set(q, [m]); }
  for (const [q, muros] of por) {
    const r = azar(huella(`${semilla}/${q}`)), total = muros.reduce((s, m) => s + m.celdas.length, 0), solo = { ...p, muros: p.muros.filter(m => manzanaDe(p, m) === q) }, fuerza = m => focos ? castigo(semilla, (m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2) : 1;
    const elige = () => { let k = Math.floor(r() * total), i = 0; while (k >= muros[i].celdas.length) k -= muros[i++].celdas.length; return [muros[i], muros[i].celdas[k]]; };
    for (let n = Math.floor(total * cuanto / 100 + r()); n > 0; n--) { const [m, c] = elige(), grande = r(), cae = r(); if (cae < fuerza(m)) impacta(solo, danos, centro(p, m, c, .5), grande < .55 ? 1.7 : grande < .85 ? 3 : 5); }
    if (derrumbes) for (let n = Math.floor(total / 450 + r()); n > 0; n--) { const [m, c] = elige(), ancho = 6 + 10 * r(), baja = Math.floor(r() * 3), cae = r(), f = fuerza(m); if (cae < f * f) { const [x, y] = centro(p, m, c); derrumba(solo, danos, [x, y], ancho, Math.min(baja, m.p - 1)); } }
  }
  return danos;
}
export const cuenta = danos => { const n = [0, 0, 0]; for (const t of danos.values()) for (const v of t) n[v]++; return { rotas: n[1], huecos: n[2] }; };
