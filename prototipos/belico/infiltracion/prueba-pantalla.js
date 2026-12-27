// En la consola de index.html: await (await import('./prueba-pantalla.js')).default(20)   (partidas, primera semilla, true para jugar con cabeza)
// Juega partidas enteras pulsando los botones de verdad y mide en cada paso si caben. A 375 × 812, un móvil cada vez.
import { NOMBRES } from './reglas.js'; import { dado, decideRuta, SENSATA } from './estrategias.mjs'; import { IDS } from './lugares.js'; import T from './tabla.js';
export default async function prueba(n = 10, desde = 1, cabeza = false) {   // cabeza: juega con la estrategia sensata, para ver también los finales buenos
  const P = window.PRUEBA, fallos = new Set(), finales = {}, pasos = { n: 0, chuika: 0 }, estrecha = innerWidth <= 840;
  const ve = k => { if (estrecha) document.querySelector(`[data-cual="${k}"]`).click(); return document.querySelector('#m' + k); };
  const mide = (m, donde) => { pasos.n++; const c = m.getBoundingClientRect(); for (const b of m.querySelectorAll('button')) { if (b.closest('.finp')) continue; const r = b.getBoundingClientRect(); if (r.bottom > Math.min(c.bottom, estrecha ? innerHeight : 1e9) + 1 || r.right > c.right + 1 || r.left < c.left - 1) fallos.add(`se sale «${b.textContent}» (${donde}, ${Math.round(r.bottom)})`); if (r.height < 44) fallos.add(`bajo «${b.textContent}» ${r.height}`); if (b.scrollWidth > b.clientWidth + 1) fallos.add(`texto cortado «${b.textContent}»`); }
    const v = m.querySelector('.vista'), ca = m.querySelector('.carta,.negro'); if (v && v.clientHeight < 188) fallos.add(`mapa bajo ${v.clientHeight} (${donde})`); if (ca && ca.scrollHeight > ca.clientHeight + 2) fallos.add(`tarjeta cortada (${donde}): ${ca.textContent.slice(0, 40)}`); if (document.documentElement.scrollWidth > innerWidth + 1) fallos.add('se desborda a lo ancho ' + donde); };
  for (let s = desde; s < desde + n; s++) {
    const r = dado(s); P.empieza(s); let g = 0;
    while (!P.S.fin && ++g < 400) {
      const S = P.S; if (S.fase === 'chuika') { pasos.chuika++; for (const k of [0, 1]) mide(ve(k), 'chuika'); const b = [0, 1].map(k => document.querySelector(`#m${k} .acc .accion`)).find(Boolean); b.click(); for (const k of [0, 1]) mide(ve(k), 'chuika en marcha'); P.corre(6); const x = [...document.querySelectorAll('.acc button')]; if (cabeza) { const C = P.S.chuika, k = C.juntos ? C.claro : C.blanco, b = C.claro === null ? null : [...document.querySelectorAll(`#m${k} .acc button`)].find(b => b.textContent === 'Correr'); b?.click(); } else if (x.length && r() < .7) x[Math.floor(r() * x.length)].click(); P.corre(99); if (P.S.fase === 'chuika') { fallos.add('la Chuika no acaba'); break; } continue; }
      const k = r() < .5 ? 0 : 1, m = ve(k), v = P.vista(k); mide(m, v.fase); if (v.muerto || v.fuera || v.listo) continue;
      const otro = P.S.J[1 - k], txt = m.textContent; for (const l of otro.log) if (l.turno === v.turno && l.txt.length > 25 && !P.S.J[k].log.some(q => q.txt === l.txt) && txt.includes(l.txt)) fallos.add('fuga: ' + l.txt);
      if (cabeza) { const pulsa = f => { const b = [...document.querySelectorAll(`#m${k} .acc button:not(:disabled)`)].find(f); if (b) b.click(); return !!b; }, dice = t => b => b.textContent.startsWith(t);
        if (v.fase === 'escucha' && v.turno <= 2 && pulsa(b => /^(Contar los|Cantar los)/.test(b.textContent))) continue;
        if (v.fase === 'ruta' && !v.yo.orden) { const o = decideRuta(v, SENSATA, r); if (o.modo !== 'espera') { const c = m.querySelector('canvas'), q = c.getBoundingClientRect(), p = T.sitio[o.a]; c.dispatchEvent(new MouseEvent('click', { clientX: q.left + (p.x - 272) / 388 * q.width, clientY: q.top + (p.y - 146) / 351 * q.height })); if (o.cargar) pulsa(dice('Cargar')); } mide(document.querySelector('#m' + k), 'ruta elegida'); if (!pulsa(dice({ espera: 'Esperar', cubierto: 'A cubierto', rapido: 'Deprisa' }[o.modo]))) fallos.add('no encuentra la ruta ' + JSON.stringify(o)); }
        if (v.suceso && !v.suceso.op) { pulsa(dice(v.suceso.tipo === 'salida' ? (v.hecha || v.turno >= 3 ? 'Salir' : 'Quedarte') : v.suceso.opciones[0].n)); mide(document.querySelector('#m' + k), 'decidido'); }
        if (!pulsa(b => b.className.includes('accion'))) fallos.add('sin botón para seguir en ' + v.fase); continue; }
      if (['escucha', 'ruta'].includes(v.fase) && r() < .7) { const c = m.querySelector('canvas'), q = c.getBoundingClientRect(), ops = v.opciones.length > 1 ? v.opciones.map(o => o.a) : IDS, p = T.sitio[ops[Math.floor(r() * ops.length)]]; c.dispatchEvent(new MouseEvent('click', { clientX: q.left + (p.x - 272) / 388 * q.width, clientY: q.top + (p.y - 146) / 351 * q.height })); mide(document.querySelector('#m' + k), v.fase + ' con lugar'); }
      const bs = [...document.querySelectorAll(`#m${k} .acc button:not(:disabled)`)]; if (bs.length) bs[Math.floor(r() * bs.length)].click();
    }
    if (!P.S.fin) fallos.add('no acaba la semilla ' + s); else { finales[P.S.fin.clave] = (finales[P.S.fin.clave] || 0) + 1; for (const k of [0, 1]) { const m = ve(k); mide(m, 'final'); if (!m.textContent.includes(P.S.fin.titulo)) fallos.add('final sin título'); } }
    if (s % 5 === 0) await new Promise(ok => setTimeout(ok));
  }
  return { partidas: n, ventana: innerWidth + '×' + innerHeight, pasos, finales, fallos: [...fallos].slice(0, 25) };
}
