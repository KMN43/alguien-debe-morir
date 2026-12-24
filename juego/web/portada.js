/* Portada de la web: entrar con código, personajes y explorador de mapas.
   Cada mapa en cada modo es una descarga aparte (/mapa/<id>-<modo>.json) y solo se pide al llegar a esa sección. */
(() => {
  const $ = id => document.getElementById(id);
  $('f').onsubmit = e => { e.preventDefault(); location.href = '/' + $('c').value.toUpperCase(); };
  // el día del fondo se pide cuando ya se ve la noche
  addEventListener('load', () => { const i = $('hdia'); i.onload = () => i.classList.add('ya'); i.src = '/web/mapa-dia.webp'; });
  const OF = [['Policía', '+1 de ataque al salir.'], ['Bombero', 'La primera herida no le infecta.'], ['Prostituta', 'Cada mañana sonsaca una carta de otra mano.'], ['Profesor', 'Mira 4 cartas y elige 1.'], ['Mecánica', '+2 de defensa si se queda en la base.'], ['Médica', 'Cada mañana puede curar una infección.']];
  $('caras').innerHTML = OF.map(([n, x], i) => `<li><img src="${CARAS[i]}" alt=""><b>${n}</b><span>${x}</span></li>`).join('');

  /* ---------- explorador de mapas ---------- */
  const MAPAS = [['barrio', 'Las Fuentes'], ['el-gancho', 'El Gancho'], ['actur', 'Actur']], MODOS = [['original', 'Original'], ['ceniza', 'Ceniza'], ['oxido', 'Óxido'], ['enfermizo', 'Enfermizo']];
  const semilla = () => Math.floor(Math.random() * 2 ** 32);
  let m = 0, e = 0, fuegos = semilla(), turno = 0, motor = null; const datos = new Map();
  const esNoche = () => $('sw').getAttribute('aria-checked') === 'true';
  const pinta = () => {
    $('om').innerHTML = MAPAS.map(([, n], i) => `<button class="b" data-i="${i}" aria-pressed="${i === m}">${n}</button>`).join('');
    $('oe').innerHTML = MODOS.map(([, n], i) => `<button class="b" data-i="${i}" aria-pressed="${i === e}">${n}</button>`).join('');
    $('lienzo').setAttribute('aria-label', `Mapa de ${MAPAS[m][1]}, modo ${MODOS[e][1]}`);
  };
  const carga = () => motor ||= new Promise((ok, mal) => { const s = document.createElement('script'); s.src = window.VERSION['mapa.js']; s.onload = ok; s.onerror = () => { motor = null; s.remove(); mal(); }; document.head.append(s); });
  async function pon() {
    const mio = ++turno, k = MAPAS[m][0] + '-' + MODOS[e][0], aviso = $('carga');
    const t = setTimeout(() => { if (mio === turno) { aviso.textContent = 'Cargando el mapa…'; aviso.hidden = false; } }, 250);
    try {
      await carga();
      if (!datos.has(k)) { const r = await fetch(`/mapa/${k}.json`); if (!r.ok) throw Error(r.status); datos.set(k, await r.json()); }
      if (mio !== turno) return;
      await Mapa.pon(datos.get(k), $('lienzo'), MODOS[e][1], fuegos); Mapa.noche(esNoche());
      if (mio === turno) { aviso.hidden = true; $('vista').dataset.listo = k + '|' + fuegos; }
    } catch (x) { if (mio === turno) { aviso.textContent = 'No se ha podido cargar el mapa. Toca otra vez para reintentar.'; aviso.hidden = false; } }
    finally { clearTimeout(t); }
  }
  const elige = (id, f) => $(id).onclick = x => { const b = x.target.closest('[data-i]'); if (!b) return; f(+b.dataset.i); pinta(); $(id).children[+b.dataset.i].focus({ preventScroll: true }); pon(); };
  elige('om', i => m = i); elige('oe', i => e = i);
  const aNoche = n => { $('sw').setAttribute('aria-checked', n); window.Mapa?.noche(n); };
  $('sw').onclick = () => aNoche(!esNoche());
  /* de día los fuegos casi no se ven: se pasa a noche para que se note el cambio */
  $('otros').onclick = () => { fuegos = semilla(); aNoche(true); pon(); };
  $('carga').onclick = pon;
  const grande = s => { $('vista').classList.toggle('grande', s); document.documentElement.classList.toggle('fija', s); if (s) { const v = $('vista'); v.scrollTo((v.scrollWidth - v.clientWidth) / 2, (v.scrollHeight - v.clientHeight) / 2); $('cerrar').focus(); } else $('grande').focus(); };
  $('grande').onclick = () => grande(true); $('cerrar').onclick = () => grande(false);
  addEventListener('keydown', x => { if (x.key === 'Escape' && $('vista').classList.contains('grande')) grande(false); });
  pinta();
  new IntersectionObserver((xs, o) => { if (xs.some(x => x.isIntersecting)) { o.disconnect(); pon(); } }, { rootMargin: '200px' }).observe($('vista'));
})();
