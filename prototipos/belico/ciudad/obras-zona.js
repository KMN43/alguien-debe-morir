// Ríos, puentes, vías y campos de la zona grande, con los datos de obras.py. Jorge eligió (31-12-2026) la B con los campos de la C; las demás siguen con ?obras=a|b|c, o por partes (?rio=b&puentes=c&vias=b&campos=a), y ?obras=0 no pone nada
//   a, sobria: planos lisos · b, real: las formas de verdad · c, detallada: lo mismo con barandillas, farolas, catenaria, surcos en relieve
import * as T from '../../../juego/web/three.module.min.js';
const C = { agua: { a: '#4f6a6b', b: '#465f5c', c: '#3b5450' }, hormigon: '#a9a397', canto: '#8d877c', claro: '#cfc9bc', tierra: '#7d6e56', acero: '#5b5a58', azul: '#5d7f95', madera: '#6b5f52', paca: '#b39a62', mata: '#55683c', junco: '#6f7a48' };
const PARTES = ['rio', 'puentes', 'vias', 'campos'];
const ELEGIDA = { rio: 'b', puentes: 'b', vias: 'b', campos: 'c' };
export const elegidas = Q => { const o = Q.get('obras'); return o === '0' ? null : Object.fromEntries(PARTES.map(k => [k, [Q.get(k), o].find(v => /^[abc]$/.test(v)) || ELEGIDA[k]])); };
export const eje = p => { const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], l = Math.hypot(dx, dy), u = [dx / l, dy / l]; return { l, u, en: (t, w, h = 0) => [p.a[0] + u[0] * t + u[1] * w, p.a[1] + u[1] * t - u[0] * w, p.a[2] + (p.b[2] - p.a[2]) * t / l + h], de: (x, y) => [(x - p.a[0]) * u[0] + (y - p.a[1]) * u[1], (x - p.a[0]) * u[1] - (y - p.a[1]) * u[0]] }; };
// Deja el suelo sin diques y aparta los objetos que quedarían en el río o bajo un tablero. encima: los coches y farolas del propio puente (van en su dirección), para volver a ponerlos arriba
const RODANTES = ['coche', 'furgon', 'moto'];
export function prepara(d, cal, o) {
  d.suelo.z = d.suelo.z.slice(); for (const [i, z] of o.suelo) d.suelo.z[i] = z; const E = o.puentes.map(p => [eje(p), p.ancho / 2, p.id]), encima = {}; let n = 0;
  for (const k in cal.objetos) if (Array.isArray(cal.objetos[k])) cal.objetos[k] = cal.objetos[k].filter(q => { const h = E.find(([e, w]) => { const [t, s] = e.de(q[0], q[1]); return t > -1 && t < e.l + 1 && Math.abs(s) < w + 1.5; }); if (!h) return true; n++; const [e, w, id] = h, [t, s] = e.de(q[0], q[1]), g = (q[2] || 0) * Math.PI / 180, recto = Math.abs(Math.cos(g) * e.u[0] + Math.sin(g) * e.u[1]);
    if (id !== 'tren' && id !== 'azud' && t > 3 && t < e.l - 3 && (RODANTES.includes(k) ? recto > .97 && Math.abs(s) < w - 1.2 : k === 'farola' && Math.abs(s) < w && Math.abs(s) > w - 4)) (encima[k] ??= []).push(q); return false; });
  return { quitados: n, encima }; }
// A qué altura se pisa y por dónde se pasa. alto: la del tablero o la del agua, o undefined si es suelo normal; corta: agua, y los bordes de un tablero en alto (así nadie salta de la calle de abajo a la de arriba)
export function pasos(o, datos, suelo) {
  const E = o.puentes.map(p => { const e = eje(p), w = p.ancho / 2, X = [p.a[0], p.b[0]], Y = [p.a[1], p.b[1]]; return { e, w, x0: Math.min(...X) - w - 1, x1: Math.max(...X) + w + 1, y0: Math.min(...Y) - w - 1, y1: Math.max(...Y) + w + 1 }; }), [A, B] = o.azud, N = o.agua.filter(a => a.q).map(a => a.n);
  const clase = (x, y) => { const c = Math.floor((x - o.x) / o.mpp), f = Math.floor((o.y - y) / o.mpp); return c >= 0 && f >= 0 && c < o.ancho && f < o.alto ? datos[(f * o.ancho + c) * 4] : 0; };
  const tablero = (x, y, mas = 0) => { let h; for (const q of E) { if (x < q.x0 || x > q.x1 || y < q.y0 || y > q.y1) continue; const [t, s] = q.e.de(x, y); if (t >= -mas && t <= q.e.l + mas && Math.abs(s) <= q.w + mas) h = { z: q.e.en(t, 0)[2], borde: Math.min(t, q.e.l - t, q.w - Math.abs(s)) }; if (h && h.borde > .6) break; } return h; };
  const agua = (x, y) => { if (clase(x, y) !== 7) return undefined; const n = (B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0]) >= 0 ? N[0] : N[1]; return suelo(x, y) < n ? n : undefined; };
  return { clase, tablero, agua, alto: (x, y) => tablero(x, y)?.z ?? agua(x, y), corta: (x, y) => { const t = tablero(x, y, .6); return t ? t.borde < .6 && Math.abs(t.z - suelo(x, y)) > 1 : clase(x, y) === 7; } }; }
// una malla de caras planas con color por vértice; coordenadas de la ciudad (x este, y norte, z alto)
export function taller() {
  const pos = [], col = [], c = new T.Color(); const cara = (a, b, d, e, color) => { c.set(color); for (const q of [a, b, d, a, d, e]) { pos.push(q[0], q[2], -q[1]); col.push(c.r, c.g, c.b); } };
  // ocho esquinas: abajo (0-3) y arriba (4-7), en el mismo orden
  const caja = (v, color, arriba = color) => { cara(v[4], v[5], v[6], v[7], arriba); cara(v[3], v[2], v[1], v[0], color); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; cara(v[i], v[j], v[j + 4], v[i + 4], color); } };
  const barra = (e, t0, t1, w0, w1, h0, h1, color, arriba) => caja([[t0, w0], [t0, w1], [t1, w1], [t1, w0]].flatMap(() => []).concat([[t0, w0], [t0, w1], [t1, w1], [t1, w0]].map(([t, w]) => e.en(t, w, h0)), [[t0, w0], [t0, w1], [t1, w1], [t1, w0]].map(([t, w]) => e.en(t, w, h1))), color, arriba);
  // entre dos puntos cualesquiera, con sección cuadrada
  const palo = (a, b, g, color) => { const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d) || 1, u = d.map(v => v / l), s = Math.hypot(u[0], u[1]) > .05 ? [u[1], -u[0], 0] : [1, 0, 0], m = Math.hypot(...s), S = s.map(v => v / m), N = [S[1] * u[2] - S[2] * u[1], S[2] * u[0] - S[0] * u[2], S[0] * u[1] - S[1] * u[0]], q = (p, x, y) => p.map((v, i) => v + (S[i] * x + N[i] * y) * g / 2); const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; caja([...K.map(([x, y]) => q(a, x, y)), ...K.map(([x, y]) => q(b, x, y))], color); };
  const malla = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; return m; };
  return { cara, caja, barra, palo, malla, get n() { return pos.length / 9; } };
}
// sombreado que pinta por posición en el mundo; en p, los metros (este, norte)
export const pinta = (cuerpo, uni, extra = {}) => { const m = new T.MeshLambertMaterial({ color: '#fff', ...extra }); m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = vec2(position.x, -position.z);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vP;\n${Object.entries(uni).map(([k, v]) => `uniform ${v.value.isTexture ? 'sampler2D' : v.value.isVector2 ? 'vec2' : v.value.isColor ? 'vec3' : 'float'} ${k};`).join('\n')}\nfloat az(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`).replace('#include <color_fragment>', `vec2 p = floor(vP * 4.) / 4.;\n${cuerpo}`); }; m.customProgramCacheKey = () => cuerpo; return m; }; // sin clave propia, Three daría a todos el mismo programa
const U = v => ({ value: v }), col = c => U(new T.Color(c));

function rio(o, estilo, escena) {
  const [A, B] = o.azud, l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = new T.Vector2((B[1] - A[1]) / l, -(B[0] - A[0]) / l); // n: aguas abajo
  const mat = pinta(estilo === 'a' ? 'diffuseColor.rgb = uA;' : `
    vec2 e = vec2(dot(p, vec2(.944, -.33)), dot(p, vec2(.33, .944))); float baja = dot(p - uP, uN), lejos = length(fwidth(vP)); // e: a lo largo y a lo ancho de la corriente
    vec3 c = mix(uA, uA * 1.13, step(.55, az(floor(e / vec2(38., 7.))) * .6 + az(floor(e / vec2(90., 16.))) * .4)); // vetas largas de la corriente
    vec2 q = floor(e / vec2(${estilo === 'c' ? '3.,.75' : '5.,1.'})); float r = az(q); if (lejos < 1.2) c = mix(c, uA * 1.5, step(${estilo === 'c' ? '.93' : '.965'}, r) * .55);
    if (baja > 0. && baja < 60.) { float k = az(floor(p / vec2(.75)) + 3.) + az(floor(p / 3.)) * .5; c = mix(c, vec3(.68, .72, .69), step(baja / 60. * 1.15 + .42, k) * .75); } // espuma al pie del azud
    diffuseColor.rgb = c;`, { uA: col(C.agua[estilo]), uP: U(new T.Vector2(...A)), uN: U(n) }), pos = [];
  for (const a of o.agua) if (a.q) { const F = T.ShapeUtils.triangulateShape(a.q.map(q => new T.Vector2(...q)), []); for (const f of F) { const t = f.map(i => a.q[i]), giro = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]); if (giro < 0) t.reverse(); for (const q of t) pos.push(q[0], a.n, -q[1]); } }
    else for (let i = 0; i + 1 < a.eje.length; i++) { const w = 5, [p, q] = [a.eje[i], a.eje[i + 1]], N = j => { const s = a.eje[Math.max(0, j - 1)], t = a.eje[Math.min(a.eje.length - 1, j + 1)], m = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [(t[1] - s[1]) / m * w, -(t[0] - s[0]) / m * w]; }, m = N(i), k = N(i + 1), v = [[p[0] + m[0], p[1] + m[1], p[2]], [q[0] + k[0], q[1] + k[1], q[2]], [q[0] - k[0], q[1] - k[1], q[2]], [p[0] - m[0], p[1] - m[1], p[2]]]; for (const j of [0, 1, 2, 0, 2, 3]) pos.push(v[j][0], v[j][2], -v[j][1]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.receiveShadow = true; escena.add(m); return m;
}

function puentes(o, estilo, escena, suelo, mSuelo) {
  const t = taller(), tapa = []; const real = estilo !== 'a', fino = estilo === 'c';
  for (const p of o.puentes) { const e = eje(p), w = p.ancho / 2, hondo = (s, k = 0) => suelo(...e.en(s, k).slice(0, 2)) - e.en(s, k)[2] - 1;
    if (p.id === 'azud') { // pasarela sobre pilas y, aguas arriba, las compuertas azules
      t.barra(e, 0, e.l, -w, w + 5, -12, o.agua[0].n - e.en(0, 0)[2] - .25, C.canto, C.hormigon); t.barra(e, 0, e.l, -w, w * .3, -.5, 0, C.canto, C.claro); for (let s = 6; s < e.l - 3; s += real ? 11.4 : 23) t.barra(e, s - .8, s + .8, -w, w + (real ? 2 : 0), hondo(s), real ? .6 : -.5, C.hormigon);
      if (real) for (let s = 7.2; s + 9 < e.l - 3; s += 11.4) { const v = [[s, w * .3, -1.6], [s, w + 3, -7.2], [s + 9, w + 3, -7.2], [s + 9, w * .3, -1.6]].map(q => e.en(q[0], -q[1], q[2])); t.caja([...v.map(q => [q[0], q[1], q[2] - .4]), ...v], C.azul); }
      for (const k of [-w, w * .3]) baranda(t, e, 0, e.l, k, fino); continue; }
    if (p.id === 'pasarela') { t.barra(e, 0, e.l, -w, w, -.45, -.14, C.acero); for (let s = 0; s < e.l; s += .5) t.barra(e, s, Math.min(e.l, s + .44), -w, w, -.14, 0, C.madera, '#8d7c66'); for (const k of [-w + .1, w - .1]) { for (let s = 0; s <= e.l; s += 2) t.palo(e.en(s, k), e.en(s, k, 1.05), .12, C.madera); for (const h of [.55, 1.05]) t.palo(e.en(0, k, h), e.en(e.l, k, h), .1, '#8d7c66'); } continue; }
    const canto = p.id === 'tren' ? 1.6 : p.id === 'huerva' ? 1.1 : 1.8; for (const [a, b] of tramos(e.l, 6)) { const q = [[a, -w], [b, -w], [b, w], [a, w]].map(([s, k]) => e.en(s, k)); if (p.id !== 'tren') tapa.push(...[0, 2, 1, 0, 3, 2].map(i => q[i])); else t.cara(...q, '#8a8378'); }
    const grueso = real ? .7 : canto; for (const k of [-1, 1]) t.barra(e, 0, e.l, Math.min(k * w, k * (w - .5)), Math.max(k * w, k * (w - .5)), -grueso, .15, C.canto, C.claro); t.barra(e, 0, e.l, -w + .5, w - .5, -grueso, -.12, C.hormigon);
    for (const k of [-w + .25, w - .25]) baranda(t, e, 0, e.l, k, fino);
    if (real) { // cajón: de canto variable en el de la Unión (vanos 93-145-93), recto en los demás
      const V = p.vanos, cw = p.ancho * .27, pilas = V ? [V[0] + (e.l - 331) / 2, V[0] + V[1] + (e.l - 331) / 2] : p.id === 'tren' ? [30, 62, 98, 226, 262] : p.id === 'z30' ? [35, 80, 130, 180, 230, 280, 318] : e.l < 40 ? [] : [e.l / 2];
      const h = s => !V ? canto : 2.6 + 4.4 * Math.max(0, 1 - Math.min(...pilas.map(q => Math.abs(s - q))) / 62) ** 2; for (const cx of p.id === 'z30' ? [-w * .5, w * .5] : [0]) { for (const [a, b] of tramos(e.l, 6)) { const S = [[a, h(a)], [b, h(b)]].map(([s, H]) => [e.en(s, cx - cw - .6, -.7), e.en(s, cx - cw, -H), e.en(s, cx + cw, -H), e.en(s, cx + cw + .6, -.7)]); for (let i = 0; i < 3; i++) t.cara(S[0][i], S[1][i], S[1][i + 1], S[0][i + 1], i === 1 ? C.canto : C.hormigon); }
        for (const s of pilas) { t.barra(e, s - 1.1, s + 1.1, cx - cw * .85, cx + cw * .85, hondo(s, cx), -h(s) + .1, C.hormigon); if (fino) t.barra(e, s - 2, s + 2, cx - cw - .6, cx + cw + .6, hondo(s, cx), Math.min(-h(s) - 1, o.agua[0].n - e.en(s, 0)[2] + .9), C.canto, C.claro); } }
      if (p.id === 'tren') { const a0 = 100, a1 = 224, n = 16, H = 17, P = (k, s) => { const f = s / n, z = 4 * H * f * (1 - f); return e.en(a0 + (a1 - a0) * f, k * (w - .4 - z / H * 3.2), z); }; for (const k of [-1, 1]) for (let s = 0; s < n; s++) { t.palo(P(k, s), P(k, s + 1), 1.1, '#d8d4ca'); if (s) { const b = P(k, s); t.palo(b, e.en(a0 + (a1 - a0) * s / n, k * (w - .4), 0), .32, '#d8d4ca'); } } for (const s of fino ? [6, 7, 8, 9, 10] : [6, 10]) t.palo(P(-1, s), P(1, s), .8, '#d8d4ca'); } }
    else for (let s = 25; s < e.l - 10; s += 45) t.barra(e, s - 1, s + 1, -w * .7, w * .7, hondo(s), -canto, C.hormigon);
    if (fino && p.id !== 'tren') for (let s = 12; s < e.l; s += 26) for (const k of p.id === 'union' ? [w - .5] : [-w + .5, w - .5]) { t.palo(e.en(s, k), e.en(s, k, 8.5), .28, C.acero); t.palo(e.en(s, k, 8.4), e.en(s, k - Math.sign(k) * 2.2, 8.7), .24, C.acero); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tapa.flatMap(q => [q[0], q[2] + .02, -q[1]]), 3)); g.computeVertexNormals(); const piso = new T.MeshLambertMaterial(); const base = mSuelo.material.onBeforeCompile; piso.onBeforeCompile = s => { base(s); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb=pisoEn(vSitio);', 'diffuseColor.rgb=pisoIndice(vSitio)==19?vec3(.33,.31,.28):pisoEn(vSitio);'); }; piso.customProgramCacheKey = () => 'tablero'; /* 19 es agua: entre calzadas, la mediana */ const alto = new T.Mesh(g, piso); alto.receiveShadow = alto.castShadow = true; const m = t.malla(); escena.add(alto, m); return { n: t.n, mallas: [alto, m] };
}
const tramos = (l, paso) => { const n = Math.ceil(l / paso); return Array.from({ length: n }, (_, i) => [l * i / n, l * (i + 1) / n]); };
function baranda(t, e, a, b, k, fino) { if (!fino) return t.barra(e, a, b, k - .12, k + .12, 0, .95, C.claro); t.barra(e, a, b, k - .12, k + .12, .92, 1.1, C.claro); t.barra(e, a, b, k - .1, k + .1, .1, .5, C.canto); for (let s = a; s <= b; s += 3) t.barra(e, s - .1, s + .1, k - .1, k + .1, 0, 1, C.claro); }

function vias(o, estilo, escena, rompe) {
  const t = taller(), alza = estilo === 'a' ? .06 : .5; let resto = 0, poste = 0;
  for (const v of o.vias) for (let i = 0; i + 1 < v.length; i++) { const [p, q] = [v[i], v[i + 1]], e = eje({ a: [p[0], p[1], p[2] + alza], b: [q[0], q[1], q[2] + alza] }), l = e.l;
    if (estilo !== 'a') { const m = '#8b8478', S = s => [[-2.6, -.6], [-1.6, 0], [1.6, 0], [2.6, -.6]].map(([w, h]) => e.en(s, w, h)), a = S(0), b = S(l); for (let j = 0; j < 3; j++) t.cara(a[j], b[j], b[j + 1], a[j + 1], j === 1 ? '#969084' : m); for (; resto < l; resto += 1.2) t.barra(e, resto - .16, resto + .16, -1.25, 1.25, 0, .12, C.madera); resto -= l; }
    for (const w of [-.8, .8]) t.barra(e, 0, l + .05, w - .1, w + .1, estilo === 'a' ? 0 : .1, estilo === 'a' ? .1 : .3, C.acero, '#96918a');
    if (estilo === 'c') { t.palo(e.en(0, 0, 5.6), e.en(l, 0, 5.6), .1, '#3a3836'); if ((poste += l) > 45) { poste = 0; t.palo(e.en(0, 3.1, -.6), e.en(0, 3.1, 7), .3, C.acero); t.palo(e.en(0, 3.1, 6.3), e.en(0, -.3, 5.7), .16, C.acero); } } }
  escena.add(rompe(t.malla())); return t.n;
}

// Los campos, el balasto y la tierra bajo los puentes se pintan en el propio dibujo de la calle: así los cráteres se abren en ellos y siguen su color
function campos(o, estilo, escena, mSuelo, suelo, mapa, datos, agua, rompe) {
  const tex = new T.Texture(mapa); tex.magFilter = tex.minFilter = T.NearestFilter; tex.generateMipmaps = false; tex.flipY = false; tex.needsUpdate = true;
  const K = mSuelo.material.userData, viejo = K.glsl, lineal = c => { const q = new T.Color(c); return `vec3(${[q.r, q.g, q.b].map(v => v.toFixed(4))})`; }, uni = { oMapa: U(tex) };
  const nuevo = viejo.replace(/vec3 pisoEn\(/, 'vec3 pisoCalle(') + `
    uniform sampler2D oMapa; float oAz(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    vec3 pisoEn(vec2 s){ float lejos=length(fwidth(s)); vec3 base=pisoCalle(s); vec2 v=vec2(s.x,-s.y), q=(vec2(v.x-(${o.x.toFixed(2)}),${o.y.toFixed(2)}-v.y))/vec2(${(o.ancho * o.mpp).toFixed(1)},${(o.alto * o.mpp).toFixed(1)}); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return base;
      vec3 m=textureLod(oMapa,q,0.).rgb*255.; float k=floor(m.r+.5); if(k<.5)return base; vec2 p=floor(v*4.)/4.; float a=m.b/255.*3.14159,u=dot(p,vec2(-sin(a),cos(a))),t=m.g/255.,g=oAz(floor(v*2.)); vec3 c=vec3(.21,.165,.1);
      if(k==2.)c=mix(vec3(.43,.34,.185),vec3(.33,.265,.15),t);else if(k==3.)c=mix(vec3(.105,.15,.06),vec3(.16,.2,.085),t);else if(k==4.)c=vec3(.27,.25,.22);else if(k==5.)c=vec3(.17,.16,.075);else if(k==6.)c=vec3(.52,.47,.37);else if(k==7.)c=mix(vec3(.16,.15,.1),${lineal(C.agua[agua])},step(.5,lejos)); // de lejos, el lecho se confunde con el agua: que sea de su color
      ${estilo === 'a' ? '' : `if(k==2.||k==3.){ float r=step(.5,fract(u/(k==2.?2.5:3.))),f=clamp(1.6-lejos,0.,1.); c*=mix(1.,mix(.84,1.1,r),f); c=mix(c,c*.82,step(.9,fract(u/24.))*(1.-f)); } c*=.94+.12*g*clamp(1.5-lejos,0.,1.);`}
      return c; }`;
  const antes = mSuelo.material.onBeforeCompile; mSuelo.material.onBeforeCompile = s => { antes(s); s.fragmentShader = s.fragmentShader.replace(viejo, () => nuevo); }; mSuelo.material.customProgramCacheKey = () => 'calle con campos'; K.glsl = nuevo; Object.assign(K.uniforms, uni); if (estilo !== 'c') return 0;
  const hay = (x, y) => { const c = (x - o.x) / o.mpp | 0, f = (o.y - y) / o.mpp | 0; return c >= 0 && f >= 0 && c < o.ancho && f < o.alto ? datos[(f * o.ancho + c) * 4] : 0; };
  // en relieve: caballones en lo verde, pacas en lo segado y juncos en la orilla
  const t = taller(), az = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); }; for (let f = 0, n = 0; f < o.alto; f += 12) for (let c = 0; c < o.ancho; c += 12, n++) { const j = (f * o.ancho + c) * 4, k = datos[j], x = o.x + c * o.mpp, y = o.y - f * o.mpp; if (k === 2 && az(n) > .985) { const a = datos[j + 2] / 255 * Math.PI, z = suelo(x, y); t.palo([x, y, z + .7], [x + Math.cos(a) * 1.8, y + Math.sin(a) * 1.8, z + .7], 1.4, C.paca); } }
  const vistos = new Set(); for (let f = 0; f < o.alto; f += 2) for (let c = 0; c < o.ancho; c += 2) { const j = (f * o.ancho + c) * 4; if (datos[j] !== 3) continue; const a = datos[j + 2] / 255 * Math.PI, x = o.x + c * o.mpp, y = o.y - f * o.mpp, u = Math.floor((-Math.sin(a) * x + Math.cos(a) * y) / 3), v = Math.floor((Math.cos(a) * x + Math.sin(a) * y) / 8), clave = datos[j + 1] * 1e8 + (u + 2000) * 1e4 + v + 2000; if (vistos.has(clave)) continue; vistos.add(clave);
    const L = s => { const uu = (u + .75) * 3, vv = v * 8 + s; return [-Math.sin(a) * uu + Math.cos(a) * vv, Math.cos(a) * uu + Math.sin(a) * vv]; }, A = L(0), B = L(8); if (hay(...A) !== 3 || hay(...B) !== 3) continue; const n = [-Math.sin(a) * .6, Math.cos(a) * .6], V = (q, s, h) => [q[0] + n[0] * s, q[1] + n[1] * s, suelo(...q) + h]; t.cara(V(A, -1, 0), V(B, -1, 0), V(B, -.5, .45), V(A, -.5, .45), C.mata); t.cara(V(A, -.5, .45), V(B, -.5, .45), V(B, .5, .45), V(A, .5, .45), '#647a45'); t.cara(V(A, .5, .45), V(B, .5, .45), V(B, 1, 0), V(A, 1, 0), C.mata); }
  escena.add(rompe(t.malla())); return t.n;
}

// vías, surcos y muros desaparecen donde un cráter ha abierto el suelo
const rompeCon = (mSuelo, calle) => { const hw = Math.ceil(calle.ancho * calle.mpp), hh = Math.ceil(calle.alto * calle.mpp); return m => { m.material.onBeforeCompile = s => { s.uniforms.hoyos = mSuelo.material.userData.uniforms.hoyos; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;uniform sampler2D hoyos;').replace('#include <color_fragment>', `#include <color_fragment>\nivec2 k=ivec2(floor(vS-vec2(${calle.x.toFixed(2)},${(-calle.y).toFixed(2)}))); if(k.x>=0&&k.y>=0&&k.x<${hw}&&k.y<${hh}&&texelFetch(hoyos,k,0).r>.5)discard;`); }; m.material.customProgramCacheKey = () => 'rompe'; return m; }; };
// Para la ciudad de siempre, donde no hay Ebro, vías ni campos: solo puentes
export const SOLO_PUENTES = { x: 0, y: 0, mpp: 1, ancho: 0, alto: 0, suelo: [], agua: [], azud: [[0, 0], [1, 0]] };
export function soloPuentes(o, escena, mSuelo, suelo, calle) { const P = puentes(o, 'b', escena, suelo, mSuelo), Q = pasos(o, [], suelo); return { puentes: P.n, mallas: P.mallas, rompe: rompeCon(mSuelo, calle), ...Q, indice: base => (x, y) => Q.corta(x, y) ? 19 : Q.tablero(x, y) ? 3 : base(x, y) }; }

// Monta todo y devuelve lo que necesita el visor: mallas (donde dan los disparos), alto y corta
export function monta(v, o, mapa, escena, mSuelo, suelo, calle) {
  const c = new OffscreenCanvas(o.ancho, o.alto), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(mapa, 0, 0); const datos = x.getImageData(0, 0, o.ancho, o.alto).data;
  const rompe = rompeCon(mSuelo, calle);
  const agua = rio(o, v.rio, escena), P = puentes(o, v.puentes, escena, suelo, mSuelo), nv = vias(o, v.vias, escena, rompe), nc = campos(o, v.campos, escena, mSuelo, suelo, mapa, datos, v.rio, rompe), Q = pasos(o, datos, suelo);
  return { variantes: v, puentes: P.n, vias: nv, campos: nc, mallas: [...P.mallas, agua], rompe, ...Q, indice: base => (x, y) => { if (Q.corta(x, y)) return 19; const i = base(x, y); return (i < 0 || i === 19) && Q.tablero(x, y) ? 3 : i; } };
}
