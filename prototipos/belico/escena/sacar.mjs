// Imágenes del boceto, sacadas de los motores de verdad. node sacar.mjs, y abrir http://localhost:8857/prototipos/belico/escena/sacar.html
// Solo sirve el proyecto y guarda en img/ lo que manda sacar.html.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, '../../..'), TIPO = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.css': 'text/css' };
http.createServer((q, r) => { const u = new URL(q.url, 'http://x');
  if (q.method === 'POST') { const n = path.basename(u.pathname); if (!/^[\w-]+\.(png|js)$/.test(n)) return r.writeHead(400).end(); const l = []; q.on('data', c => l.push(c)).on('end', () => { fs.writeFileSync(path.join(AQUI, 'img', n), Buffer.concat(l)); r.end('ok'); }); return; }
  const f = path.resolve(RAIZ, '.' + decodeURIComponent(u.pathname)); if (!f.startsWith(RAIZ + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(8857, '127.0.0.1', () => console.log('http://localhost:8857/prototipos/belico/escena/sacar.html'));
