// Aspecto de maqueta fotografiada de cerca: teleobjetivo, poca profundidad de campo, sombra suave en los encuentros y color de juguete.
// Tres pasadas sobre la escena ya pintada: oclusión (a media resolución), color y foco, y desenfoque. Solo se pinta cuando algo cambia.
import { COLS, JUNTAS, LADO } from './bengalas.js'; import * as T from '../../../juego/web/three.module.min.js'; import { AIRE, CALVAS, valores } from './ambiente.js'; import { ANGULOS, PASOS } from './vision.js'; import { OCLUSION, OCLUYE, SOMBREA } from './oclusion.js';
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
const COLOR = `${COMUN} uniform sampler2D cuadro,roce;uniform vec2 nitido;uniform vec3 rincon;uniform float foco,borron,fuerza,cerca;out vec4 sale;
  void main(){ vec3 c=texture(cuadro,vUv).rgb; float z=lejos(vUv),o=0.,w=0.; for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){ vec2 u=vUv+(vec2(i,j)+.5)*punto*2.; float k=1./(1.+abs(lejos(u)-z)*.6); o+=texture(roce,u).r*k; w+=k; } o=pow(o/w,fuerza);
    c*=mix(rincon,vec3(1.),o); // el rincón no se va a negro: se va a violeta
    float d=(z-foco)/foco,e=d<0.?cerca:0.; sale=vec4(c,sign(d)*smoothstep(nitido.x+e,nitido.y+e,abs(d))*borron); }`;
const FOCO = `in vec2 vUv;uniform sampler2D cuadro;uniform vec2 punto;uniform vec3 sombra;uniform float borron,color,vela;out vec4 sale;
  float grano(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){ vec4 c=texture(cuadro,vUv); float mio=abs(c.a),g=grano(gl_FragCoord.xy)*6.2832; vec3 s=c.rgb; float w=1.;
    for(int i=0;i<56;i++){ float r=sqrt((float(i)+.5)/56.)*borron,a=g+float(i)*2.39996; vec4 q=texture(cuadro,vUv+vec2(cos(a),sin(a))*r*punto); float su=abs(q.a); if(q.a>c.a)su=min(su,mio*1.5); // lo de detrás no se derrama sobre lo enfocado
      float k=smoothstep(r-1.,r+1.,su)*(1.+dot(q.rgb,vec3(.33))*.8); s+=q.rgb*k; w+=k; }
    s/=w; float l=dot(s,vec3(.2126,.7152,.0722)); s=max(vec3(0.),mix(vec3(l),s,color)); s+=sombra*exp(-l*8.); s*=mix(vec3(.99,.98,1.04),vec3(1.05,1.015,.955),smoothstep(.05,.5,l))*1.62;
    s=s*(1.+s*.16)/(1.+s*.42); vec2 v=vUv-.5; s*=1.-vela*smoothstep(.25,.75,dot(v,v)*1.7);
    s=mix(s*12.92,1.055*pow(max(s,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,s)); sale=vec4(s+(grano(gl_FragCoord.yx+17.)-.5)/255.,1.); }`;

const TRAMA = `const float BAYER[16]=float[](${[0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => ((v + .5) / 16).toFixed(5))});float trama(ivec2 c){return BAYER[(c.y&3)*4+(c.x&3)];}`;
// Cuánto arde un punto: lo que se ha sumado a la ciudad ya pintada, si es muy rojo o muy brillante. El humo, que es gris, no cuenta
export const ARDIENTE = `float ardiente(vec3 v,vec3 era){ vec3 d=v-era; return max(smoothstep(.12,.7,d.r-max(d.b,0.)*.9),smoothstep(.25,1.1,min(max(d.r,max(d.g,d.b)),max(v.r,max(v.g,v.b))-.55))); }`;
// La ciudad ya pintada, con la luz de las explosiones y su onda, cada una a píxeles tramados. Copia también el fondo, para que lo vivo quede detrás de lo que tiene delante
const LUCES = 8, FONDO = `precision highp sampler2DArray;in vec2 vUv;uniform sampler2D cuadro,hondo;uniform sampler2DArray vision;uniform mat4 vuelve;uniform vec4 luz[${LUCES}],desde[${LUCES}],onda[4],soplo[4];uniform float fuerza[${LUCES}],lumbre,calor;uniform vec4 forma;uniform vec3 vaho,brasa;uniform int capa[${LUCES}];uniform vec3 ojo;uniform highp sampler2D sombras;uniform vec4 bengala[${JUNTAS}];uniform vec3 color[${JUNTAS}],llama[${JUNTAS}];uniform mat4 mira[${JUNTAS}];uniform float hueco[${JUNTAS}];out vec4 sale;${TRAMA}
  ${ARDIENTE}
  vec3 sitio(vec2 u){vec4 q=vuelve*vec4(vec3(u,texture(hondo,u).r)*2.-1.,1.);return q.xyz/q.w;}
  float hq(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);} float vq(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(hq(i),hq(i+e.yxx),f.x),mix(hq(i+e.xyx),hq(i+e.yyx),f.x),f.y),mix(mix(hq(i+e.xxy),hq(i+e.yxy),f.x),mix(hq(i+e.xyy),hq(i+e.yyy),f.x),f.y),f.z);}
  // 1 si desde esa luz se ve el punto; 0 si hay un edificio en medio (vision.js)
  float seVe(int c,vec4 L,vec3 p){ if(c<0)return 1.; vec2 v=vec2(p.x-L.x,L.z-p.z); float d=length(v),a=atan(v.y,v.x)*${(ANGULOS / (Math.PI * 2)).toFixed(6)}+${ANGULOS}.,i=floor(a),s=(p.y-L.y)/max(d,.1); int b=min(${PASOS - 1},int(d/L.w*${PASOS}.)),k=int(i)%${ANGULOS}; float A=texelFetch(vision,ivec3(k,b,c),0).r,B=texelFetch(vision,ivec3((k+1)%${ANGULOS},b,c),0).r; return mix(smoothstep(A-.06,A+.02,s),smoothstep(B-.06,B+.02,s),a-i); }
  void main(){ float h=texture(hondo,vUv).r; vec3 c=texture(cuadro,vUv).rgb; gl_FragDepth=h; vec4 q=vuelve*vec4(vec3(vUv,h)*2.-1.,1.); vec3 p=q.xyz/q.w; float t=trama(ivec2(gl_FragCoord.xy)); vec3 sinB=c,era=c; if(h<1.){ vec3 n=normalize(cross(dFdx(p),dFdy(p))); float l=0.;
    for(int i=0;i<${LUCES};i++){ if(fuerza[i]<=0.)continue; vec3 d=luz[i].xyz-p; float k=dot(d,d)/(luz[i].w*luz[i].w); if(k<1.)l+=fuerza[i]*(1.-k)*(1.-k)*(.35+.65*max(0.,dot(n,normalize(d))))*seVe(capa[i],desde[i],p); } l=floor(l*6.+t)/6.; c+=(c*lumbre+.03*min(1.,1.6/(lumbre+.6)))*l*mix(vec3(2.6,1.55,.7),vec3(2.7,1.15,.38),clamp((lumbre-1.)*.5,0.,1.));
      sinB=c;
      // bengalas (bengalas.js): cada una con su color y con la sombra que se ve desde ella
bool hay=false; for(int i=0;i<${JUNTAS};i++)hay=hay||bengala[i].w>0.; if(hay){
        // la cara, con el vecino más cercano de cada lado: en los bordes no se inventa una inclinación
        vec2 e=1./vec2(textureSize(hondo,0)); vec3 x1=sitio(vUv+vec2(e.x,0.))-p,x0=p-sitio(vUv-vec2(e.x,0.)),y1=sitio(vUv+vec2(0.,e.y))-p,y0=p-sitio(vUv-vec2(0.,e.y)); n=normalize(cross(dot(x1,x1)<dot(x0,x0)?x1:x0,dot(y1,y1)<dot(y0,y0)?y1:y0));
        // color propio de las cosas: se quita parte de la luna y de su sombra, y se devuelve el color que la noche apaga
        float Y=dot(c,vec3(.3,.59,.11)); vec3 z=c*pow(max(Y,.002)/.05,-.42); z=max(vec3(0.),mix(vec3(dot(z,vec3(.3,.59,.11))),z,1.3)); vec3 suma=vec3(0.);
        for(int i=0;i<${JUNTAS};i++){ if(bengala[i].w<=0.)continue; vec3 d=bengala[i].xyz-p; float D=length(d),k=D/hueco[i]; if(k>=1.)continue; d/=D; float cara=dot(n,d), E=bengala[i].w*(1.-k*k)*(1.-k*k)*min(2.4,(75./D)*(75./D)), ve=0.;
          if(cara>0.){ mat4 M=mira[i]; vec4 s=M*vec4(p,1.); float T=2.*max(s.w,1.)/(length(vec3(M[0][0],M[1][0],M[2][0]))*${LADO}.); s=M*vec4(p+n*T*(1.3+1.2*(1.-cara))+d*.25,1.); // T: lo que mide aquí un punto de la sombra
            if(s.w>0.){ vec3 q=s.xyz/s.w*.5+.5; vec2 b=min(q.xy,1.-q.xy); float m=min(b.x,b.y); if(m>.003){ vec2 u=q.xy*${LADO}.-.5, f=fract(u); ivec2 o=ivec2(floor(u)), c0=ivec2(i%${COLS},i/${COLS})*${LADO};
              for(int j=-1;j<=2;j++)for(int h=-1;h<=2;h++){ vec2 w=vec2(h==-1?1.-f.x:h==2?f.x:1.,j==-1?1.-f.y:j==2?f.y:1.); ve+=w.x*w.y*step(q.z,texelFetch(sombras,c0+clamp(o+ivec2(h,j),0,${LADO - 1}),0).r); } ve=ve/9.*smoothstep(.003,.06,m); } } }
          float g=(ve*(.1+.9*cara)+.055+.03*n.y)*E; g=mix(g,floor(g*7.+t)/7.,.3+.4*smoothstep(.03,.3,g)); suma+=g*color[i]; } // tramado: siete tonos; más suave en la sombra
        // un poco de rebote: la sombra no se va a negro
        suma*=z*(.75+.25*lumbre)*1.9*mix(.35,1.,clamp((lumbre-2.8)/5.,0.,1.)); // de día apenas se nota
        c+=suma/(1.+max(suma.r,max(suma.g,suma.b))*.65); } }
    // la onda del sandbox (campo-escena/pintor.js), en una esfera de verdad: vaho lleno, más denso en el canto, encendido junto al fuego, que se deshace de abajo arriba. soplo: fuerza, momento (0 a 1) y cuánta esfera queda por debajo del centro
    float hay=distance(ojo,p); vec3 r=(p-ojo)/hay; for(int i=0;i<4;i++){ float R=onda[i].w,F=soplo[i].x,v=soplo[i].y; if(F<=0.||R<.5)continue; vec3 o=ojo-onda[i].xyz; float b=dot(o,r),w=dot(o,o)-b*b; if(w>R*R)continue; float e=max(0.,-b-sqrt(R*R-w)); if(e>hay)continue; vec3 z=o+r*e; float na=vq(z*.18+onda[i].xyz)*.65+vq(z*.52+vec3(0.,-v*3.,0.))*.35,s=sqrt(w)/R+(na-.5)*.07*forma.w*max(1.,forma.w*1.3-.3),abajo=soplo[i].z,hz=mix(1.,clamp((z.y/R+abajo)/(1.+abajo),0.,1.),min(1.,forma.z)); hz=pow(hz,max(1.,forma.z));
      float lleno=(1.-.58*forma.y+.58*forma.y*smoothstep(.45,.93,s))*(1.-smoothstep(mix(.6,.93,smoothstep(0.,.5,hz)),1.02,s)),va=(1.-smoothstep(.6*hz*hz,.1+.95*hz,v))*mix(.15,1.,smoothstep(0.,.6,hz)),av=clamp(lleno*va*mix(1.,.55+.9*na,min(forma.w,1.8))*min(.85,.12+.3*F)*1.5*forma.x,0.,.95),cal=exp(-sqrt(w)/(R*.55*max(1.,calor)))*exp(-v*2.2/max(1.,calor))*min(1.,F*.6)*calor;
      av=floor(av*3.+t)/3.*.92; vec3 onda=mix(vaho,brasa,floor(min(1.,cal*2.)*2.+t)/2.); c=mix(c,onda,av); sinB=mix(sinB,onda,av); } for(int i=0;i<${JUNTAS};i++){ if(bengala[i].w<=0.)continue; vec3 o=llama[i]-ojo; float a=dot(o,r); if(a<0.||a>hay)continue; float g=length(o-r*a); float b=max(0.,1.5/(1.+g*g*1.2)-.06); c+=color[i]*bengala[i].w*(floor((b+.16*exp(-g*.16))*6.+t)/6.*.55+.022*exp(-g*.035)); }
    // en el alfa, 2 + lo que arde sin contar la luz de las bengalas: lo lee termica.js. Lo que se pinta encima (llamas, humo) deja un 1
    sale=vec4(c,2.+ardiente(sinB,era)); }`;
// Edificio señalado: lo que se ve dentro de su planta (una máscara a vista de pájaro) lleva un velo y una línea en el borde. No es una caja: sigue tejados, balcones y boquetes
const PLANTA = `in vec2 vUv;uniform sampler2D hondo,planta;uniform mat4 vuelve;uniform vec4 caja;uniform vec2 punto;uniform float pie;uniform vec3 ojo;out vec4 sale;
  vec3 en(vec2 u){ vec4 q=vuelve*vec4(vec3(u,texture(hondo,u).r)*2.-1.,1.); return q.xyz/q.w; } vec3 corto(vec3 a,vec3 b){return dot(a,a)<dot(b,b)?a:b;}
  void main(){ sale=vec4(0.); if(texture(hondo,vUv).r>=1.)return; vec3 p=en(vUv),x=corto(en(vUv+vec2(punto.x,0.))-p,p-en(vUv-vec2(punto.x,0.))),y=corto(en(vUv+vec2(0.,punto.y))-p,p-en(vUv-vec2(0.,punto.y))),n=normalize(cross(x,y)); if(dot(n,ojo-p)<0.)n=-n;
    vec3 q=p-n*.6; vec2 s=(vec2(q.x,-q.z)-caja.xy)/caja.zw; if(p.y<pie||s.x<0.||s.y<0.||s.x>1.||s.y>1.)return; sale=vec4(step(.5,texture(planta,s).r)); }`; // medio metro hacia dentro de la superficie: así una medianera es de un solo edificio
const SILUETA = `in vec2 vUv;uniform sampler2D mascara;uniform vec2 punto;uniform float grueso;out vec4 sale; float es(vec2 u){return texture(mascara,u).r;}
  void main(){ float m=0.,b=0.; for(int j=-1;j<2;j++)for(int i=-1;i<2;i++)m+=es(vUv+vec2(i,j)*punto); m=step(4.5,m); for(int i=0;i<12;i++){ float a=float(i)*.5236; b+=step(.5,es(vUv+vec2(cos(a),sin(a))*punto*grueso)); } if(m<.5&&b<2.5)discard; sale=m>.5?vec4(1.,.9,.68,.14):vec4(.95,.75,.34,1.); }`;
const LISO = 'in vec2 vUv;uniform sampler2D cuadro;out vec4 sale;void main(){sale=linearToOutputTexel(vec4(texture(cuadro,vUv).rgb,1.));}';
export function miniatura(pinta) {
  let w = 0, h = 0, finura = 0, A, B, C, D, G = null, O = null, cuenta = {}; const plano = new T.Mesh(new T.PlaneGeometry(2, 2)), escena = new T.Scene(), cam = new T.Camera(); plano.frustumCulled = false; escena.add(plano);
  const u = v => ({ value: v }), comunes = { hondo: u(null), rango: u(new T.Vector2()), abre: u(new T.Vector2()) }, mat = (fragmentShader, uniforms) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERTICE, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const roce = mat(ROCE, { ...comunes, punto: u(new T.Vector2()) }), color = mat(COLOR, { ...comunes, punto: u(new T.Vector2()), cuadro: u(null), roce: u(null), nitido: u(new T.Vector2()), rincon: u(new T.Vector3(.34, .27, .42)), foco: u(1), borron: u(1), fuerza: u(1), cerca: u(0) }), foco = mat(FOCO, { cuadro: u(null), punto: u(new T.Vector2()), borron: u(1), color: u(1), sombra: u(new T.Vector3(.012, .008, .024)), vela: u(.22) });
  const ocluye = mat(OCLUYE(COMUN), { ...comunes, punto: u(new T.Vector2()), escala: u(new T.Vector4()), muestras: u(16) }), sombrea = mat(SOMBREA(COMUN, TRAMA), { ...comunes, punto: ocluye.uniforms.punto, cuadro: u(null), roce: u(null), modo: u(new T.Vector4()), tinte: u(new T.Color()), solo: u(0) });
  const huella = mat(PLANTA, { hondo: u(null), planta: u(null), vuelve: u(new T.Matrix4()), caja: u(new T.Vector4()), punto: u(new T.Vector2()), pie: u(0), ojo: u(new T.Vector3()) }), silueta = mat(SILUETA, { mascara: u(null), punto: huella.uniforms.punto, grueso: u(1) }); silueta.transparent = true; let senal = null, H = null, encima = null; const remata = (camara, vida) => { encima?.(camara, { w, h, hondo: A.depthTexture, cuadro: A.texture, vivo: vida ? D.texture : null, hondoVivo: vida ? D.depthTexture : null, vida }); if (!senal) return; if (!H || H.width !== w || H.height !== h) { H?.dispose(); H = new T.WebGLRenderTarget(w, h, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }); } const f = huella.uniforms; f.hondo.value = A.depthTexture; f.planta.value = senal.tex; f.caja.value.fromArray(senal.caja); f.pie.value = senal.pie; f.punto.value.set(1 / w, 1 / h); f.ojo.value.setFromMatrixPosition(camara.matrixWorld); f.vuelve.value.multiplyMatrices(camara.matrixWorld, camara.projectionMatrixInverse); pasa(huella, H); silueta.uniforms.mascara.value = H.texture; silueta.uniforms.grueso.value = h > 600 ? 2.6 : 1.6; pinta.autoClear = false; pasa(silueta, null); pinta.autoClear = true; };
  const pasa = (m, destino) => { plano.material = m; pinta.setRenderTarget(destino); pinta.render(escena, cam); };
  const fondo = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERTICE, fragmentShader: FONDO, depthFunc: T.AlwaysDepth, uniforms: { cuadro: u(null), hondo: u(null), vuelve: u(new T.Matrix4()), luz: u(Array.from({ length: LUCES }, () => new T.Vector4())), desde: u(Array.from({ length: LUCES }, () => new T.Vector4())), capa: u(new Int32Array(LUCES).fill(-1)), vision: u(null), ojo: u(new T.Vector3()), onda: u(Array.from({ length: 4 }, () => new T.Vector4())), soplo: u(Array.from({ length: 4 }, () => new T.Vector4())), fuerza: u(new Float32Array(LUCES)), lumbre: u(1), vaho: u(new T.Vector3()), brasa: u(new T.Vector3()), forma: u(new T.Vector4(1, 1, 1, 1)), calor: u(1), sombras: u(null), bengala: u(Array.from({ length: JUNTAS }, () => new T.Vector4())), llama: u(Array.from({ length: JUNTAS }, () => new T.Vector3())), color: u(Array.from({ length: JUNTAS }, () => new T.Vector3())), mira: u(Array.from({ length: JUNTAS }, () => new T.Matrix4())), hueco: u(new Float32Array(JUNTAS)) } }), aire = mat(AIRE, { ciudad: u(null), cuadro: u(null), hondo: u(null), vuelve: u(new T.Matrix4()), centro: u(new T.Vector3()), medida: u(new T.Vector2()), bruma: u(null), manto: u(null), tinte: u(null), borde: u(null), cuanto: u(null), color: u(null), techo: u(0), rayos: u(0), tiempo: u(0), mojado: u(null), charco: u(null), brillos: u(null), alto: u(null), nubes: u(null), rayo: u(null), claros: u(null), halo: u(0), nube: u(new T.Vector2()), sol: u(new T.Vector3(0, 1, 0)), ojo: u(new T.Vector3()), calva: u(Array.from({ length: CALVAS }, () => new T.Vector4())), calvos: u(0), luz: fondo.uniforms.luz, fuerza: fondo.uniforms.fuerza }), liso = mat(LISO, { cuadro: u(null) });
  const mide = (W, H, F) => { if (W === w && H === h && F === finura) return false; w = W; h = H; finura = F; for (const t of [A, B, C, D, G, O]) t?.dispose(); D = G = O = null; const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; A = new T.WebGLRenderTarget(w, h, { ...o, samples: F }); A.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); B = new T.WebGLRenderTarget(w >> 1, h >> 1, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); C = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: false });
    comunes.hondo.value = A.depthTexture; roce.uniforms.punto.value.set(1 / w, 1 / h); color.uniforms.punto.value.set(1 / w, 1 / h); foco.uniforms.punto.value.set(1 / w, 1 / h); color.uniforms.cuadro.value = A.texture; color.uniforms.roce.value = B.texture; foco.uniforms.cuadro.value = C.texture; return true; };
  return { senala(q) { senal = q; }, set encima(f) { encima = f; }, /* lo que se pinta sobre la ciudad ya acabada: mirada-prueba.js */ luces: fondo.uniforms, // enfoque: distancia de la cámara a lo que se mira
    // vida: explosiones en marcha ({ escena, luces, ondas }); si la ciudad no ha cambiado (sucia = false), no se vuelve a pintar. E puede faltar: sin efecto
    pinta(mundo, camara, enfoque, E, vida, sucia = true, amb = null) { // amb: { A, centro, radio } de ambiente.js
      const t = pinta.getDrawingBufferSize(new T.Vector2()), nuevo = mide(t.x, t.y, E ? 4 : 0);
      if (nuevo || sucia) { pinta.setRenderTarget(A); pinta.render(mundo, camara); cuenta = { ...pinta.info.render }; } let X = A;
      const M = OCLUSION.activa ? OCLUSION : null; if (M) { if (!O || sucia) { O ??= new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); const k = Math.tan(camara.fov * Math.PI / 360), f = ocluye.uniforms, g = sombrea.uniforms; comunes.hondo.value = A.depthTexture; comunes.rango.value.set(camara.near, camara.far); comunes.abre.value.set(k * camara.aspect, k); f.punto.value.set(1 / w, 1 / h); f.escala.value.set(M.radio, M.amplia, M.cerca, M.detalle); f.muestras.value = M.muestras; pasa(ocluye, B);
        g.cuadro.value = A.texture; g.roce.value = B.texture; g.modo.value.set(M.contraste, M.sol, M.suaviza, M.tonos); g.tinte.value.set(M.color[0]); g.solo.value = M.solo; pasa(sombrea, O); } X = { texture: O.texture, depthTexture: A.depthTexture }; } else if (O) { O.dispose(); O = null; }
      if (vida) { if (!D) { D = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); D.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); } const f = fondo.uniforms; f.lumbre.value = amb ? amb.A.lumbre : 1; f.cuadro.value = X.texture; f.hondo.value = A.depthTexture; f.vuelve.value.multiplyMatrices(camara.matrixWorld, camara.projectionMatrixInverse);
        const V = vida.vistas; f.vision.value = V?.textura || null; V?.otra(); f.ojo.value.setFromMatrixPosition(camara.matrixWorld); f.vaho.value.copy(vida.vaho.color[0]).multiplyScalar(amb?.A.noche ? .4 : 1); f.brasa.value.copy(vida.vaho.color[1]); f.forma.value.copy(vida.vaho.forma); f.calor.value = vida.vaho.calor;
        for (let i = 0; i < LUCES; i++) { const q = vida.luces[i]; f.fuerza.value[i] = q ? q[4] : 0; if (!q) continue; const [mx, my, mz] = [q[5] || 0, q[6] || 0, q[7] || 0]; f.luz.value[i].set(q[0] + mx, q[2] + mz, -q[1] - my, q[3]); const k = V?.busca(q); /* el origen baila un poco, y con él las sombras */ f.capa.value[i] = k ? k[0] : -1; if (k) f.desde.value[i].set(k[1], k[3] + mz, -k[2], k[4]); /* solo en altura: de lado, lo guardado en vision.js no valdría y raya la fachada */ }
        for (let i = 0; i < 4; i++) { const q = vida.ondas[i]; f.soplo.value[i].set(q ? q[4] : 0, q ? q[5] : 0, q ? q[6] : 0, 0); if (q) f.onda.value[i].set(q[0], q[2], -q[1], q[3]); }
        f.sombras.value = vida.atlas || null; for (const b of f.bengala.value) b.w = 0; for (const q of vida.bengalas) { const i = q.i; f.bengala.value[i].set(q.p[0], q.p[2], -q.p[1], q.f); f.llama.value[i].set(q.de[0], q.de[2], -q.de[1]); f.color.value[i].set(...q.luz); f.mira.value[i].copy(q.M); f.hueco.value[i] = q.R; }
        pasa(fondo, D); pinta.autoClear = false; vida.sueltos?.(); pinta.render(vida.escena, camara); pinta.autoClear = true; X = D; }
      const Z = X; if (amb) { G ??= new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); const f = aire.uniforms; for (const [k, q] of Object.entries(valores(amb.A))) f[k].value = q; f.cuadro.value = X.texture; f.hondo.value = X.depthTexture; f.ciudad.value = A.depthTexture; f.vuelve.value.multiplyMatrices(camara.matrixWorld, camara.projectionMatrixInverse); f.centro.value.copy(amb.centro); f.medida.value.set(amb.radio, 0); if (!vida) f.halo.value = 0; f.ojo.value.setFromMatrixPosition(camara.matrixWorld); if (amb.sol) f.sol.value.copy(amb.sol).normalize(); f.tiempo.value = amb.t || 0; if (amb.nube) f.nube.value.fromArray(amb.nube); f.calvos.value = amb.calvas?.length || 0; amb.calvas?.forEach((q, i) => f.calva.value[i].set(q[0], q[1], q[2], 0)); pasa(aire, G); X = G; }
      if (!E) { liso.uniforms.cuadro.value = X.texture; pasa(liso, null); remata(camara, vida); return cuenta; }
      const k = Math.tan(camara.fov * Math.PI / 360); comunes.hondo.value = Z.depthTexture; color.uniforms.cuadro.value = X.texture; comunes.rango.value.set(camara.near, camara.far); comunes.abre.value.set(k * camara.aspect, k); color.uniforms.nitido.value.fromArray(E.franja); color.uniforms.foco.value = enfoque; color.uniforms.cerca.value = E.cerca || 0; color.uniforms.fuerza.value = M ? 0 : E.roce; color.uniforms.borron.value = foco.uniforms.borron.value = E.borron * h; foco.uniforms.color.value = amb?.A.color || E.color; foco.uniforms.sombra.value.fromArray(amb?.A.sombra || [.012, .008, .024]); color.uniforms.rincon.value.fromArray(amb?.A.rincon || [.34, .27, .42]);
      if (!M) pasa(roce, B); pasa(color, C); pasa(foco, null); remata(camara, vida); return cuenta; },
    suelta() { for (const t of [A, B, C, D, G, O]) t?.dispose(); D = G = O = null; w = 0; },
  };
}

// Incendios que siguen vivos: el humo tramado del sandbox (mismos cuatro tonos, hollín y trama de 4 × 4 que explosiones-pintor.js) y llamas menudas asomando a la fachada.
// Cada bocanada es un plano que mira a la cámara: dos triángulos. Va en píxeles gordos fijos al mundo, de 0,25 m o más si se ve de lejos
// focos: [x, y, z, ancho, tx, ty]; t, la dirección de la fachada. sol: hacia dónde está
const TONOS = [[74, 74, 80], [122, 120, 120], [172, 167, 158], [212, 206, 192], [28, 26, 27], [44, 41, 41], [66, 62, 60], [92, 87, 82]].map(c => `vec3(${c.map(v => ((v / 255) ** 2.2).toFixed(4))})`).join();
const PLANO = 'vec4 mvPosition=viewMatrix*vec4(bola.xyz,1.);mvPosition.xy+=position.xy*bola.w;gl_Position=projectionMatrix*mvPosition;';
const lineal = l => l.map(c => new T.Vector3(...c.map(v => (v / 255) ** 2.2))), FAMI = lineal([[74, 74, 80], [122, 120, 120], [172, 167, 158], [212, 206, 192], [118, 106, 94], [160, 147, 130], [198, 185, 166], [226, 215, 196], [92, 90, 88], [134, 130, 124], [170, 165, 155], [198, 192, 180], [150, 156, 164], [192, 196, 198], [224, 225, 220], [246, 245, 238], [141, 145, 150], [185, 188, 189], [220, 220, 214], [242, 240, 230], [111, 107, 104], [155, 150, 144], [194, 188, 177], [221, 216, 203]]), LLAMA = lineal([[255, 252, 232], [255, 226, 128], [247, 164, 52], [205, 86, 32], [112, 46, 34]]);
// vivo: para las explosiones; añade a cada bocanada «clase» [familia de color, calor, borde lleno, lado del sol]
export const materialHumo = (sol, vivo = false) => new T.ShaderMaterial({ glslVersion: T.GLSL3, defines: vivo ? { VIVO: 1 } : {}, uniforms: { sol: { value: sol.clone().normalize() }, ...(vivo && { fami: { value: FAMI.map(c => c.clone()) }, llama: { value: LLAMA.map(c => c.clone()) }, grano: { value: .1 }, rompe: { value: new T.Vector3(1, 1, 1) }, mueve: { value: new T.Vector2() }, alSol: { value: new T.Vector3(1, 1, 1) }, aSombra: { value: new T.Vector3(.66, .7, .84) }, mapaSol: { value: null }, matrizSol: { value: new T.Matrix4() }, foco: { value: Array.from({ length: 5 }, () => new T.Vector4(0, 0, 0, 1)) }, brillo: { value: new Float32Array(5) } }) }, // vivo: los colores, el grano y la irregularidad (humo, polvo) los pone estallido.js
    vertexShader: `in vec4 bola;in vec3 aire;
#ifdef VIVO
in vec4 clase;flat out vec4 vK;out float vSol,vFoco;uniform highp sampler2DShadow mapaSol;uniform mat4 matrizSol;uniform vec4 foco[5];uniform float brillo[5];
#endif
uniform vec3 sol;out vec2 vP;out vec2 vM;flat out vec3 vA;flat out vec2 vS;flat out vec2 vC;flat out float vR;void main(){
#ifdef VIVO
vK=clase; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),en=bola.xyz+(X*position.x+Y*position.y)*bola.w*.6; vec4 s=matrizSol*vec4(en+normalize(sol)*1.2,1.); vec3 m=s.xyz/max(s.w,1e-4); // si le da el sol o la luna, por el mapa de sombras de la ciudad, y cuánto le alumbran los fuegos
vSol=s.w<=0.||m.x<=0.||m.y<=0.||m.x>=1.||m.y>=1.?1.:texture(mapaSol,vec3(m.xy,m.z-.0005)); vFoco=0.; for(int i=0;i<5;i++){ float c=max(0.,1.-distance(en,foco[i].xyz)/foco[i].w); vFoco+=brillo[i]*c*(.4+.6*c); } vFoco=min(vFoco,.75);
#endif
vP=position.xy;vA=aire;vR=bola.w;vS=(viewMatrix*vec4(sol,0.)).xy;vC=vec2(dot(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),bola.xyz),dot(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),bola.xyz));vM=vC+position.xy*bola.w;${PLANO}}`,
    fragmentShader: `
#ifdef VIVO
flat in vec4 vK;in float vSol,vFoco;uniform vec3 alSol,aSombra;uniform vec3 fami[24],llama[5];uniform float grano;uniform vec3 rompe;uniform vec2 mueve;
float hz(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float rz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0,1);return mix(mix(mix(hz(i),hz(i+o.yxx),f.x),mix(hz(i+o.xyx),hz(i+o.yyx),f.x),f.y),mix(mix(hz(i+o.xxy),hz(i+o.yxy),f.x),mix(hz(i+o.xyy),hz(i+o.yyy),f.x),f.y),f.z);}
vec3 luces(int n){return mix(aSombra,alSol,clamp(vSol,0.,1.)*(.55+.15*float(n)))+vec3(1.,.5,.2)*vFoco;}
float jiron(vec3 p){return rz(p)*.6+rz(p*2.3+7.)*.27+rz(p*5.+3.)*.13;}
#endif
in vec2 vP;in vec2 vM;flat in vec3 vA;flat in vec2 vS;flat in vec2 vC;flat in float vR;out vec4 sale;${TRAMA}const vec3 TONO[8]=vec3[](${TONOS});float azar(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      void main(){ float pix=length(vec2(dFdx(vM.x),dFdy(vM.y)));
#ifdef VIVO
float g=grano*exp2(max(0.,ceil(log2(pix*.75/grano)*2.)*.5)); // explosiones: grano fino (pedido por Jorge), de 10 cm de partida y nunca mucho más de un píxel de pantalla
#else
float g=.25*exp2(max(0.,ceil(log2(pix/.25))));
#endif
vec2 c=floor(vM/g),p=((c+.5)*g-vC)/vR; float q=dot(p,p),t=trama(ivec2(c)); 
#ifdef VIVO
// Que no se vean las bolas: cada bocanada se estira y gira a su manera, el borde se rasga con ruido y la luz va por sus bultos, no por la esfera
float I=vK.x>3.5?rompe.z:vK.x>.5&&vK.x<1.5?rompe.y:rompe.x,re=0.,bu=0.; if(I>0.){ float h=fract(vA.z*17.3),H=vK.x>.5&&vK.x<1.5?mueve.y:mueve.x,gasta=1.-min(1.,vA.x),a=vA.z*41.+H*(h-.5)*.45,k=1.+.45*I*h+.25*I*sin(H*.6+vA.z*50.); mat2 G=mat2(cos(a),-sin(a),sin(a),cos(a)); vec2 e=G*(p*(1.+.45*I))*vec2(1./k,k); if(dot(e,e)>3.)discard;
vec3 w=vec3(p*(1.+.45*I)*(1.05+.2*min(vR,5.)),vA.z*53.+vR*.22+H*.32); w.y-=H*.16; w.xy+=(vec2(rz(w*.8+11.),rz(w*.8+29.))-.5)*1.5*I; bu=jiron(w); re=(bu-jiron(w+vec3(normalize(vS+vec2(.001))*.45,0.)))*min(I,1.5); float l=length(e)+(bu-.5)*2.*I*(1.+1.1*gasta)+gasta*.28; l=max(l,0.); q=l*l; p*=mix(1.,.62,min(I,1.)); }
if(q>1.||t>mix(vA.x,sqrt(vA.x),step(.001,I)*step(vA.x,1.))*(vK.z>.5?(1.-q*q*q)*1.2:1.-q*.75))discard;
#else
if(q>1.||t>vA.x*(1.-q*.75))discard;
#endif

        float nz=sqrt(1.-q),luz=dot(p,normalize(vS+vec2(.001)))*.67*.72+nz*.3+.27+(azar(floor(c/2.)+vA.z*97.)-.5)*.2+(t-.5)*.22;
#ifdef VIVO
luz+=(I>0.?max(vK.w,-.35):vK.w)*.3+re*1.25+(I>0.?(rz(vec3(vM*.24,3.))-.5)*.5*min(I,1.):0.); if(vK.y>0.){float f=(1.-vK.y)*4.6+(1.-nz)*1.5+(bu-.5)*I*step(.001,I)*4.+(t-.5)*.7; if(f<4.6){sale=linearToOutputTexel(vec4(llama[int(clamp(floor(f),0.,4.))]*1.6,1.));return;}}
#endif
int n=luz>.84?3:luz>.5?2:luz>.16?1:0;

#ifdef VIVO
        if(vA.y<=0.||t>=vA.y&&vA.y<=.2){sale=linearToOutputTexel(vec4(fami[int(vK.x)*4+n]*luces(n),1.));return;}
#endif
        vec3 hollin=TONO[t<vA.y?n+4:vA.y>.2?max(0,n-(vA.y>.55?2:1)):n];
#ifdef VIVO
hollin*=luces(n);
#endif
sale=linearToOutputTexel(vec4(hollin,1.)); }` });
export function humo(escena, sol) {
  const llama = new T.ConeGeometry(1, 2.6, 5).translate(0, 1, 0), F = new T.MeshBasicMaterial(), cuadro = new T.PlaneGeometry(2, 2); let mallas = [];
  const M = materialHumo(sol);
  const sombra = new T.MeshDepthMaterial({ side: T.DoubleSide }); sombra.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nin vec4 bola;in vec3 aire;out vec2 vP;flat out float vV;').replace('#include <project_vertex>', `vP=position.xy;vV=aire.x;${PLANO}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nin vec2 vP;flat in float vV;${TRAMA}`).replace('void main() {', 'void main() {\nfloat q=dot(vP,vP);if(q>1.||trama(ivec2(gl_FragCoord.xy))>vV*(1.-q*.75))discard;'); }; sombra.customProgramCacheKey = () => 'sombra-humo';
  const az = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  return (focos, crece = 1) => { for (const m of mallas) { escena.remove(m); m.isInstancedMesh ? m.dispose() : m.geometry.dispose(); } mallas = []; if (!focos.length) return;
    const N = 34, K = 14, bola = new Float32Array(focos.length * N * 4), aire = new Float32Array(focos.length * N * 3), B = new T.InstancedMesh(llama, F, focos.length * K), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color();
    focos.forEach(([x, y, z, ancho, tx = 1, ty = 0, i], n) => { i ??= n; const g = Math.min(1.5, .6 + ancho * .07), alto = 17 + 10 * az(i, 3);
      for (let k = 0; k < N; k++) { const t = (k + az(i, k + 90)) / N, r = g * (.8 + 2 * t ** .7) * (.7 + .5 * az(i, k)), a = az(i, k + 50) * 6.28, d = g * (.2 + 1.7 * t) * Math.sqrt(az(i, k + 70)), o = n * N + k, sale = crece >= 1 ? 1 : Math.min(1, Math.max(0, (crece * 1.2 - t) * 5)); // sube, se abre, se aclara y se deshace
        bola.set([x + ty * .9 + Math.cos(a) * d + 12 * g * t ** 1.6, z + .8 + alto * g * t, -y + tx * .9 + Math.sin(a) * d + 5 * g * t ** 1.6, r * Math.max(.001, sale)], o * 4); aire.set([1.7 - 1.35 * t ** 1.2, 1.15 * (1 - t * 1.05), az(k, i)], o * 3); }
      for (let k = 0; k < K; k++) { const centro = k % 2, r = g * (.16 + .2 * az(i, k + 9)) * (centro ? .7 : 1), u = (az(i, (k >> 1) + 20) - .5) * ancho * .7, f = .25 + .3 * centro; p.set(x + tx * u + ty * f, z - .9 + (k >> 1) % 3 * .5 * az(i, k + 30), -(y + ty * u - tx * f)); m.compose(p, q.setFromEuler(e.set((az(i, k) - .5) * .4, k, -.18)), s.set(r, r * (1.2 + az(i, k + 5)), r).multiplyScalar(Math.min(1, Math.max(.001, crece * 4)))); B.setMatrixAt(n * K + k, m); B.setColorAt(n * K + k, c.set(centro ? '#ffd257' : k % 4 ? '#ff6a13' : '#ff8f1f')); } });
    const G = new T.InstancedBufferGeometry(); G.index = cuadro.index; G.setAttribute('position', cuadro.attributes.position); G.setAttribute('bola', new T.InstancedBufferAttribute(bola, 4)); G.setAttribute('aire', new T.InstancedBufferAttribute(aire, 3)); G.instanceCount = focos.length * N;
    const H = new T.Mesh(G, M); H.frustumCulled = false; H.castShadow = true; H.customDepthMaterial = sombra; mallas = [H, B]; escena.add(H, B); };
}
