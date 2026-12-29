// Visor de volúmenes. Solo pinta cuando algo cambia; la sombra se calcula una vez.
import * as T from '../../../juego/web/three.module.min.js';
import { edificios, suelo, cota } from './volumen.js';
import { cubiertas, calle, objetos } from './piel.js';
import { ropero } from './fachada-piel.js'; import { abre } from './kit.js'; import * as Danos from './danos.js'; import { incendia, marca as pinchaMarca } from './marcas.js'; import { ESTILOS, miniatura, humo } from './miniatura.js'; import { VUELO, estallido, polvorin, vuelo } from './estallido.js'; import { ARMAS, asedia, dispara, radio, resta } from './asedio.js';
const pie = document.querySelector('#pie'), lienzo = document.querySelector('canvas'), GRAD = Math.PI / 180;
const DRON = { x: 0, y: 0, lejos: 330, giro: -25, inclina: 42 }; // inclina: 90 es a plomo
// Ejemplo de marcas en la 80292: proyectil con metralla, incendio, ráfagas y derrumbe. Alturas, en metros sobre la calle (?ejemplo; ?ejemplo=antes, los mismos golpes sin marcas)
const EJEMPLO = { aspecto: 'guerra', esferas: [[67, 75, 10, 2.8], [106, 71, 14, 1.8], [98, 73, 15, 5], [94, 74, 9, 3]], incendios: [[82, 73, 9, 2, 3]], metrallas: [[67, 74, 10, 5], [106, 70, 14, 4]],
  rafagas: [[86, 74, 7, 4, 26, .55], [59, 76, 18.5, -20, 18, .55], [61, 75, 5.5, 6, 26, .55], [88, 73, 20, -32, 14, .5], [91, 73, 14.5, -6, 20, .5], [107, 70, 17, -14, 20, .6], [107, 70, 11, 12, 20, .6]], rociadas: [[73, 75, 12, 2.2, 26], [76, 74, 11, 2, 24], [110, 70, 8, 2.4, 30], [117, 72, 16, 2.2, 24]] };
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
  gs.setAttribute('position', new T.BufferAttribute(S.pos, 3)); gs.setIndex(new T.BufferAttribute(S.idx, 1)); gs.computeVertexNormals(); const mSuelo = malla(gs, 0, await calle(cal, png)); mSuelo.castShadow = false;
  const techo = cubiertas(tej, cub, '#c9c5bd', vestidos); const mTecho = malla(techo.geometria, 0, techo.material); mTecho.customDepthMaterial = techo.sombra; escena.add(...objetos(cal.objetos, d));
  const armario = fac && ropero(fac, escena), botones = [...document.querySelectorAll('[data-variante]')]; let reloj; if (fac) fac.teja = new Set(cub.mat.flatMap((t, k) => t === 1 ? [k] : []));
  const viste = n => { armario?.viste(n); botones.forEach(b => b.setAttribute('aria-pressed', b.dataset.variante === n)); };
  // sol bajo del noroeste, como el resto del sandbox
  const medio = cota(d, 0, 0), sol = new T.DirectionalLight('#fff4e0', 2.6), az = 315 * GRAD, el = 38 * GRAD, L = 900;
  sol.position.set(Math.sin(az) * Math.cos(el) * L, medio + Math.sin(el) * L, -Math.cos(az) * Math.cos(el) * L); sol.target.position.set(0, medio, 0);
  Object.assign(sol.shadow.camera, { left: -800, right: 800, top: 520, bottom: -520, near: 50, far: 1900 }); sol.shadow.mapSize.set(4096, 4096); sol.shadow.normalBias = .4; sol.castShadow = true;
  // relleno sin sombra desde el lado contrario: distingue las caras que no ven el sol
  const relleno = new T.DirectionalLight('#cfdcf0', .7); relleno.position.set(.75, .12, .35);
  const cielo = new T.HemisphereLight('#dfe6f0', '#77706a', 1.35); escena.add(sol, sol.target, relleno, cielo);
  // Miniatura (?mini=0 la quita; ?mini=a, b o c, el estilo): teleobjetivo, luz cálida con sombra violeta y las pasadas de miniatura.js
  const maqueta = miniatura(pinta), ahuma = humo(escena, sol.position.clone().sub(sol.target.position)); let mini = '';
  // Explosiones: la ciudad se pinta una vez y, mientras duran, solo se mueve lo suyo. «fijo»: hora parada, para capturas (?quieto no anima)
  const vida = polvorin(sol), brota = humo(vida.escena, sol.position.clone().sub(sol.target.position)), quieto = new URLSearchParams(location.search).has('quieto') || matchMedia('(prefers-reduced-motion: reduce)').matches; let fijo = null, latido = 0;
  const ponMini = k => { mini = ESTILOS[k] ? k : ''; sol.color.set(mini ? '#ffe6c2' : '#fff4e0'); sol.intensity = mini ? 3 : 2.6; cielo.color.set(mini ? '#e4e2f2' : '#dfe6f0'); cielo.groundColor.set(mini ? '#83758c' : '#77706a'); cielo.intensity = mini ? 1.55 : 1.35; escena.background.set(mini ? '#aaa3b8' : '#8f8b84'); camara.fov = mini ? ESTILOS[mini].fov : 35; if (!mini) maqueta.suelta(); document.querySelector('#miniatura').setAttribute('aria-pressed', !!mini); mide(); };
  pinta.shadowMap.enabled = true; pinta.shadowMap.autoUpdate = false; pinta.shadowMap.needsUpdate = true;
  const [x0, y0, x1, y1] = [d.suelo.x, d.suelo.y, d.suelo.x + (d.suelo.nx - 1) * 5, d.suelo.y + (d.suelo.ny - 1) * 5], entre = (n, a, b) => Math.min(b, Math.max(a, n));
  let hecho = pinta.info.render;
  const veces = { ciudad: 0, vivos: 0 }, vive = () => { if (!vida.vivos.length || quieto && fijo === null) return false; let t = fijo ?? performance.now() / 1000; for (const q of vida.vivos) if (q.e.alLlegar && t >= q.t + q.e.llega) { const f = q.e.alLlegar; q.e.alLlegar = null; f(); t = performance.now() / 1000; } const fuera = vida.pon(t, sol, cielo); for (const f of fuera) if (f.e.foco) f.e.foco.nace = false; if (fuera.some(f => f.e.foco)) { fuma(); pinta.shadowMap.needsUpdate = true; pide(); } const F = vida.vivos.filter(q => q.e.foco); brota(F.map(q => q.e.foco.humo), F.length ? Math.max(0, Math.min(...F.map(q => (t - q.t - .5) / 4))) : 1); return vida.vivos.length > 0; };
  // un latido cada 1/30 s como mucho. Si la ciudad también cambia, lo pinta cuadro()
  const late = () => { latido ||= setTimeout(() => requestAnimationFrame(() => { latido = 0; if (!vida.vivos.length) return; if (!pedido) { const hay = vive(); if (hay) { veces.vivos++; pon(false, true); } else pide(); } late(); }), 26); };
  const pon = (sucia, vivo) => { const i = v.inclina * GRAD, lejos = v.lejos * Math.tan(17.5 * GRAD) / Math.tan(camara.fov * GRAD / 2);
    if (mini) { const E = ESTILOS[mini], k = v.lejos / lejos; hecho = maqueta.pinta(escena, camara, lejos - 9 * Math.sin(i), { // se enfoca a media altura de los edificios, no al suelo
      ...E, franja: E.nitido.map(n => n * k) }, vivo && vida, sucia); } else if (vivo) hecho = maqueta.pinta(escena, camara, lejos, null, vida, sucia); else { pinta.setRenderTarget(null); pinta.render(escena, camara); hecho = pinta.info.render; } };
  function cuadro(deGolpe = false) {
    pedido = 0; v.x = entre(v.x, x0, x1); v.y = entre(v.y, y0, y1); v.lejos = entre(v.lejos, 60, 1800); v.inclina = entre(v.inclina, 15, 90);
    const a = v.giro * GRAD, i = v.inclina * GRAD, z = cota(d, v.x, v.y);
    const lejos = v.lejos * Math.tan(17.5 * GRAD) / Math.tan(camara.fov * GRAD / 2); if (mini) { camara.near = Math.max(5, lejos * .25); camara.far = lejos + 2600; } else { camara.near = 5; camara.far = 4000; } camara.updateProjectionMatrix(); // el teleobjetivo se aleja lo justo para encuadrar lo mismo
    // giro: hacia dónde mira la cámara, en grados desde el norte
    camara.position.set(v.x - Math.sin(a) * Math.cos(i) * lejos, z + Math.sin(i) * lejos, -v.y + Math.cos(a) * Math.cos(i) * lejos);
    camara.up.set(Math.sin(a) * Math.sin(i), Math.cos(i), -Math.cos(a) * Math.sin(i)); camara.lookAt(v.x, z, -v.y);
    // al cargar, toda la zona de una vez; después, una manzana por cuadro. La sombra se rehace al parar, no a cada cambio
    if (armario) { const r = armario.ajusta(camara, lienzo.height, deGolpe ? Infinity : 1); muerde(); if (r.cambia && deGolpe) pinta.shadowMap.needsUpdate = true; else if (r.cambia) { clearTimeout(reloj); reloj = setTimeout(() => { pinta.shadowMap.needsUpdate = true; pide(); }, 250); } if (r.queda) pide(); }
    veces.ciudad++; pon(true, vive());
  }
  let primero = true; const pide = () => pedido ||= requestAnimationFrame(() => { cuadro(primero); primero = false; });
  const mide = () => { pinta.setPixelRatio(mini ? Math.min(1, devicePixelRatio) : .5); pinta.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.updateProjectionMatrix(); pide(); };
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
  // Daños: por semilla (botón «Dañada», cada pulsación otra distinta; también ?danos=semilla) y a golpe de clic
  const D = armario?.danos, bEntera = document.querySelector('#entera'), bDanada = document.querySelector('#danada'); let semilla = 0;
  const muerde = () => { const l = armario?.mordiscos(); if (l) techo.muerde(l, d.suelo); }, marca = () => { bEntera.setAttribute('aria-pressed', !D.size && !D.esferas?.length && !D.marcas?.size); bDanada.setAttribute('aria-pressed', !!semilla); };
  // humean los focos recientes: los de un clic, siempre; de los de la semilla, uno de cada tres. Si el edificio ha caído, el humo sale del montón
  const eje = (k, x, y) => { let mejor = 9, t = [1, 0]; for (const m of fac.muros) { if (k && m.k !== k || !m.celdas.length) continue; const L = Danos.largo(m), a = (m.b[0] - m.a[0]) / L, b = (m.b[1] - m.a[1]) / L, u = Math.min(L, Math.max(0, (x - m.a[0]) * a + (y - m.a[1]) * b)), e = Math.hypot(m.a[0] + a * u - x, m.a[1] + b * u - y); if (e < mejor) { mejor = e; t = [a, b]; } } return t; };
  // el incendio que acaba de prender (nace) lo pinta su explosión, creciendo; después pasa aquí
  let nuevos = 0; const echa = ([x, y, z, ancho, k], i) => [x, y, D.vol?.get(k)?.hundido ? cota(d, x, y) + 2.5 : z, ancho, ...eje(k, x, y), i], fuma = () => ahuma((D.focos || []).filter((f, i) => i >= nuevos || i % 3 === 0).map((f, i) => f.nace ? null : echa(f, i)).filter(Boolean));
  const aplica = (tocados, luego) => { const r = armario.rehaz(tocados, luego); fuma(); muerde(); pinta.shadowMap.needsUpdate = true; marca(); pide(); return { ...r, ...Danos.cuenta(D) }; };
  // esferas que se restan [x, y, z sobre la calle, radio]: además de cavar, pican el muro de alrededor
  let guerra = true, arma = 'artilleria'; const deVol = () => D.vol ? fac.muros.filter(m => D.vol.has(m.k)) : [], cava = (e, z) => [...resta(fac, D, e, e[2] - z)];
  const dana = o => { if (!armario) return null; if (o === 'ejemplo') o = EJEMPLO; else if (o === 'antes') o = { aspecto: 'derrumbe', impactos: [[67, 74, 10, 2.4], [106, 70, 14, 1.5]], mordiscos: [[98, 71, 8, 2]] }; else if (o === 'hundido') o = { ...EJEMPLO, esferas: [...EJEMPLO.esferas, [94, 75, 2, 5], [101, 76, 2, 5], [95, 84, 2, 5.5], [102, 85, 2, 5.5]] }; else if (o === 'parcial') o = { ...EJEMPLO, esferas: [EJEMPLO.esferas[0], [92, 74, 2, 3.4], [97, 73, 2, 3.4]] }; const antes = [...D.keys(), ...(D.marcas?.keys() || []), ...deVol()]; guerra = !o?.aspecto || o.aspecto === 'guerra'; armario.limpia(); vida.limpia(); semilla = o?.semilla || 0; armario.aspecto(o?.aspecto || 'guerra'); if (o?.semilla) (guerra ? asedia : Danos.siembra)(fac, o.semilla, o, D);
    for (const [arma, x, y, z, giro = 0, baja = 0] of o?.disparos || []) dispara(fac, D, arma, [x, y, z + cota(d, x, y)], [Math.sin(giro * GRAD) * Math.cos(baja * GRAD), Math.cos(giro * GRAD) * Math.cos(baja * GRAD), -Math.sin(baja * GRAD)], cota(d, x, y)); for (const q of o?.impactos || []) Danos.impacta(fac, D, [q[0], q[1], q[2] + cota(d, q[0], q[1])], q[3]); for (const q of o?.mordiscos || []) Danos.derrumba(fac, D, q, q[2], q[3]); for (const [x, y, ...q] of o?.incendios || []) incendia(fac, D, [x, y], ...q); for (const [x, y, z, ang, n, paso] of o?.rafagas || []) pinchaMarca(fac, D, [x, y], z, { t: 'rafaga', ang: ang * GRAD, n, paso }); for (const [x, y, z, r] of o?.metrallas || []) pinchaMarca(fac, D, [x, y], z, { t: 'metralla', r });
    for (const [x, y, z, r, n] of o?.rociadas || []) pinchaMarca(fac, D, [x, y], z, { t: 'rociada', r, n });
    const cavados = (o?.esferas || []).flatMap(([x, y, z, r]) => cava([x, y, z + cota(d, x, y), r], z));
    for (const [x, y, ancho] of o?.incendios || []) (D.focos ??= []).push([x, y, cota(d, x, y) + 9, ancho, 0]);
    nuevos = o?.semilla ? D.focos?.length || 0 : 0; return aplica(new Set([...cavados, ...antes, ...D.keys(), ...(D.marcas?.keys() || []), ...(D.esferas?.length ? fac.muros.filter(m => D.esferas.some(([x, y, , r]) => Math.min(m.a[0], m.b[0]) < x + r && Math.max(m.a[0], m.b[0]) > x - r && Math.min(m.a[1], m.b[1]) < y + r && Math.max(m.a[1], m.b[1]) > y - r)) : [])]), true); };
  // un clic en la fachada es un impacto; en el tejado, un derrumbe de la fachada más cercana. Devuelve qué manzana ha rehecho y lo que ha tardado
  // ¿Ese punto es de un muro que ya no está? La malla sigue ahí: el sombreador lo borra con el mapa. Lo de dentro sí cuenta
  const sinMuro = (o, q, face) => { const M = o.geometry?.attributes.marca; if (!M || !face || !M.getZ(face.a)) return false; const dx = M.getX(face.a), dy = M.getY(face.a); for (const [m, k] of D.mapas) if (k.dx === dx && k.dy === dy) { const L = Danos.largo(m), tx = (m.b[0] - m.a[0]) / L, ty = (m.b[1] - m.a[1]) / L, i = Math.floor((q.x * tx - q.z * ty) / .25) - k.x0, j = Math.floor((q.y - m.suelo) / .25) - k.y0; return i >= 0 && j >= 0 && i < k.w && j < k.h && k.mapa[(j * k.w + i) * 2 + 1] >> 4 === 15; } return false; };
  // Lo que se ha venido abajo entre dos estados de los edificios: trozos de muro [x, y, z, tx, ty, color], repartidos por igual
  const caido = antes => { const L = []; for (const [k, w] of D.vol || []) { const a = antes.get(k); if (a === w || !w.hundido && w.crujias <= (a?.crujias || 0)) continue; for (const m of fac.muros) { if (m.k !== k || !m.celdas.length) continue; const l = Danos.largo(m), tx = (m.b[0] - m.a[0]) / l, ty = (m.b[1] - m.a[1]) / l, ya = a?.corteDe(m), hoy = w.corteDe(m); for (let u = .7; u < l; u += 1.4) for (let z = m.suelo + 1; z < m.h; z += 1.2) if (hoy(u, z) && !ya?.(u, z)) L.push([m.a[0] + tx * u, m.a[1] + ty * u, z, tx, ty, fac.edificios[m.e].color]); } } const paso = Math.max(1, L.length / 420); return Array.from({ length: Math.floor(L.length / paso) }, (_, i) => L[Math.floor(i * paso)]); };
  // ¿Se ve «a» desde «de» sin que ningún muro lo tape? Lo que toca a menos de medio metro del impacto no cuenta
  const despejado = (de, a) => { const X = de[0] - a[0], Y = de[1] - a[1], l = Math.hypot(X, Y) || 1; for (const m of fac.muros) { const ex = m.b[0] - m.a[0], ey = m.b[1] - m.a[1], den = X * ey - Y * ex; if (Math.abs(den) < 1e-9) continue; const wx = m.a[0] - a[0], wy = m.a[1] - a[1], t = (wx * ey - wy * ex) / den, u = (wx * Y - wy * X) / den; if (t * l > .5 && t < 1 && u >= 0 && u <= 1 && a[2] + (de[2] - a[2]) * t < m.h) return false; } return true; };
  // De dónde sale el disparo. Tiro directo: la calle, lo más lejos que se vea el blanco (hasta 110 m) y mejor de frente. Artillería, bombas y drones: del cielo, tan tendidos como dejen los edificios de delante
  const apunta = (arma, a, cara, q) => { const V = VUELO[arma]; if (!V) return null; const l = Math.hypot(q.x, q.z) || 1, f = cara || [-q.x / l, q.z / l], az = Math.atan2(f[1], f[0]);
    if (V.alto) for (const alza of [30, 42, 55, 68, 80]) { const de = [a[0] + Math.cos(az) * Math.cos(alza * GRAD) * V.desde, a[1] + Math.sin(az) * Math.cos(alza * GRAD) * V.desde, a[2] + Math.sin(alza * GRAD) * V.desde]; if (alza === 80 || despejado(de, a)) return { de, suelo: null }; }
    const ojo = [camara.position.x, -camara.position.z, camara.position.y], ve = de => { const p = new T.Vector3(de[0], de[2], -de[1]).project(camara); return Math.abs(p.x) < .9 && Math.abs(p.y) < .88 && despejado(ojo, de); }; // mejor si la boca queda a la vista
    let mejor = null, nota = 0; for (const g of [0, 18, -18, 36, -36, 54, -54, 70, -70]) for (const D of [110, 85, 65, 48, 34, 24, 16, 9]) { const n = D * Math.cos(g * GRAD); const x = a[0] + Math.cos(az + g * GRAD) * D, y = a[1] + Math.sin(az + g * GRAD) * D; if (x < x0 || x > x1 || y < y0 || y > y1) continue; const suelo = cota(d, x, y), de = [x, y, suelo + (V.boca > 2 ? 2.1 : 1.5)]; if (n + 200 <= nota || !despejado(de, a)) continue; const vale = n + (n > 7 && ve(de) ? 200 : 0); if (vale > nota) { mejor = { de, suelo }; nota = vale; } }
    return mejor || { de: [a[0] - q.x * 90, a[1] + q.z * 90, a[2] - q.y * 90], suelo: null }; };
  const mira = (h, q, suelo) => { const N = h.face?.normal; if (!N || Math.abs(N.y) >= .6 || suelo) return null; const l = Math.hypot(N.x, N.z), s = N.x * q.x + N.z * q.z > 0 ? -1 : 1; return [N.x / l * s, -N.z / l * s]; }, anima = () => !quieto || fijo !== null, hora = () => fijo ?? performance.now() / 1000;
  const echa1 = (e, t) => { const viejo = vida.nace(e, t); if (viejo?.e.foco) { viejo.e.foco.nace = false; fuma(); } if (!quieto) late(); };
  // La explosión de un disparo que ya ha hecho su daño
  const revienta = (a, arma, cara, antes, focos, suelo, t) => { const e = estallido({ arma, p: a, n: cara, calle: cota(d, a[0], a[1]), semilla: Math.round(Math.abs(a[0] * 97 + a[1] * 57 + a[2] * 13)) + focos, piezas: suelo ? [] : caido(antes), suelo, radio: radio(ARMAS[arma].dano) }), i = (D.focos?.length || 0) - 1; if (i >= focos) { const f = D.focos[i]; f.nace = true; e.foco = f; f.humo = echa(f, D.focos.filter((g, j) => j < i && (j >= nuevos || j % 3 === 0)).length); fuma(); } echa1(e, t); };
  // Un disparo entero. Si el vuelo dura menos de una décima, el daño se calcula antes de apretar el gatillo; si dura más, al llegar
  const tira = (h, suelo, t0, azar = .5) => { const A = arma, q = rayo.ray.direction, a = [h.point.x, -h.point.z, h.point.y], cara = mira(h, q, suelo), o = apunta(A, a, cara, q), e = o && vuelo({ arma: A, ...o, a, semilla: Math.round(Math.abs(a[0] * 31 + a[1] * 17)) }), dir = e ? e.dir : [q.x, -q.z, q.y];
    const hace = () => { const vol = new Map(D.vol || []), focos = D.focos?.length || 0, r = suelo ? {} : aplica(dispara(fac, D, A, a, dir, cota(d, a[0], a[1]), azar)); return { r, focos, vol }; }, revive = (k, t) => { if (anima()) revienta(a, A, cara, k.vol, k.focos, suelo, t); pide(); };
    if (e && anima() && fijo === null && e.llega > .1) { e.alLlegar = () => revive(hace(), performance.now() / 1000); echa1(e, hora()); pide(); return { arma: A, vuela: e.llega, total: performance.now() - t0 }; }
    const k = hace(), t = hora(); if (e && anima()) echa1(e, t); revive(k, t + (e?.llega || 0)); return { arma: A, vuela: e?.llega || 0, ...k.r, total: performance.now() - t0 }; };
  const rayo = new T.Raycaster(), golpea = (px, py) => { if (!armario) return null; rayo.setFromCamera(new T.Vector2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), camara); const t = performance.now(), h = rayo.intersectObjects([...armario.lista.map(m => m.pieles.get(m.puesta)).filter(Boolean), mTecho, mSuelo]).find(({ object, point: q, face }) => !D.vol || object === mSuelo || (object === mTecho ? ![...D.vol.values()].some(v => { const c = v.caja(); return q.x > c[0] && q.x < c[2] && -q.z > c[1] && -q.z < c[3] && v.techo(q.x, -q.z); }) : !sinMuro(object, q, face))); if (!h) return null; if (h.object === mSuelo) { if (guerra) tira(h, true, t); return null; } const { x, y, z } = h.point, busca = performance.now() - t, n = (D.esferas?.length || 0) + D.size + x * 7 + z * 13, azar = Math.abs(Math.sin(n) * 43758.5) % 1;
    if (guerra) { return { busca, ...tira(h, false, t, azar) }; }
    const tocados = h.object === mTecho ? Danos.derrumba(fac, D, [x, -z], 6 + azar * 7, Math.floor(azar * 3), 9) : Danos.impacta(fac, D, [x, -z, y], 2.2 + azar * 1.6); return tocados.size ? { busca, ...aplica(tocados), total: performance.now() - t } : null; };
  let desde = null; lienzo.addEventListener('pointerdown', e => { desde = e.isPrimary && !e.button && !e.shiftKey ? [e.clientX, e.clientY] : null; });
  lienzo.addEventListener('pointermove', e => { if (desde && Math.hypot(e.clientX - desde[0], e.clientY - desde[1]) > 5 || dedos.size > 1) desde = null; }); lienzo.addEventListener('pointerup', e => { if (desde) golpea(e.clientX, e.clientY); desde = null; }); lienzo.addEventListener('pointercancel', () => { desde = null; });
  if (armario) { marca(); bEntera.onclick = () => dana(null); bDanada.onclick = () => dana({ semilla: semilla + 1 }); const q = +new URLSearchParams(location.search).get('danos'); if (q) dana({ semilla: q }); const e = new URLSearchParams(location.search).get('ejemplo'); if (e !== null) { dana(['antes', 'hundido', 'parcial'].includes(e) ? e : 'ejemplo'); Object.assign(v, { x: 84, y: 78, lejos: 60, giro: -12, inclina: 46 }); } }
  const elige = document.querySelector('#arma'); for (const [k, A] of Object.entries(ARMAS)) elige.add(new Option(A.nombre + (A.dano ? ` · ${radio(A.dano).toFixed(1).replace('.', ',')} m` : ''), k, false, k === arma)); elige.onchange = () => { arma = elige.value; elige.blur(); };
  { const q = new URLSearchParams(location.search).get('mini'), b = document.querySelector('#miniatura'); ponMini(q === null ? 'a' : q); b.onclick = () => ponMini(mini ? '' : ESTILOS[q] ? q : 'a'); }
  window.ciudad = { pinceladas: () => ({ ...veces }), arma: k => { arma = elige.value = k; }, vida, en: t => { fijo = t; if (t === null && vida.vivos.length) { for (const f of D.focos || []) f.nace = false; vida.limpia(); fuma(); } cuadro(true); return vida.vivos.length; }, dana, golpea, camara, v, viste, armario, mini: ponMini, mira: ({ mini: k, ...o }) => { if (k !== undefined) ponMini(k); Object.assign(v, o); cuadro(true); cuadro(); return { triangulos: hecho.triangles, dibujos: hecho.calls, ...armario?.info() }; }, foto: () => { cuadro(true); return lienzo.toDataURL('image/png'); } };
} catch (e) { pie.textContent = e.message; throw e; }
