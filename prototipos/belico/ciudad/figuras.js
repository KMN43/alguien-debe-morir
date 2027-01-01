// Fuego y humo dibujados fotograma a fotograma (pixel art de PixelLab, preparado con figuras.py) dentro de la ciudad en 3D.
// Cada dibujo es un plano de dos triángulos, vertical y girado hacia la cámara. Un píxel del dibujo son 0,25 m, como en las fachadas.
import * as T from '../../../juego/web/three.module.min.js'; import { TIPOS, VOLUMEN, caracter, fuerza, levantaVolumen, parte } from './fuego.js'; import { LUZ, columna, pulso } from './lumbre.js';
export const PASO = .25, CUADROS = 12; // CUADROS: fotogramas por segundo del dibujo
// piezas: qué dibuja cada foco. brillo: el fuego alumbra; funde: fila (en partes del alto) desde la que el humo se deshace en trama
export const ESTILOS_FUEGO = {
  a: { nombre: 'A · Brasa', humo: 'brasa', funde: .78 },
  b: { nombre: 'B · Columna', humo: 'columna', llama: 'llama', hoguera: 'hoguera', funde: .68 },
  c: { nombre: 'C · Recorte', humo: 'recorte', llama: 'recorte-llama', hoguera: 'recorte-hoguera', funde: .8 },
};
// los del selector: cada foco según lo que arde, o todos de un tipo
export const TODOS = { auto: { nombre: 'según lo que arde' }, ...VOLUMEN }, deVolumen = k => k === 'auto' || !!VOLUMEN[k];
const az = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// Sin pantalla: qué planos salen de unos focos [x, y, z, ancho, tx, ty, i] con ese estilo. Cada uno: [x, y, z, pieza, fase, espejo, alto visible, brilla, nace]
export function reparte(focos, estilo) {
  const E = ESTILOS_FUEGO[estilo], L = []; if (!E) return L;
  focos.forEach(([x, y, z, ancho, tx = 1, ty = 0, i, nace = -1e6], n) => { i ??= n; const nx = ty, ny = -tx; // hacia la calle
    // sin espejo en el humo: el viento sopla para todos igual
    L.push([x + nx * .8, y + ny * .8, z - (E.llama ? .5 : 1.5), 'humo', az(i, 1), 0, E.llama ? .75 + .25 * az(i, 2) : 1, 0, nace]);
    if (!E.llama) return; const pon = (u, sube, pieza, k) => L.push([x + tx * u + nx * (1 + k * .1), y + ty * u + ny * (1 + k * .1), z - 1.2 + sube, pieza, az(i, k + 9), k % 2, 1, 1, nace]);
    if (ancho >= 5) pon(0, 0, 'hoguera', 0);
    const c = Math.max(2, Math.min(6, Math.round(ancho / 1.5))); for (let k = 1; k <= c; k++) pon(((k - .5) / c - .5) * Math.max(4, ancho * 1.3), (az(i, k + 5) > .62 ? 3 : 0) + (az(i, k + 7) - .5) * .8, 'llama', k); }); // alguna, en la planta de encima
  return L;
}

const VER = `in vec4 sitio;in vec4 dato;uniform vec2 medida;uniform float hora,total,base,delante,ancla;out vec2 vP;flat out float vF,vAlto,vCrece;
  void main(){ vec3 lado=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),arriba=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    lado=normalize(vec3(lado.x,0.,lado.z)); float c=max(arriba.y,.02); // vertical, y más alto cuanto más desde arriba se mira: en pantalla el píxel sigue siendo cuadrado
    vec3 eje=c>.42?vec3(0.,1./c,0.):normalize(mix(arriba,vec3(0.,1.,0.),c/.42*.9))/mix(1.,.42,c/.42); vec2 p=vec2((position.x-(dato.y>.5?-ancla:ancla))*medida.x,(position.y+.5)*medida.y-base);
    vP=vec2((dato.y>.5?-position.x:position.x)+.5,.5-position.y); vF=floor(mod(hora+dato.x*total,total)); vAlto=dato.z; vCrece=clamp((hora-dato.w)/30.,0.,1.);
    vec4 q=viewMatrix*vec4(sitio.xyz+lado*p.x+eje*p.y,1.); gl_Position=projectionMatrix*q;
    vec4 h=projectionMatrix*vec4(q.xyz*(1.-delante/length(q.xyz)),1.); gl_Position.z=h.z/h.w*gl_Position.w; } // se adelanta sin moverse en pantalla: el plano no corta la fachada de la que sale`;
const TRAMA = 'const float BAYER[16]=float[](' + [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => ((v + .5) / 16).toFixed(5)).join() + ');float trama(ivec2 c){return BAYER[(c.y&3)*4+(c.x&3)];}';
const FRAG = `uniform highp usampler2D hoja;uniform sampler2D tinta;uniform vec2 medida;uniform ivec3 celda;uniform float funde,brillo,raiz,pie0,revela;in vec2 vP;flat in float vF,vAlto,vCrece;out vec4 sale;${TRAMA}
  void main(){ float g=exp2(max(0.,ceil(log2(max(length(dFdx(vP)*vec2(celda.xy)),length(dFdy(vP)*vec2(celda.xy)))*.8)))); // de lejos, píxeles más gordos en vez de parpadeo
    ivec2 c=ivec2(floor(vP*vec2(celda.xy)/g)); ivec2 p=min(ivec2((vec2(c)+.5)*g),celda.xy-1); int f=int(vF); uint k=texelFetch(hoja,ivec2(f%celda.z*celda.x+p.x,f/celda.z*celda.y+p.y),0).r; if(k==0u)discard;
    float sube=1.-(float(p.y)+.5)/float(celda.y),tope=min(vAlto,vCrece*1.2),t=trama(c); if(sube>tope*(funde+(1.-funde)*t)||float(celda.y-1-p.y)-pie0<raiz*fract(sin(floor(float(p.x)/2.)*12.9)*437.5))discard; // arriba se deshace; abajo, sin corte recto
    vec4 q=texelFetch(tinta,ivec2(int(k)-1,0),0); vec3 y=q.rgb;
    if(revela>.5){ vec3 b=1.-.42*y,s=(sqrt(b*b+.64*y)-b)/.32; float l=dot(s,vec3(.2126,.7152,.0722))/1.62; s/=mix(vec3(.99,.98,1.04),vec3(1.05,1.015,.955),smoothstep(.05,.5,l))*1.62; y=max(vec3(0.),mix(vec3(dot(s,vec3(.2126,.7152,.0722))),s,1./1.12)); } // la inversa del color de miniatura.js: en pantalla salen las tintas del dibujo
    sale=linearToOutputTexel(vec4(y*(1.+q.a*brillo),1.)); }`;

// Trae las hojas de dibujos de un estilo. hoja: un byte por píxel, 0 transparente y luego el número de tinta
const traidas = new Map();
export const trae = nombre => { if (!traidas.has(nombre)) traidas.set(nombre, (async () => { const j = await (await fetch(`figuras/${nombre}.json`, { cache: 'no-cache' })).json(), im = await createImageBitmap(await (await fetch(`figuras/${nombre}.png`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), g = new OffscreenCanvas(im.width, im.height).getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const p = g.getImageData(0, 0, im.width, im.height).data, n = new Uint8Array(im.width * im.height); for (let i = 0; i < n.length; i++) n[i] = p[i * 4];
  const hoja = new T.DataTexture(n, im.width, im.height, T.RedIntegerFormat, T.UnsignedByteType); hoja.internalFormat = 'R8UI'; hoja.unpackAlignment = 1; hoja.needsUpdate = true; const c = new T.Color(), tinta = new T.DataTexture(new Float32Array(j.tintas.flatMap(([h, luz]) => [...c.set(h).toArray(), luz])), j.tintas.length, 1, T.RGBAFormat, T.FloatType); tinta.needsUpdate = true; return { ...j, hoja, tinta, bytes: n.length }; })()); return traidas.get(nombre); };

// vivos: la escena que se pinta encima de la ciudad guardada; fija: la de la ciudad, que solo recibe la sombra. sol: hacia dónde está
export function figuras(vivos, fija, sol) {
  const plano = new T.PlaneGeometry(1, 1), hora = { value: 0 }, segundos = { value: 0 }, aire = { value: new T.Vector3(5, 0, -1.75) }, revela = { value: 0 }, velo = { value: new T.Vector3(1, 1, 1) }, claro = { value: new T.Vector3(1, 1, 1) }, umbra = { value: new T.Vector3(1, 1, 1) }; let estilo = '', piezas = {}, mallas = [], focos = [], turno = 0, quedan = 0; const suyo = f => VOLUMEN[estilo] || VOLUMEN[TIPOS[f[8]] || 'd'], dura = f => caracter(suyo(f), f).dura, queda = f => !deVolumen(estilo) || (f[7] ?? -1e6) < -1e5 || segundos.value < f[7] + dura(f) * suyo(f).cola + suyo(f).vida + 1;
  const quita = () => { for (const [e, m] of mallas) { e.remove(m); m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose(); } mallas = []; };
  const levanta = () => { quita(); if (!estilo || !focos.length) return; if (deVolumen(estilo)) { const q = parte(focos.map(f => [suyo(f), f])); for (const E of Object.values(VOLUMEN)) { const l = focos.filter(f => suyo(f) === E); if (!l.length) continue; const [M, H] = levantaVolumen(E, l, { segundos, revela, aire, velo, claro, umbra }, sol, q); vivos.add(M); fija.add(H); mallas.push([vivos, M], [fija, H]); } return; } const L = reparte(focos, estilo), E = ESTILOS_FUEGO[estilo];
    for (const k of ['humo', 'hoguera', 'llama']) { const l = L.filter(q => q[3] === k), P = piezas[k]; if (!l.length || !P) continue; const G = new T.InstancedBufferGeometry(); G.index = plano.index; G.setAttribute('position', plano.attributes.position);
      G.setAttribute('sitio', new T.InstancedBufferAttribute(new Float32Array(l.flatMap(q => [q[0], q[2], -q[1], 0])), 4)); G.setAttribute('dato', new T.InstancedBufferAttribute(new Float32Array(l.flatMap(q => [q[4], q[5], q[6], q[8] * CUADROS])), 4)); G.instanceCount = l.length;
      const medida = new T.Vector2(P.w * PASO, P.h * PASO), U = { hoja: { value: P.hoja }, tinta: { value: P.tinta }, medida: { value: medida }, celda: { value: new T.Vector3(P.w, P.h, P.columnas) }, hora, total: { value: P.n }, revela, base: { value: (P.base || 0) * PASO }, ancla: { value: P.ancla / P.w - .5 }, funde: { value: k === 'humo' ? E.funde : 1 }, brillo: { value: .12 }, raiz: { value: k === 'llama' ? 0 : 7 }, pie0: { value: P.base || 0 }, delante: { value: k === 'humo' ? 3 : 4 } };
      const M = new T.Mesh(G, new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VER, fragmentShader: FRAG, uniforms: U })); M.frustumCulled = false; vivos.add(M); mallas.push([vivos, M]);
      if (k !== 'humo') continue; // la sombra: el primer dibujo, de cara al sol, quieto y a media trama
      const S = new T.Mesh(G, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })); S.frustumCulled = false; S.castShadow = true; const pie = new T.Vector3(sol.z, 0, -sol.x).normalize();
      S.customDepthMaterial = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...U, pie: { value: pie } }, vertexShader: 'in vec4 sitio;in vec4 dato;uniform vec2 medida;uniform float base,ancla;uniform vec3 pie;out vec2 vP;flat out float vAlto;void main(){vP=vec2(position.x+.5,.5-position.y);vAlto=dato.z;gl_Position=projectionMatrix*viewMatrix*vec4(sitio.xyz+pie*(position.x-ancla)*medida.x+vec3(0.,(position.y+.5)*medida.y-base,0.),1.);}',
        fragmentShader: `uniform highp usampler2D hoja;uniform ivec3 celda;uniform float funde;in vec2 vP;flat in float vAlto;out vec4 sale;${TRAMA}void main(){float s=1.-vP.y;if(texelFetch(hoja,min(ivec2(vP*vec2(celda.xy)),celda.xy-1),0).r==0u||trama(ivec2(gl_FragCoord.xy))>.62*(1.-smoothstep(vAlto*funde,vAlto,s)))discard;sale=vec4(1.);}` });
      fija.add(S); mallas.push([fija, S]); } };
  // Un fuego de cada malla que no pinta nada y nunca se quita: así la gráfica prepara el efecto al cargar y no lo olvida entre incendio e incendio
  const calienta = () => { const [M, H] = levantaVolumen(VOLUMEN.d, [[0, 0, 0, 3, 1, 0]], { segundos, revela, aire, velo, claro, umbra }, sol); M.geometry.instanceCount = 0; vivos.add(M); fija.add(H); };
  return { calienta, get activa() { return mallas.length > 0 && quedan > 0; }, get estilo() { return estilo; }, pon: t => { hora.value = t * CUADROS; segundos.value = Math.floor(hora.value) / CUADROS; const n = focos.filter(queda).length, menos = n < quedan; quedan = n; return menos; }, // true si alguno se acaba de apagar
    velo: (l, s, c) => { velo.value.set(...l); const tinta = (u, h, k) => { if (!h) return u.value.set(1, 1, 1); const q = new T.Color(h), m = (q.r + q.g + q.b) / 3; u.value.set(...[q.r, q.g, q.b].map(v => k * Math.sqrt(v / m))); }; tinta(claro, s, 1.5); tinta(umbra, c, .7); }, // cuánta luz le llega al humo, según el ambiente
    viento: (v, rumbo) => { aire.value.set(Math.sin(rumbo * Math.PI / 180) * v, 0, -Math.cos(rumbo * Math.PI / 180) * v); }, // rumbo: hacia dónde va, 0 al norte y 90 al este, 
    // el fuego alumbra la fachada y tiembla con el dibujo (repite cada 8 fotogramas, como todas las hojas): los cuatro focos más cercanos al centro de la vista
    // chispas que suben de los fuegos más cercanos a la vista
    chispas: (x, y) => { if (!mallas.length) return []; const t = segundos.value % 3600, W = [aire.value.x, -aire.value.z]; return focos.map(f => [Math.hypot(f[0] - x, f[1] - y), f, deVolumen(estilo) ? fuerza(segundos.value - (f[7] ?? -1e6), dura(f)) : 1]).filter(q => q[2] > .25).sort((a, b) => a[0] - b[0]).slice(0, 12).flatMap(([, f, k]) => { const [a, b, z, ancho, tx = 1, ty = 0, i = 0] = f; return columna(i + 1, t, [a + ty * .9, b - tx * .9, z + .5], W, k * (.7 + Math.min(1, ancho / 14) * .6)); }); },
    // [x, y, z, alcance, fuerza, y lo que se ha movido el origen]
    luces: (x, y) => mallas.length ? focos.filter(f => !deVolumen(estilo) || fuerza(segundos.value - (f[7] ?? -1e6), dura(f)) > .05).map(f => [Math.hypot(f[0] - x, f[1] - y), f]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(([, f]) => { const [a, b, z, ancho, tx = 1, ty = 0, i = 0, nace = -1e6] = f; const [v, dx, dy, dz] = pulso(i + 1, segundos.value % 3600, a, b); return [a + ty * 3, b - tx * 3, z + 2, (9 + ancho * 1.5) * LUZ.alcance, .7 * v * (deVolumen(estilo) ? fuerza(segundos.value - nace, dura(f)) : 1), dx, dy, dz]; }) : [], info: () => ({ planos: mallas.filter(([e]) => e === vivos).reduce((s, [, m]) => s + m.geometry.instanceCount, 0), hojasMB: +(Object.values(piezas).reduce((s, p) => s + p.bytes, 0) / 1e6).toFixed(2) }),
    maqueta: si => { revela.value = si ? 1 : 0; }, // con el aspecto de miniatura puesto
    focos(l) { focos = l; focos = l.filter(queda); quedan = focos.length; levanta(); },
    async viste(k) { const E = ESTILOS_FUEGO[k], mio = ++turno, P = {}; if (E) for (const q of ['humo', 'hoguera', 'llama']) if (E[q]) P[q] = await trae(E[q]); if (mio !== turno) return false; estilo = E || deVolumen(k) ? k : ''; piezas = P; quedan = focos.length; levanta(); return true; } };
}
