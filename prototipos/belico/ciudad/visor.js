// Visor de volúmenes. Solo pinta cuando algo cambia; la sombra se calcula una vez.
import * as T from '../../../juego/web/three.module.min.js';
import { edificios, suelo, cota } from './volumen.js';
import { cubiertas, calle, objetos } from './piel.js';
import { ropero } from './fachada-piel.js'; import { abre } from './kit.js';
const pie = document.querySelector('#pie'), lienzo = document.querySelector('canvas'), GRAD = Math.PI / 180;
const DRON = { x: 0, y: 0, lejos: 330, giro: -25, inclina: 42 }; // inclina: 90 es a plomo
const v = { ...DRON }; let pedido = 0;
try {
  const trae = async (f, como) => { const r = await fetch('datos/' + f); if (!r.ok) throw Error(`Falta datos/${f}: mira «Regenerar» en LEEME.md.`); return r[como](); };
  const [d, cub, tej, cal, ...png] = await Promise.all([trae('avenida.json', 'json'), trae('cubiertas.json', 'json'), trae('tejados.bin', 'arrayBuffer'), trae('calle.json', 'json'), trae('calle-0.png', 'blob'), trae('calle-1.png', 'blob')]);
  const fac = await trae('fachadas.json', 'json').then(abre).catch(() => null), vestidos = new Map(fac?.muros.map(m => [m.k, '#' + new T.Color(fac.edificios[m.e][cub.mat[m.k] === 1 ? 'medianera' : 'color']).lerp(new T.Color('#8a857c'), .45).getHexString()]));
  const pinta = new T.WebGLRenderer({ canvas: lienzo, antialias: false });
  const escena = new T.Scene(), camara = new T.PerspectiveCamera(35, 1, 5, 4000); escena.background = new T.Color('#8f8b84');
  const malla = (g, color, mat = new T.MeshLambertMaterial({ color })) => { const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; escena.add(m); return m; };
  const E = edificios(fac ? { ...d, edificios: d.edificios.filter(e => !e.ref.startsWith(fac.manzana)) } : d, false), S = suelo(d), ge = new T.BufferGeometry(), gs = new T.BufferGeometry();
  ge.setAttribute('position', new T.BufferAttribute(E.pos, 3)); ge.setAttribute('normal', new T.BufferAttribute(E.nor, 3)); malla(ge, '#c9c5bd');
  gs.setAttribute('position', new T.BufferAttribute(S.pos, 3)); gs.setIndex(new T.BufferAttribute(S.idx, 1)); gs.computeVertexNormals(); malla(gs, 0, await calle(cal, png)).castShadow = false;
  const techo = cubiertas(tej, cub, '#c9c5bd', vestidos); malla(techo.geometria, 0, techo.material); escena.add(...objetos(cal.objetos, d));
  const armario = fac && ropero(fac, escena), botones = [...document.querySelectorAll('[data-variante]')]; let reloj;
  const viste = n => { armario?.viste(n); botones.forEach(b => b.setAttribute('aria-pressed', b.dataset.variante === n)); };
  // sol bajo del noroeste, como el resto del sandbox
  const medio = cota(d, 0, 0), sol = new T.DirectionalLight('#fff4e0', 2.6), az = 315 * GRAD, el = 38 * GRAD, L = 900;
  sol.position.set(Math.sin(az) * Math.cos(el) * L, medio + Math.sin(el) * L, -Math.cos(az) * Math.cos(el) * L); sol.target.position.set(0, medio, 0);
  Object.assign(sol.shadow.camera, { left: -800, right: 800, top: 520, bottom: -520, near: 50, far: 1900 }); sol.shadow.mapSize.set(4096, 4096); sol.shadow.normalBias = .4; sol.castShadow = true;
  // relleno sin sombra desde el lado contrario: distingue las caras que no ven el sol
  const relleno = new T.DirectionalLight('#cfdcf0', .7); relleno.position.set(.75, .12, .35);
  escena.add(sol, sol.target, relleno, new T.HemisphereLight('#dfe6f0', '#77706a', 1.35));
  pinta.shadowMap.enabled = true; pinta.shadowMap.autoUpdate = false; pinta.shadowMap.needsUpdate = true;
  const [x0, y0, x1, y1] = [d.suelo.x, d.suelo.y, d.suelo.x + (d.suelo.nx - 1) * 5, d.suelo.y + (d.suelo.ny - 1) * 5], entre = (n, a, b) => Math.min(b, Math.max(a, n));
  function cuadro(deGolpe = false) {
    pedido = 0; v.x = entre(v.x, x0, x1); v.y = entre(v.y, y0, y1); v.lejos = entre(v.lejos, 60, 1800); v.inclina = entre(v.inclina, 15, 90);
    const a = v.giro * GRAD, i = v.inclina * GRAD, z = cota(d, v.x, v.y);
    // giro: hacia dónde mira la cámara, en grados desde el norte
    camara.position.set(v.x - Math.sin(a) * Math.cos(i) * v.lejos, z + Math.sin(i) * v.lejos, -v.y + Math.cos(a) * Math.cos(i) * v.lejos);
    camara.up.set(Math.sin(a) * Math.sin(i), Math.cos(i), -Math.cos(a) * Math.sin(i)); camara.lookAt(v.x, z, -v.y);
    // al cargar, toda la zona de una vez; después, una manzana por cuadro. La sombra se rehace al parar, no a cada cambio
    if (armario) { const r = armario.ajusta(camara, lienzo.height, deGolpe ? Infinity : 1); if (r.cambia && deGolpe) pinta.shadowMap.needsUpdate = true; else if (r.cambia) { clearTimeout(reloj); reloj = setTimeout(() => { pinta.shadowMap.needsUpdate = true; pide(); }, 250); } if (r.queda) pide(); }
    pinta.render(escena, camara);
  }
  let primero = true; const pide = () => pedido ||= requestAnimationFrame(() => { cuadro(primero); primero = false; });
  const mide = () => { pinta.setPixelRatio(.5); pinta.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.updateProjectionMatrix(); pide(); };
  addEventListener('resize', mide);
  // Manejo: arrastrar mueve; botón derecho o Mayús gira e inclina; rueda acerca. Con dos dedos, acercar, girar e inclinar
  const mpp = () => 2 * v.lejos * Math.tan(17.5 * GRAD) / innerHeight, dedos = new Map(); let antes = null;
  const mueve = (dx, dy) => { const a = v.giro * GRAD, k = mpp(), u = -dx * k, w = dy * k / Math.max(.35, Math.sin(v.inclina * GRAD)); v.x += u * Math.cos(a) + w * Math.sin(a); v.y += -u * Math.sin(a) + w * Math.cos(a); };
  const par = () => { const [a, b] = [...dedos.values()]; return { l: Math.hypot(a.x - b.x, a.y - b.y), g: Math.atan2(b.y - a.y, b.x - a.x) / GRAD, y: (a.y + b.y) / 2 }; };
  lienzo.addEventListener('contextmenu', e => e.preventDefault());
  lienzo.addEventListener('pointerdown', e => { lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); antes = dedos.size === 2 ? par() : null; });
  lienzo.addEventListener('pointermove', e => {
    const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (dedos.size === 2) { const n = par(); v.lejos *= antes.l / Math.max(1, n.l); v.giro -= ((n.g - antes.g + 540) % 360) - 180; v.inclina += (n.y - antes.y) * .25; antes = n; }
    else if (dedos.size === 1) { if (e.buttons & 2 || e.shiftKey) { v.giro += dx * .3; v.inclina += dy * .25; } else mueve(dx, dy); }
    pide();
  });
  for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, e => { dedos.delete(e.pointerId); antes = null; });
  lienzo.addEventListener('wheel', e => { e.preventDefault(); v.lejos *= Math.exp(e.deltaY * .0012); pide(); }, { passive: false });
  document.querySelector('#dron').onclick = () => { v.giro = DRON.giro; v.inclina = DRON.inclina; pide(); };
  document.querySelector('#manzana').onclick = () => { Object.assign(v, { x: 85, y: 104, lejos: 175, giro: 148, inclina: 42 }); pide(); };
  botones.forEach(b => b.onclick = () => { viste(b.dataset.variante); pide(); });
  document.querySelector('#planta').onclick = () => { v.giro = 0; v.inclina = 90; pide(); };
  pie.textContent = `${d.edificios.length} edificios · ${d.fuente} · ${cub.fuente} · ${cal.fuente}`;
  { const q = new URLSearchParams(location.search).get('fachada'); viste(botones.some(b => b.dataset.variante === q) ? q : 'relieve'); if (q) document.querySelector('#manzana').click(); } mide();
  window.ciudad = { v, viste, armario, mira: o => { Object.assign(v, o); cuadro(true); cuadro(); return { triangulos: pinta.info.render.triangles, dibujos: pinta.info.render.calls, ...armario?.info() }; }, foto: () => { cuadro(true); return lienzo.toDataURL('image/png'); } };
} catch (e) { pie.textContent = e.message; throw e; }
