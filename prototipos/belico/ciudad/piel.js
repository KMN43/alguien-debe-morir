// Materiales y objetos de la ciudad: cubiertas, calle y mobiliario. El dibujo va en una rejilla fija de 0,25 m y se apaga de lejos.
import * as T from '../../../juego/web/three.module.min.js';
import { cota } from './volumen.js';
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
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float clase;varying float vClase;varying vec3 vSitio;varying vec3 vCara;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvClase=clase;vSitio=position;vCara=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vClase;varying vec3 vSitio;varying vec3 vCara;${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q=floor(vSitio.xz/.25); float lejos=clamp(length(fwidth(vSitio.xz))/.25-.6,0.,1.), k=1.;
      if(vClase>.5&&vClase<1.5){ // teja: canales en el sentido de la caída y piezas con tono propio
        vec2 h=length(vCara.xz)>.05?normalize(vCara.xz):vec2(1.,0.); vec2 w=(q+.5)*.25; float canal=floor(dot(w,vec2(-h.y,h.x))/.5), fila=floor(dot(w,h)/.75);
        k=mix(mix(.9,1.06,step(.5,fract(dot(w,vec2(-h.y,h.x))/.5)))*(.9+.2*azar(vec2(canal,fila)+300.)),1.,lejos)*(.93+.14*azar(floor(vSitio.xz/3.)+900.));
      } else if(vClase<.5) k=mix(.93+.14*azar(q+500.),1.,lejos)*(.96+.08*azar(floor(vSitio.xz/4.)+900.));
      else if(vClase<2.5) k=mix(step(.25,fract(vSitio.x/1.))*.1+.92,1.,lejos);
      diffuseColor.rgb*=k;`);
  };
  return { geometria: g, material: m };
}

export async function calle(c, png) {
  const lado = c.ancho / 2, tex = await Promise.all(png.map(async b => { // índices de paleta: así un ambiente nuevo es otra paleta
    const im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), l = new OffscreenCanvas(lado, c.alto).getContext('2d', { willReadFrequently: true }); l.drawImage(im, 0, 0); const p = l.getImageData(0, 0, lado, c.alto).data, r = new Uint8Array(lado * c.alto); for (let i = 0; i < r.length; i++) r[i] = p[i * 4];
    const t = new T.DataTexture(r, lado, c.alto, T.RedFormat, T.UnsignedByteType); t.unpackAlignment = 1; t.needsUpdate = true; return t; }));
  const col = new T.Color(), pal = new T.DataTexture(new Float32Array(c.paleta.flatMap(h => [...col.set(h).toArray(), 1])), c.paleta.length, 1, T.RGBAFormat, T.FloatType); pal.needsUpdate = true;
  const m = new T.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { t0: { value: tex[0] }, t1: { value: tex[1] }, pal: { value: pal } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSitio;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSitio=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSitio;uniform sampler2D t0,t1,pal;').replace('#include <color_fragment>', `#include <color_fragment>
      ivec2 p=ivec2(floor((vSitio-vec2(${c.x.toFixed(2)},${(-c.y).toFixed(2)}))/${c.mpp})); int n=0;
      if(p.x>=0&&p.y>=0&&p.x<${c.ancho}&&p.y<${c.alto}) n=int((p.x<${lado}?texelFetch(t0,p,0).r:texelFetch(t1,p-ivec2(${lado},0),0).r)*255.+.5);
      diffuseColor.rgb=texelFetch(pal,ivec2(n,0),0).rgb;`);
  };
  return m;
}

// Mobiliario: una tanda por pieza
export function objetos(o, d) {
  const M = new T.Matrix4(), Q = new T.Quaternion(), arriba = new T.Vector3(0, 1, 0), P = new T.Vector3(), E = new T.Vector3(), c = new T.Color(), azar = i => { const x = Math.sin(i * 127.1 + 49) * 43758.5453; return x - Math.floor(x); };
  const tanda = (lista, g, color, pon) => { const m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ flatShading: true }), lista.length); lista.forEach((a, i) => { const { y = 0, ex = 1, ey = 1, ez = 1, giro = (a[2] || 0) * Math.PI / 180 } = pon?.(a, i) || {}; M.compose(P.set(a[0], cota(d, a[0], a[1]) + y, -a[1]), Q.setFromAxisAngle(arriba, giro), E.set(ex, ey, ez)); m.setMatrixAt(i, M); m.setColorAt(i, c.set(typeof color === 'function' ? color(i) : color)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
  const cubo = (x, y, z, px = 0, py = y / 2) => new T.BoxGeometry(x, y, z).translate(px, py, 0), VERDES = ['#4f6b38', '#5a7740', '#456132', '#66804a'], CUBOS = ['#4a6b4c', '#c9a53a', '#3f6a94', '#6b6f73'];
  return [tanda(o.arbol, cubo(.35, 3.4, .35), '#5b4838', () => ({ giro: 0 })),
    tanda(o.arbol, new T.IcosahedronGeometry(1, 1), i => VERDES[Math.floor(azar(i) * 4)], (a, i) => ({ y: 2.6 + a[2] * .85, ex: a[2] * (.92 + azar(i + 9) * .16), ey: a[2] * (.85 + azar(i + 5) * .25), ez: a[2] * (.92 + azar(i + 3) * .16), giro: azar(i) * 6.3 })),
    tanda(o.farola, cubo(.18, 7, .18), '#6d7073'), tanda(o.farola, cubo(1.7, .16, .3, -.85, 7), '#8a8d8f'),
    tanda(o.contenedor, cubo(1.2, 1.5, 1.9), i => CUBOS[i % 4]), tanda(o.banco, cubo(.55, .45, 1.8), '#7a5a3c')];
}
