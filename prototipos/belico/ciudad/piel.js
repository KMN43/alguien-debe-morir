// Materiales y objetos de la ciudad: cubiertas, calle y mobiliario. El dibujo va en una rejilla fija de 0,25 m y se apaga de lejos.
import * as T from '../../../juego/web/three.module.min.js';
import { cota } from './volumen.js'; import { arbolado } from './arboles.js'; import { mobiliario } from './enseres.js'; import { detalle } from './suelo.js'; import { borrable } from './laminas.js';
const TEJA = 1, MURO = 3;
const RUIDO = 'float azar(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}';

export function leeTejados(b) { const n = new Uint32Array(b, 0, 1)[0]; return { n, pos: new Float32Array(b, 4, n * 9), col: new Uint16Array(b, 4 + n * 36, n), mat: new Uint8Array(b, 4 + n * 38, n) }; }

export function cubiertas(b, cub, muro, murosDe) { // murosDe: color propio de petos y testeros de los volúmenes ya vestidos
  const { n, pos, col, mat } = leeTejados(b), nor = new Float32Array(n * 9), color = new Float32Array(n * 9), clase = new Float32Array(n * 3), c = new T.Color(), gris = new T.Color(muro);
  // el color es el de la foto, sin los extremos de sol y sombra
  const tonos = cub.col.map((q, i) => { const l = (q[0] + q[1] + q[2]) / 3, t = cub.mat[i] === TEJA ? Math.min(165, Math.max(128, l)) : Math.min(205, Math.max(118, l)), k = t / l / 255; return new T.Color().setRGB(Math.min(1, q[0] * k), Math.min(1, q[1] * k), Math.min(1, q[2] * k), T.SRGBColorSpace); });
  for (let i = 0; i < n; i++) {
    const p = i * 9, [ax, ay, az, bx, by, bz, cx, cy, cz] = pos.subarray(p, p + 9), ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    if (mat[i] === MURO) c.set(murosDe?.get(col[i]) || gris); else c.copy(tonos[col[i]]); for (let k = 0; k < 3; k++) { nor.set([nx / l, ny / l, nz / l], p + k * 3); color.set([c.r, c.g, c.b], p + k * 3); clase[i * 3 + k] = mat[i]; }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(color, 3)); g.setAttribute('clase', new T.BufferAttribute(clase, 1));
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), roto = { value: new T.DataTexture(new Uint8Array(1), 1, 1, T.RedFormat) }, marco = { value: new T.Vector3(0, 0, 0) }; roto.value.needsUpdate = true; // roto: dónde falta tejado, a 0,5 m; marco: esquina y encendido
  m.onBeforeCompile = s => {
    s.uniforms.roto = roto; s.uniforms.marco = marco;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float clase;varying float vClase;varying vec3 vSitio;varying vec3 vCara;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvClase=clase;vSitio=position;vCara=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vClase;varying vec3 vSitio;varying vec3 vCara;uniform sampler2D roto;uniform vec3 marco;${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
      ivec2 rp=ivec2(floor((vec2(vSitio.x,-vSitio.z)-marco.xy)*2.)); bool rd=marco.z>0.&&rp.x>=0&&rp.y>=0&&all(lessThan(rp,textureSize(roto,0))); float falta=rd?texelFetch(roto,rp,0).r:0.; if(falta>.5)discard;
      vec2 q=floor(vSitio.xz/.25); float lejos=clamp(length(fwidth(vSitio.xz))/.25-.6,0.,1.), k=1.;
      if(vClase>.5&&vClase<1.5){ // teja: canales en el sentido de la caída y piezas con tono propio
        vec2 h=length(vCara.xz)>.05?normalize(vCara.xz):vec2(1.,0.); vec2 w=(q+.5)*.25; float canal=floor(dot(w,vec2(-h.y,h.x))/.5), fila=floor(dot(w,h)/.75);
        k=mix(mix(.9,1.06,step(.5,fract(dot(w,vec2(-h.y,h.x))/.5)))*(.9+.2*azar(vec2(canal,fila)+300.)),1.,lejos)*(.93+.14*azar(floor(vSitio.xz/3.)+900.));
      } else if(vClase<.5) k=mix(.93+.14*azar(q+500.),1.,lejos)*(.96+.08*azar(floor(vSitio.xz/4.)+900.));
      else if(vClase<2.5) k=mix(step(.25,fract(vSitio.x/1.))*.1+.92,1.,lejos);
      diffuseColor.rgb*=k; if(falta>0.)diffuseColor.rgb*=1.-min(.9,falta*2.);`);
  };
  // muerde: quita el tejado dentro de esos cuadriláteros (x este, y norte), con el borde roto
  const muerde = ({ faltan, tiznes, volumenes }, s) => { const lista = [...tiznes.map(q => [q, 1]), ...faltan.map(q => [q, 0])]; const hay = lista.length + volumenes.length; marco.value.z = hay ? 1 : 0; if (!hay) return; const w = (s.nx - 1) * 10, h = (s.ny - 1) * 10; marco.value.set(s.x, s.y, 1); if (roto.value.image.width !== w) { roto.value.dispose(); roto.value = new T.DataTexture(new Uint8Array(w * h), w, h, T.RedFormat); roto.value.unpackAlignment = 1; } const D = roto.value.image.data; D.fill(0);
    for (const [q, tizna] of lista) { const X = q.map(v => v[0]), Y = q.map(v => v[1]), [a, b, , e] = q, L = Math.hypot(b[0] - a[0], b[1] - a[1]), F = Math.hypot(e[0] - a[0], e[1] - a[1]);
      for (let j = Math.floor((Math.min(...Y) - s.y) * 2); j <= (Math.max(...Y) - s.y) * 2; j++) for (let i = Math.floor((Math.min(...X) - s.x) * 2); i <= (Math.max(...X) - s.x) * 2; i++) { const x = s.x + (i + .5) / 2 - a[0], y = s.y + (j + .5) / 2 - a[1], u = (x * (b[0] - a[0]) + y * (b[1] - a[1])) / L, f = (x * (e[0] - a[0]) + y * (e[1] - a[1])) / F, r = Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1; if (tizna) { const v = 1 - f / F + r * .5 - .25 - Math.max(0, -u, u - L) * .3 - Math.abs(Math.sin(Math.floor(u * 1.3) * 7.7 + a[0])) * .3; if (v > 0 && u > -3 && u < L + 3 && i >= 0 && j >= 0 && i < w && j < h) D[j * w + i] = Math.max(D[j * w + i], Math.min(120, 15 + v * 150)); } else if (u > -.25 && u < L + .25 && f > 0 && f < F - .2 - r * .9 && i >= 0 && j >= 0 && i < w && j < h) D[j * w + i] = 255; } }
    for (const v of volumenes) { if (v.mascara) { for (const k of v.mascara) D[k] = 255; continue; } const M = v.mascara = [], [a, b, c, e] = v.caja(); for (let j = Math.floor((b - s.y) * 2); j <= (e - s.y) * 2; j++) for (let i = Math.floor((a - s.x) * 2); i <= (c - s.x) * 2; i++) if (i >= 0 && j >= 0 && i < w && j < h && v.techo(s.x + (i + .5) / 2, s.y + (j + .5) / 2)) { D[j * w + i] = 255; M.push(j * w + i); } }
    roto.value.needsUpdate = true; };
  const sombra = new T.MeshDepthMaterial({ side: T.DoubleSide }); sombra.onBeforeCompile = s => { s.uniforms.roto = roto; s.uniforms.marco = marco; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlanta;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlanta=vec2(position.x,-position.z);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlanta;uniform sampler2D roto;uniform vec3 marco;').replace('void main() {', 'void main() {\nivec2 rp=ivec2(floor((vPlanta-marco.xy)*2.)); if(marco.z>0.&&rp.x>=0&&rp.y>=0&&all(lessThan(rp,textureSize(roto,0)))&&texelFetch(roto,rp,0).r>.5)discard;'); }; sombra.customProgramCacheKey = () => 'sombra-tejado';
  const falta = (x, y) => { const R = roto.value.image, i = Math.floor((x - marco.value.x) * 2), j = Math.floor((y - marco.value.y) * 2); return marco.value.z > 0 && i >= 0 && j >= 0 && i < R.width && j < R.height && R.data[j * R.width + i] > 127; };
  return { geometria: g, material: m, falta, muerde, sombra };
}

export async function calle(c, png, fino = null) { // fino: { im: [campo, eje], modo }, el dibujo de cerca (suelo.js)
  // con recorte (parcela.js), cada mitad se compone con el trozo que le toca de las dos imágenes
  const lado = c.ancho / 2, mitades = c.recorte ? await Promise.all([0, 1].map(async h => { const l = new OffscreenCanvas(lado, c.alto), g = l.getContext('2d'); for (const [k, b] of png.entries()) { const im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); g.drawImage(im, k * c.entero / 2 - c.recorte[0] - h * lado, -c.recorte[1]); im.close(); } return l; })) : png, tex = await Promise.all(mitades.map(async b => { // índices de paleta: así un ambiente nuevo es otra paleta
    const im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), l = new OffscreenCanvas(lado, c.alto).getContext('2d', { willReadFrequently: true }); l.drawImage(im, 0, 0); const p = l.getImageData(0, 0, lado, c.alto).data, r = new Uint8Array(lado * c.alto); for (let i = 0; i < r.length; i++) r[i] = p[i * 4];
    const t = new T.DataTexture(r, lado, c.alto, T.RedFormat, T.UnsignedByteType); t.unpackAlignment = 1; t.needsUpdate = true; return t; }));
  const col = new T.Color(), pal = new T.DataTexture(new Float32Array(c.paleta.flatMap(h => [...col.set(h).toArray(), 1])), c.paleta.length, 1, T.RGBAFormat, T.FloatType); pal.needsUpdate = true;
  // hoyos: qué metros de calle faltan (cráteres). glsl y uniforms sirven también para la malla del cráter, que así sigue el dibujo de la calle
  const hw = Math.ceil(c.ancho * c.mpp), hh = Math.ceil(c.alto * c.mpp), hoyos = new T.DataTexture(new Uint8Array(hw * hh), hw, hh, T.RedFormat); hoyos.unpackAlignment = 1; hoyos.needsUpdate = true; let hubo = false; const uniforms = { t0: { value: tex[0] }, t1: { value: tex[1] }, pal: { value: pal }, hoyos: { value: hoyos } };
  let glsl = `uniform sampler2D t0,t1,pal,hoyos; vec3 pisoEn(vec2 s){ ivec2 p=ivec2(floor((s-vec2(${c.x.toFixed(2)},${(-c.y).toFixed(2)}))/${c.mpp})); int n=0; if(p.x>=0&&p.y>=0&&p.x<${c.ancho}&&p.y<${c.alto}) n=int((p.x<${lado}?texelFetch(t0,p,0).r:texelFetch(t1,p-ivec2(${lado},0),0).r)*255.+.5); return texelFetch(pal,ivec2(n,0),0).rgb; }`;
  let castiga = () => {}; if (fino) { const D = detalle(c, fino.im, fino.modo); Object.assign(uniforms, D.uniforms); castiga = D.castiga; glsl = glsl.replace('vec3 pisoEn', 'vec3 pisoLlano') + glsl.slice(glsl.indexOf('vec3 pisoEn')).replace('vec3 pisoEn', 'int pisoIndice').replace('int n=0;', 'int n=-1;').replace(/return texelFetch.*$/, 'return n; }') + D.glsl; }
  const m = new T.MeshLambertMaterial(); Object.assign(m.userData, { uniforms, glsl, castiga, indice: (x, y) => { const i = Math.floor((x - c.x) / c.mpp), j = Math.floor((c.y - y) / c.mpp); return i < 0 || j < 0 || i >= c.ancho || j >= c.alto ? -1 : tex[i < lado ? 0 : 1].image.data[j * lado + i % lado]; },
    agujerea: (L, falta) => { if (!L.length && !hubo) return; hubo = !!L.length; const D = hoyos.image.data.fill(0); for (const q of L) { if (q.celdas) { for (const k of q.celdas) D[k] = 255; continue; } const mias = q.falta && (q.celdas = []), u = q.x - c.x, v = c.y - q.y, r = q.R * 1.6; for (let j = Math.max(0, Math.floor(v - r)); j <= Math.min(hh - 1, v + r); j++) for (let i = Math.max(0, Math.floor(u - r)); i <= Math.min(hw - 1, u + r); i++) if ([[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]].some(([a, b]) => (q.falta || ((x, y) => falta(q, x, y)))(c.x + i + a, c.y - j - b))) { D[j * hw + i] = 255; mias?.push(j * hw + i); } } hoyos.needsUpdate = true; } });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSitio;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSitio=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSitio;' + glsl).replace('#include <color_fragment>', `#include <color_fragment>
      ivec2 k=ivec2(floor(vSitio-vec2(${c.x.toFixed(2)},${(-c.y).toFixed(2)}))); if(k.x>=0&&k.y>=0&&k.x<${hw}&&k.y<${hh}&&texelFetch(hoyos,k,0).r>.5)discard;
      diffuseColor.rgb=pisoEn(vSitio);`);
  };
  return m;
}

// Mobiliario: una tanda por pieza
export function objetos(o, d, antes = false) { // antes: árboles de bola y cubos lisos, para comparar
  const M = new T.Matrix4(), Q = new T.Quaternion(), arriba = new T.Vector3(0, 1, 0), P = new T.Vector3(), E = new T.Vector3(), c = new T.Color(), azar = i => { const x = Math.sin(i * 127.1 + 49) * 43758.5453; return x - Math.floor(x); };
  const tanda = (lista, g, color, pon, clase = 'farola') => { const m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ flatShading: true }), lista.length); lista.forEach((a, i) => { const { y = 0, ex = 1, ey = 1, ez = 1, giro = (a[2] || 0) * Math.PI / 180 } = pon?.(a, i) || {}; M.compose(P.set(a[0], cota(d, a[0], a[1]) + y, -a[1]), Q.setFromAxisAngle(arriba, giro), E.set(ex, ey, ez)); m.setMatrixAt(i, M); m.setColorAt(i, c.set(typeof color === 'function' ? color(i) : color)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return borrable(m, lista, clase); };
  const cubo = (x, y, z, px = 0, py = y / 2) => new T.BoxGeometry(x, y, z).translate(px, py, 0), VERDES = ['#4f6b38', '#5a7740', '#456132', '#66804a'], CUBOS = ['#4a6b4c', '#c9a53a', '#3f6a94', '#6b6f73'];
  return [...(antes ? [tanda(o.arbol, cubo(.35, 3.4, .35), '#5b4838', () => ({ giro: 0 })),
    tanda(o.arbol, new T.IcosahedronGeometry(1, 1), i => VERDES[Math.floor(azar(i) * 4)], (a, i) => ({ y: 2.6 + a[2] * .85, ex: a[2] * (.92 + azar(i + 9) * .16), ey: a[2] * (.85 + azar(i + 5) * .25), ez: a[2] * (.92 + azar(i + 3) * .16), giro: azar(i) * 6.3 }))] : arbolado(o.arbol, d)),
    tanda(o.farola, cubo(.18, 7, .18), '#6d7073'), tanda(o.farola, cubo(1.7, .16, .3, -.85, 7), '#8a8d8f'),
    ...(antes ? [tanda(o.contenedor, cubo(1.2, 1.5, 1.9), i => CUBOS[i % 4])] : mobiliario({ ...o, contenedor: o.contenedor.map(([x, y, g, ...m]) => [x, y, g + 90, ...m]) }, d)), tanda(o.banco, cubo(.55, .45, 1.8), '#7a5a3c', undefined, 'banco')];
}
