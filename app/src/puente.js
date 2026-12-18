/* Une la sala (sala.js) con el servidor HTTP nativo del móvil anfitrión (ServidorSala.java).
   El servidor nativo solo mueve bytes: cada petición a /api/... y cada canal de eventos llega aquí, y aquí se decide.
   nativo = { on(evento, f), responder(id, estado, json), escribir(canal, texto), cerrar(canal) } */
(function (raiz) {
function enlazaSala(sala, nativo) {
  const canales = new Map();
  nativo.on('peticion', ({ id, ruta, cuerpo }) => {
    let b = {}; try { b = JSON.parse(cuerpo || '{}'); } catch {}
    let r; try { r = sala.api(ruta, b); } catch (e) { console.error(e); r = { error: 'fallo' }; }
    nativo.responder(id, r == null ? 404 : 200, JSON.stringify(r ?? { error: 'no existe' }));
  });
  nativo.on('canal', ({ canal, t, desde }) => {
    if (!sala.api('hola', { t }).ok) return nativo.cerrar(canal);
    const c = { write: s => nativo.escribir(canal, s) };
    canales.set(canal, c); sala.conecta(c, t, desde);
  });
  nativo.on('cierre', ({ canal }) => { const c = canales.get(canal); if (c) { canales.delete(canal); sala.cierra(c); } });
}
if (typeof module === 'object' && module.exports) module.exports = enlazaSala; else raiz.enlazaSala = enlazaSala;
})(typeof window !== 'undefined' ? window : globalThis);
