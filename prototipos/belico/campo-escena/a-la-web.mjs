// Lleva el sandbox a la web como «Last Known Position» (/proyectos/last-known-position):  node a-la-web.mjs
// Copia a juego/web/ los módulos de aquí (lkp-*.js) y de ../vegetacion (lkp-campo-*.js) que usa pantalla.js, con las rutas cambiadas. Son copias: se edita aquí y se vuelve a lanzar.
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(AQUI, '../../..'), WEB = path.join(RAIZ, 'juego/web'), CAMPO = path.join(AQUI, '../vegetacion');
const DE = /(\bfrom\s*|\bimport\s*\(?\s*)'([^']+\.js)'/g, donde = (r, de) => r.startsWith('/juego/') ? path.join(RAIZ, r) : path.resolve(path.dirname(de), r);
const nombre = f => { const d = path.dirname(f), b = path.basename(f); if (d === WEB) return b; if (d === AQUI) return 'lkp-' + b; if (d === path.resolve(CAMPO)) return 'lkp-campo-' + b; throw Error('fuera de sitio: ' + f); };
const cola = new Set([path.join(AQUI, 'pantalla.js')]), sale = new Map();
for (const f of cola) { if (path.dirname(f) === WEB) continue; sale.set(nombre(f), readFileSync(f, 'utf8').replace(DE, (m, a, r) => { const g = donde(r, f); cola.add(g); return `${a}'./${nombre(g)}'`; }).replaceAll('/juego/web/', '/web/')); }
let html = readFileSync(path.join(AQUI, 'index.html'), 'utf8'); const cambia = (a, b) => { if (html.split(a).length !== 2) throw Error('index.html: no está una vez ' + a); html = html.replace(a, () => b); };
cambia('<title>Campo y escena</title>', '<title>Last Known Position · Otros proyectos</title><meta name="description" content="Un campo de batalla en pixel art: coloca vehículos, cava trincheras, dispara y prende fuego a la hierba.">');
cambia('href="data:,"', 'href="/web/icono-lkp.png"'); cambia('src="/juego/fuente.js"', 'src="/fuente.js"'); cambia('href="../vegetacion/index.html"', 'href="/proyectos"'); cambia('<script type="module" src="pantalla.js">', '<script type="importmap">/*MODULOS*/</script>\n<script type="module" src="/web/lkp-pantalla.js">');
for (const f of readdirSync(WEB)) if (/^lkp-.*\.js$/.test(f) && !sale.has(f)) unlinkSync(path.join(WEB, f));
for (const [f, s] of sale) { if (/\.\.\/|\/juego\//.test(s.replace(/\/\/.*$/gm, ''))) throw Error(f + ' pide algo de fuera de la web'); writeFileSync(path.join(WEB, f), s); } writeFileSync(path.join(WEB, 'last-known-position.html'), html); console.log(sale.size, 'módulos:', [...sale.keys()].join(' '));
