/* Sonido del juego: efectos y música de fondo en bucle con Web Audio (los datos, en sonido-datos.js).
   Los navegadores no dejan sonar nada hasta el primer toque: arranca() se llama en el primer pointerdown.
   El botón de la cabecera lo apaga o lo enciende, y se recuerda en este dispositivo. */
window.SONIDO = (() => {
  const D = window.SONIDO_DATOS || {};
  const VOL = { dado: .5, golpe: .8, herida: .8, mordisco: .8, muerte: .8, horda: .7, tablones: .8, barricada: .7, tuercas: .7, motor: .8, fase: .35, amanecer: .6, sirena: .4, ganar: .8, perder: .8 };
  const MUSICA = .3;
  let ctx = null, gEf, gMu, mus = null, musK = null;
  let on = localStorage.getItem('adm-sonido') !== 'no';
  const buf = {}, cargando = {};
  function aplica() {
    if (!ctx) return;
    const t = ctx.currentTime;
    gEf.gain.setTargetAtTime(on ? 1 : 0, t, .05);
    gMu.gain.setTargetAtTime(on ? MUSICA : 0, t, .3);
  }
  function arranca() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !Object.keys(D).length) return;
    ctx = new AC();
    gEf = ctx.createGain(); gMu = ctx.createGain(); gEf.gain.value = 0; gMu.gain.value = 0;
    gEf.connect(ctx.destination); gMu.connect(ctx.destination);
    aplica();
    if (musK) { const k = musK; musK = null; musica(k); }
  }
  function carga(k) {
    if (buf[k]) return Promise.resolve(buf[k]);
    if (!D[k] || !ctx) return Promise.resolve(null);
    return cargando[k] ??= fetch(D[k]).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => (buf[k] = b)).catch(() => null);
  }
  async function suena(k) {
    if (!on || !ctx) return;
    const b = await carga(k); if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    g.gain.value = VOL[k] ?? .7; s.buffer = b; s.connect(g).connect(gEf); s.start();
  }
  /* 'dia', 'noche' o null: cambia con un fundido. Sin contexto todavía, lo apunta para cuando arranque. */
  async function musica(k) {
    if (k === musK) return;
    musK = k; if (!ctx) return;
    const viejo = mus; mus = null;
    if (viejo) { viejo.g.gain.setTargetAtTime(0, ctx.currentTime, .6); setTimeout(() => { try { viejo.s.stop(); } catch {} }, 3000); }
    if (!k) return;
    const b = await carga('musica_' + k); if (!b || musK !== k || mus) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(gMu); s.start();
    g.gain.setTargetAtTime(1, ctx.currentTime, .8); mus = { s, g };
  }
  function pon(v) { on = v; localStorage.setItem('adm-sonido', v ? 'si' : 'no'); arranca(); aplica(); }
  document.addEventListener('pointerdown', arranca, { capture: true });
  document.addEventListener('keydown', arranca, { capture: true });
  return { arranca, suena, musica, pon, get on() { return on; } };
})();
