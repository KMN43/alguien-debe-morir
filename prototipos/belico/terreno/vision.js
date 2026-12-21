// Terreno del juego bélico: carga los pisos 0 y 1 (los genera terreno.py) y calcula qué se ve desde dónde.
// Sirve igual en el navegador (visor.html) y en Node (prueba.mjs).

const TIPOS = { u8: Uint8Array, i16: Int16Array, u16: Uint16Array, f32: Float32Array };

// leer(nombre, binario) -> Promise<string | ArrayBuffer>
export async function cargarTerreno(leer) {
  const meta = JSON.parse(await leer('meta.json', false));
  const T = { meta, W: meta.ancho, H: meta.alto, mpp: meta.metros_por_pixel };
  await Promise.all(Object.entries(meta.capas).map(async ([k, c]) => { T[k] = new TIPOS[c.tipo](await leer(k + '.bin', true)); }));
  return T;
}

export const ALTURAS = {
  tumbado: 0.4, agachado: 1.0, de_pie: 1.7, vehiculo: 2.5,
  ventana_1: 4.5, ventana_2: 7.5, dron_50: 50, dron_150: 150,
};

// Cuánto se ve cada celda (0-1) desde un observador en (ox, oy).
//  hObs: altura del observador sobre el suelo. Si está en un edificio, mira desde dentro (una ventana a esa altura)
//        y su propio edificio no le tapa.
//  hObj: altura de lo que se busca (tumbado 0,4; de pie 1,7...).
// Los edificios y el relieve tapan del todo. La vegetación tapa en parte: cada celda de copa que cruza
// el rayo por debajo de su altura deja pasar (1 - paso) de la vista, y la del propio objetivo, (1 - ocultación).
// Devuelve { vis: Float32Array, porque: Uint8Array } con el motivo de cada celda (ver MOTIVOS).
export const MOTIVOS = ['se ve', 'fuera del alcance', 'lo tapa el relieve', 'lo tapa un edificio', 'lo tapa la vegetación en parte', 'bajo una copa o un tejado'];
export function visibilidad(T, ox, oy, hObs, hObj, opc = {}) {
  const { W, H, mpp } = T, paso = opc.paso ?? 0.35, alcance = (opc.alcance ?? 1e9) / mpp;
  const vis = new Float32Array(W * H).fill(-1), porque = new Uint8Array(W * H);
  ox = Math.round(ox); oy = Math.round(oy);
  const io = oy * W + ox;
  const z0 = T.cota[io] + hObs, propio = T.edificio[io];
  vis[io] = 1;
  const copas = new Float32Array(4096);   // pendiente de la copa de cada celda de vegetación ya cruzada
  const rayo = (tx, ty) => {
    const dx = tx - ox, dy = ty - oy, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)));
    let maxPend = -Infinity, quien = 0, nc = 0;   // quien: 2 relieve, 3 edificio
    for (let s = 1; s <= n; s++) {
      const x = Math.round(ox + dx * s / n), y = Math.round(oy + dy * s / n), i = y * W + x;
      const d = Math.hypot(x - ox, y - oy);
      if (d > alcance) { if (vis[i] < 0) { vis[i] = 0; porque[i] = 1; } continue; }
      const suelo = T.cota[i], veg = T.alto_vegetacion[i], sol = propio >= 0 && T.edificio[i] === propio ? 0 : T.alto_solido[i];
      // El objetivo: en un edificio está dentro (lo tapa según su ocultación); bajo una copa más alta que él, igual.
      const pend = (suelo + sol + hObj - z0) / d;
      let v, m;
      if (pend < maxPend) { v = 0; m = quien; }
      else {
        let k = 0; for (let c = 0; c < nc && k < 13; c++) if (copas[c] > pend) k++;   // copas que el rayo cruza por debajo
        v = Math.pow(1 - paso, k); m = k ? 4 : 0;
        if (sol > 0 || veg > hObj) { v *= 1 - T.ocultacion[i]; m = 5; }
      }
      if (v > vis[i]) { vis[i] = v; porque[i] = m; }
      else if (vis[i] < 0) { vis[i] = 0; porque[i] = m; }
      // Lo que esta celda tapa a las de detrás
      const pSol = (suelo + sol - z0) / d;
      if (pSol > maxPend) { maxPend = pSol; quien = sol > 0 ? 3 : 2; }
      if (veg > 0 && nc < copas.length) copas[nc++] = (suelo + veg - z0) / d;
    }
  };
  for (let x = 0; x < W; x++) { rayo(x, 0); rayo(x, H - 1); }
  for (let y = 0; y < H; y++) { rayo(0, y); rayo(W - 1, y); }
  // celdas que ningún rayo pisó: rayo propio
  for (let i = 0; i < W * H; i++) if (vis[i] < 0) rayo(i % W, (i / W) | 0);
  for (let i = 0; i < W * H; i++) if (vis[i] < 0) { vis[i] = 0; porque[i] = 1; }
  return { vis, porque };
}
