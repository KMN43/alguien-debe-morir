/* Las matemáticas del juego bélico (propuesta), simuladas.
   node sim.js > datos.json   → las cifras que dibuja explicacion.html
   Todo son reglas de prueba: cambia REGLAS y vuelve a ejecutar. */
'use strict';

const REGLAS = {
  dificultad: { facil: 6, normal: 8, dificil: 10 },
  huella: { radio: 2, inhibidor: 2, dron: 1, movil: 1, generador: 1, bajaAlAmanecer: 2, max: 10 },
  localizar: H => Math.min(1, (H / 10) ** 1.6),          // prob. de que la artillería te encuentre esta noche
  proyectiles: H => (H >= 7 ? 2 : 1),                     // dados de proyectiles: 1d6 o 2d6
  aciertoProyectil: 1 / 3,
  fpv: { base: 7, interferencia: -2, confirmado: +2 },    // 2d6 + mod ≥ 7
  osintVida: 8,                                           // horas: la mitad de pistas siguen valiendo a las 8·ln2 ≈ 5,5 h
  estres: { max: 6, quiebre: { huye: 2, bloqueo: 2, rehace: 2 } },
  karma: { min: -10, max: 10 },
  favorable: k => Math.max(0.1, Math.min(0.9, 0.45 + k / 25)),
  hostil: k => Math.max(0.05, Math.min(0.8, 0.30 - k / 30)),
  asalto: n => 4 + 1.3 * n,                               // fuerza media del asalto la noche n (más 1d6)
};

/* ---------- utilidades ---------- */
let semilla = 20261220;
const rnd = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 2 ** 32; };
const d6 = () => 1 + Math.floor(rnd() * 6);
const r2 = x => Math.round(x * 1000) / 1000;
// P(2d6 ≥ t) exacta
const p2d6 = t => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b >= t) c++; return c / 36; };

const D = { reglas: { dificultad: REGLAS.dificultad, huella: REGLAS.huella, fpv: REGLAS.fpv, osintVida: REGLAS.osintVida } };

/* 1. La tirada: 2d6 + modificador ≥ dificultad */
D.tirada = Array.from({ length: 11 }, (_, i) => ({ t: i + 2, p: r2(p2d6(i + 2)) }));

/* 2. Huella electrónica → que te localicen y cuánto daño cae */
D.huella = Array.from({ length: 11 }, (_, H) => {
  const pl = REGLAS.localizar(H), dados = REGLAS.proyectiles(H);
  return { H, localizar: r2(pl), impactos: r2(pl * dados * 3.5 * REGLAS.aciertoProyectil) };
});

/* 3. Dron FPV: acierto según la situación */
D.fpv = [
  ['Con interferencia', REGLAS.fpv.interferencia], ['Normal', 0], ['Objetivo confirmado', REGLAS.fpv.confirmado],
  ['Confirmado y con interferencia', REGLAS.fpv.confirmado + REGLAS.fpv.interferencia],
].map(([n, m]) => ({ n, p: r2(p2d6(REGLAS.fpv.base - m)) }));

/* 4. OSINT: una foto de hace t horas, ¿siguen allí? */
D.osint = Array.from({ length: 25 }, (_, t) => ({ t, p: r2(Math.exp(-t / REGLAS.osintVida)) }));

/* 5. Estrés: días hasta que alguien de 4 se quiebra, con y sin descanso */
function estres(descansa) {
  const dias = [];
  for (let s = 0; s < 20000; s++) {
    const e = [0, 0, 0, 0]; let d = 0;
    for (; d < 30; d++) {
      for (let i = 0; i < 4; i++) {
        const r = rnd();
        e[i] += r < 0.35 ? 1 : r < 0.5 ? 2 : r < 0.55 ? 3 : 0;   // suceso del día
        if (descansa && d % 3 === 2) e[i] = Math.max(0, e[i] - 2); // un día de cada tres, descanso
      }
      if (e.some(x => x >= REGLAS.estres.max)) break;
    }
    dias.push(d + 1);
  }
  return Array.from({ length: 15 }, (_, i) => ({ d: i + 1, p: r2(dias.filter(x => x <= i + 1).length / dias.length) }));
}
D.estres = { sin: estres(false), con: estres(true) };

/* 6. Karma: qué sale del mazo de sucesos */
D.karma = Array.from({ length: 21 }, (_, i) => {
  const k = i - 10, f = REGLAS.favorable(k), h = REGLAS.hostil(k), n = Math.max(0, 1 - f - h), s = f + h + n;
  return { k, favorable: r2(f / s), neutro: r2(n / s), hostil: r2(h / s) };
});
D.decisiones = [
  ['Llevarse a los civiles', +2, '−2 comida, +1 día'], ['Dejarles comida', +1, '−1 comida'], ['Seguir sin mirar', -1, 'nada'],
  ['Usar su casa de parapeto', -3, '+2 defensa'], ['Saquear la farmacia', -1, '+2 vendas'], ['Entregar al prisionero', +1, '−1 munición'], ['Rematar al prisionero', -4, 'nada'],
].map(([n, k, coste]) => ({ n, k, coste }));

/* 7. Marcha de A a B: cuatro tramos y tres formas de hacerla */
const TRAMOS = [
  { n: 'Casas de las Mejanas', exp: 1 }, { n: 'Avenida Santa Ana', exp: 2 },
  { n: 'Campo abierto', exp: 3 }, { n: 'Camino de la Alfranca', exp: 2 },
];
function marcha({ noche, reco, rapido }) {
  let llegan = 0, vivos = 0; const porTramo = TRAMOS.map(() => 0);
  for (let s = 0; s < 20000; s++) {
    let gente = 4, H = 2;
    TRAMOS.forEach((t, i) => {
      if (gente <= 0) return;
      let riesgo = 0.16 * t.exp * (noche ? 0.85 : 1.25) * (1 + H / 10) * (rapido ? 1.4 : 1);
      if (reco) { riesgo *= 0.65; H += 2 * REGLAS.huella.dron; }
      if (rnd() < riesgo) gente -= rnd() < 0.5 ? 1 : 2;        // emboscada, mina o dron enemigo
      porTramo[i] += Math.max(0, gente);
    });
    if (gente > 0) { llegan++; vivos += gente; }
  }
  return { llegan: r2(llegan / 20000), vivosMedia: r2(vivos / Math.max(1, llegan)), porTramo: porTramo.map(x => r2(x / 20000)), dias: (noche ? 2 : 1) + (rapido ? 0 : 1) };
}
D.marcha = {
  tramos: TRAMOS.map(t => t.n),
  formas: [
    ['De día y deprisa', { noche: false, reco: false, rapido: true }],
    ['De noche', { noche: true, reco: false, rapido: false }],
    ['De noche con dron de reconocimiento', { noche: true, reco: true, rapido: false }],
  ].map(([n, o]) => ({ n, ...marcha(o) })),
};

/* 8. Defender la posición: el asalto crece cada noche */
D.defensa = Array.from({ length: 10 }, (_, i) => {
  const n = i + 1, f = REGLAS.asalto(n);
  let caen = 0;
  for (let s = 0; s < 20000; s++) { const asalto = f + d6(), def = 6 + Math.min(n, 5) * 1 + d6(); if (asalto > def) caen++; }
  return { n, asalto: r2(f + 3.5), defensa: r2(6 + Math.min(n, 5) + 3.5), perder: r2(caen / 20000) };
});

/* 9. Partida entera (muy simplificada): defender 7 noches gastando huella o no */
function partida(ruido) {           // ruido = huella que generas cada día (0-6)
  let gana = 0;
  for (let s = 0; s < 20000; s++) {
    let vida = 10, H = 0, ok = true;
    for (let n = 1; n <= 7; n++) {
      H = Math.min(10, Math.max(0, H - REGLAS.huella.bajaAlAmanecer) + ruido);
      const bonus = Math.min(ruido, 4) * 0.9;          // drones, radio e inteligencia defienden, hasta un tope
      if (rnd() < REGLAS.localizar(H)) { const dados = REGLAS.proyectiles(H); for (let k = 0; k < dados; k++) if (rnd() < REGLAS.aciertoProyectil * 2) vida -= d6() > 3 ? 2 : 1; }
      if (REGLAS.asalto(n) + d6() > 6 + Math.min(n, 5) + bonus + d6()) vida -= 3;
      if (vida <= 0) { ok = false; break; }
    }
    if (ok) gana++;
  }
  return r2(gana / 20000);
}
D.partida = Array.from({ length: 7 }, (_, r) => ({ ruido: r, gana: partida(r) }));

/* 10. Infiltración: cuatro por separado, reunirse tras las líneas */
const FRANJAS = [['Anochecer', 1], ['Medianoche', 0], ['Madrugada', -2], ['Amanecer', 2]];
const TERRENO = {
  campo: [ // [nombre, vigilancia, fases que cuesta]
    ['Soto del Ebro', 4, 2], ['Campo abierto', 8, 1], ['Camino', 9, 1], ['Casas', 5, 1],
  ],
  ciudad: [
    ['Calle', 8, 1], ['De casa en casa', 4, 2], ['Sótanos', 3, 3, 0.25], ['Tejados', 6, 1],
  ],
};
// Una persona cruza 3 tramos del terreno elegido. Cada tramo: 2d6 + sigilo(1) ≥ vigilancia + franja + alerta.
// Si falla: detectado, alerta +1 para todos; 50 % se esconde (pierde 1 fase), 30 % huye (sigue, +1 alerta), 20 % capturado.
// Civiles en ciudad: en casas/calle, 1 de cada 6 tramos alguien publica una foto (alerta +1).
function infiltra({ entorno, ruta, franja, espera, solo }) {
  const [_, vig, coste, perderse = 0] = TERRENO[entorno][ruta];
  let reunidos4 = 0, media = 0, capturados = 0, alertaMedia = 0;
  const N = 20000;
  for (let s = 0; s < N; s++) {
    let alerta = 0; const llegada = [];
    for (let j = 0; j < 4; j++) {
      let t = franja, preso = false;
      for (let k = 0; k < 3 && !preso; k++) {
        const f = FRANJAS[Math.min(3, Math.floor(t))][1];
        if (entorno === 'ciudad' && (ruta === 0 || ruta === 1) && rnd() < 1 / 6) alerta++;
        if (d6() + d6() + 1 < vig + f + alerta) {
          alerta++; const r = rnd();
          if (r < 0.2) preso = true; else if (r < 0.7) t += 1; else alerta++;
        }
        t += coste / 2;   // cada fase de terreno es media franja
        if (rnd() < perderse) t += 0.5;   // en los sótanos te pierdes
      }
      if (preso) capturados++; else llegada.push(t);
    }
    // el punto de reunión espera «espera» franjas desde la primera llegada; cada franja de espera, patrulla
    if (llegada.length) {
      const t0 = Math.min(...llegada); let ok = llegada.filter(t => t <= t0 + espera).length;
      for (let w = 0; w < espera * 2; w++) if (rnd() < 0.05 * (1 + alerta / 3)) { ok = 0; break; }
      if (ok === 4) reunidos4++; media += ok;
    }
    alertaMedia += alerta;
  }
  return { cuatro: r2(reunidos4 / N), media: r2(media / N), capturados: r2(capturados / N / 4), alerta: r2(alertaMedia / N) };
}
D.infiltracion = {
  franjas: FRANJAS.map(f => f[0]),
  terreno: Object.fromEntries(Object.entries(TERRENO).map(([k, v]) => [k, v.map(t => ({ n: t[0], vig: t[1], coste: t[2] }))])),
  porFranja: ['campo', 'ciudad'].map(e => ({ entorno: e, v: FRANJAS.map((_, fi) => infiltra({ entorno: e, ruta: e === 'campo' ? 0 : 1, franja: fi, espera: 1 }).cuatro) })),
  porRuta: ['campo', 'ciudad'].flatMap(e => TERRENO[e].map((t, ri) => ({ entorno: e, n: t[0], ...infiltra({ entorno: e, ruta: ri, franja: 2, espera: 1 }) }))),
  porEspera: [0, 1, 2, 3, 4].map(w => ({ espera: w, cuatro: infiltra({ entorno: 'ciudad', ruta: 1, franja: 1, espera: w }).cuatro })),
};

process.stdout.write(JSON.stringify(D, null, 1));
