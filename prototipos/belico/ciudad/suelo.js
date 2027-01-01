// La calle vista de cerca: se dibuja en la dirección de cada calle, con el bordillo calculado de su forma exacta (campo, en calle.py) y no de un mapa de píxeles; por eso sale recto.
// Dos estados (Jorge, 31-12-2026): con uso en toda la ciudad y de guerra por zonas. Real: ejes, carriles y pasos (OpenStreetMap). Inventado con regla: todo el desgaste.
import * as T from '../../../juego/web/three.module.min.js';
export const LADO = 512, PX = .125, ZONA = 4; // el dibujo del desgaste se repite cada 64 m, desplazado en cada calle
export const COD = { parche: 1, claro: 2, viejo: 3, junta: 4, grieta: 5, sellada: 6, aro: 7, tapa: 8, aceite: 9, registro: 1, losa: 2, marco: 3, chicle: 4, clara: 1, oscura: 2, corro: 3, saltado: 4, quemado: 5 };
const azarDe = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Rojo, asfalto (a lo largo, a lo ancho desde el eje); verde, acera (a lo largo, desde el bordillo; la otra acera, 32 m más allá); azul, guerra (como el asfalto)
export function desgaste(semilla = 812) {
  const D = new Uint8Array(LADO * LADO * 4).fill(255), R = azarDe(semilla), U = (a, b) => a + R() * (b - a), m = v => (Math.round(v) % LADO + LADO) % LADO; for (let i = 0; i < D.length; i++) if (i % 4 < 3) D[i] = 0;
  const pon = (x, y, c, k) => { D[(m(y) * LADO + m(x)) * 4 + c] = k * 20; }, caja = (x, y, l, a, c, k, borde) => { for (let j = 0; j < a; j++) for (let i = 0; i < l; i++) pon(x + i, y + j, c, borde && (!i || !j || i === l - 1 || j === a - 1) ? borde : k); }, px = v => Math.round(v / PX), via = v => 256 + px(v);
  const raya = (x, y, a, n, c, k, tuerce) => { for (let i = 0; i < n; i++) { if (i % 5 === 4) a += (R() + R() + R() - 1.5) * tuerce; x += Math.cos(a); y += Math.sin(a); pon(x, y, c, k); } return [x, y]; };
  for (let i = 0; i < 46; i++) { const x = U(0, LADO), y = via(U(-7, 7)), r = U(2, 7), s = U(0, 9); for (let b = -r; b <= r; b++) for (let a = -r * 1.8; a <= r * 1.8; a++) if (Math.hypot(a / 1.8, b) < r * (.7 + .3 * Math.sin(Math.atan2(b, a) * 3 + s))) pon(x + a, y + b, 0, COD.aceite); }
  for (const v of [-4.6, -1.9, .7, 3.6]) if (R() < .8) caja(U(0, LADO), via(v), px(U(12, 34)), 6, 0, R() < .6 ? COD.parche : COD.viejo, COD.junta); // zanjas de servicios
  for (let i = 0; i < 13; i++) caja(U(0, LADO), via(U(-7, 6)), px(U(1.2, 4)), px(U(1, 2.4)), 0, [COD.parche, COD.claro, COD.viejo][Math.floor(R() * 3)], COD.junta);
  for (let i = 0; i < 26; i++) { const k = R() < .7 ? COD.grieta : COD.sellada, y = via(U(-7, 7)), [x2, y2] = raya(U(0, LADO), y, R() < .5 ? U(1.1, 2) : U(-.5, .5), U(20, 80), 0, k, .9); if (R() < .5) raya(x2, y2, U(0, 6), U(8, 26), 0, k, 1); }
  for (let i = 0; i < 5; i++) { const x = i * 102 + U(0, 60), y = via(U(-3.4, 3.4)); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const d = Math.hypot(a, b); if (d < 3.4) pon(x + a, y + b, 0, d > 2.3 || !a && !b ? COD.aro : COD.tapa); } }
  for (const lado of [0, 256]) { for (let i = 0; i < 9; i++) caja(i * 57 + U(0, 30), lado + px(U(.9, 3.6)), px([.5, .75, 1.25][Math.floor(R() * 3)]), px([.5, .75][Math.floor(R() * 2)]), 1, R() < .6 ? COD.registro : COD.losa, COD.marco); for (let i = 0; i < 90; i++) pon(U(0, LADO), lado + U(3, 60), 1, COD.chicle); }
  for (const [v0, fase, n] of [[-3.9, 0, 1], [.6, 2, 2]]) for (let i = 0; i < LADO; i++) for (const w of [0, 2.75]) { const y = via(v0 + w + Math.sin(i / LADO * 6.2832 * n + fase) * .8); for (let j = 0; j < 4; j++) if (R() > .08) pon(i, y + j, 2, i % 3 ? COD.oscura : COD.clara); } // cadenas: dos bandas de medio metro y la huella de cada zapata
  for (let i = 0; i < 9; i++) { const x = i * 57 + U(0, 40), y = via(U(-9, 9)), r = U(3, 6), a0 = U(0, 6.28); for (let k = 0; k < 40; k++) { const a = a0 + (R() + R() + R() - 1.5) * 2, q = r * U(.9, 3.8); raya(x + Math.cos(a) * q, y + Math.sin(a) * q, a, U(1, 5), 2, R() < .6 ? COD.corro : COD.saltado, 0); } for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) < r * (.45 + .2 * R())) pon(x + a, y + b, 2, COD.corro); }
  return D; }

// Dónde hay combate, de 0 a 255, en casillas de 4 m: unos frentes fijos y, encima, alrededor de cada punto [x, y, radio]
const BASE = {}; // lo que no cambia de un disparo a otro, calculado una vez
export function zonas(c, puntos = [], semilla = 5) {
  const w = Math.ceil(c.ancho / ZONA), h = Math.ceil(c.alto / ZONA), clave = [w, h, semilla].join(), hecha = clave === BASE.clave, Z = hecha ? BASE.Z.slice() : new Uint8Array(w * h), z = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + semilla * 74.7) * 43758.5453; return v - Math.floor(v); }, s = t => t * t * (3 - 2 * t), nube = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j); return (z(i, j) * (1 - a) + z(i + 1, j) * a) * (1 - b) + (z(i, j + 1) * (1 - a) + z(i + 1, j + 1) * a) * b; };
  if (!hecha) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) Z[j * w + i] = 255 * Math.max(0, Math.min(1, (nube(i * ZONA / 95, j * ZONA / 95) * .75 + nube(i * ZONA / 40 + 9, j * ZONA / 40) * .25 - .56) * 5));
  if (!hecha) Object.assign(BASE, { clave, Z: Z.slice() });
  for (const [x, y, r] of puntos) { const a = (x - c.x) / ZONA, b = (c.y - y) / ZONA, q = r / ZONA; for (let j = Math.max(0, Math.floor(b - q)); j <= Math.min(h - 1, b + q); j++) for (let i = Math.max(0, Math.floor(a - q)); i <= Math.min(w - 1, a + q); i++) { const k = j * w + i, v = 255 * Math.min(1, 1.5 * (1 - Math.hypot(i + .5 - a, j + .5 - b) / q)); if (v > Z[k]) Z[k] = v; } }
  return { Z, w, h }; }

const c = h => `vec3(${[1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4))})`;
// Necesita pisoLlano y pisoIndice (piel.js). modo: 'b' sin guerra, 'c' toda en guerra, si no por zonas
export function detalle({ campo, ejes, pasos }, [imCampo, imEje], modo) {
  const imagen = (im, filtro) => { const t = new T.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = filtro; t.needsUpdate = true; return t; }, tabla = l => { const n = Math.max(1, l.length), D = new Float32Array(n * 8); l.forEach((q, i) => { D.set(q.slice(0, 4), i * 4); D.set(q.slice(4, 8), (n + i) * 4); }); const t = new T.DataTexture(D, n, 2, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; };
  const des = new T.DataTexture(desgaste(), LADO, LADO, T.RGBAFormat); des.needsUpdate = true; const z = zonas(campo), zona = new T.DataTexture(z.Z, z.w, z.h, T.RedFormat); zona.minFilter = zona.magFilter = T.LinearFilter; zona.unpackAlignment = 1; zona.needsUpdate = true;
  const largo = [...ejes].sort((a, b) => b[6] - a[6])[0] || [0, 0, 1, 0], u = v => ({ value: v }), uniforms = { sCampo: u(imagen(imCampo, T.LinearFilter)), sQuien: u(imagen(imEje, T.NearestFilter)), sEjes: u(tabla(ejes)), sPasos: u(tabla(pasos)), sDes: u(des), sZona: u(zona) };
  const glsl = `uniform sampler2D sCampo,sQuien,sEjes,sPasos,sDes,sZona;
    float sAz(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
    float sNu(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(sAz(i),sAz(i+vec2(1,0)),f.x),mix(sAz(i+vec2(0,1)),sAz(i+1.),f.x),f.y); }
    int sCo(vec2 p,int c){ ivec2 i=ivec2(mod(floor(p/${PX}),${LADO}.)); vec4 t=texelFetch(sDes,i,0); return int((c==0?t.r:c==1?t.g:t.b)*12.75+.5); }
    float sBa(float x,float a,float b,float w){ return clamp(min(x-a,b-x)/w+.5,0.,1.); }
    vec3 pisoEn(vec2 s){
      vec3 llano=pisoLlano(s); int K=pisoIndice(s); vec2 f=(s-vec2(${campo.x.toFixed(3)},${(-campo.y).toFixed(3)}))/vec2(${campo.ancho.toFixed(1)},${campo.alto.toFixed(1)}); float px=max(.02,length(fwidth(s))*.7);
      if(K<0||f.x<0.||f.y<0.||f.x>1.||f.y>1.||K>=17)return llano;
      vec3 q=texture(sCampo,f).rgb*255.; float sd=(q.r-128.)/24., mu=q.g/20., cr=(q.b-128.)/24.; if(sd>0.&&K>7)return llano;
      ivec3 id=ivec3(texelFetch(sQuien,ivec2(f*vec2(textureSize(sQuien,0))),0).rgb*255.+.5); int e=(id.r|((id.g&15)<<8))-1, x=(id.b|((id.g>>4)<<8))-1;
      vec4 A=vec4(0.,0.,${largo[2].toFixed(4)},${largo[3].toFixed(4)}), B=vec4(0.); if(e>=0){ A=texelFetch(sEjes,ivec2(e,0),0); B=texelFetch(sEjes,ivec2(e,1),0); }
      vec2 p=vec2(s.x,-s.y)-A.xy; float U=dot(p,A.zw)+B.x, V=p.x*A.w-p.y*A.z, fuera=e>=0?abs(V)-B.z:V, lado=V<0.?0.:32.; vec2 g=floor(vec2(U,V)/${PX}), h=floor(vec2(U,fuera)/${PX});
      float cerca=1.-clamp(px/${PX}*.4-.6,0.,1.), r=mix(.5,sAz(g+7.),cerca), r2=sAz(floor(g/2.)+90.), n1=sNu(s/5.), n2=sNu(s/1.5+40.), n4=sNu(s/.6+80.), n3=sNu(s/15.+20.);
      float z=${modo === 'b' ? '0.' : modo === 'c' ? '1.' : 'smoothstep(.3,.7,texture(sZona,f).r+(n1-.5)*.4+(n2-.5)*.2)'}, paso=0., pu=0., pv=9., along=9.;
      if(x>=0){ vec4 P=texelFetch(sPasos,ivec2(x,0),0), Q=texelFetch(sPasos,ivec2(x,1),0); vec2 o=vec2(s.x,-s.y)-P.xy; pu=dot(o,P.zw); pv=o.x*P.w-o.y*P.z; float largo=pu>-1.4&&pu<Q.y+1.4?1.:0.; if(largo<.5)pv=9.; else if(e>=0)along=pv*dot(vec2(P.w,-P.z),A.zw)*(B.w>.5&&V<0.?-1.:1.); pu+=Q.x; }
      // asfalto
      float medio=B.y*1.55, ca=(V+medio)/3.1, en=abs(fract(ca)-.5)*3.1; bool usado=B.y>.5&&abs(V)<medio&&cr>0.; vec3 a=${c('#54545a')}*(.95+.07*n1+.07*step(.9,r)-.06*step(r,.1)*cerca);
      if(usado)a*=1.+.1*exp(-pow((en-.85)/.32,2.))*(.5+n1)-.13*exp(-pow(en/.28,2.))*(.3+n2);
      int k=sCo(vec2(U,V+32.),0); if(cr<.6)k=0; vec3 roto=a; float m=0.; if(k==1){roto=${c('#47474c')};m=.8;} else if(k==2){roto=${c('#5d5c5f')};m=.8;} else if(k==3){roto=${c('#404045')};m=.8;} else if(k==4){roto=${c('#35353a')};m=.7;} else if(k==5){roto=${c('#3b3b40')};m=.75;} else if(k==6){roto=${c('#2f2f34')};m=.85;} else if(k==7){roto=${c('#7b7873')};m=.9;} else if(k==8){roto=${c('#434248')};m=.95;} else if(k==9){roto=${c('#38383c')};m=.4;}
      // pintura: rayas de carril, pasos y líneas de detención
      float j=floor(ca+.5), dl=abs(ca-j)*3.1, pinta=j>.5&&j<B.y-.5&&(fract(U/5.)<.4||B.w>.5&&abs(j*2.-B.y)<.5)&&cr>1.&&abs(pv)>3.6?sBa(dl,-1.,.075,px):0.;
      if(sd<-.3){ if(abs(pv)<2.2)pinta=max(pinta,sBa(abs(pv),-1.,1.9,px)*mix(sBa(abs(fract(pu)-.25),-1.,.25,px),.5,clamp(px*1.5-.6,0.,1.))); pinta=max(pinta,sBa(along,-3.2,-2.8,px)*step(.5,B.y)); }
      float gasto=step(.76-.1*step(abs(en-.85),.4)-.14*z,mix(.5,r,cerca)*.5+n2*.65); a=mix(a,roto,m*(k>4&&k<7?cerca:1.)*(k==9?1.:1.)); a=mix(a,mix(${c('#cfccc2')}*(.93+.1*n2),${c('#6b6a6b')},gasto*.85),pinta*(k>0&&k<4?.35:1.));
      vec3 rig=mix(${c('#85827b')}*(.96+.07*r),${c('#6a6458')},step(.55,n2)*.6); a=mix(a,rig,sBa(sd,-.36,-.1,px)); a=mix(a,${c('#3c3c41')},sBa(sd,-.12,.1,px)); float sm=fract(U/23.)*23.; if(sm<.75&&cr>1.5&&e>=0)a=mix(a,mod(g.x,2.)<.5?${c('#2c2c30')}:${c('#6f6c67')},sBa(sd,-.55,-.1,px));
      // acera: piezas de medio metro que arrancan en el bordillo
      vec2 bl=floor(h/4.); bool ju=mod(h.x,4.)<.5||mod(h.y,4.)<.5; float t=sAz(bl+3.); vec3 b=${c('#a49e93')}*(.95+.07*t+.05*(sAz(vec2(floor(U/6.),lado))-.5))*(ju?mix(.99,.955,cerca):1.)*(sAz(bl+50.)>.985?.86:1.);
      if(sd<1.25&&abs(pv)<1.9)b=${c('#a5786a')}*(mod(h.x+h.y,2.)<.5?1.+.06*cerca:1.-.06*cerca);
      int l=e>=0&&fuera>.8&&fuera<7.5&&mu>.4?sCo(vec2(U,fuera+lado),1):0; if(l==1)b=mix(b,${c('#7e7a74')},.85); else if(l==2)b=mix(b,${c('#8f8a80')},.9); else if(l==3)b=mix(b,${c('#5b5853')},.85); else if(l==4)b*=1.-.25*cerca;
      b*=1.-.17*exp(-mu/.5)*(.4+n2)-.12*clamp((n1*.7+n2*.5-.62)*3.,0.,1.); 
      if(z>.01){ // guerra: polvo, cadenas, metralla, baldosa saltada, quemado, cascote y maleza
        float pie=exp(-mu/1.6), polvo=clamp(.16+.5*(n3-.4)+.35*(n2-.5)+.5*pie*(.4+n1),0.,.75)*(.75+.5*r)*z; vec3 tierra=${c('#a3957f')}; int w=sCo(vec2(U,V+32.),2); bool hay=r2<z*1.15;
        a=mix(a,tierra,polvo*(usado&&abs(en-.85)<.35?.45:1.)); b=mix(b,tierra,polvo);
        if(sd>.2&&hay&&sAz(bl+20.)+.55*n1*step(.5,n2)>1.1)b=${c('#7f6d55')}*(.9+.2*r)*(ju?.82:1.);
        if(hay&&w>0){ vec3 o=w==1?${c('#8d8271')}:w==2?${c('#3f3e41')}:w==3?${c('#38363a')}:${c('#b3aa9b')}; float v=(w<3?(n1>.3&&cr>-1.?.5:0.):.8)*mix(.5,1.,cerca); a=mix(a,o,v); b=mix(b,w==2?${c('#6e6456')}:o,v); }
        float ho=clamp((n3*.6+n1*.5-.74)*5.-.4*n4,0.,.7)*z; a=mix(a,${c('#29272a')},ho); b=mix(b,${c('#3a3635')},ho);
        float co=clamp((n1*.55+n2*.6-.52)*4.,0.,1.), ca2=clamp(exp(-mu/.9)*1.2+step(.66,n3)*(sd<0.?.07:.2),0.,1.)*co*z; vec3 y=sd<0.?a:b; y=mix(y,${c('#7d7061')},ca2*.55); if(r2<.4*ca2)y=${c('#94887a')}*(.82+.3*r); else if(r2>1.-.1*ca2)y=${c('#7f594c')}; else if(sd>0.&&r>1.-.06*exp(-mu/.8)*step(.5,n4)*z)y=mix(y,${c('#a9b4b3')},cerca); if(sd<0.)a=y; else b=y;
        if(sd>.2&&ju&&mu<1.5&&n1*.6+n2*.5>.76&&r>.45)b=mix(b,${c('#666a48')},.7*z); }
      vec3 canto=mix(${c('#bab5a9')},tierraDe(n2),z*.35)*(fract(U)<.125?1.-.14*cerca:1.); b=mix(b,canto,sBa(sd,-.1,.2,px)); 
      return pow(mix(a,b,clamp(sd/px+.5,0.,1.)),vec3(2.2)); }`.replace('vec3 pisoEn(vec2 s){', `vec3 tierraDe(float n){ return mix(${c('#8d7f69')},${c('#a3957f')},n); }\n    vec3 pisoEn(vec2 s){`);
  return { uniforms, glsl, castiga: puntos => { zona.image.data.set(zonas(campo, puntos).Z); zona.needsUpdate = true; } }; }
