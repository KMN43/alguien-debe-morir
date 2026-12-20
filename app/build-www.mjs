// Prepara www/ para Capacitor: el juego tal cual en www/juego/ y las pantallas de la app (inicio y anfitrión).
//   node build-www.mjs
import { cpSync, mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url)), WWW = join(AQUI, 'www'), JUEGO = join(AQUI, '..', 'juego');
// los mismos archivos que sirve servidor.js (sin las pruebas)
const ARCHIVOS = ['index.html', 'estilo.js', 'fuente.js', 'caras.js', 'mapas.js', 'mapa.js', 'arte.js', 'motor.js', 'pantalla.js', 'sala.js', 'sonido.js', 'sonido-datos.js'];

rmSync(WWW, { recursive: true, force: true });
mkdirSync(join(WWW, 'juego'), { recursive: true }); mkdirSync(join(WWW, 'vendor'));
for (const f of ARCHIVOS) {
  if (!existsSync(join(JUEGO, f))) throw new Error(`Falta juego/${f}`);
  cpSync(join(JUEGO, f), join(WWW, 'juego', f));
}
for (const f of ['index.html', 'anfitrion.html', 'app.css', 'app.js', 'puente.js', 'logo.png']) cpSync(join(AQUI, 'src', f), join(WWW, f));
cpSync(join(AQUI, 'node_modules/@capacitor/core/dist/capacitor.js'), join(WWW, 'capacitor.js'));
cpSync(join(AQUI, 'node_modules/qrcode-generator/qrcode.js'), join(WWW, 'vendor', 'qrcode.js'));
const VERSION = JSON.parse(readFileSync(join(AQUI, 'package.json'), 'utf8')).version;   // la usa «Buscar actualización»
writeFileSync(join(WWW, 'version.js'), `window.APP_VERSION = '${VERSION}';\n`);
console.log('www/ listo · versión ' + VERSION);
