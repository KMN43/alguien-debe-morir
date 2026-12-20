/* El mapa por capas en el juego: la imagen ya compuesta de día y de noche (mapas.js, de mapa-barrio/para-juego.py)
   y encima lo que se mueve: humo con viento, brasas, velas que titilan y el resplandor de los fuegos.
   Mismas reglas y valores que el visualizador (prototipos/mapa-capas, mapa-barrio/capas.md). Sin llamas: solo humo y brasas. */
window.Mapa = (() => {
  // los valores que eligió Jorge en el visualizador
  const P = { humo: 3, vida: 10, crece: 1.3, opacidad: .8, viento: 40, vfuerza: 9.5, subida: 18, brasas: 1.5, titila: 1, titilaV: 5.5, brillo: 1.75, oscuro: .82 };
  const NOCHE_LUZ = { gamma: .55, gana: 1.2 };   // brillo de la noche (gamma < 1 aclara las sombras)
  const CURVA = new Uint8ClampedArray(256).map((_, v) => Math.round(255 * (v / 255) ** NOCHE_LUZ.gamma * NOCHE_LUZ.gana));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16);
  const FPS = 20;
  let M = null, E = null, cv = null, cx = null, W = 0, H = 0, DIA = null, NOCHE = null, frame = null, NIEBLA = null;
  let mezcla = 0, quiere = 0, parts = [], copos = [], fuentes = [], ultimo = 0, pintado = 0, vivo = false, id = 0, ms = 0;   // ms: lo que tarda un fotograma (media)

  const datos = (url, w = W, h = H) => new Promise((ok, mal) => {
    const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(i, 0, 0); ok(x.getImageData(0, 0, w, h).data); }; i.onerror = mal; i.src = url;
  });

  // vista previa para el menú: el día de ese mapa en ese estilo (con su color), como imagen
  const PREVIAS = {};
  async function previa(m, estilo) {
    const k = m.id + '|' + estilo; if (PREVIAS[k]) return PREVIAS[k];
    const e = m.estilos[estilo] || m.estilos.Original, w = m.ancho, h = m.alto, d = await datos(e.nieve && m.diaNieve ? m.diaNieve : e.sol ? m.diaSol : m.dia, w, h);
    for (let p = 0, q = 0; p < w * h; p++, q += 4) { const c = tono(d[q], d[q + 1], d[q + 2], p % w, p / w | 0, e.tono, w, h); d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; }
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(d, w, h), 0, 0);
    return PREVIAS[k] = c.toDataURL();
  }
  // estilo: Original, Ceniza, Óxido (atardecer) o Enfermizo (neblina); cada uno trae sus dos imágenes y su etalonaje
  async function pon(m, lienzo, estilo = 'Original') {
    const mio = ++id; M = m; E = m.estilos[estilo] || m.estilos.Original; cv = lienzo; W = m.ancho; H = m.alto; cv.width = W; cv.height = H; cx = cv.getContext('2d');
    NIEBLA = E.niebla > 0 ? texNiebla(E.nieblaEsc) : null;
    const [d, n] = await Promise.all([datos(E.nieve && m.diaNieve ? m.diaNieve : E.sol ? m.diaSol : m.dia), datos(E.noche)]); if (mio !== id) return;
    // el día se guarda sin etalonar: aquí se le pone el color de la paleta (lo último que hace el visualizador de día)
    for (let p = 0, q = 0; p < W * H; p++, q += 4) { const c = tono(d[q], d[q + 1], d[q + 2], p % W, p / W | 0); d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; }
    // la noche sale muy oscura del visualizador: se aclara con una curva que sube mucho las sombras y poco las luces
    for (let q = 0; q < n.length; q += 4) for (let c = 0; c < 3; c++) n[q + c] = CURVA[n[q + c]];
    DIA = d; NOCHE = n; frame = cx.createImageData(W, H);
    copos = [];
    fuentes = m.humo.map(([x, y, f, fuego]) => ({ x, y, f, fuego: !!fuego, t: 0 })); parts = [];
    // que la partida no empiece con el cielo limpio: unos segundos de humo ya hechos
    for (let i = 0; i < P.vida * 4; i++) humo(.25);
    if (!vivo) { vivo = true; requestAnimationFrame(paso); }
  }
  function quita() { id++; M = null; vivo = false; }
  // de noche (true) o de día (false); el cambio se funde en algo más de un segundo
  function noche(b) { quiere = b ? 1 : 0; }

  // el color del humo con el etalonaje de la paleta (como tono() del visualizador)
  function tono(r, g, b, x, y, T = E.tono, w = W, h = H) { if (!T || (T.desat === 0 && T.contraste === 1 && T.oscurecer === 0 && T.tR === 1 && T.tG === 1 && T.tB === 1 && !T.vineta)) return [r, g, b];
    const l = r * .3 + g * .55 + b * .15, d = T.desat * (1 - (r > g * 1.45 && r > b * 1.45 ? T.rojos : 0));
    r += (l - r) * d; g += (l - g) * d; b += (l - b) * d;
    r = (r - 128) * T.contraste + 128 - T.oscurecer; g = (g - 128) * T.contraste + 128 - T.oscurecer; b = (b - 128) * T.contraste + 128 - T.oscurecer;
    let v = 1; if (T.vineta) { const dx = x / w - .5, dy = y / h - .5; v = 1 - T.vineta * Math.min(1, (dx * dx + dy * dy) * 2.2); }
    return [r * T.tR * v, g * T.tG * v, b * T.tB * v];
  }
  // neblina (Enfermizo): ruido de nubes en mosaico de 256 px que se desplaza despacio, a dos escalas
  function texNiebla(esc) {
    const T = 256, cel = Math.max(2, Math.round(T / esc)), sem = 4242, out = new Float32Array(T * T), sv = t => t * t * (3 - 2 * t);
    const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    for (let o = 0, amp = .6, c = cel; o < 3; o++, amp *= .5, c *= 2) {
      const v = (i, j) => mul(sem * 31 + o * 977 + ((i % c + c) % c) * 92821 + ((j % c + c) % c) * 68917)();
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const fx = x / T * c, fy = y / T * c, i = Math.floor(fx), j = Math.floor(fy), u = sv(fx - i), w = sv(fy - j);
        const a = v(i, j), b = v(i + 1, j), cc = v(i, j + 1), d = v(i + 1, j + 1);
        out[y * T + x] += (a + (b - a) * u + (cc - a) * w + (a - b - cc + d) * u * w) * amp;
      }
    }
    return { T, v: out };
  }
  function humo(dt) {
    const ang = P.viento * Math.PI / 180, vx = Math.cos(ang) * P.vfuerza, vy = Math.sin(ang) * P.vfuerza;
    for (const f of fuentes) { f.t += dt * P.humo * f.f * 1.6; while (f.t > 1 && parts.length < 3000) { f.t--; parts.push({ x: f.x + (Math.random() - .5) * 2, y: f.y + (Math.random() - .5) * 2, e: 0, v: (Math.random() - .5) * 2, f: f.f, fuego: f.fuego }); } }
    parts = parts.filter(p => (p.e += dt) < P.vida);
    for (const p of parts) { const t = p.e / P.vida; p.x += (vx * (.4 + t) + p.v) * dt; p.y += (vy * (.4 + t) - P.subida * Math.exp(-p.e * 1.5)) * dt; }
  }

  function paso(ahora) {
    if (!vivo) return;
    requestAnimationFrame(paso);
    if (!DIA || document.hidden || !cv.isConnected || cv.offsetParent === null) { ultimo = ahora; return; }
    if (ahora - pintado < 1000 / FPS) return;
    pintado = ahora; const t0 = performance.now();
    const dt = Math.max(0, Math.min(.1, (ahora - ultimo) / 1000)); ultimo = ahora;
    if (mezcla !== quiere) mezcla = quiere > mezcla ? Math.min(1, mezcla + dt / 1.2) : Math.max(0, mezcla - dt / 1.2);
    const o = frame.data, k = mezcla;
    if (k === 0) o.set(DIA); else if (k === 1) o.set(NOCHE);
    else for (let i = 0; i < o.length; i++) o[i] = DIA[i] + (NOCHE[i] - DIA[i]) * k;
    const pon = (x, y, r, g, b) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const q = (y * W + x) * 4; o[q] = r; o[q + 1] = g; o[q + 2] = b; };
    // humo
    humo(dt);
    const vida = P.vida, oscuro = 1 - P.oscuro * .6;
    for (const p of parts) {
      const t = p.e / vida, r = (1.2 + P.crece * 7 * t ** .8) * (.6 + p.f * .6), a = Math.min(1, P.opacidad * (1 - t) ** .6 * (.8 + p.f * .5) * 1.3);
      const x0 = Math.max(0, p.x - r | 0), x1 = Math.min(W - 1, p.x + r + 1 | 0), y0 = Math.max(0, p.y - r | 0), y1 = Math.min(H - 1, p.y + r + 1 | 0);
      let c = tono(58 + 83 * t, 50 + 79 * t, 46 + 66 * t, p.x, p.y);
      if (k > 0) {   // de noche el humo se ve oscuro y frío; el que sale del fuego, teñido de naranja
        const n = [CURVA[(c[0] * .35 + 14) * oscuro | 0], CURVA[(c[1] * .37 + 16) * oscuro | 0], CURVA[(c[2] * .45 + 28) * oscuro | 0]];
        if (p.fuego && t < .25) { const g = (1 - t / .25) * P.brillo * .8; n[0] += 150 * g; n[1] += 60 * g; n[2] += 10 * g; }
        c = c.map((v, i) => v + (n[i] - v) * k);
      }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x - p.x, y - p.y) / r, dens = Math.min(1, Math.max(0, (1.08 - d) * 2.2)) * a;
        if (dens <= BAYER[(y & 3) * 4 + (x & 3)]) continue;
        const luz = ((x - p.x) + (y - p.y)) / r, q = (y * W + x) * 4, s = luz < -.35 ? 1.25 : luz > .6 ? .78 : 1;
        o[q] = Math.min(255, c[0] * s); o[q + 1] = Math.min(255, c[1] * s); o[q + 2] = Math.min(255, c[2] * s);
      }
    }
    // neblina
    if (NIEBLA) {
      const { T, v } = NIEBLA, m = T - 1, tt = Math.floor(ahora / 160) * .16 * E.nieblaVel, ax = tt * .9 | 0, ay = tt * .35 | 0, bx = -tt * .5 | 0, by = tt * .7 | 0;
      const sc = 256 / Math.max(W, H), ve = E.nieblaTono;
      const cd = [178 - 20 * ve, 184 + 4 * ve, 168 - 50 * ve], cn = [30 + 6 * ve, 36 + 14 * ve, 34 - 6 * ve], c = cd.map((x, i) => x + (cn[i] - x) * k);
      // capa aparte a mitad de resolución (bloques de 2×2, tramada), que solo se rehace cuando la neblina avanza
      // un píxel de su textura o cambia la luz, y se pinta encima del mapa escalada
      const clave = ax + ',' + ay + ',' + bx + ',' + by + ',' + Math.round(k * 20);
      if (NIEBLA.clave !== clave) {
        NIEBLA.clave = clave; const w2 = W + 1 >> 1, h2 = H + 1 >> 1;
        if (!NIEBLA.cv) { NIEBLA.cv = document.createElement('canvas'); NIEBLA.cv.width = w2; NIEBLA.cv.height = h2; NIEBLA.cx = NIEBLA.cv.getContext('2d'); NIEBLA.im = NIEBLA.cx.createImageData(w2, h2); }
        const d = NIEBLA.im.data;
        for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
          const X = x * 2 * sc, Y = y * 2 * sc, q = (y * w2 + x) * 4;
          const n = v[((Y + ay) & m) * T + ((X + ax) & m)] * .6 + v[((Y * 1.7 + by) & m) * T + ((X * 1.7 + bx) & m)] * .4;
          let a = Math.min(.85, Math.max(0, n * 1.6 - .45) * E.niebla);
          a = a > 0 ? Math.max(0, Math.round(a * 6 + BAYER[(y & 3) * 4 + (x & 3)] - .5) / 6) : 0;
          d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = a * 255;
        }
        NIEBLA.cx.putImageData(NIEBLA.im, 0, 0);
      }
    }
    // de noche: velas que titilan y fuegos cuyo resplandor late
    if (k > 0) {
      const t = ahora / 1000 * P.titilaV, A = P.titila * k;
      M.velas.forEach(([x, y], i) => {
        const q = (y * W + x) * 4, f1 = 1.3 + (i * 7 % 13) / 9, f2 = 3.1 + (i * 11 % 17) / 7;
        let v = 1 - A * (.22 + .18 * Math.sin(t * f1 + i) * Math.sin(t * f2 + i * 1.7));
        v *= 1 - A * .12 * Math.sin(t * 9.7 + i * 2.1);
        if (Math.sin(t * .7 + i * 3.3) > .985) v *= 1 - .6 * A;
        o[q] *= v; o[q + 1] *= v; o[q + 2] *= v * .96;
      });
      M.fuegos.forEach(([fx, fy, ff], i) => {
        const late = A * (.5 + .5 * Math.sin(t * (5 + i % 4) + i) * Math.sin(t * (2.3 + i % 3) + i * .7)), R = 3 * Math.min(1.8, ff);
        if (late < .05) return;
        for (let y = Math.max(0, fy - R | 0); y <= Math.min(H - 1, fy + R | 0); y++) for (let x = Math.max(0, fx - R | 0); x <= Math.min(W - 1, fx + R | 0); x++) {
          const d = 1 - Math.hypot(x - fx, y - fy) / R; if (d <= 0) continue;
          const q = (y * W + x) * 4, g = late * d * d * 70 * P.brillo; o[q] = Math.min(255, o[q] + g); o[q + 1] = Math.min(255, o[q + 1] + g * .45); o[q + 2] = Math.min(255, o[q + 2] + g * .12);
        }
      });
    }
    // brasas: puntos que saltan sobre cada fuego (sin llamas dibujadas)
    for (const [fx, fy, ff] of M.fuegos) {
      const n = Math.round(P.brasas * 4 * ff);
      for (let i = 0; i < n; i++) { if (Math.random() < .45) continue; const c = Math.random() < .5 ? [226, 112, 47] : Math.random() < .5 ? [242, 193, 78] : [179, 38, 30]; pon(fx + (Math.random() - .5) * 5 * ff, fy + (Math.random() - .5) * 4 * ff, ...c); }
    }
    // nevada (Ceniza es invierno): copos a tres alturas; los cercanos, más grandes, rápidos y claros
    if (E.nevada > 0) {
      const n = Math.round(W * H / 700 * E.nevada), ang = E.nViento * Math.PI / 180, ux = Math.cos(ang), uy = Math.sin(ang), t = ahora / 1000;
      while (copos.length < n) copos.push({ x: Math.random() * W, y: Math.random() * H, z: Math.random() ** 1.6, f: Math.random() * 6.28 });
      const col = [246 + (128 - 246) * k, 249 + (142 - 249) * k, 253 + (170 - 253) * k];
      for (const c of copos) {
        const v = E.nVel * (.35 + c.z * 1.1);
        c.x += (ux * v + Math.sin(t * 1.3 + c.f) * 2.5) * dt; c.y += uy * v * dt;
        if (c.x < 0) c.x += W; else if (c.x >= W) c.x -= W; if (c.y < 0) c.y += H; else if (c.y >= H) c.y -= H;
        const a = .45 + .55 * c.z, X = c.x | 0, Y = c.y | 0, q = (Y * W + X) * 4;
        o[q] += (col[0] - o[q]) * a; o[q + 1] += (col[1] - o[q + 1]) * a; o[q + 2] += (col[2] - o[q + 2]) * a;
        if (c.z > .8 && X + 1 < W && Y + 1 < H) for (const d of [4, W * 4, W * 4 + 4]) { o[q + d] += (col[0] - o[q + d]) * a * .8; o[q + d + 1] += (col[1] - o[q + d + 1]) * a * .8; o[q + d + 2] += (col[2] - o[q + d + 2]) * a * .8; }
      }
    }
    cx.putImageData(frame, 0, 0);
    if (NIEBLA?.cv) { cx.imageSmoothingEnabled = false; cx.drawImage(NIEBLA.cv, 0, 0, NIEBLA.cv.width * 2, NIEBLA.cv.height * 2); }
    ms += (performance.now() - t0 - ms) * .1;
  }
  return { pon, previa, quita, noche, get listo() { return !!DIA; }, get ms() { return ms; } };
})();
