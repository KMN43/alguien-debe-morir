// Pinta las fachadas: material del muro por código (ladrillo, revoco, medianera) y las piezas del kit por papeles.
import * as T from '../../../juego/web/three.module.min.js';
import { manzanaDe } from './danos.js'; import { pinta, rejilla } from './marcas.js'; import { derriba, derribaA } from './derribo.js'; import { MUEVE } from './pedazos.js';
import { ASPECTOS, ANCHO, ALTO, N_PIEZAS, MAT, VARIANTES, atlas, construyeA } from './kit.js';
// color de cada papel; los que dependen del edificio (muro, tono, ropa) los resuelve el sombreador
const PALETA = ['#000000', '#c2beb3', '#3f4a52', '#74848f', '#000000', '#000000', '#000000', '#000000', '#000000', '#45403e', '#6b4630', '#9a9a96', '#7b7b79', '#1d1b1c', '#e9e4d6', '#000000', '#b5afa3', '#d9d2c0', '#141112', '#93604a', '#5d3f35'];
const lineal = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

// Los mapas de marcas de todos los muros dañados, juntos en una textura de dos canales. Cada muro conserva su sitio: su tamaño no cambia
// La textura empieza pequeña y crece en alto cuando hace falta (4096 × 8192, 67 MB, como mucho). Solo se sube a la gráfica lo que cambia
const LADO = 4096, TOPE_ALTO = 8192;
function mural() {
  let alta = 256, datos, x = 0, y = 0, alto = 0, entera = true; const sitios = new Map(), uniforme = { value: null };
  const tela = () => { const antes = datos; datos = new Uint8Array(LADO * alta * 2); if (antes) datos.set(antes); uniforme.value?.dispose(); const t = uniforme.value = new T.DataTexture(datos, LADO, alta, T.RGFormat); t.unpackAlignment = 1; t.needsUpdate = true; entera = true; t.onUpdate = () => { entera = false; }; }; tela();
  return { uniforme, sitios, megas: () => LADO * alta * 2 / 1e6, sube() { uniforme.value.needsUpdate = true; }, pon(m, mapa, luego = false) { const { x0, y0, w, h } = rejilla(m); let s = sitios.get(m); if (!s) { if (x + w > LADO) { x = 0; y += alto; alto = 0; } if (y + h > TOPE_ALTO) return false; while (y + h > alta) { alta = alta < 1024 ? alta * 2 : alta + 1024; tela(); } s = { x, y }; x += w; alto = Math.max(alto, h); sitios.set(m, { ...s, dx: s.x - x0, dy: s.y - y0, x0, y0, w, h }); } sitios.get(m).mapa = mapa;
    for (let j = 0; j < h; j++) datos.set(mapa.subarray(j * w * 2, (j + 1) * w * 2), ((s.y + j) * LADO + s.x) * 2);
    const tex = uniforme.value; if (!entera) for (let j = 0; j < h; j++) tex.addUpdateRange(((s.y + j) * LADO + s.x) * 4, w * 4); if (!luego) tex.needsUpdate = true; // three cuenta cuatro valores por píxel, sea cual sea el formato
    return true; } };
}
const sinMarcas = { value: new T.DataTexture(new Uint8Array(2), 1, 1, T.RGFormat) }; sinMarcas.value.needsUpdate = true;

// Reflejos de la hora dorada: [fuerza, cuántas ventanas, cuánto se ve fuera del ángulo justo, calor del color]. Con fuerza 0 no se calcula nada
export const CRISTAL = { value: new T.Vector4() };
// Solo brilla el cristal entero al que le da el sol (mapa de sombras). Se mira de lado y no en altura: con el sol a ras, el reflejo exacto nunca subiría hasta el dron
const DORA = `if(cristal.x>0.&&cr>0.){ vec3 N=normalize(vNormal),L=directionalLights[0].direction,V=normalize(vViewPosition),U=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); float nl=dot(N,L); vec3 tono=directionalLights[0].color,luz=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(1e-4))*3.14159;
  float da=clamp((luz.r-luz.b)/max(1e-3,(tono.r-tono.b)*max(nl,.02)),0.,1.)*smoothstep(.02,.2,nl); if(da>0.){ vec2 id=floor((vAb-vUv2*.25)*4.+.37); float a1=azar2(id+17.),a2=azar2(id+71.); vec3 R=reflect(-L,N); R=normalize(R-U*dot(R,U)); V=normalize(V-U*dot(V,U));
    float e=mix(smoothstep(.2,.97,dot(R,V)+(a2-.5)*.3),1.,cristal.z*.5); vec2 z=id/vec2(44.,26.),i=floor(z),f=z-i; f=f*f*(3.-2.*f); float corro=mix(mix(azar2(i+5.),azar2(i+vec2(6.,5.)),f.x),mix(azar2(i+vec2(5.,6.)),azar2(i+6.),f.x),f.y); // a corros, como en las fotos
    float chispa=smoothstep(0.,.08,cristal.y*e*smoothstep(.35,.7,corro)*2.6-a1),diag=fract((floor(vUv2.x)+floor(vUv2.y)*.8)/9.+a1*3.),agua=mix(mix(.3,1.35,step(.3,diag)*step(diag,.72)),.95,clamp(paso*1.5-.3,0.,1.))*(.85+.3*azar2(floor(vAb/.25)+a1*50.)); // un destello en diagonal, a píxeles: que no parezca una luz de casa
    outgoingLight+=cr*da*cristal.x*(mix(vec3(1.,.62,.26),vec3(1.,.4,.1),cristal.w)*(.2+.6*e)*(.5+corro)+mix(vec3(3.9,2.35,.62),vec3(4.2,1.75,.26),cristal.w)*chispa*agua*(.45+.55*e)); } }`;
export function materiales(gasto, marcas = sinMarcas) {
  const tex = new T.DataTexture(atlas(), ANCHO * N_PIEZAS, ALTO, T.RedFormat, T.UnsignedByteType); tex.unpackAlignment = 1; tex.needsUpdate = true;
  const cabeza = `flat in vec4 vDato;flat in vec3 vMuro;flat in vec3 vTono;in vec2 vUv2;in vec2 vAb;flat in vec4 vMarca;uniform sampler2D piezas,marcas;uniform vec4 cristal;
    const vec3 PAL[${PALETA.length}]=vec3[](${PALETA.map(lineal)});
    float vidrio=0.; float azar2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    vec4 fachada(vec2 uv,vec2 ab,float lejos){ vidrio=0.;
      int mat=int(vDato.y+.5),ban=int(vDato.w+.5); ivec2 p=ivec2(floor(uv)); p.x=mat==${MAT.CALADO}?int(mod(float(p.x),12.)):clamp(p.x,0,11); p.y=clamp(p.y,0,15);
      int r=int(texelFetch(piezas,ivec2(int(vDato.x+.5)*12+p.x,p.y),0).r*255.+.5); vec2 q=floor(ab/.25); float s=vDato.z,k=1.,S=0.,calc=0.; int capa=0;
      if(vMarca.z>.5){ vec2 t=texelFetch(marcas,ivec2(q+vMarca.xy),0).rg; int b=int(t.g*255.+.5); capa=b/16; calc=float(b%16)/15.; vec2 g=mod(q,2.); S=floor(t.r*8.+(g.x<.5?(g.y<.5?.3:.5):(g.y<.5?.65:.4)))/8.*.97; if(capa==12)capa=-2; else if(capa>5&&capa<12)capa=-3-capa+6; if(capa==15&&mat!=4){ if((ban&64)==0)return vec4(0.); return vec4(p.y<3?vec3(.028,.024,.022):vec3(.007,.006,.006),1.); } }
      int sin=capa==-2?2:capa<-2?1:0; if(sin>0)capa=sin==2?0:-3-capa; if(sin>0&&(r==2||r==3)||sin==2&&(r==4||r==5))r=21; // sin cristal
      if(r==0&&mat==${MAT.CALADO})return vec4(0.); if(r==18&&(ban&64)==0)return vec4(0.);
      int hollin=(ban&32)/32+(ban&128)/64; float tizne=0.; if(hollin>0){ float y=uv.y/12.,x=abs(uv.x-6.)/6.; tizne=(hollin==3?.72:hollin==2?.8-.4*y-.2*x*y:.4-.4*y-.15*x)+.24*(azar2(floor(q/vec2(1.,2.))+310.)-.5); tizne=clamp(tizne,0.,.88); }
      vec3 m=vMuro;
      if(mat==1){ float h=mod(q.y,2.); k=mix((.93+.07*h)*(.87+.26*azar2(vec2(floor((q.x+h)/2.),q.y)+40.)),1.,lejos)*(.95+.1*azar2(floor(q/vec2(9.,7.))+70.)); }
      else if(mat==0) k=mix(.965+.07*azar2(q+500.),1.,lejos)*(.96+.08*azar2(floor(q/vec2(14.,11.))+90.));
      else if(mat==2) k=mix(.93+.14*azar2(q+200.),1.,lejos)*(.86+.24*azar2(floor(q/vec2(17.,12.))+30.));
      else if(mat==3) k=mix(.96+.08*azar2(q+800.),1.,lejos);
      if((ban&2)!=0&&ab.y<1.)k*=.72; // zócalo
      if((ban&4)!=0){ if(mat==${MAT.DENTRO})tizne=.8; else k*=.72; }
      if((ban&1)!=0&&p.y==11){m=mix(m,vec3(.62,.58,.52),.6);k=1.;}
      ${gasto ? `// abandono: chorretones que nacen arriba, desconchados y color comido
      float g=dot(m,vec3(.3,.6,.1)); m=mix(m,vec3(g)*vec3(1.02,.98,.9),.38)*.86;
      if(mat!=4){ float z=azar2(vec2(floor(q.x/3.),7.)),nace=floor(azar2(vec2(floor(q.x/3.),3.))*4.)*12.+16.,baja=nace-q.y; if(z>.45&&baja>0.) k*=1.-.3*step(.35,azar2(vec2(q.x,floor(q.y/5.))+13.))*exp(-baja/(6.+14.*azar2(vec2(q.x,2.)))); k*=.78+.22*smoothstep(0.,14.,q.y);
        float d=azar2(floor(q/vec2(5.,4.))+vec2(s,11.))+.35*azar2(q+60.); if(mat!=1&&d>1.14)m=mix(${lineal('#8c5a44')},${lineal('#76695c')},step(.5,azar2(q+9.))); }` : ''}
      if((ban&16)!=0&&r==0){ vec2 b=floor(q/5.),o=q-b*5.-1.-floor(2.99*vec2(azar2(b+s+3.),azar2(b+s+23.))); float g=azar2(b+s+43.),h=abs(o.x)+abs(o.y); if(g>.42&&h<(g>.8?2.5:1.5)){ m=o.y>0.?PAL[20]:PAL[19]; k=1.; } } // muro picado
      m*=k;
      if(mat==${MAT.DENTRO}){ // por dentro, nada queda limpio: revoco caído, grietas, mugre y polvo; si ardió, negro y ceniza
        float g1=azar2(floor(q/vec2(7.,5.))+17.),g2=azar2(floor(q/vec2(3.,2.))+33.),g3=azar2(q+91.),roto=g1*.55+g2*.3+g3*.15,grieta=step(.94,azar2(vec2(floor((q.x+floor(3.*azar2(vec2(floor(q.y/3.),5.))))/6.),floor(q.y/9.))+61.))*step(mod(q.x+floor(3.*azar2(vec2(floor(q.y/3.),5.))),6.),.5);
        if((ban&4)!=0){ m=mix(vec3(.011,.0095,.009),vec3(.05,.046,.044),smoothstep(.35,.8,roto)); if(roto>.74)m=vec3(.13,.125,.12)*(.7+.5*g3); if(grieta>.5)m*=.4; }
        else { vec3 obra=mod(q.y,2.)<.5?vec3(.2,.17,.15):mix(vec3(.23,.095,.06),vec3(.16,.07,.05),g3); if(roto>.6)m=mix(obra,vec3(.2,.19,.175),step(.6,g1)); m*=(.5+.5*g2)*(.8+.35*g3); if(roto<.22)m*=.42; if(grieta>.5)m*=.3; m=mix(m,vec3(.3,.28,.25)*(.6+.5*g3),.18); } }
      if(capa>0&&(r==0||capa>12)&&mat!=4){ float h=mod(q.y,2.); vec3 L=mix(PAL[19],PAL[20],.75*azar2(vec2(floor((q.x+h)/2.),q.y)+11.)); if(mat==1)L=mix(L,vec3(.3,.26,.23),.62); // en un muro de ladrillo visto, lo que asoma es el hueco pálido de detrás
        m=capa==1?L:capa==2?mix(m,vec3(.62,.58,.52),.72):capa==3?m*.13:capa==4?m*.55:capa==5?L*.42:capa==13?L*(.55+.5*azar2(q+77.)):vec3(.4,.38,.34)*(.75+.3*azar2(q+5.)); r=0; }
      if(S>0.||calc>0.){ S*=1.-.8*calc; vec3 hollin=vec3(.0085,.0075,.007); if(r==0)return vec4(mix(mix(m,vec3(.5,.42,.35),calc*.7),hollin,S),1.); }
      if(r==0)return vec4(m*(1.-tizne),1.);
      if(r==21)return vec4(mix(vec3(.016,.014,.013)*(.6+1.1*azar2(vec2(s,floor(q.y/3.)))),vec3(.0085,.0075,.007),S),1.); vec3 t=vTono; ${gasto ? 't=mix(t,vec3(dot(t,vec3(.3,.6,.1))),.35)*.8;' : ''} vec3 c=PAL[r];
      if((ban&8)!=0&&(r==4||r==5))t=vec3(.66,.6,.5); if(r==4)c=t; else if(r==5)c=t*.74; else if(r==6)c=min(vec3(1.),t*1.12+.03); else if(r==7)c=m*.5; else if(r==8)c=min(vec3(1.),m*1.22+.03);
      else if(r==15){ float a=azar2(vec2(floor(float(p.x)/4.)+s,5.)); c=a<.3?vec3(.78,.76,.7):a<.5?vec3(.13,.22,.4):a<.7?vec3(.5,.12,.1):a<.85?vec3(.55,.42,.16):vec3(.2,.32,.24); }
      ${gasto ? 'if(r==3)c*=.55; else if(r!=2&&r!=13)c*=.82;' : ''}
      if(r==18&&p.y<3)c=vec3(.028,.024,.022); if(r==2||r==3)vidrio=(1.-tizne)*(1.-S);
      return vec4(mix(c*(1.-tizne),vec3(.0085,.0075,.007),S),1.);
    }`;
  // suelta: { marcas, hora, luz, fuerza, lumbre } para los trozos que caen (pedazos.js): el mismo muro, con su propio mapa y en movimiento
  const mat = (calado, suelta = null) => {
    const m = new T.MeshLambertMaterial({ side: calado || suelta ? T.DoubleSide : T.FrontSide, shadowSide: T.DoubleSide });
    m.onBeforeCompile = s => {
      s.uniforms.piezas = { value: tex }; s.uniforms.cristal = CRISTAL; s.uniforms.marcas = suelta ? suelta.marcas : marcas; if (suelta) for (const k of ['hora', 'luz', 'fuerza', 'lumbre']) s.uniforms[k] = suelta[k];
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nin vec2 uv2,ab;in vec4 dato,muro4,tono4,marca;flat out vec4 vMarca;flat out vec4 vDato;flat out vec3 vMuro;flat out vec3 vTono;out vec2 vUv2;out vec2 vAb;vec3 lin(vec3 c){return mix(pow(c*.9478672986+.0521327014,vec3(2.4)),c*.0773993808,vec3(lessThanEqual(c,vec3(.04045))));}').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDato=dato;vMarca=marca;vMuro=lin(muro4.rgb);vTono=lin(tono4.rgb);vUv2=uv2;vAb=ab;');
      // de lejos, cuatro muestras por píxel para que las ventanas no parpadeen
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + cabeza).replace('#include <color_fragment>', `#include <color_fragment>
        vec2 dx=dFdx(vUv2),dy=dFdy(vUv2); float paso=length(vec2(length(dx),length(dy))),lejos=clamp(paso-.6,0.,1.); vec2 ax=dFdx(vAb),ay=dFdy(vAb); vec4 f; float cr=0.;
        if(paso<1.){ f=fachada(vUv2,vAb,lejos); cr=vidrio; } else { f=vec4(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*.5; vec4 c=fachada(vUv2+dx*o.x+dy*o.y,vAb+ax*o.x+ay*o.y,lejos); f+=vec4(c.rgb*c.a,c.a); cr+=vidrio*.25; } f.rgb/=max(f.a,1.); f.a/=4.; }
        if(f.a<.4)discard; diffuseColor.rgb=f.rgb;`); if (!suelta) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', DORA + '\n#include <opaque_fragment>');
      if (suelta) { s.fragmentShader = s.fragmentShader.replace('if(f.a<.4)discard; diffuseColor.rgb=f.rgb;', 'if(f.a<.4)discard; diffuseColor.rgb=gl_FrontFacing?f.rgb:mix(vec3(.2,.17,.15),vec3(.2,.09,.06),azar2(floor(vAb/.25)))*.8;'); s.vertexShader = s.vertexShader.replace('void main() {', MUEVE.cabeza + '\nvoid main() {').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + MUEVE.normal).replace('vAb=ab;', 'vAb=ab;' + MUEVE.sitio);
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'in vec3 vSuelto;uniform vec4 luz[8];uniform float fuerza[8],lumbre;\nvoid main() {').replace('#include <opaque_fragment>', '#include <opaque_fragment>\nfloat alumbra=0.; for(int i=0;i<8;i++){ if(fuerza[i]<=0.)continue; vec3 d=luz[i].xyz-vSuelto; float k=dot(d,d)/(luz[i].w*luz[i].w); if(k<1.)alumbra+=fuerza[i]*(1.-k)*(1.-k)*.7; } gl_FragColor.rgb+=(gl_FragColor.rgb*lumbre+.03*min(1.,1.6/(lumbre+.6)))*alumbra*mix(vec3(2.6,1.55,.7),vec3(2.7,1.15,.38),clamp((lumbre-1.)*.5,0.,1.));'); }
    };
    m.customProgramCacheKey = () => `fachada-${gasto}-${calado}-${!!suelta}`; return m;
  };
  // la sombra también pasa por los agujeros
  const sombra = new T.MeshDepthMaterial({ side: T.DoubleSide }); sombra.onBeforeCompile = s => { s.uniforms.marcas = marcas; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nin vec2 ab;in vec4 marca;flat out vec4 vMarca;out vec2 vAb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMarca=marca;vAb=ab;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat in vec4 vMarca;in vec2 vAb;uniform sampler2D marcas;').replace('void main() {', 'void main() {\nif(vMarca.z>.5&&texelFetch(marcas,ivec2(floor(vAb/.25)+vMarca.xy),0).g>.938)discard;'); }; sombra.customProgramCacheKey = () => 'sombra-fachada';
  return { solido: mat(false), calado: mat(true), sombra, suelto: s => mat(true, s) };
}

function levanta(...q) { const g = levantaA(...q); for (;;) { const r = g.next(); if (r.done) return r.value; } }
function* levantaA(plan, muros, variante, M, danos, aspecto) {
  const g = yield* construyeA({ ...plan, muros }, variante, danos, aspecto), grupo = new T.Group(); grupo.userData.triangulos = g.info.triangulos; grupo.userData.bytes = 0; grupo.userData.mordiscos = g.mordiscos; grupo.userData.tiznes = g.tiznes;
  for (const k of ['solido', 'calado']) {
    const o = g[k], b = new T.BufferGeometry(); if (!o.idx.length) continue; b.setAttribute('position', new T.BufferAttribute(o.pos, 3)); b.setAttribute('normal', new T.BufferAttribute(o.nor, 4, true)); b.setAttribute('uv2', new T.BufferAttribute(o.uv, 2)); b.setAttribute('ab', new T.BufferAttribute(o.ab, 2));
    b.setAttribute('muro4', new T.BufferAttribute(o.muro, 4, true)); b.setAttribute('tono4', new T.BufferAttribute(o.tono, 4, true)); b.setAttribute('dato', new T.BufferAttribute(o.dato, 4)); if (o.marca) b.setAttribute('marca', new T.BufferAttribute(o.marca, 4)); b.setIndex(new T.BufferAttribute(o.idx, 1));
    for (const v of Object.values(o)) grupo.userData.bytes += v.byteLength;
    (grupo.userData.mallas ??= []).push({ pos: o.pos, nor: o.nor, uv: o.uv, ab: o.ab, muro: o.muro, tono: o.tono, dato: o.dato, idx: o.idx });
    const m = new T.Mesh(b, M[k]); m.receiveShadow = true; m.castShadow = k === 'solido'; if (o.marca) m.customDepthMaterial = M.sombra; grupo.add(m); // las barandillas no dan sombra: a 0,4 m por píxel de sombra sería un bloque
  }
  return grupo;
}

// Una malla por manzana: la cámara descarta las que no ve. Cada una está vestida de cerca (la variante elegida) o de lejos (ligera).
// LEJOS: a partir de cuántos metros por píxel basta la ligera. TOPE: triángulos de fachada de cerca, como mucho, entre todas las manzanas.
export const LEJOS = .7, TOPE = 450000, RATO = 4, RATO_DANOS = 9; // milisegundos por cuadro para levantar manzanas: al pasear y con daños pendientes
export function ropero(plan, escena) {
  const manzanas = new Map(); let telas = new Map(), viejas = [], variante = 'relieve', aspecto = 'guerra', techoSucio = false, lienzo = null, uMarcas = { value: sinMarcas.value }; const danos = new Map();
  for (const m of plan.muros) { const q = plan.edificios[m.e].ref.slice(0, 5); if (!manzanas.has(q)) manzanas.set(q, { q, muros: [], caja: new T.Box3(), pieles: new Map(), celdas: 0 }); const M = manzanas.get(q); M.muros.push(m); M.celdas += m.celdas.length; for (const [x, y] of [m.a, m.b]) { M.caja.expandByPoint(new T.Vector3(x, m.pie, -y)); M.caja.expandByPoint(new T.Vector3(x, m.h, -y)); } }
  const lista = [...manzanas.values()], tela = v => { const g = VARIANTES[v].gasto; if (!telas.has(g)) telas.set(g, materiales(g, uMarcas)); return telas.get(g); };
  const quita = (m, v) => { const g = m.pieles.get(v); g.traverse(o => o.geometry?.dispose()); escena.remove(g); m.pieles.delete(v); };
  // Aplica a una manzana los daños pendientes: qué falta, qué cae y las marcas de sus muros. Al ponerla se levanta de nuevo
  const resuelve = m => { m.alza = null; const piden = m.sucia, mallas = m.pieles.get(m.puesta)?.userData.mallas; m.sucia = null; m.cambios = []; danos.abreTecho = ASPECTOS[aspecto].techo; let n = 0;
    if (ASPECTOS[aspecto].marcas) { if (!lienzo) { lienzo = mural(); } uMarcas.value = lienzo.uniforme.value; danos.mapas = lienzo.sitios; if (danos.esferas) for (const q of derriba(plan, m.muros, danos)) piden.add(q);
      for (const q of m.muros) if (piden.has(q) && (danos.has(q) || danos.marcas?.has(q) || danos.fuego?.has(q) || danos.vol?.get(q.k)?.alcanza(q) || lienzo.sitios.has(q))) { const viejo = lienzo.sitios.get(q)?.mapa, nuevo = pinta(plan, q, danos); if (mallas) m.cambios.push({ m: q, viejo, nuevo }); if (!lienzo.pon(q, nuevo)) console.warn('No caben más marcas'); n++; } uMarcas.value = lienzo.uniforme.value; }
    m.mallas = mallas; m.mordiscos = null; m.puesta = null; for (const k of [...m.pieles.keys()]) quita(m, k); return n; };
  const pon = (m, v) => { if (m.sucia) resuelve(m); if (!m.pieles.has(v)) { const g = levanta(plan, m.muros, v, tela(v), danos, aspecto); m.pieles.set(v, g); escena.add(g); if (!m.mordiscos) { m.mordiscos = g.userData.mordiscos; m.tiznes = g.userData.tiznes; techoSucio = true; } } for (const [k, g] of m.pieles) g.visible = k === v; m.puesta = v; };
  // Levantar una manzana al acercarse, a ratos: entera llegaba a parar la cámara más de 50 ms. Mientras, se ve la que había. Devuelve si ya está
  const alza = (m, v, fin) => { if (performance.now() >= fin) return false; const M = tela(v); if (m.alza?.v !== v || m.alza.M !== M || m.alza.aspecto !== aspecto) m.alza = { v, M, aspecto, paso: levantaA(plan, m.muros, v, M, danos, aspecto) };
    while (performance.now() < fin) { const r = m.alza.paso.next(); if (!r.done) continue; m.alza = null; m.pieles.set(v, r.value); escena.add(r.value); return true; } return false; };
  // Un disparo, repartido entre cuadros: la manzana vieja sigue a la vista hasta que la nueva está entera, y entonces se cambian las dos cosas a la vez, malla y marcas
  const obras = []; function* obra(m) { m.alza = null; const piden = m.piden = m.sucia, v = m.puesta, vale = m.turno; m.sucia = null; danos.abreTecho = ASPECTOS[aspecto].techo; const L = lienzo ??= mural(), cambios = [], mallas = m.pieles.get(v)?.userData.mallas || []; danos.mapas = L.sitios; yield;
    if (danos.esferas) for (const q of yield* derribaA(plan, m.muros, danos)) piden.add(q);
    for (const q of m.muros) if (piden.has(q) && (danos.has(q) || danos.marcas?.has(q) || danos.fuego?.has(q) || danos.vol?.get(q.k)?.alcanza(q) || L.sitios.has(q))) { yield; const viejo = L.sitios.get(q)?.mapa, nuevo = pinta(plan, q, danos); cambios.push({ m: q, viejo, nuevo }); if (!L.pon(q, nuevo, true)) console.warn('No caben más marcas'); }
    const g = yield* levantaA(plan, m.muros, v, tela(v), danos, aspecto); const cambia = () => { if (!m.obra) return; L.sube(); uMarcas.value = L.uniforme.value; for (const k of [...m.pieles.keys()]) quita(m, k); m.pieles.set(v, g); escena.add(g); m.mordiscos = g.userData.mordiscos; m.tiznes = g.userData.tiznes; techoSucio = true; if (m.sucia) obras.push(m); else m.obra = false; }; return { m, vale, cambios, mallas, cambia }; }
  // Con toda la ciudad dañada, las manzanas pendientes van por el mismo camino, a ratos y de una en una. Si entretanto le llega un disparo, se deja y se vuelve a empezar
  const deja = m => { if (!m.propia) return; m.sucia = new Set([...m.piden || [], ...m.sucia || []]); m.propia = m.obra = false; m.paso = null; };
  const sana = (m, fin) => { if (!m.propia) { m.propia = m.obra = true; m.paso = obra(m); } while (performance.now() < fin) { const r = m.paso.next(); if (!r.done) continue; m.propia = false; m.paso = null; r.value.cambia(); return true; } return false; };
  return {
    // «rehaz» sin prisa: apunta las manzanas y devuelve cuáles; «avanza» trabaja «ms» milisegundos y dice qué ha terminado
    encarga(muros) { const tocan = new Set(); for (const q of muros) { const m = manzanas.get(manzanaDe(plan, q)); deja(m); (m.sucia ??= new Set()).add(q); m.medio = false; tocan.add(m); } return [...tocan].filter(m => m.puesta).map(m => { m.turno = (m.turno || 0) + 1; if (!m.obra) { m.obra = true; obras.push(m); } return [m, m.turno]; }); },
    avanza(ms) { const fin = performance.now() + ms, hechas = []; while (obras.length && performance.now() < fin) { const m = obras[0], r = (m.paso ??= obra(m)).next(); if (!r.done) continue; m.paso = null; obras.shift(); hechas.push(r.value); } /* la malla no se cambia hasta que se llame a «cambia» */ return { hechas, queda: obras.length > 0 }; },
    lista, danos, variante: () => variante, viste: v => { variante = v; },
    // Tras cambiar «danos», rehace las manzanas de esos muros: en el mismo cuadro o, con «luego», una por cuadro desde la más cercana
    rehaz(muros, luego = false) { const t = performance.now(), tocan = new Set(); for (const q of muros) { const m = manzanas.get(manzanaDe(plan, q)); deja(m); (m.sucia ??= new Set()).add(q); m.medio = false; tocan.add(m); } let pintados = 0;
      if (!luego) for (const m of tocan) { const v = m.puesta; pintados += resuelve(m); if (v) pon(m, v); } return { pintados, manzanas: tocan.size, ms: performance.now() - t, partes: luego ? [] : [...tocan].filter(m => m.cambios?.length).map(m => ({ cambios: m.cambios, mallas: m.mallas })) }; },
    // la malla de lo que cae: geometría de trocea() con el material del muro. luces: los uniformes de miniatura.js
    suelto(P, luces) { const g = new T.BufferGeometry(), A = (k, n, C, norma = false) => g.setAttribute(k, new T.BufferAttribute(new C(P[k === 'position' ? 'pos' : k === 'normal' ? 'nor' : k === 'uv2' ? 'uv' : k === 'muro4' ? 'muro' : k === 'tono4' ? 'tono' : k]), n, norma)); A('position', 3, Float32Array); A('normal', 3, Float32Array); A('uv2', 2, Float32Array); A('ab', 2, Float32Array); A('muro4', 4, Uint8Array, true); A('tono4', 4, Uint8Array, true); A('dato', 4, Uint8Array); A('marca', 4, Int16Array); A('pivote', 4, Float32Array); A('vuela', 4, Float32Array); A('gira', 4, Float32Array);
      const t = new T.DataTexture(P.mapa, P.ancho, P.alto, T.RGFormat); t.unpackAlignment = 1; t.needsUpdate = true; const hora = { value: 0 }, M = new T.Mesh(g, tela(variante).suelto({ marcas: { value: t }, hora, luz: luces.luz, fuerza: luces.fuerza, lumbre: luces.lumbre })); M.receiveShadow = true; M.frustumCulled = false; M.layers.set(1); escena.add(M);
      return { malla: M, dura: P.dura, trozos: P.trozos, triangulos: P.n / 3, pon(s) { hora.value = Math.max(0, s); M.visible = s < P.dura; }, quita() { escena.remove(M); g.dispose(); t.dispose(); M.material.dispose(); } }; },
    aspecto: a => { aspecto = a; }, // los trozos de tejado que faltan, solo si han cambiado desde la última vez
    mordiscos: () => { if (!techoSucio) return null; techoSucio = false; return { faltan: lista.flatMap(m => m.mordiscos || []), tiznes: lista.flatMap(m => m.tiznes || []), volumenes: [...danos.vol?.values() || []] }; },
    // Decide y levanta como mucho «cupo» manzanas por cuadro, para no dar tirones. Devuelve si algo ha cambiado y si queda trabajo
    ajusta(camara, pixeles, cupo = 1) {
      const lejos = VARIANTES[variante].lejos, porMetro = 2 * Math.tan(camara.fov * Math.PI / 360) / pixeles, fin = performance.now() + RATO, finDanos = fin - RATO + RATO_DANOS; let suma = 0, cambia = false, queda = false;
      for (const m of lista) m.d = m.caja.distanceToPoint(camara.position);
      for (const m of [...lista].sort((a, b) => a.d - b.d)) { if (cupo < 9 && m.puesta && (m.propia || m.sucia && !m.obra)) { if (performance.now() < finDanos && sana(m, finDanos)) cambia = true; if (m.propia || m.sucia) queda = true; } if (m.obra || m.sucia && m.puesta && cupo < 9) { if (m.puesta === variante) suma += m.pieles.get(variante).userData.triangulos; continue; } if (m.sucia) { if (cupo <= 0) { queda = true; continue; } if (cupo < 9 && !m.medio && danos.esferas) { m.medio = true; for (const q of derriba(plan, m.muros, danos)) m.sucia.add(q); cupo--; queda = true; continue; } resuelve(m); } // en dos cuadros: primero qué cae, luego levantarla
        const cerca = m.puesta === variante, t = m.pieles.get(variante)?.userData.triangulos ?? m.celdas * 9; let v = lejos; // margen del 10 % para que no cambie a cada paso en el límite
        if (m.d * porMetro < LEJOS * (cerca ? 1.1 : 1) && suma + t <= TOPE) { v = variante; suma += t; }
        if (m.puesta !== v) { if (m.puesta && m.mordiscos && cupo < 9 && !m.pieles.has(v) && !alza(m, v, fin)) queda = true; else if (m.pieles.has(v) || cupo > 0) { if (!m.pieles.has(v)) cupo--; pon(m, v); cambia = true; } else queda = true; }
        for (const k of [...m.pieles.keys()]) if (k !== m.puesta && (k !== lejos && k !== variante || k === variante && m.d * porMetro > LEJOS * 1.3)) quita(m, k); // la memoria, solo de lo que está cerca
      }
      if (!queda && viejas.length) { for (const { u, l } of viejas) { u.value = sinMarcas.value; l?.uniforme.value.dispose(); } viejas = []; }
      return { cambia, queda };
    },
    // Antes de cambiar todos los daños: lo que ya está puesto conserva su textura hasta que le toque rehacerse
    limpia() { lista.forEach(deja); for (const m of obras) { m.obra = false; m.paso = null; } obras.length = 0; viejas.push({ u: uMarcas, l: lienzo }); telas = new Map(); uMarcas = { value: sinMarcas.value }; lienzo = null; danos.clear(); danos.fuego = danos.marcas = danos.esferas = danos.vol = danos.focos = danos.mapas = undefined; },
    info: () => ({ pendientes: lista.filter(m => m.sucia || m.propia).length, marcasMB: lienzo ? Math.round(lienzo.megas()) : 0, manzanas: lista.length, cerca: lista.filter(m => m.puesta === variante).length, fachadas: lista.reduce((s, m) => s + (m.pieles.get(m.puesta)?.userData.triangulos || 0), 0), megas: +(lista.reduce((s, m) => s + [...m.pieles.values()].reduce((t, g) => t + g.userData.bytes, 0), 0) / 1e6).toFixed(1) }),
  };
}
