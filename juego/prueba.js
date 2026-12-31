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
  /* las cuentas que se enseñan son las que mandan, y la linterna resta uno justo a quien la lleva */
  let conLuz = 0, sinLuz = 0;
  for (let s = 1; s <= 600; s++) {
    const verdad = {}, G = A.nueva({ n: 3 + s % 4, humanos: [null, null, null], semilla: s }), suma = l => l.reduce((x, y) => x + y[1], 0);
    await A.jugar(G, { pide(p, t, ...a) { const x = A.IA[t](G, p, ...a); if (t === 'declarar') verdad[p.i] = x === 'verdad'; return x; }, ev(t, d) {
      if (t === 'pelea') {
        const luz = d.p.mano.includes('linterna'), base = d.d + A.LUGARES[G.lugar].peligro + A.AJUSTES.extraZombie(G.noche) + A.calle(G); luz ? conLuz++ : sinLuz++;
        if (d.z !== Math.max(1, base - (luz ? 1 : 0))) falla(s, 'la linterna no resta uno'); if (luz !== d.zs.some(x => x[0] === 'Linterna' && x[1] === -1)) falla(s, 'la linterna no sale en la cuenta');
        if (d.z !== Math.max(1, suma(d.zs)) || d.at !== suma(d.ats)) falla(s, 'la cuenta de la calle no cuadra');
      }
      /* lo que se dice encaja con lo que se trae: la verdad nunca es «nada» si trae algo que sirve */
      if (t === 'declara') {
        const cs = d.p.mano.slice(-d.num), util = cs.filter(c => A.CARTAS[c].t !== 'nada'), dice = d.tipos.length + d.piezas.length;
        if (verdad[d.p.i] && !!dice !== !!util.length) falla(s, `dice la verdad con ${cs} y suena a ${d.tipos}`);
        if (verdad[d.p.i] && cs.includes('medicinas') && !d.tipos.includes('cura')) falla(s, 'trae medicinas y no lo dice');
        if (d.dijo === 'nada' && dice) falla(s, 'dice «nada» y se le escapa algo');
      }
      if (t === 'noche' && (d.fuerza !== Math.max(0, suma(d.zs)) || d.total !== suma(d.ds))) falla(s, 'la cuenta de la noche no cuadra');
    } });
  }
  if (!conLuz || !sinLuz) falla('linterna', 'sin probar'); console.log(`Cuentas: ${conLuz} peleas con linterna y ${sinLuz} sin ella`);
  /* la huida planeada: con la última pieza (cualquiera), quedándose en la base y solo si el refugio aguanta la noche */
  const vistos = {};
  for (let s = 1; s <= 3000; s++) {
    const G = A.nueva({ n: 3 + s % 4, humanos: [null], semilla: s }), p = G.jug[0], sinCorrea = s % 2; let plan = null, r = null, cayo = false, antes = [], cuantas = 0;
    await A.jugar(G, {
      pide(q, t, ...a) {
        if (t !== 'aportar') return A.IA[t](G, q, ...a);
        const def = A.vivos(G).filter(x => x !== q && !G.fuera.includes(x.i)).map(x => x.i);
        plan = { fuera: G.fuera.includes(0), con: def.slice(0, s % 3), def: def.length }; return { cs: [], huida: plan.con };
      },
      ev(t, d) {
        if (t === 'dia') { if (r?.solo && !r.ok) falla(s, 'falla solo y la partida sigue sin huida'); plan = r = null; }
        /* se le dan las piezas que faltan; en las semillas impares, con la correa ya puesta y solo la batería por poner */
        if (t === 'votado' && p.vivo && (s >> 3 & 1 || A.vivos(G).length - G.fuera.length >= 3)) {   /* la mitad espera a que haya tres en la base */
          for (const c of A.PIEZAS) { for (const q of G.jug) q.mano = q.mano.filter(x => x !== c); if (c === 'correa') G.mazos = G.mazos.map(m => m.filter(x => x !== c)); }
          G.furgo = sinCorrea ? ['combustible', 'llave', 'correa'] : []; p.mano.push(...A.faltan(G)); }
        if (t === 'cae') cayo = true;
        if (t === 'noche') { antes = A.faltan(G); cuantas = 1; }
        if (t === 'robo' && d.p === p) {
          r = d; const riv = A.vivos(G).filter(q => q !== p && !G.fuera.includes(q.i)).length - d.conmigo.length, caso = (d.solo ? 'solo' : d.conmigo.length ? 'con' : 'sin') + (d.ok ? ' ok' : d.mata ? ' muere' : ' no arranca'); vistos[caso] = (vistos[caso] || 0) + 1;
          if (!cuantas) falla(s, 'huye antes de que ataque la horda'); if (plan.fuera) falla(s, 'huye quien ha salido'); if (cayo) falla(s, 'huye con el refugio caído');
          const toca = riv + (d.conmigo.length || !riv ? 1 : 0); if (d.ok ? d.tiradas.length !== toca : d.tiradas.length > toca) falla(s, 'número de tiradas');
          if (d.tiradas.some(x => x.ok !== x.d > 3) || d.ok !== d.tiradas.every(x => x.ok)) falla(s, 'hace falta más de 3');
        }
        if (t === 'recoge' && r) {
          if (p.vivo || r.conmigo.some(q => q.vivo)) falla(s, 'falla la huida y no mueren'); if (r.mata && d.q !== r.mata) falla(s, 'la pieza no es para quien mata');
          if (!d.q.vivo || d.cs.join() !== antes.join() || !d.cs.every(c => d.q.mano.includes(c))) falla(s, 'la pieza no acaba en un superviviente');
        }
        if (t === 'fin' && r?.ok && (G.fin.tipo !== 'robo' || G.fin.dentro.join() !== [0, ...r.conmigo.map(q => q.i)].join())) falla(s, 'no escapan los que huyen');
        if (t === 'recoge' && r?.solo) falla(s, 'recoge alguien la pieza de quien estaba solo');
        if (t === 'fin' && r?.solo && !r.ok) { if (p.vivo) falla(s, 'falla solo y no muere'); if (A.faltan(G).length) falla(s, 'la pieza de quien estaba solo no queda en el vehículo'); if (A.vivos(G).length && G.fin.tipo !== 'huida') falla(s, 'el resto no aprovecha el vehículo'); }
      },
    });
  }
  for (const c of ['solo ok', 'solo no arranca', 'con ok', 'con no arranca', 'con muere', 'sin ok', 'sin muere']) if (!vistos[c]) falla('huida', 'caso sin probar: ' + c);
  console.log('Huidas:', JSON.stringify(vistos));
  if (vacios / votos > 0.05) falla('IA', `vota en grupo a lugares casi vacíos en el ${(vacios / votos * 100).toFixed(0)} % de las rondas`);
  console.log(fallos ? fallos + ' FALLOS' : 'Reglas: todo bien'); process.exit(fallos ? 1 : 0);
})();
