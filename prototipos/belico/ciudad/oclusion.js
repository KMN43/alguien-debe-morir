// Oclusión ambiental: los rincones, los patios y lo que queda bajo un balcón reciben menos luz del cielo. En pruebas, solo en ?parcela (?ao=1 la enciende en la ciudad; ?ao=0, sin ella).
// Dos escalas a la vez, con la profundidad de lo ya pintado. Se aplica solo a la ciudad, antes que el fuego, el humo y la bruma, y no se recalcula mientras la ciudad no cambie.
// amplia y detalle: fuerza de cada escala. radio y cerca: hasta dónde mira cada una, en metros. sol: cuánto se libra lo que está al sol. tonos: 0, seguido; si no, en tantos escalones con trama
export const OCLUSION = { nombre: 'Oclusión ambiental', activa: 0, solo: 0, amplia: 1.8, radio: 22, detalle: 1.85, cerca: 3.4, contraste: .75, sol: .95, suaviza: 2.55, tonos: 7, muestras: 13, color: ['#3a3550'] };
export const OCLUYE = comun => `${comun} uniform vec4 escala;uniform float muestras;out vec4 sale; vec3 fijo(ivec2 q){ ivec2 t=textureSize(hondo,0); q=clamp(q,ivec2(0),t-1); float d=texelFetch(hondo,q,0).r,z=rango.x*rango.y/(rango.y-d*(rango.y-rango.x)); return vec3(((vec2(q)+.5)/vec2(t)*2.-1.)*abre*z,-z); } // por índice entero: a media resolución el centro cae entre dos píxeles, y el redondeo sacaba rayas
  void main(){ vec2 tam=vec2(textureSize(hondo,0)); ivec2 c=clamp(ivec2(gl_FragCoord.xy)*2,ivec2(1),ivec2(tam)-2); vec3 p=fijo(c); if(-p.z>rango.y*.95){sale=vec4(1.);return;}
    vec3 r=fijo(c+ivec2(1,0))-p,l=p-fijo(c-ivec2(1,0)),t=fijo(c+ivec2(0,1))-p,b=p-fijo(c-ivec2(0,1));
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b)); float g=grano(gl_FragCoord.xy)*6.2832; vec2 o=vec2(0.); int N=int(muestras);
    for(int k=0;k<2;k++){ float R=k==0?escala.x:escala.z,s=0.; vec2 e=R/(-p.z*abre)*.5; for(int i=0;i<N;i++){ float h=(float(i)+.5)/muestras,a=g+float(i)*2.39996+float(k); ivec2 q=c+ivec2(round(vec2(cos(a),sin(a))*sqrt(h)*e*tam)); if(q.x<0||q.y<0||q.x>=int(tam.x)||q.y>=int(tam.y))continue; vec3 v=fijo(q)-p; float d=dot(v,v); s+=max(0.,dot(v,n)-.02*R-.00025*-p.z)*max(0.,1.-d/(R*R*1.6))/(sqrt(d)+.05); } o[k]=s/muestras; }
    sale=vec4(clamp(1.-o.x*escala.y*1.7,0.,1.)*clamp(1.-o.y*escala.w*1.7,0.,1.)); }`;
export const SOMBREA = (comun, trama) => `${comun} ${trama} uniform sampler2D cuadro,roce;uniform vec4 modo;uniform vec3 tinte;uniform float solo;out vec4 sale;
  void main(){ vec3 c=texture(cuadro,vUv).rgb; float z=lejos(vUv),o=0.,w=0.; if(z>rango.y*.95){sale=vec4(solo>.5?vec3(1.):c,1.);return;}
    for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){ vec2 u=vUv+(vec2(i,j)+.5)*punto*2.*modo.z; float k=1./(1.+abs(lejos(u)-z)*1.2); o+=texture(roce,u).r*k; w+=k; }
    o=pow(clamp(o/w,0.,1.),modo.x); if(modo.w>.5)o=clamp(floor(o*modo.w+trama(ivec2(gl_FragCoord.xy)))/modo.w,0.,1.);
    float l=dot(c,vec3(.2126,.7152,.0722)); o=mix(o,1.,modo.y*smoothstep(.18,.6,l)); // lo soleado recibe luz directa: pierde menos
    vec3 q=mix(tinte,vec3(1.),o); sale=vec4(solo>.5?q*q:c*q,1.); }`;
