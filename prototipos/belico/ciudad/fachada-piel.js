// Pinta las fachadas: material del muro por código (ladrillo, revoco, medianera) y las piezas del kit por papeles.
import * as T from '../../../juego/web/three.module.min.js';
import { ANCHO, ALTO, N_PIEZAS, MAT, VARIANTES, atlas, construye } from './kit.js';
// color de cada papel; los que dependen del edificio (muro, tono, ropa) los resuelve el sombreador
const PALETA = ['#000000', '#c2beb3', '#3f4a52', '#74848f', '#000000', '#000000', '#000000', '#000000', '#000000', '#45403e', '#6b4630', '#9a9a96', '#7b7b79', '#1d1b1c', '#e9e4d6', '#000000', '#b5afa3', '#d9d2c0'];
const lineal = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

export function materiales(gasto) {
  const tex = new T.DataTexture(atlas(), ANCHO * N_PIEZAS, ALTO, T.RedFormat, T.UnsignedByteType); tex.unpackAlignment = 1; tex.needsUpdate = true;
  const cabeza = `flat in vec4 vDato;flat in vec3 vMuro;flat in vec3 vTono;in vec2 vUv2;in vec2 vAb;uniform sampler2D piezas;
    const vec3 PAL[${PALETA.length}]=vec3[](${PALETA.map(lineal)});
    float azar2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    vec4 fachada(vec2 uv,vec2 ab,float lejos){
      int mat=int(vDato.y+.5),ban=int(vDato.w+.5); ivec2 p=ivec2(floor(uv)); p.x=mat==${MAT.CALADO}?int(mod(float(p.x),12.)):clamp(p.x,0,11); p.y=clamp(p.y,0,15);
      int r=int(texelFetch(piezas,ivec2(int(vDato.x+.5)*12+p.x,p.y),0).r*255.+.5); vec2 q=floor(ab/.25); float s=vDato.z,k=1.;
      if(r==0&&mat==${MAT.CALADO})return vec4(0.);
      vec3 m=vMuro;
      if(mat==1){ float h=mod(q.y,2.); k=mix((.93+.07*h)*(.87+.26*azar2(vec2(floor((q.x+h)/2.),q.y)+40.)),1.,lejos)*(.95+.1*azar2(floor(q/vec2(9.,7.))+70.)); }
      else if(mat==0) k=mix(.965+.07*azar2(q+500.),1.,lejos)*(.96+.08*azar2(floor(q/vec2(14.,11.))+90.));
      else if(mat==2) k=mix(.93+.14*azar2(q+200.),1.,lejos)*(.86+.24*azar2(floor(q/vec2(17.,12.))+30.));
      else if(mat==3) k=mix(.96+.08*azar2(q+800.),1.,lejos);
      if((ban&2)!=0&&ab.y<1.)k*=.72; // zócalo
      if((ban&4)!=0)k*=.72;
      if((ban&1)!=0&&p.y==11){m=mix(m,vec3(.62,.58,.52),.6);k=1.;}
      ${gasto ? `// abandono: chorretones que nacen arriba, desconchados y color comido
      float g=dot(m,vec3(.3,.6,.1)); m=mix(m,vec3(g)*vec3(1.02,.98,.9),.38)*.86;
      if(mat!=4){ float z=azar2(vec2(floor(q.x/3.),7.)),nace=floor(azar2(vec2(floor(q.x/3.),3.))*4.)*12.+16.,baja=nace-q.y; if(z>.45&&baja>0.) k*=1.-.3*step(.35,azar2(vec2(q.x,floor(q.y/5.))+13.))*exp(-baja/(6.+14.*azar2(vec2(q.x,2.)))); k*=.78+.22*smoothstep(0.,14.,q.y);
        float d=azar2(floor(q/vec2(5.,4.))+vec2(s,11.))+.35*azar2(q+60.); if(mat!=1&&d>1.14)m=mix(${lineal('#8c5a44')},${lineal('#76695c')},step(.5,azar2(q+9.))); }` : ''}
      m*=k; if(r==0)return vec4(m,1.);
      vec3 t=vTono; ${gasto ? 't=mix(t,vec3(dot(t,vec3(.3,.6,.1))),.35)*.8;' : ''} vec3 c=PAL[r];
      if((ban&8)!=0&&(r==4||r==5))t=vec3(.66,.6,.5); if(r==4)c=t; else if(r==5)c=t*.74; else if(r==6)c=min(vec3(1.),t*1.12+.03); else if(r==7)c=m*.5; else if(r==8)c=min(vec3(1.),m*1.22+.03);
      else if(r==15){ float a=azar2(vec2(floor(float(p.x)/4.)+s,5.)); c=a<.3?vec3(.78,.76,.7):a<.5?vec3(.13,.22,.4):a<.7?vec3(.5,.12,.1):a<.85?vec3(.55,.42,.16):vec3(.2,.32,.24); }
      ${gasto ? 'if(r==3)c*=.55; else if(r!=2&&r!=13)c*=.82;' : ''}
      return vec4(c,1.);
    }`;
  const mat = calado => {
    const m = new T.MeshLambertMaterial({ side: calado ? T.DoubleSide : T.FrontSide, shadowSide: T.DoubleSide });
    m.onBeforeCompile = s => {
      s.uniforms.piezas = { value: tex };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nin vec2 uv2,ab;in vec4 dato,muro4,tono4;flat out vec4 vDato;flat out vec3 vMuro;flat out vec3 vTono;out vec2 vUv2;out vec2 vAb;vec3 lin(vec3 c){return mix(pow(c*.9478672986+.0521327014,vec3(2.4)),c*.0773993808,vec3(lessThanEqual(c,vec3(.04045))));}').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDato=dato;vMuro=lin(muro4.rgb);vTono=lin(tono4.rgb);vUv2=uv2;vAb=ab;');
      // de lejos, cuatro muestras por píxel para que las ventanas no parpadeen
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + cabeza).replace('#include <color_fragment>', `#include <color_fragment>
        vec2 dx=dFdx(vUv2),dy=dFdy(vUv2); float paso=length(vec2(length(dx),length(dy))),lejos=clamp(paso-.6,0.,1.); vec2 ax=dFdx(vAb),ay=dFdy(vAb); vec4 f;
        if(paso<1.) f=fachada(vUv2,vAb,lejos); else { f=vec4(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*.5; vec4 c=fachada(vUv2+dx*o.x+dy*o.y,vAb+ax*o.x+ay*o.y,lejos); f+=vec4(c.rgb*c.a,c.a); } f.rgb/=max(f.a,1.); f.a/=4.; }
        if(f.a<.4)discard; diffuseColor.rgb=f.rgb;`);
    };
    m.customProgramCacheKey = () => `fachada-${gasto}-${calado}`; return m;
  };
  return { solido: mat(false), calado: mat(true) };
}

function levanta(plan, muros, variante, M) {
  const g = construye({ ...plan, muros }, variante), grupo = new T.Group(); grupo.userData.triangulos = g.info.triangulos; grupo.userData.bytes = 0;
  for (const k of ['solido', 'calado']) {
    const o = g[k], b = new T.BufferGeometry(); if (!o.idx.length) continue; b.setAttribute('position', new T.BufferAttribute(o.pos, 3)); b.setAttribute('normal', new T.BufferAttribute(o.nor, 4, true)); b.setAttribute('uv2', new T.BufferAttribute(o.uv, 2)); b.setAttribute('ab', new T.BufferAttribute(o.ab, 2));
    b.setAttribute('muro4', new T.BufferAttribute(o.muro, 4, true)); b.setAttribute('tono4', new T.BufferAttribute(o.tono, 4, true)); b.setAttribute('dato', new T.BufferAttribute(o.dato, 4)); b.setIndex(new T.BufferAttribute(o.idx, 1));
    for (const v of Object.values(o)) grupo.userData.bytes += v.byteLength;
    const m = new T.Mesh(b, M[k]); m.receiveShadow = true; m.castShadow = k === 'solido'; grupo.add(m); // las barandillas no dan sombra: a 0,4 m por píxel de sombra sería un bloque
  }
  return grupo;
}

// Una malla por manzana: la cámara descarta las que no ve. Cada una está vestida de cerca (la variante elegida) o de lejos (ligera).
// LEJOS: a partir de cuántos metros por píxel basta la ligera. TOPE: triángulos de fachada de cerca, como mucho, entre todas las manzanas.
export const LEJOS = .7, TOPE = 450000;
export function ropero(plan, escena) {
  const manzanas = new Map(), telas = new Map(); let variante = 'relieve';
  for (const m of plan.muros) { const q = plan.edificios[m.e].ref.slice(0, 5); if (!manzanas.has(q)) manzanas.set(q, { q, muros: [], caja: new T.Box3(), pieles: new Map(), celdas: 0 }); const M = manzanas.get(q); M.muros.push(m); M.celdas += m.celdas.length; for (const [x, y] of [m.a, m.b]) { M.caja.expandByPoint(new T.Vector3(x, m.pie, -y)); M.caja.expandByPoint(new T.Vector3(x, m.h, -y)); } }
  const lista = [...manzanas.values()], tela = v => { const g = VARIANTES[v].gasto; if (!telas.has(g)) telas.set(g, materiales(g)); return telas.get(g); };
  const pon = (m, v) => { if (!m.pieles.has(v)) { const g = levanta(plan, m.muros, v, tela(v)); m.pieles.set(v, g); escena.add(g); } for (const [k, g] of m.pieles) g.visible = k === v; m.puesta = v; };
  const quita = (m, v) => { const g = m.pieles.get(v); g.traverse(o => o.geometry?.dispose()); escena.remove(g); m.pieles.delete(v); };
  return {
    lista, variante: () => variante, viste: v => { variante = v; },
    // Decide y levanta como mucho «cupo» manzanas por cuadro, para no dar tirones. Devuelve si algo ha cambiado y si queda trabajo
    ajusta(camara, pixeles, cupo = 1) {
      const lejos = VARIANTES[variante].lejos, porMetro = 2 * Math.tan(camara.fov * Math.PI / 360) / pixeles; let suma = 0, cambia = false, queda = false;
      for (const m of lista) m.d = m.caja.distanceToPoint(camara.position);
      for (const m of [...lista].sort((a, b) => a.d - b.d)) {
        const cerca = m.puesta === variante, t = m.pieles.get(variante)?.userData.triangulos ?? m.celdas * 9; let v = lejos; // margen del 10 % para que no cambie a cada paso en el límite
        if (m.d * porMetro < LEJOS * (cerca ? 1.1 : 1) && suma + t <= TOPE) { v = variante; suma += t; }
        if (m.puesta !== v) { if (m.pieles.has(v) || cupo > 0) { if (!m.pieles.has(v)) cupo--; pon(m, v); cambia = true; } else queda = true; }
        for (const k of [...m.pieles.keys()]) if (k !== m.puesta && (k !== lejos && k !== variante || k === variante && m.d * porMetro > LEJOS * 1.3)) quita(m, k); // la memoria, solo de lo que está cerca
      }
      return { cambia, queda };
    },
    info: () => ({ manzanas: lista.length, cerca: lista.filter(m => m.puesta === variante).length, fachadas: lista.reduce((s, m) => s + (m.pieles.get(m.puesta)?.userData.triangulos || 0), 0), megas: +(lista.reduce((s, m) => s + [...m.pieles.values()].reduce((t, g) => t + g.userData.bytes, 0), 0) / 1e6).toFixed(1) }),
  };
}
