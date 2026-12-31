/* La sala de una partida en red: quién está, la partida y los bots, y qué le llega a cada móvil.
   La usan servidor.js (el ordenador, con Node) y anfitrion.html (el móvil anfitrión, dentro de la app).
   semilla: de dónde sale el azar de cada partida; con varias salas no vale la hora, que se puede repetir y adivinar.
   Una conexión es cualquier cosa con write(texto): un res de Node o un canal del servidor de Android. */
(function (raiz) {
/* apunta(suceso, números): para las estadísticas del servidor. llave: la tiene el navegador que creó la sala, y quien entra con ella
   manda. Las apps no pasan ninguna de las dos: allí quien crea la partida es siempre el primero en entrar */
function crearSala(A, ficha, semilla = Date.now, apunta = () => {}, llave = null) {
  const sala = { estado: 'espera', n: 4, mapa: 'barrio', estilo: 'Original', gente: [], gid: 0, fuegos: 0 };   // fuegos: semilla visual de los incendios del mapa
  let G = null;
  const quien = t => t ? sala.gente.find(h => h.t === t) : undefined;
  /* manda quien creó la sala; mientras no esté, quien entró primero de los que siguen conectados */
  const anfitrion = () => sala.gente.find(h => h.dueno && h.conns.size) || sala.gente.find(h => h.conns.size) || sala.gente[0];
  const resumen = h => ({ k: 'sala', estado: sala.estado, n: sala.n, mapa: sala.mapa, estilo: sala.estilo, fuegos: sala.fuegos, gid: sala.gid, anfitrion: anfitrion() === h, dueno: !!anfitrion()?.dueno, yo: sala.gente.indexOf(h),
    gente: sala.gente.map(x => ({ of: x.of, yo: x === h, conectado: x.conns.size > 0 })) });
  const avisaSala = () => { for (const h of sala.gente) escribe(h, resumen(h)); };
  function escribe(h, m) { const s = `data: ${JSON.stringify(m)}\n\n`; for (const c of h.conns) c.write(s); }
  /* para quien se reconecte se guarda el texto, no el objeto: ocupa varias veces menos. Devuelve lo guardado */
  function manda(h, m) { m.seq = h.log.length; m.gid = sala.gid; m.yo = h.asiento; const x = { seq: m.seq, hecho: !!m.hecho, txt: JSON.stringify(m) }; h.log.push(x); for (const c of h.conns) c.write(`id: ${x.seq}\ndata: ${x.txt}\n\n`); return x; }
  const repite = (c, x) => c.write(`id: ${x.seq}\ndata: ${x.hecho ? x.txt.slice(0, -1) + ',"hecho":true}' : x.txt}\n\n`);
  const espera = (h, m) => new Promise(res => { const x = manda(h, m); h.esperas.set(x.seq, v => { x.hecho = true; res(v); }); });
  /* lo que llega en directo (recuentos, listos): no se espera a nadie ni se guarda para repetir */
  const enDirecto = (h, m) => escribe(h, { ...m, gid: sala.gid });

  /* ---------- la partida ---------- */
  const entero = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
  function sanea(p, t, v, a) {
    const ia = () => A.IA[t](G, p, ...a), J = G.n, carta = c => typeof c === 'string' && !!A.CARTAS[c];
    switch (t) {
      case 'dia': return v && typeof v === 'object' && (v.l == null || entero(v.l, A.LUGARES.length)) && (v.j == null || entero(v.j, J)) ? v : null;
      case 'sonsacar': case 'curar': return entero(v, J) && (t === 'sonsacar' || G.jug[v].inf) ? v : null;
      case 'pedir': case 'trato': return v === true;
      case 'voto': { const q = [...new Set(v?.quien || [])].filter(j => entero(j, J) && G.jug[j].vivo); return v && entero(v.l, A.LUGARES.length) && q.length === a[0] ? { l: v.l, quien: q } : ia(); }
      case 'aportar': if (v && Array.isArray(v.huida)) return { cs: Array.isArray(v.cs) ? v.cs.filter(carta) : [], huida: v.huida.filter(j => entero(j, J)) };
      /* falls through */
      case 'pelea': return Array.isArray(v) ? v.filter(carta) : [];
      case 'elegir': return entero(v, a[0].length) ? v : 0;
      case 'declarar': return ['verdad', 'nada', 'armas'].includes(v) ? v : 'verdad';
      case 'expulsar': return entero(v, J) && G.jug[v].vivo && v !== p.i && v !== G.garantia && (!a[0] || a[0].includes(v)) ? v : ia();
    }
    return ia();
  }
  async function partida() {
    sala.estado = 'juego'; sala.gid++;
    sala.fuegos = Math.floor(Math.random() * 2 ** 32);   // va a todos los móviles: nunca la semilla del motor, que delataría cartas
    const gente = sala.gente, gid = sala.gid;
    G = A.nueva({ n: sala.n, humanos: gente.map(h => h.of), semilla: semilla() }); G.suceso = A.SUCESOS[9];
    gente.forEach((h, i) => { h.asiento = i; h.log = []; h.esperas = new Map(); h.abiertas = new Map(); });
    apunta('empieza', { g: gente.length, n: sala.n, mapa: sala.mapa, estilo: sala.estilo, of: gente.map(h => G.jug[h.asiento].of) });
    avisaSala();
    const sigue = () => { if (sala.gid !== gid) throw Error('partida terminada'); };
    /* quien tiene una pregunta abierta recibe los avisos sin que se le espere: así las fases a la vez no se atascan.
       A los muertos tampoco se les espera: miran la partida, que sigue sin ellos */
    const ui = sala.ui = {
      async ev(t, d) { sigue(); await Promise.all(gente.map(h => { const m = { k: 'ev', t, d: A.redacta(G, t, d, h.asiento), v: A.vista(G, h.asiento, t === 'fin') }; if (h.abiertas.size) { m.lado = true; manda(h, m); return null; } if (!G.jug[h.asiento].vivo) { m.mira = true; manda(h, m); return null; } return espera(h, m); })); },
      async pide(p, t, ...a) {
        sigue(); const h = gente[p.i];
        /* a los demás no se les dice a quién se espera (delataría quién puede robar) */
        for (const o of gente) if (o !== h && !o.abiertas.size) manda(o, { k: 'espera', v: A.vista(G, o.asiento), hecho: true });
        const m = { k: 'pide', t, a: A.ser(G, a), v: A.vista(G, p.i) }, pr = espera(h, m); h.abiertas.set(m.seq, t);
        const v = await pr; h.abiertas.delete(m.seq); sigue();
        return sanea(p, t, v, a);
      },
      vivo(t, d) { for (const h of gente) enDirecto(h, { k: 'vivo', t, d }); },
      /* el vehículo ya está completo: se cierra la preparación de quien siga con ella */
      corta() { for (const h of gente) for (const [seq, t] of h.abiertas) if (t === 'dia') { enDirecto(h, { k: 'cierra', seq }); h.esperas.get(seq)?.(null); h.esperas.delete(seq); } },
    };
    try { await ui.ev('inicio', {}); await A.jugar(G, ui); if (sala.gid === gid) { sala.estado = 'fin'; const suyos = G.jug.slice(0, gente.length); apunta('fin', { fin: G.fin.tipo, noches: G.noche, esc: suyos.filter(p => G.fin.dentro.includes(p.i)).length, ganan: suyos.filter(p => p.gana).length }); avisaSala(); } }
    catch (e) { if (sala.gid === gid) console.error(e); }
  }
  const aMedias = () => { if (sala.estado === 'juego') apunta('deja', { noches: G.noche, fase: G.fase || 'amanecer' }); };
  function vuelveASala() { aMedias(); sala.estado = 'espera'; sala.gid++; G = null; sala.ui = null; sala.gente = sala.gente.filter(h => h.conns.size); for (const h of sala.gente) { h.log = []; h.esperas = new Map(); } avisaSala(); }
  const libre = (of, yo) => entero(of, 6) && !sala.gente.some(h => h !== yo && h.of === of) ? of : null;

  /* ---------- api ---------- */
  const API = {
    hola: (b, h) => ({ ok: !!h, estado: sala.estado }),
    unirse(b) {
      if (sala.estado !== 'espera') return { error: 'Hay una partida en marcha. Espera a que acabe.' };
      if (sala.gente.length >= 6) return { error: 'La sala está llena.' };
      const h = { t: ficha(), dueno: !!llave && b.k === llave, of: libre(b.of), conns: new Set(), log: [], esperas: new Map() };
      sala.gente.push(h); sala.n = Math.max(sala.n, sala.gente.length, 3); apunta('entra'); avisaSala(); return { t: h.t };
    },
    sala(b, h) {
      if (!h || sala.estado !== 'espera') return {};
      if ('of' in b) h.of = b.of == null ? null : libre(b.of, h);
      if (anfitrion() === h) { if ([3, 4, 5, 6].includes(b.n)) sala.n = Math.max(b.n, sala.gente.length); if (['barrio', 'el-gancho', 'actur', 'inventada'].includes(b.mapa)) sala.mapa = b.mapa; if (['Original', 'Ceniza', 'Óxido', 'Enfermizo'].includes(b.estilo)) sala.estilo = b.estilo; }
      avisaSala(); return {};
    },
    empezar(b, h) { if (anfitrion() === h && sala.estado === 'espera') { sala.gente = sala.gente.filter(x => x.conns.size); partida(); } return {}; },
    resp(b, h) { const f = h?.esperas.get(b.seq); if (f) { h.esperas.delete(b.seq); f(b.v); } return {}; },
    /* el voto mientras se elige, para el recuento en directo */
    provisional(b, h) { if (h && h.abiertas?.get(b.seq) === 'voto') sala.ui?.alVotar?.(h.asiento, b.v); return {}; },
    /* curarse o poner una pieza fuera de turno */
    libre(b, h) { if (!h || sala.estado !== 'juego' || !sala.ui?.libre) return { ok: false }; const x = b.x && typeof b.x === 'object' ? { a: String(b.x.a), c: String(b.x.c), j: entero(b.x.j, G?.n ?? 0) ? b.x.j : null } : null; sala.ui.libre(h.asiento, x).catch(() => {}); return { ok: true }; },
    otra(b, h) { if (h && sala.estado === 'fin') vuelveASala(); return {}; },
    terminar() { if (sala.estado !== 'espera') vuelveASala(); return {}; },
    irse(b, h) { if (h && sala.estado === 'espera') { sala.gente.splice(sala.gente.indexOf(h), 1); avisaSala(); } return {}; },
    estado: () => ({ estado: sala.estado, gente: sala.gente.map(h => ({ of: h.of, conectado: h.conns.size > 0 })), n: sala.n }),
  };

  return {
    /* la sala se borra: si había partida, se quedó a medias */
    caduca: aMedias,
    /* una llamada a /api/<ruta> con su cuerpo ya leído; null si la ruta no existe */
    api(ruta, b) { const f = API[ruta]; if (!f) return null; b = b && typeof b === 'object' ? b : {}; return f(b, quien(b.t)); },
    /* abre el canal de eventos de la ficha t; false si nadie tiene esa ficha */
    conecta(c, t, desde) {
      const h = quien(t); if (!h) return false;
      h.conns.add(c); c.h = h; clearTimeout(h.adios);
      escribe(h, resumen(h)); avisaSala();
      for (const m of h.log) if (m.seq > desde) repite(c, m);
      return true;
    },
    cierra(c) {
      const h = c.h; if (!h || !h.conns.delete(c)) return; avisaSala();
      /* quien cierra el móvil en la sala de espera y no vuelve, sale de ella; en partida se le espera */
      if (!h.conns.size) h.adios = setTimeout(() => { if (!h.conns.size && sala.estado === 'espera' && sala.gente.includes(h)) { sala.gente.splice(sala.gente.indexOf(h), 1); avisaSala(); } }, 20000);
    },
  };
}
if (typeof module === 'object' && module.exports) module.exports = crearSala; else raiz.crearSala = crearSala;
})(typeof window !== 'undefined' ? window : globalThis);
