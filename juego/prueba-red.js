/* node prueba-red.js N: partidas con 2 personas (las juega la IA) comprobando que
   a cada una no le llega nada privado de las demás: manos, objetivos, sospechas ni mazos. */
const A = require('./motor.js');
const N = +process.argv[2] || 100, fallos = [];
const mal = (s, m) => { if (fallos.length < 20) fallos.push(`partida ${s}: ${m}`); };
(async () => {
  for (let s = 1; s <= N; s++) {
    const G = A.nueva({ n: 3 + s % 4, humanos: [s % 7 === 0 ? null : s % 6, 2], semilla: s }), H = [0, 1];
    const mira = (t, x, v, h, ver) => {
      const j = JSON.stringify([x, v]);
      if (/"sosp"|"sabe"|"visto"|"mentira"|"correaEn"/.test(j)) mal(s, `${t}: dato interno`);
      for (const q of v.jug) if (q.i !== h && !ver && (q.meta || q.amor != null || q.mano.some(c => c !== '?'))) mal(s, `${t}: ve lo de ${q.i}`);
      if (!ver && v.mazos.some(m => m.some(c => c !== '?'))) mal(s, `${t}: ve un mazo`);
    };
    await A.jugar(G, {
      ev(t, d) { for (const h of H) { const x = A.redacta(G, t, d, h); mira(t, x, A.vista(G, h, t === 'fin'), h, t === 'fin');
        for (const [k, ven] of Object.entries({ paquete: 'p', rata: 'p', whisky: 'p', plano: 'p', botin: 'p', sonsaca: 'pq', dar: 'pq' })) if (t === k && ![...ven].some(w => d[w].i === h) && JSON.stringify(x).match(/"cs?":(\[[^\]]*[a-z][^\]]*\]|"[a-z]+")/)) mal(s, `${t}: ve la carta`);
        if (t === 'diario' && d.p.i !== h && x.q.meta) mal(s, 'diario ajeno'); } },
      /* lo que va en directo (recuento de votos, listos) solo lleva números */
      vivo(t, d) { if (!['recuento', 'listos'].includes(t) || /"\$j"|mano|meta|quien|"p"/.test(JSON.stringify(d))) mal(s, `en directo ${t}: dato de más`); },
      pide(p, t, ...a) { mira('pide ' + t, A.ser(G, a), A.vista(G, p.i), p.i); return A.IA[t](G, p, ...a); },
    });
    if (!G.fin) mal(s, 'sin final');
  }
  console.log(fallos.length ? 'FALLOS:\n' + fallos.join('\n') : `Red: ${N} partidas, nada privado se filtra`);
  process.exitCode = fallos.length ? 1 : 0;
})();
