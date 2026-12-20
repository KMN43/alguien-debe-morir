// Prepara www/ para la app de Windows: la portada de la app (como la APK), el anfitrión del PC y el juego tal cual.
//   node build-www.mjs
import { cpSync, mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url)), WWW = join(AQUI, 'www'), JUEGO = join(AQUI, '..', 'juego'), APP = join(AQUI, '..', 'app');
// los mismos archivos que sirve servidor.js y que lleva la APK (sin las pruebas)
const ARCHIVOS = ['index.html', 'estilo.js', 'fuente.js', 'caras.js', 'mapas.js', 'mapa.js', 'arte.js', 'motor.js', 'pantalla.js', 'sala.js', 'sonido.js', 'sonido-datos.js'];

rmSync(WWW, { recursive: true, force: true });
mkdirSync(join(WWW, 'juego'), { recursive: true }); mkdirSync(join(WWW, 'vendor'));
for (const f of ARCHIVOS) {
  if (!existsSync(join(JUEGO, f))) throw new Error(`Falta juego/${f}`);
  cpSync(join(JUEGO, f), join(WWW, 'juego', f));
}
for (const f of ['app.css', 'app.js', 'logo.png']) cpSync(join(APP, 'src', f), join(WWW, f));
cpSync(join(AQUI, 'src', 'anfitrion.html'), join(WWW, 'anfitrion.html'));
cpSync(join(APP, 'node_modules/qrcode-generator/qrcode.js'), join(WWW, 'vendor', 'qrcode.js'));
// la portada de la APK, con los textos del ordenador
let inicio = readFileSync(join(APP, 'src', 'index.html'), 'utf8');
const cambia = (a, b) => { if (!inicio.includes(a)) throw new Error('No encuentro en la portada: ' + a); inicio = inicio.replace(a, b); };
cambia('Este móvil hace de anfitrión: tus amigos se conectan a su zona wifi y juegan desde el navegador, sin instalar nada.',
  'Este ordenador hace de anfitrión: tus amigos se conectan al mismo wifi y juegan desde el navegador del móvil, sin instalar nada.');
cambia('href="juego/index.html?tactil"', 'href="juego/index.html"');
cambia('<script src="capacitor.js"></script>\n', '');
writeFileSync(join(WWW, 'index.html'), inicio);
const VERSION = JSON.parse(readFileSync(join(AQUI, 'package.json'), 'utf8')).version;   // la usa «Buscar actualización»
writeFileSync(join(WWW, 'version.js'), `window.APP_VERSION = '${VERSION}';\n`);
console.log('www/ listo · versión ' + VERSION);
