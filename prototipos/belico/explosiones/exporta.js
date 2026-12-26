// Se ejecuta en el visualizador (lo sirve exporta.py): Las Fuentes para la demo, sin los cráteres de serie, y todo en ruinas
// para sacar de ahí cada edificio cuando se derrumba. Los edificios ya dañados se quedan como estaban.
impactos = [];
const u16 = (...l) => { const b = new Uint8Array(new Uint16Array(l.flatMap(a => Array.from(a, v => v + 1))).buffer); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const mapaLimpio = paraJuego(), dueno = KS.slice(), estado = Array.from(EST), sombra = D['id-sombra'].map((s, p) => dueno[p] < 0 && s >= 0 && EST[s] !== 3 ? s : -1);
const png = a => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(new ImageData(a, W, H), 0, 0); return c.toDataURL('image/png'); };
const antes = { ...P }, est = EST.slice(), fu = fuegos, ruina = { noche: {} }, neutro = () => Object.assign(P, { desat: 0, contraste: 1, oscurecer: 0, tR: 1, tG: 1, tB: 1, vineta: 0, rojos: 0 });
EST.fill(3); fuegos = []; const pinta = () => { compone(); const a = new Uint8ClampedArray(base); for (let i = 3; i < a.length; i += 4) a[i] = 255; return png(a); };
noche = false; Object.assign(P, PALETAS.Original); ruina.dia = pinta(); const enRuina = KS.map((k, p) => k >= 0 ? k : D['id-escombro'][p]);
Object.assign(P, PALETAS['Óxido']); neutro(); ruina.diaSol = pinta();
forzarNieve = true; Object.assign(P, PALETAS.Ceniza); neutro(); ruina.diaNieve = pinta(); forzarNieve = false;
for (const [n, pal] of Object.entries(PALETAS)) { Object.assign(P, pal); noche = sinLuces = true; ruina.noche[n] = pinta(); noche = sinLuces = false; }
EST.set(est); fuegos = fu; Object.assign(P, antes); recompone();
export default await (await fetch('/demo', { method: 'POST', body: JSON.stringify({ ...mapaLimpio, ruina, ids: u16(dueno, enRuina, sombra), estado }) })).text();
