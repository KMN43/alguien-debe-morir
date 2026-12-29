// Aspecto de maqueta fotografiada de cerca: teleobjetivo, poca profundidad de campo, sombra suave en los encuentros y color de juguete.
// Tres pasadas sobre la escena ya pintada: oclusión (a media resolución), color y foco, y desenfoque. Solo se pinta cuando algo cambia.
import * as T from '../../../juego/web/three.module.min.js';
// fov: grados (menos, más maqueta). borron: radio máximo, en partes del alto. nitido: franja enfocada y cuánto tarda en perderse, en partes de la distancia. roce: fuerza de la oclusión. color: saturación
export const ESTILOS = {
  a: { nombre: 'Suave', fov: 20, borron: .008, nitido: [.09, .5], roce: .8, color: 1.12 },
  b: { nombre: 'Maqueta', fov: 14, borron: .015, nitido: [.065, .42], roce: 1.05, color: 1.25 },
  c: { nombre: 'Juguete', fov: 9, borron: .025, nitido: [.05, .36], roce: 1.3, color: 1.42 },
};
const VERTICE = 'out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const COMUN = `in vec2 vUv;uniform sampler2D hondo;uniform vec2 rango,abre,punto;
  float lejos(vec2 u){float d=texture(hondo,u).r;return rango.x*rango.y/(rango.y-d*(rango.y-rango.x));}
  vec3 sitio(vec2 u){float z=lejos(u);return vec3((u*2.-1.)*abre*z,-z);}
  float grano(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const ROCE = `${COMUN} out vec4 sale;
  void main(){ vec3 p=sitio(vUv); if(-p.z>rango.y*.95){sale=vec4(1.);return;}
    vec3 r=sitio(vUv+vec2(punto.x,0.))-p,l=p-sitio(vUv-vec2(punto.x,0.)),t=sitio(vUv+vec2(0.,punto.y))-p,b=p-sitio(vUv-vec2(0.,punto.y));
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b)); float g=grano(gl_FragCoord.xy)*6.2832,o=0.;
    for(int k=0;k<2;k++){ float R=k==0?2.2:9.,s=0.; vec2 e=R/(-p.z*abre)*.5; for(int i=0;i<11;i++){ float h=(float(i)+.5)/11.,a=g+float(i)*2.39996+float(k); vec3 v=sitio(vUv+vec2(cos(a),sin(a))*sqrt(h)*e)-p; float d=dot(v,v); s+=max(0.,dot(v,n)-.02*R)*max(0.,1.-d/(R*R*1.6))/(sqrt(d)+.05); } o+=s/11.*(k==0?1.5:1.7); }
    sale=vec4(clamp(1.-o,0.,1.)); }`;
const COLOR = `${COMUN} uniform sampler2D cuadro,roce;uniform vec2 nitido;uniform float foco,borron,fuerza;out vec4 sale;
  void main(){ vec3 c=texture(cuadro,vUv).rgb; float z=lejos(vUv),o=0.,w=0.; for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){ vec2 u=vUv+(vec2(i,j)+.5)*punto*2.; float k=1./(1.+abs(lejos(u)-z)*.6); o+=texture(roce,u).r*k; w+=k; } o=pow(o/w,fuerza);
    c*=mix(vec3(.34,.27,.42),vec3(1.),o); // el rincón no se va a negro: se va a violeta
    float d=(z-foco)/foco; sale=vec4(c,sign(d)*smoothstep(nitido.x,nitido.y,abs(d))*borron); }`;
const FOCO = `in vec2 vUv;uniform sampler2D cuadro;uniform vec2 punto;uniform float borron,color,vela;out vec4 sale;
  float grano(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){ vec4 c=texture(cuadro,vUv); float mio=abs(c.a),g=grano(gl_FragCoord.xy)*6.2832; vec3 s=c.rgb; float w=1.;
    for(int i=0;i<56;i++){ float r=sqrt((float(i)+.5)/56.)*borron,a=g+float(i)*2.39996; vec4 q=texture(cuadro,vUv+vec2(cos(a),sin(a))*r*punto); float su=abs(q.a); if(q.a>c.a)su=min(su,mio*1.5); // lo de detrás no se derrama sobre lo enfocado
      float k=smoothstep(r-1.,r+1.,su)*(1.+dot(q.rgb,vec3(.33))*.8); s+=q.rgb*k; w+=k; }
    s/=w; float l=dot(s,vec3(.2126,.7152,.0722)); s=max(vec3(0.),mix(vec3(l),s,color)); s+=vec3(.012,.008,.024)*exp(-l*8.); s*=mix(vec3(.99,.98,1.04),vec3(1.05,1.015,.955),smoothstep(.05,.5,l))*1.62;
    s=s*(1.+s*.16)/(1.+s*.42); vec2 v=vUv-.5; s*=1.-vela*smoothstep(.25,.75,dot(v,v)*1.7);
    s=mix(s*12.92,1.055*pow(max(s,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,s)); sale=vec4(s+(grano(gl_FragCoord.yx+17.)-.5)/255.,1.); }`;

export function miniatura(pinta) {
  let w = 0, h = 0, A, B, C; const plano = new T.Mesh(new T.PlaneGeometry(2, 2)), escena = new T.Scene(), cam = new T.Camera(); plano.frustumCulled = false; escena.add(plano);
  const u = v => ({ value: v }), comunes = { hondo: u(null), rango: u(new T.Vector2()), abre: u(new T.Vector2()) }, mat = (fragmentShader, uniforms) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERTICE, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const roce = mat(ROCE, { ...comunes, punto: u(new T.Vector2()) }), color = mat(COLOR, { ...comunes, punto: u(new T.Vector2()), cuadro: u(null), roce: u(null), nitido: u(new T.Vector2()), foco: u(1), borron: u(1), fuerza: u(1) }), foco = mat(FOCO, { cuadro: u(null), punto: u(new T.Vector2()), borron: u(1), color: u(1), vela: u(.22) });
  const pasa = (m, destino) => { plano.material = m; pinta.setRenderTarget(destino); pinta.render(escena, cam); };
  const mide = (W, H) => { if (W === w && H === h) return; w = W; h = H; for (const t of [A, B, C]) t?.dispose(); const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; A = new T.WebGLRenderTarget(w, h, { ...o, samples: 4 }); A.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); B = new T.WebGLRenderTarget(w >> 1, h >> 1, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); C = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: false });
    comunes.hondo.value = A.depthTexture; roce.uniforms.punto.value.set(1 / w, 1 / h); color.uniforms.punto.value.set(1 / w, 1 / h); foco.uniforms.punto.value.set(1 / w, 1 / h); color.uniforms.cuadro.value = A.texture; color.uniforms.roce.value = B.texture; foco.uniforms.cuadro.value = C.texture; };
  return { // enfoque: distancia de la cámara a lo que se mira
    pinta(mundo, camara, enfoque, E) { const t = pinta.getDrawingBufferSize(new T.Vector2()); mide(t.x, t.y); const k = Math.tan(camara.fov * Math.PI / 360); comunes.rango.value.set(camara.near, camara.far); comunes.abre.value.set(k * camara.aspect, k); color.uniforms.nitido.value.fromArray(E.franja); color.uniforms.foco.value = enfoque; color.uniforms.fuerza.value = E.roce; color.uniforms.borron.value = foco.uniforms.borron.value = E.borron * h; foco.uniforms.color.value = E.color;
      pinta.setRenderTarget(A); pinta.render(mundo, camara); const r = { ...pinta.info.render }; pasa(roce, B); pasa(color, C); pasa(foco, null); return r; },
    suelta() { for (const t of [A, B, C]) t?.dispose(); w = 0; },
  };
}

// Incendios que siguen vivos: el humo tramado del sandbox (mismos cuatro tonos, hollín y trama de 4 × 4 que explosiones-pintor.js) y llamas menudas asomando a la fachada.
// Cada bocanada es un plano que mira a la cámara: dos triángulos. Va en píxeles gordos fijos al mundo, de 0,25 m o más si se ve de lejos
// focos: [x, y, z, ancho, tx, ty]; t, la dirección de la fachada. sol: hacia dónde está
const TONOS = [[74, 74, 80], [122, 120, 120], [172, 167, 158], [212, 206, 192], [28, 26, 27], [44, 41, 41], [66, 62, 60], [92, 87, 82]].map(c => `vec3(${c.map(v => ((v / 255) ** 2.2).toFixed(4))})`).join();
const TRAMA = `const float BAYER[16]=float[](${[0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => ((v + .5) / 16).toFixed(5))});float trama(ivec2 c){return BAYER[(c.y&3)*4+(c.x&3)];}`;
const PLANO = 'vec4 mvPosition=viewMatrix*vec4(bola.xyz,1.);mvPosition.xy+=position.xy*bola.w;gl_Position=projectionMatrix*mvPosition;';
export function humo(escena, sol) {
  const llama = new T.ConeGeometry(1, 2.6, 5).translate(0, 1, 0), F = new T.MeshBasicMaterial(), cuadro = new T.PlaneGeometry(2, 2); let mallas = [];
  const M = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { sol: { value: sol.clone().normalize() } },
    vertexShader: `in vec4 bola;in vec3 aire;uniform vec3 sol;out vec2 vP;out vec2 vM;flat out vec3 vA;flat out vec2 vS;flat out vec2 vC;flat out float vR;void main(){vP=position.xy;vA=aire;vR=bola.w;vS=(viewMatrix*vec4(sol,0.)).xy;vC=vec2(dot(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),bola.xyz),dot(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),bola.xyz));vM=vC+position.xy*bola.w;${PLANO}}`,
    fragmentShader: `in vec2 vP;in vec2 vM;flat in vec3 vA;flat in vec2 vS;flat in vec2 vC;flat in float vR;out vec4 sale;${TRAMA}const vec3 TONO[8]=vec3[](${TONOS});float azar(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      void main(){ float g=.25*exp2(max(0.,ceil(log2(length(vec2(dFdx(vM.x),dFdy(vM.y)))/.25)))); vec2 c=floor(vM/g),p=((c+.5)*g-vC)/vR; float q=dot(p,p),t=trama(ivec2(c)); if(q>1.||t>vA.x*(1.-q*.75))discard;
        float nz=sqrt(1.-q),luz=dot(p,normalize(vS+vec2(.001)))*.67*.72+nz*.3+.27+(azar(floor(c/2.)+vA.z*97.)-.5)*.2+(t-.5)*.22; int n=luz>.84?3:luz>.5?2:luz>.16?1:0;
        sale=linearToOutputTexel(vec4(TONO[t<vA.y?n+4:vA.y>.2?max(0,n-(vA.y>.55?2:1)):n],1.)); }` });
  const sombra = new T.MeshDepthMaterial({ side: T.DoubleSide }); sombra.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nin vec4 bola;in vec3 aire;out vec2 vP;flat out float vV;').replace('#include <project_vertex>', `vP=position.xy;vV=aire.x;${PLANO}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nin vec2 vP;flat in float vV;${TRAMA}`).replace('void main() {', 'void main() {\nfloat q=dot(vP,vP);if(q>1.||trama(ivec2(gl_FragCoord.xy))>vV*(1.-q*.75))discard;'); }; sombra.customProgramCacheKey = () => 'sombra-humo';
  const az = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  return focos => { for (const m of mallas) { escena.remove(m); m.isInstancedMesh ? m.dispose() : m.geometry.dispose(); } mallas = []; if (!focos.length) return;
    const N = 34, K = 14, bola = new Float32Array(focos.length * N * 4), aire = new Float32Array(focos.length * N * 3), B = new T.InstancedMesh(llama, F, focos.length * K), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color();
    focos.forEach(([x, y, z, ancho, tx = 1, ty = 0], i) => { const g = Math.min(1.5, .6 + ancho * .07), alto = 17 + 10 * az(i, 3);
      for (let k = 0; k < N; k++) { const t = (k + az(i, k + 90)) / N, r = g * (.8 + 2 * t ** .7) * (.7 + .5 * az(i, k)), a = az(i, k + 50) * 6.28, d = g * (.2 + 1.7 * t) * Math.sqrt(az(i, k + 70)), o = i * N + k; // sube, se abre, se aclara y se deshace
        bola.set([x + ty * .9 + Math.cos(a) * d + 12 * g * t ** 1.6, z + .8 + alto * g * t, -y + tx * .9 + Math.sin(a) * d + 5 * g * t ** 1.6, r], o * 4); aire.set([1.7 - 1.35 * t ** 1.2, 1.15 * (1 - t * 1.05), az(k, i)], o * 3); }
      for (let k = 0; k < K; k++) { const centro = k % 2, r = g * (.16 + .2 * az(i, k + 9)) * (centro ? .7 : 1), u = (az(i, (k >> 1) + 20) - .5) * ancho * .7, f = .25 + .3 * centro; p.set(x + tx * u + ty * f, z - .9 + (k >> 1) % 3 * .5 * az(i, k + 30), -(y + ty * u - tx * f)); m.compose(p, q.setFromEuler(e.set((az(i, k) - .5) * .4, k, -.18)), s.set(r, r * (1.2 + az(i, k + 5)), r)); B.setMatrixAt(i * K + k, m); B.setColorAt(i * K + k, c.set(centro ? '#ffd257' : k % 4 ? '#ff6a13' : '#ff8f1f')); } });
    const G = new T.InstancedBufferGeometry(); G.index = cuadro.index; G.setAttribute('position', cuadro.attributes.position); G.setAttribute('bola', new T.InstancedBufferAttribute(bola, 4)); G.setAttribute('aire', new T.InstancedBufferAttribute(aire, 3)); G.instanceCount = focos.length * N;
    const H = new T.Mesh(G, M); H.frustumCulled = false; H.castShadow = true; H.customDepthMaterial = sombra; mallas = [H, B]; escena.add(H, B); };
}
