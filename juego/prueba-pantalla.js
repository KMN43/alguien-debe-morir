/* Juega sola en el navegador pulsando al azar. En la consola de index.html:
   await (await import('./prueba-pantalla.js')).default(semilla) */
export default async function (semilla, n = 5, oficio = null, mapa = 'barrio', estilo = 'Original') {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:-3000px;width:1300px;height:900px';
  localStorage.adm = JSON.stringify({ of: oficio, n, vel: 500, mapa, estilo }); f.src = `index.html?semilla=${semilla}`; document.body.append(f);
  await new Promise(r => f.onload = r);
  const w = f.contentWindow, d = w.document, err = [], visto = new Set(), espera = ms => new Promise(r => setTimeout(r, ms));
  w.addEventListener('error', e => err.push(e.message)); w.addEventListener('unhandledrejection', e => err.push(String(e.reason?.stack || e.reason)));
  d.getElementById('jugar').click();
  const turnos = [];   // el mapa por capas pasa de día a noche y vuelve
  if (w.Mapa) { const o = w.Mapa.noche; w.Mapa.noche = b => { if (turnos.at(-1) !== b) turnos.push(b); o(b); }; }
  const alea = a => a[Math.random() * a.length | 0]; let k = 0, quieto = 0;
  while (d.getElementById('fin').hidden && !err.length && k++ < 6000) {
    await espera(1);
    const voz = d.getElementById('voz').textContent; if (/undefined|null|NaN|\[object/.test(d.getElementById('mesa').textContent)) err.push('texto roto: ' + voz);
    const ops = [...d.querySelectorAll('#ops button:not(:disabled)')], cartas = [...d.querySelectorAll('#mesa:not([hidden]) #mano .carta:not(.apagada)')], lug = [...d.querySelectorAll('.elige button.place')];
    if (!ops.length && !cartas.length && !lug.length) { if (++quieto > 800) err.push('atascado: ' + voz); continue; }
    quieto = 0; ops.forEach(o => visto.add(o.textContent));
    const r = Math.random(); (lug.length && r < .3 ? alea(lug) : cartas.length && r < .55 ? alea(cartas) : ops.length ? alea(ops) : alea(lug.concat(cartas))).click();
  }
  const G = w.PARTIDA, res = { semilla, tipo: G.fin?.tipo, noche: G.noche, vivo: G.jug[0].vivo, titulo: d.querySelector('#fin h2')?.innerText, err, mapa: w.Mapa?.listo ? mapa : 'inventada', diaNoche: turnos.length, visto: [...visto] };
  f.remove(); return res;
}
