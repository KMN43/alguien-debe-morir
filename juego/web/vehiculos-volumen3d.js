// Three.js solo pone volumen: dibuja el vehículo a FINO × la resolución con la misma proyección que «C · Con altura» (lo que sube, sube en pantalla) y devuelve,
// por píxel, qué material es, cuánta luz le da y a qué altura está. El color lo pone aquí la paleta de siempre, con sus mismos escalones.
import * as T from './three.module.min.js';
import { RAMPAS } from './vehiculos-volumen.js';
import { SOL, SUBE } from './fortificaciones-pintor.js';
import M from './vehiculos-texturas3d.js';
const LISTA = Object.values(RAMPAS), NOM = Object.keys(RAMPAS), FINO = 4, id = k => NOM.indexOf(k) + '.', el = SOL.alto * Math.PI / 180, AL_SOL = new T.Vector3(-Math.cos(el) * Math.SQRT1_2, Math.cos(el) * Math.SQRT1_2, Math.sin(el)), SOMBRA = 2048;
const VERT = `attribute vec2 mt; uniform mat4 sol; varying vec3 vL, vN, vNl, vW; varying vec2 vM; varying vec4 vS;
void main(){ vL = position; vNl = normal; vM = mt; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vS = sol * vec4(w.xyz + vN * .05, 1.); gl_Position = projectionMatrix * w; }`;
const COMUN = `precision highp float; uniform sampler2D tSol; varying vec3 vW; varying vec4 vS;
float enSombra(float b){ vec3 p = vS.xyz / vS.w * .5 + .5; if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 0.; return texture2D(tSol, p.xy).r < p.z - b ? 1. : 0.; }`;
const FRAG = COMUN + `varying vec3 vL, vN, vNl; varying vec2 vM; uniform float calor, fuego, oxido, sal, intacto, pintura, delante; uniform sampler2D mapa; uniform vec4 caja; uniform vec3 foco; uniform float llama; uniform vec3 alSol; uniform vec3 quema[2];
float h(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float r(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main(){ vec3 n = normalize(vN); float a = vL.y, b = vL.x + vL.z * .6, m = vM.x, id = m, tono = vM.y;
  float n1 = r(vec2(a, b) * .42 + sal), n2 = r(vec2(a, b) * .8 + sal + 40.), n3 = r(vec2(a, b) * 1.25 + sal + 70.), v = 0., ox = oxido * (1. - intacto);
  if (intacto < .5) v = calor * (.35 + .65 * fuego) + (n1 - .5) * .75 + (n2 - .5) * .25; for (int i = 0; i < 2; i++) if (intacto < .5 && quema[i].z > 0.) v += .5 * min(1., fuego * 1.5) * max(0., 1. - distance(vW.xy, quema[i].xy) / quema[i].z);
  if (delante > -50. && a < delante) v *= .15;
  if (m > 30.5) { id = pintura; if (v >= .4) id = v > 1. && n3 > .8 && ox > .2 ? ${id('ceniza')} : n2 * .6 + n3 * .4 < ox * clamp(v * .72, 0., .62) && n2 < .62 ? (n3 < .45 ? ${id('oxido')} : ${id('herrumbre')}) : ${id('hollin')}; }
  else if (m == ${id('vidrio')} && v > .3) id = ${id('hueco')};
  else if (m == ${id('metal')} && v > .45) id = v > .5 && n3 < ox * .8 ? ${id('herrumbre')} : ${id('hollin')};
  else if (m == ${id('goma')} && calor > .6 && n3 < ox * .7) id = ${id('herrumbre')};
  else if ((m == ${id('lona')} || m == ${id('madera')} || m == ${id('rojo')}) && v > .42) id = ${id('hollin')};
  if (!gl_FrontFacing) id = ${id('hueco')};
  if (m > 30.5 && vNl.z > .6 && caja.z > 0.) { vec2 u = (vec2(vL.y, vL.x) - caja.xy) / caja.zw; if (u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.) { float k = texture2D(mapa, u).r; if (k > 0.) tono = tono * .5 + ((k * 255. - 1.) / 254. * 5. - 2.) * .55; } }
  tono += (r(vec2(a, b) * 1.1 + sal) - .5) * .35;
  if (id == ${id('oxido')} || id == ${id('herrumbre')}) tono -= .35; else if (id == ${id('hollin')}) tono += (n3 - .5) * 1.2;
  float nl = dot(n, alSol) / alSol.z, s = enSombra(.0012), l = .5 + .5 * clamp(nl, 0., 2.2); if (s > .5 || nl <= 0.) l = .2 + .16 * n.z - .06 * max(0., -n.z);
  if (n.z < .5) l -= .28 * (1. - clamp(vW.z / 1.3, 0., 1.));
  if (llama > 0.) { vec3 d = foco - vW; float q = length(d); l += llama * max(0., dot(n, d / q)) * clamp(1.2 - q / 9., 0., 1.); }
  gl_FragColor = vec4((id + 1.) / 255., clamp((.1 + .56 * l + tono * .3) / 1.6 + .2, 0., 1.), clamp((vW.z + 2.) / 14., 0., 1.), 1.); }`;
const SUELO = COMUN + `void main(){ gl_FragColor = vec4(200. / 255., enSombra(.0015), 0., 1.); }`;
const textura = q => { const d = Uint8Array.from(atob(q.d), c => c.charCodeAt(0)), t = new T.DataTexture(d, q.w, q.h, T.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return { t, caja: new T.Vector4(q.a0, q.b0, q.w / q.ppm, q.h / q.ppm) }; };
let R, nada, sombra;   // compartidos: se dibuja una escena cada vez
const PINTAS = {};
export const alPerder = f => R?.domElement.addEventListener('webglcontextlost', f, { once: true });
export class Vista {
  constructor(w, h, ppm) { this.ppm = ppm; if (!R) { R = new T.WebGLRenderer({ antialias: false, powerPreference: 'low-power' }); R.outputColorSpace = T.LinearSRGBColorSpace; R.info.autoReset = false; R.autoClear = false; nada = new T.DataTexture(new Uint8Array(4), 1, 1); nada.needsUpdate = true; PINTAS.casco = textura(M.casco1); PINTAS.torre = textura(M.torre1); }
    this.w = w; this.h = h; const W = w * FINO, H = h * FINO; this.rt = new T.WebGLRenderTarget(W, H, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.px = new Uint8Array(W * H * 4); if (!sombra) { sombra = new T.WebGLRenderTarget(SOMBRA, SOMBRA); sombra.depthTexture = new T.DepthTexture(SOMBRA, SOMBRA, T.UnsignedIntType); } this.sol = sombra;
    const mx = w / ppm, my = h / ppm, c = this.cam = new T.Camera(), k = 1 / 60;   // la misma cuenta que pinta(): y en pantalla = sur - altura × SUBE
    c.projectionMatrix.set(2 / mx, 0, 0, -1, 0, 2 / my, 2 * SUBE / my, 1, 0, SUBE * k, -k, 0, 0, 0, 0, 1); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const s = this.camSol = new T.OrthographicCamera(-13, 13, 13, -13, 1, 90); s.up.set(0, 0, 1); this.centro = new T.Vector3(mx / 2, -my / 2, 1); s.position.copy(this.centro).addScaledVector(AL_SOL, 40); s.lookAt(this.centro); s.updateMatrixWorld(); this.mSol = new T.Matrix4().multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
    this.escena = new T.Scene(); this.coche = new T.Group(); this.escena.add(this.coche); this.comun = { sol: { value: this.mSol }, tSol: { value: this.sol.depthTexture }, alSol: { value: AL_SOL }, foco: { value: new T.Vector3() }, llama: { value: 0 } }; this.plano = new T.MeshBasicMaterial({ side: T.DoubleSide }); }
  // el terreno no se ve: recoge la sombra y tapa lo que queda detrás de un borde
  terreno(E) { if (this.t) { this.escena.remove(this.t); this.t.geometry.dispose(); this.t.material.dispose(); } const { w, h, z } = E.R, m = 1 / this.ppm, p = new Float32Array(w * h * 3), ix = new Uint32Array((w - 1) * (h - 1) * 6); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) p.set([(x + .5) * m, -(y + .5) * m, z[i]], i * 3); for (let y = 0, k = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; ix.set([i, i + w, i + 1, i + 1, i + w, i + w + 1], k); k += 6; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(w * h * 3).map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setAttribute('mt', new T.BufferAttribute(new Float32Array(w * h * 2), 2)); g.setIndex(new T.BufferAttribute(ix, 1)); this.t = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: SUELO, uniforms: this.comun, side: T.DoubleSide })); this.t.frustumCulled = false; this.escena.add(this.t); }
  malla(g, tipo, pintura) { const q = PINTAS[tipo], u = { ...this.comun }; for (const [k, v] of Object.entries({ calor: 0, fuego: 0, oxido: 0, sal: 0, intacto: 1, pintura: NOM.indexOf(pintura), delante: -99, quema: [new T.Vector3(), new T.Vector3()], mapa: q?.t || nada, caja: q?.caja || new T.Vector4() })) u[k] = { value: v }; const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: T.DoubleSide })); m.frustumCulled = false; this.coche.add(m); return m; }
  vacia() { for (const m of [...this.coche.children]) { this.coche.remove(m); m.geometry.dispose(); m.material.dispose(); } }
  // pinta el vehículo y su sombra sobre d
  sobre(d, foco, llama = 0) { this.comun.llama.value = llama; if (foco) this.comun.foco.value.set(...foco); const { w, h, px } = this, W = w * FINO, N = FINO, NN = N * N;
    this.t.visible = false; this.escena.overrideMaterial = this.plano; R.setRenderTarget(this.sol); R.setClearColor(0xffffff, 1); R.clear(); R.render(this.escena, this.camSol); this.escena.overrideMaterial = null; this.t.visible = true;
    R.setRenderTarget(this.rt); R.setClearColor(0, 0); R.clear(); R.info.reset(); R.render(this.escena, this.cam); R.readRenderTargetPixels(this.rt, 0, 0, W, h * N, px); R.setRenderTarget(null);
    const mat = this.mat ||= new Uint8Array(w * h), niv = this.niv ||= new Float32Array(w * h), alt = this.alt ||= new Float32Array(w * h), votos = new Uint8Array(256); let casillas = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0, som = 0, gana = 0; votos.fill(0); const b0 = ((h - 1 - y) * N * W + x * N) * 4; for (let q = 0; q < N; q++) for (let p = 0; p < N; p++) { const j = b0 + (q * W + p) * 4, m = px[j]; if (m === 200) { som += px[j + 1] > 127; continue; } if (!m) continue; n++; if (++votos[m] > votos[gana]) gana = m; }
      const i = y * w + x; mat[i] = 0; if (n * 2 < NN) { if (som > (NN - n) / 2) { const j = i * 4; d[j] *= .545; d[j + 1] *= .56; d[j + 2] *= .59; } continue; }
      let l = 0, z = 0; for (let q = 0; q < N; q++) for (let p = 0; p < N; p++) { const j = b0 + (q * W + p) * 4; if (px[j] === gana) { l += px[j + 1]; z += px[j + 2]; } } mat[i] = gana; niv[i] = (l / votos[gana] / 255 - .2) * 1.6; alt[i] = z / votos[gana] / 255 * 14 - 2; casillas++; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, m = mat[i]; if (!m) continue; let t = niv[i]; const s = y < h - 1 ? i + w : i, nte = y ? i - w : i, e = x < w - 1 ? i + 1 : i, o = x ? i - 1 : i, K = .3;   // como pie(): sombra al pie de lo que sube; y un filo claro donde acaba una tapa
      if ((mat[nte] && alt[nte] - alt[i] > K) || (mat[o] && alt[o] - alt[i] > K) || (mat[e] && alt[e] - alt[i] > K)) t -= .2; else if ((mat[s] && alt[i] - alt[s] > .17 && niv[i] - niv[s] > .08) || (mat[nte] && mat[o] && Math.max(alt[i] - alt[nte], alt[i] - alt[o]) > .22)) t += .15;
      const r = LISTA[m - 1], v = Math.round(Math.max(0, Math.min(1, t)) * 6) / 6 * 3, k = Math.min(2, Math.floor(v)), j = i * 4; for (let c = 0; c < 3; c++) d[j + c] = r[k][c] + (r[k + 1][c] - r[k][c]) * (v - k); }
    return casillas; }
  tira() { this.vacia(); this.t?.geometry.dispose(); this.t?.material.dispose(); this.rt.dispose(); } }
