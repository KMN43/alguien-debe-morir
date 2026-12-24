/* node prueba.js [partidas]  ->  juega partidas solo con bots, vigila las reglas y resume cómo acaban */
const A = require('./motor.js'), N = +process.argv[2] || 2000;
let fallos = 0, votos = 0, vacios = 0; const falla = (s, t) => { if (fallos++ < 10) console.log('FALLO', s, t); };

(async () => {
  for (const n of [3, 4, 5, 6]) {
    const fin = {}, metas = {}; let noches = 0, max = 0, muertos = 0, correa = 0;
    for (let s = 0; s < N; s++) {
      const G = A.nueva({ n, semilla: s * 7919 + n });
      if (new Set(G.mazos.map(m => m.length)).size > 1) falla(s, 'el tamaño del mazo delata la correa');
      let cayo = false;
      const ev = (t, d) => {
        /* sin nadie vivo no se defiende la base; caída la base, no pasa nada más */
        if (t === 'noche' && !A.vivos(G).length) falla(s, 'se defiende la base sin nadie vivo');
        if (cayo && t !== 'fin') falla(s, 'sigue la partida tras caer la base: ' + t);
        if (t === 'cae') cayo = true;
        /* las curas no se dan: se usan sobre quien las necesita */
        if (t === 'dar' && A.CARTAS[d.c]?.t === 'cura') falla(s, 'se da una carta de cura');
        /* la IA no va en grupo a un lugar casi vacío si hay otros con cartas (la votación es antes de salir) */
        if (t === 'votado') { votos++; if (G.mazos[G.lugar].length <= 1 && Math.max(...G.mazos.map(m => m.length)) >= 3) vacios++; }
        if (G.base > A.AJUSTES.base) falla(s, 'base por encima del máximo');
        const todas = G.jug.flatMap(p => p.mano).concat(G.mazos.flat(), G.furgo).filter(c => c === 'correa').length;
        if (todas > 1) falla(s, 'correa duplicada en ' + t);
        if (G.noche > 60) throw Error('partida infinita ' + s);
        if (new Set(G.furgo).size !== G.furgo.length) falla(s, 'pieza repetida');
      };
      await A.jugar(G, { ev });
      const total = G.jug.flatMap(p => p.mano).concat(G.mazos.flat(), G.furgo).filter(c => c === 'correa').length;
      if (total !== 1) falla(s, 'la correa ha desaparecido');
      if (G.fin.dentro.length > n - 1) falla(s, 'sube gente de más');
      if (G.fin.dentro.some(i => !G.jug[i].vivo)) falla(s, 'escapa un muerto');
      if (G.fin.dentro.length && A.faltan(G).length) falla(s, 'arranca sin piezas');
      const k = G.fin.tipo; fin[k] = (fin[k] || 0) + 1; noches += G.noche; max = Math.max(max, G.noche); muertos += n - A.vivos(G).length; correa += G.stats.correa ? 1 : 0;
      for (const p of G.jug) { const m = metas[p.meta] ||= [0, 0]; m[1]++; if (p.gana) m[0]++; }
    }
    const pc = x => Math.round(x / N * 100) + '%';
    console.log(`${n} jug. | ${Object.entries(fin).map(([k, v]) => k + ' ' + pc(v)).join(', ')} | noches ${(noches / N).toFixed(1)} (máx ${max}) | muertes ${(muertos / N).toFixed(1)} | correa hallada ${pc(correa)} | ganan: ${Object.entries(metas).map(([k, [a, b]]) => k + ' ' + Math.round(a / b * 100) + '%').join(', ')}`);
  }
  /* quien pide gastar en la pelea más cartas de las que tiene solo ataca con las suyas, y se gastan */
  for (let s = 1; s <= 200; s++) {
    const G = A.nueva({ n: 3 + s % 4, humanos: [null, null], semilla: s }), debe = {}, gasto = p => p.mano.filter(c => A.CARTAS[c].t === 'gasto');
    await A.jugar(G, {
      pide(p, t, ...a) { if (t !== 'pelea') return A.IA[t](G, p, ...a); debe[p.i] = A.ataque(p, gasto(p)); return Array(5).fill(['molotov', 'adrenalina']).flat(); },
      ev(t, d) { if (t !== 'pelea' || d.p.bot) return; if (d.at !== debe[d.p.i]) falla(s, `ataca con ${d.at} y sus cartas dan ${debe[d.p.i]}`); if (gasto(d.p).length) falla(s, 'no gasta lo que usa'); },
    });
  }
  if (vacios / votos > 0.05) falla('IA', `vota en grupo a lugares casi vacíos en el ${(vacios / votos * 100).toFixed(0)} % de las rondas`);
  console.log(fallos ? fallos + ' FALLOS' : 'Reglas: todo bien'); process.exit(fallos ? 1 : 0);
})();
