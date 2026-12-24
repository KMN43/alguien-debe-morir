/* Dos «móviles» juegan una partida en pareja pulsando al azar. Con servidor.js --local, en la consola de http://localhost:8841/ (crea su propia sala):
   await (await import('/prueba-pareja.js')).default(4, true)   (jugadores, recargar a mitad) */
export default async function (n = 4, recargar = false) {
  /* servidor.js lleva varias salas y se crea una; el móvil anfitrión y la app de PC solo tienen la suya */
  const { s } = await (await fetch('/api/crear', { method: 'POST', body: '{"prueba":true}' })).json();
  if (!s) await fetch('/api/terminar', { method: 'POST' });
  const movil = async p => {
    localStorage.removeItem('adm-t' + p + (s ? '-' + s : '')); localStorage.adm = JSON.stringify({ of: null, vel: 400 });
    const f = document.createElement('iframe'); f.style.cssText = 'width:420px;height:800px;border:2px solid'; f.src = '/' + (s || '') + '?p=' + p; document.body.append(f);
    await new Promise(r => f.onload = r); return f;
  };
  const espera = ms => new Promise(r => setTimeout(r, ms)), err = [];
  const fs = [await movil('a')]; await espera(400); fs.push(await movil('b')); await espera(600);
  const vigila = f => { f.contentWindow.addEventListener('error', e => err.push(e.message)); f.contentWindow.addEventListener('unhandledrejection', e => err.push(String(e.reason?.stack || e.reason))); };
  fs.forEach(vigila);
  const d0 = fs[0].contentDocument;
  d0.querySelector(`#nums button[data-v="${n}"]`)?.click(); await espera(400);
  const sala = d0.getElementById('sala').textContent;
  d0.getElementById('jugar').click();
  const alea = a => a[Math.random() * a.length | 0];
  let k = 0, recargado = false, quieto = 0;
  const fin = f => !f.contentDocument.getElementById('fin').hidden;
  while (!fs.every(fin) && !err.length && k++ < 30000) {
    await espera(2);
    if (recargar && !recargado && k > 150) { recargado = true; fs[1].contentWindow.location.reload(); await new Promise(r => fs[1].onload = r); vigila(fs[1]); continue; }
    let algo = false;
    for (const f of fs) {
      if (fin(f)) continue;
      const d = f.contentDocument; if (!d?.getElementById('mesa')) continue;
      if (/undefined|NaN|\[object/.test(d.getElementById('voz').textContent)) err.push('texto roto: ' + d.getElementById('voz').textContent);
      const ops = [...d.querySelectorAll('#ops button:not(:disabled)')], cartas = [...d.querySelectorAll('#mesa:not([hidden]) #mano .carta:not(.apagada)')], lug = [...d.querySelectorAll('.elige button.place')];
      if (!ops.length && !cartas.length && !lug.length) continue;
      algo = true; const r = Math.random();
      (lug.length && r < .3 ? alea(lug) : cartas.length && r < .55 ? alea(cartas) : ops.length ? alea(ops) : alea(lug.concat(cartas))).click();
    }
    quieto = algo ? 0 : quieto + 1; if (quieto > 4000) err.push('atascado: ' + fs.map(f => f.contentDocument.getElementById('voz').textContent).join(' | '));
  }
  const res = fs.map(f => f.contentDocument.querySelector("#fin h2")?.textContent);
  const ver = fs.map(f => JSON.stringify(f.contentWindow.PARTIDA?.jug.map(p => p.meta)));
  return { sala, k, recargado, err, res, iguales: ver[0] === ver[1] };
}
