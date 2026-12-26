/* El mapa por capas en el juego: la imagen ya compuesta de día y de noche (mapas.js, de mapa-barrio/para-juego.py)
   y encima lo que se mueve: humo con viento, brasas, velas que titilan y el resplandor de los fuegos.
   Mismas reglas y valores que el visualizador (prototipos/mapa-capas, mapa-barrio/capas.md). Sin llamas: solo humo y brasas. */
window.Mapa = (() => {
  // los valores que eligió Jorge en el visualizador
  const P = { humo: 3, vida: 10, crece: 1.3, opacidad: .8, viento: 40, vfuerza: 9.5, subida: 18, brasas: 1.5, titila: 1, titilaV: 5.5, brillo: 1.75, oscuro: .82 };
  const NOCHE_LUZ = { gamma: .55, gana: 1.2 };   // brillo de la noche (gamma < 1 aclara las sombras)
  const CURVA = new Uint8ClampedArray(256).map((_, v) => Math.round(255 * (v / 255) ** NOCHE_LUZ.gamma * NOCHE_LUZ.gana));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16);
  // la luz de noche va en pocos tonos, con trama en los bordes de cada escalón (tonos 0 = degradado liso)
  const LUZ = { tonos: 4, trama: .6 };
  const escalon = (v, x, y) => {   // v de 0 a 1; los escalones se reparten como los ve el ojo, no por su valor
    if (!LUZ.tonos) return v;
    return (Math.min(LUZ.tonos, Math.max(0, Math.floor(LUZ.tonos * v ** .6 + .5 + (.47 - BAYER[(y & 3) * 4 + (x & 3)]) * LUZ.trama))) / LUZ.tonos) ** (1 / .6);
  };
  /* cómo se mueve la luz de los incendios (los focos eléctricos no cambian). Cada efecto, de 0 (nada) a 1:
     respira: cada fuego palpita a su ritmo, los grandes más despacio (en los incendios reales, unos 1,5/√diámetro veces por segundo)
     sombras: el foco de luz se pasea por el edificio y los rayos entre calles se mueven
     rafagas: el viento aviva los fuegos al pasar, de un lado a otro del mapa
     derrumbes: de vez en cuando cede un techo: fogonazo, brasas y vuelta a la calma
     color: más fuerte, más amarillo; más flojo, más rojo */
  const FUEGO = { respira: .8, sombras: .8, rafagas: .8, derrumbes: .8, color: .8 };   // los eligió Jorge (24-12)
  const quieto = () => !(FUEGO.respira || FUEGO.sombras || FUEGO.rafagas || FUEGO.derrumbes) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LUZ_MS = 100;   // la luz cambia diez veces por segundo: a saltos, como el resto del dibujo
  let AN = null;        // la luz animada: píxeles que alcanza cada fuego y con cuánta fuerza
  const azarDe = (i, j) => { let t = Math.imul(i * 7919 + j * 104729 + 1, 0x6D2B79F5); t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const onda = (i, t) => { const n = Math.floor(t), u = t - n, k = u * u * (3 - 2 * u), a = azarDe(i, n); return a + (azarDe(i, n + 1) - a) * k; };   // ruido suave de 0 a 1
  function ritmo(t) {   // la fuerza de cada fuego ahora mismo; 1 es la normal
    const ang = P.viento * Math.PI / 180;
    AN.fuegos.forEach((F, i) => {
      const hz = 1.5 / Math.sqrt(12 * F.f), amp = Math.min(.95, .8 / Math.sqrt(1 + F.f));
      let v = 1 + FUEGO.respira * amp * 1.5 * (onda(i * 3, t * hz) * .55 + onda(i * 3 + 1, t * hz * 2.3) * .3 + onda(i * 3 + 2, t * hz * 5.1) * .15 - .5);
      if (FUEGO.rafagas) { const g = onda(9001, (t - (F.x * Math.cos(ang) + F.y * Math.sin(ang)) / 140) / 2.6); v += FUEGO.rafagas * (Math.max(0, g - .55) * 1.8 - .1); }
      F.chispa = 0;
      if (FUEGO.derrumbes && F.f > .6) for (const n of [Math.floor(t / 24), Math.floor(t / 24) - 1]) {   // como mucho uno cada 24 s por fuego
        const e = t - (n + azarDe(i + 500, n)) * 24; if (e > 0 && e < 9 && azarDe(i + 700, n) < .45) F.chispa = Math.max(F.chispa, Math.min(1, e / .3) * Math.exp(-e / 1.7));
      }
      F.v = Math.max(.25, v + FUEGO.derrumbes * F.chispa * 1.1);
      const c = FUEGO.color * Math.max(-1, Math.min(1, (F.v - 1) * 1.6)); F.verde = .55 + .13 * c; F.azul = .2 + .1 * c;
      // el paseo del foco: cuánto pesa cada una de sus posiciones
      let s = 0; F.pesos = F.luces.map((_, j) => { const w = FUEGO.sombras ? (j ? FUEGO.sombras * onda(i * 11 + j + 300, t * hz * 1.4) ** 3 * 3 : .35) : j ? 0 : 1; s += w; return w; }); F.pesos = F.pesos.map(w => w / s);
    });
  }
  function luzAhora(t) {
    ritmo(t); const { idx, R, G, B, dia, raso, out } = AN, N = idx.length; R.fill(0); G.fill(0); B.fill(0);
    for (const F of AN.fuegos) F.luces.forEach((l, j) => { const w = F.pesos[j] * F.v; if (w < .01) return; for (let i = 0; i < l.p.length; i++) { const p = l.p[i], v = l.k[i] * w; R[p] += v; G[p] += v * F.verde; B[p] += v * F.azul; } });
    for (let i = 0; i < N; i++) {
      const p = idx[i], m = Math.min(1.4, R[i]), k = R[i] ? (LUZ.tonos ? escalon(m / 1.4, p % W, p / W | 0) * 1.4 / R[i] : 1) : 0, q = i * 3;
      out[q] = CURVA[Math.min(255, raso[q] + (dia[q] * .9 + 50) * Math.min(1.4, R[i] * k)) | 0];
      out[q + 1] = CURVA[Math.min(255, raso[q + 1] + (dia[q + 1] * .9 + 40) * Math.min(1.4, G[i] * k)) | 0];
      out[q + 2] = CURVA[Math.min(255, raso[q + 2] + (dia[q + 2] * .9 + 30) * Math.min(1.4, B[i] * k)) | 0];
    }
  }
  const FPS = 20;
  let M = null, E = null, cv = null, cx = null, W = 0, H = 0, DIA = null, NOCHE = null, frame = null, NIEBLA = null;
  let FUEGOS = [], VELAS = [];   // los que arden en esta partida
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
  /* ---------- incendios de cada partida ----------
     Con la semilla visual (la misma en todos los móviles; nunca la del motor, que delataría cartas) se elige cuáles de los
     edificios quemados o en ruinas arden, con qué fuerza, qué ruinas humean y en qué monumento está el gran incendio. Los márgenes van
     sobre los que tiene el mapa original. Sin semilla, o en un mapa sin plano de luz, salen los originales. */
  const RANGO = { min: .6, max: 1.4 };
  function incendios(m, semilla, rango = RANGO) {
    const L = m.luz; if (!L) return { fuegos: m.fuegos, humo: m.humo, gran: -1 };
    if (semilla == null) return { fuegos: L.gran[0].fuegos.concat(L.fuegos), humo: m.humo, gran: 0 };
    let a = semilla | 0; for (const c of m.id) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const elige = (lista, n0) => {   // unos cuantos al azar, entre el mínimo y el máximo
      const l = lista.slice(), lo = Math.round(n0 * rango.min), hi = Math.round(n0 * rango.max), n = Math.min(l.length, lo + Math.floor(r() * (hi - lo + 1)));
      for (let i = 0; i < n; i++) { const j = i + Math.floor(r() * (l.length - i)); [l[i], l[j]] = [l[j], l[i]]; }
      return l.slice(0, n);
    };
    const gran = Math.floor(r() * L.gran.length), unos = L.gran[gran].fuegos, suyos = new Set(L.gran.map(g => g.fuegos[0][3]));
    const otros = L.arde.map((b, i) => [...b, i]).filter(b => !suyos.has(b[2]) && b[0] >= 0 && b[1] >= 0 && b[0] < m.ancho && b[1] < m.alto);
    // muchos pequeños, algunos medianos y pocos grandes, como en el visualizador
    const fuegos = unos.concat(elige(otros, L.fuegos.length).map(([x, y, i]) => { const v = .8 + r() * .4, u = r(); return [x, y, v * (u < .65 ? .4 : u < .92 ? .8 : 1.5), i]; }));
    const humea = m.humo.filter(h => !h[3]);
    return { gran, fuegos, humo: fuegos.map(f => [f[0], f[1], f[2], 1]).concat(elige(L.ruinas, humea.length).map(([x, y]) => [x, y, .45, 0])) };
  }
  // hasta dónde llega una luz: solo calle y fachadas, y un tejado ajeno la corta (como compone() en el visualizador)
  let visto = null, marca = 0;
  function rayos(plano, fachada, x0, y0, R, propio, pon) {
    if (R <= 0) return; if (!visto || visto.length !== W * H) visto = new Int32Array(W * H); marca++; const da = .6 / R;
    for (let a = 0; a < 6.2832; a += da) {
      const ca = Math.cos(a), sa = Math.sin(a);
      for (let r = 0; r < R; r += .7) {
        const X = Math.round(x0 + ca * r), Y = Math.round(y0 + sa * r); if (X < 0 || Y < 0 || X >= W || Y >= H) break;
        const p = Y * W + X, t = plano[p * 4] + plano[p * 4 + 1] * 256;
        if (t === 3 + propio) continue; if (t === 1 || t > 2) break;
        if (visto[p] === marca) continue; visto[p] = marca;
        pon(p, (1 - r / R) ** 1.6 * (t === 2 ? fachada : 1));
      }
    }
  }
  // suma a la noche la luz de fuegos y focos
  function alumbra(n, d, plano, L, fuegos) {
    const N = W * H, S = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
    const luz = (x, y, R, col, propio) => rayos(plano, L.fachada, x, y, R, propio, (p, k) => { for (let c = 0; c < 3; c++) S[c][p] += col[c] * k; });
    for (const [x, y, f, i] of fuegos) luz(x, y, L.alcance * Math.min(1.6, f), [L.brillo, .55 * L.brillo, .2 * L.brillo], i);
    for (const [x, y, k] of L.focos) luz(x, y, L.foco * k, [.95 * L.focoF, .95 * L.focoF, .88 * L.focoF], -9);
    for (let p = 0; p < N; p++) if (S[0][p] || S[2][p]) {
      const m = Math.min(1.4, S[0][p]), k = LUZ.tonos ? escalon(m / 1.4, p % W, p / W | 0) * 1.4 / S[0][p] : 1;   // el escalón es del total: el color de la luz no cambia
      for (let c = 0; c < 3; c++) n[p * 4 + c] += (d[p * 4 + c] * .9 + 50 - c * 10) * Math.min(1.4, S[c][p] * k);
    }
  }
  // prepara la luz animada: n es la noche solo con los focos
  function prepara(n, d, plano, L, fuegos) {
    const sitio = new Map(), idx = [];
    const FF = fuegos.map(([x, y, f, propio]) => {
      const paseo = 1.5 + 2 * Math.min(1.6, f), luces = [];
      for (const [dx, dy] of [[0, 0], [1, .3], [-.7, .8], [-.5, -.9], [.6, -.7]]) {
        const X = x + dx * paseo, Y = y + dy * paseo, q = (Math.round(Y) * W + Math.round(X)) * 4, t = plano[q] + plano[q + 1] * 256;
        if (luces.length && (t === undefined || Number.isNaN(t) || t === 1 || (t > 2 && t !== 3 + propio))) continue;   // no se mete en la casa de al lado
        const p = [], k = []; rayos(plano, L.fachada, X, Y, L.alcance * Math.min(1.6, f), propio, (i, v) => { let s = sitio.get(i); if (s === undefined) { s = idx.length; sitio.set(i, s); idx.push(i); } p.push(s); k.push(v * L.brillo); });
        luces.push({ p: Int32Array.from(p), k: Float32Array.from(k) });
      }
      return { x, y, f, luces, v: 1, chispa: 0, verde: .55, azul: .2, pesos: [1] };
    });
    const N = idx.length, dia = new Uint8Array(N * 3), raso = new Uint8Array(N * 3);
    idx.forEach((p, i) => { for (let c = 0; c < 3; c++) { dia[i * 3 + c] = d[p * 4 + c]; raso[i * 3 + c] = n[p * 4 + c]; } });
    return { fuegos: FF, idx: Int32Array.from(idx), R: new Float32Array(N), G: new Float32Array(N), B: new Float32Array(N), dia, raso, out: new Uint8Array(N * 3), cuando: -1e9 };
  }

  // estilo: Original, Ceniza, Óxido (atardecer) o Enfermizo (neblina); cada uno trae sus dos imágenes y su etalonaje
  async function pon(m, lienzo, estilo = 'Original', semilla = null, rango) {
    const mio = ++id; M = m; E = m.estilos[estilo] || m.estilos.Original; cv = lienzo; W = m.ancho; H = m.alto; cv.width = W; cv.height = H; cx = cv.getContext('2d');
    NIEBLA = E.niebla > 0 ? texNiebla(E.nieblaEsc) : null;
    const inc = incendios(m, semilla, rango);
    const [d, n, plano] = await Promise.all([datos(E.nieve && m.diaNieve ? m.diaNieve : E.sol ? m.diaSol : m.dia), datos(E.noche), m.luz && datos(m.luz.plano)]); if (mio !== id) return;
    // el monumento que arde: su parche quemado sobre el día y la noche, y sus velas apagadas
    VELAS = m.velas;
    if (plano) {
      const L = m.luz, T = L.parches, [x, y, w, h, tx] = L.gran[inc.gran].caja, apaga = new Set(L.gran[inc.gran].apaga);
      const [td, tn] = await Promise.all([datos(T[E.nieve && m.diaNieve ? 'diaNieve' : E.sol ? 'diaSol' : 'dia'], T.ancho, T.alto), datos(T[m.estilos[estilo] ? estilo : 'Original'], T.ancho, T.alto)]); if (mio !== id) return;
      for (let j = 0; j < h; j++) for (const [o, t] of [[d, td], [n, tn]]) o.set(t.subarray((j * T.ancho + tx) * 4, (j * T.ancho + tx + w) * 4), ((y + j) * W + x) * 4);
      VELAS = m.velas.filter((_, i) => !apaga.has(i));
    }
    // el día se guarda sin etalonar: aquí se le pone el color de la paleta (lo último que hace el visualizador de día)
    for (let p = 0, q = 0; p < W * H; p++, q += 4) { const c = tono(d[q], d[q + 1], d[q + 2], p % W, p / W | 0); d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; }
    let an = null, so = null; if (plano) { const solo = n.slice(); alumbra(solo, d, plano, m.luz, []); an = prepara(so = solo, d, plano, m.luz, inc.fuegos); alumbra(n, d, plano, m.luz, inc.fuegos); }
    // la noche sale muy oscura del visualizador: se aclara con una curva que sube mucho las sombras y poco las luces
    for (let q = 0; q < n.length; q += 4) for (let c = 0; c < 3; c++) n[q + c] = CURVA[n[q + c]];
    DIA = d; NOCHE = n; AN = an; PLANO = plano || null; SOLO = so; VISTO = null; frame = cx.createImageData(W, H);
    copos = []; FUEGOS = inc.fuegos;
    fuentes = inc.humo.map(([x, y, f, fuego]) => ({ x, y, f, fuego: !!fuego, t: 0 })); parts = [];
    // que la partida no empiece con el cielo limpio: unos segundos de humo ya hechos
    for (let i = 0; i < P.vida * 4; i++) humo(.25);
    if (!vivo) { vivo = true; requestAnimationFrame(paso); }
  }
  /* ---------- cambiar el mapa en marcha (lo usa la demo de explosiones de la web; el juego no) ----------
     Quien pinte encima llama antes a editable(), pinta en imagenDia e imagenNoche, y luego a refresca(), para que la luz de los
     incendios no tape lo pintado. prende() añade un incendio y devuelve cómo apagarlo. */
  let PLANO = null, SOLO = null, VISTO = null, INVERSA = null;   // el plano, la noche sin fuegos ni aclarar, y el día ya visto
  function editable() { VISTO = DIA.slice(); if (!INVERSA) { INVERSA = new Uint8Array(256); for (let v = 0, u = 0; v < 256; v++) { while (u < 255 && CURVA[u] < v) u++; INVERSA[v] = u; } } }
  function refresca() {
    if (!VISTO || !AN) return;
    for (let q = 0; q < DIA.length; q += 4) if (DIA[q] !== VISTO[q] || DIA[q + 1] !== VISTO[q + 1] || DIA[q + 2] !== VISTO[q + 2]) for (let c = 0; c < 3; c++) { VISTO[q + c] = DIA[q + c]; SOLO[q + c] = INVERSA[NOCHE[q + c]]; }
    const { idx, dia, raso } = AN; for (let i = 0; i < idx.length; i++) for (let c = 0; c < 3; c++) { dia[i * 3 + c] = DIA[idx[i] * 4 + c]; raso[i * 3 + c] = SOLO[idx[i] * 4 + c]; }
  }
  function prende(x, y, f, propio) {
    refresca(); const F = [x, y, f, propio], h = { x, y, f, fuego: true, t: 0 }; FUEGOS.push(F); fuentes.push(h);
    if (AN) AN = prepara(SOLO, DIA, PLANO, M.luz, FUEGOS);
    return () => { const i = FUEGOS.indexOf(F); if (i < 0) return; FUEGOS.splice(i, 1); AN?.fuegos.splice(i, 1); fuentes = fuentes.filter(o => o !== h); };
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
    const mueve = k > 0 && AN && !quieto();   // la luz de los incendios, viva
    if (mueve) {
      if (ahora - AN.cuando >= LUZ_MS) { AN.cuando = ahora; luzAhora(ahora / 1000); }
      const { idx, out } = AN;
      for (let i = 0; i < idx.length; i++) for (let c = 0, q = idx[i] * 4, j = i * 3; c < 3; c++) o[q + c] = k === 1 ? out[j + c] : DIA[q + c] + (out[j + c] - DIA[q + c]) * k;
    }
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
      VELAS.forEach(([x, y], i) => {
        const q = (y * W + x) * 4, f1 = 1.3 + (i * 7 % 13) / 9, f2 = 3.1 + (i * 11 % 17) / 7;
        let v = 1 - A * (.22 + .18 * Math.sin(t * f1 + i) * Math.sin(t * f2 + i * 1.7));
        v *= 1 - A * .12 * Math.sin(t * 9.7 + i * 2.1);
        if (Math.sin(t * .7 + i * 3.3) > .985) v *= 1 - .6 * A;
        o[q] *= v; o[q + 1] *= v; o[q + 2] *= v * .96;
      });
      if (!mueve) FUEGOS.forEach(([fx, fy, ff], i) => {
        const late = A * (.5 + .5 * Math.sin(t * (5 + i % 4) + i) * Math.sin(t * (2.3 + i % 3) + i * .7)), R = 3 * Math.min(1.8, ff);
        if (late < .05) return;
        for (let y = Math.max(0, fy - R | 0); y <= Math.min(H - 1, fy + R | 0); y++) for (let x = Math.max(0, fx - R | 0); x <= Math.min(W - 1, fx + R | 0); x++) {
          const d = 1 - Math.hypot(x - fx, y - fy) / R; if (d <= 0) continue;
          const q = (y * W + x) * 4, g = (M.luz ? escalon(late * d * d, x, y) : late * d * d) * 70 * P.brillo; o[q] = Math.min(255, o[q] + g); o[q + 1] = Math.min(255, o[q + 1] + g * .45); o[q + 2] = Math.min(255, o[q + 2] + g * .12);
        }
      });
    }
    // brasas: puntos que saltan sobre cada fuego (sin llamas dibujadas)
    for (let j = 0; j < FUEGOS.length; j++) {
      const [fx, fy, ff0] = FUEGOS[j], F = mueve ? AN.fuegos[j] : null, ff = ff0 * (1 + (F ? F.chispa * 1.2 : 0)), n = Math.round(P.brasas * 4 * ff * (F ? F.v : 1));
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
  return { LUZ, FUEGO, get fuerzas() { return AN && AN.fuegos.map(F => F.v); }, pon, previa, quita, noche, incendios, editable, refresca, prende, tono: (r, g, b, x, y) => tono(r, g, b, x, y), curva: CURVA, get plano() { return PLANO; }, get imagenDia() { return DIA; }, get imagenNoche() { return NOCHE; }, get listo() { return !!DIA; }, get ms() { return ms; } };
})();
