/* Sube el juego y el panel a la Pi: pruebas, copia, arranque y comprobación. Lo lanza «Actualizar la Pi.cmd».
   node pi/actualizar.mjs --ensayo   hace las pruebas y enseña lo que haría, sin tocar la Pi */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), PI = 'jorge@kosmodrom.local', SITIO = 'servicios/alguien-debe-morir', WEB = 'https://alguiendebemorir.com/', ENSAYO = process.argv.includes('--ensayo');
const PRUEBAS = [['prueba.js', '100'], ['prueba-red.js', '100'], ['prueba-muertos.js'], ['prueba-mapa.js'], ['prueba-tutorial.js', '100'], ['prueba-salas.js', '30'], ['prueba-estadisticas.js']];
const COPIA = ['-r', 'juego', 'pi/Dockerfile', 'pi/compose.yml', `${PI}:${SITIO}/`], VIGILA = ['servidor.js', 'estadisticas.js', 'estadisticas.html', 'sala.js', 'motor.js'];
/* en la Pi: arranca, espera a que responda, mira el panel y saca la huella de lo que corre de verdad */
const ARRANCA = `cd ${SITIO} && docker compose up -d --build && for i in $(seq 40); do curl -sf localhost:8841/salud >/dev/null && break; sleep 2; done; echo SALUD $(curl -s localhost:8841/salud); echo PANEL $(curl -s -o /dev/null -w %{http_code} localhost:8843/); docker exec alguien-debe-morir sha256sum ${VIGILA.join(' ')}`;
class Parado extends Error {}
/* sin process.exit: en Windows, Node revienta si se corta justo después de un fetch */
process.on('uncaughtException', e => { console.log(e instanceof Parado ? `\n  PARADO: ${e.message}` : e); process.exitCode = 1; });
const di = (t = '') => console.log(t), fuera = m => { throw new Parado(m); };
const salud = async () => { const r = await fetch(WEB + 'salud', { signal: AbortSignal.timeout(10000), headers: { connection: 'close' } }); if (!r.ok) throw Error('responde ' + r.status); return r.json(); };

di(`\n  Actualizar la Pi${ENSAYO ? ' (ensayo: no se toca nada)' : ''}\n\n  1. Pruebas`);
if (!existsSync(join(RAIZ, 'juego/mapas.js'))) fuera('falta juego/mapas.js; sin él la web se queda sin mapas.');
const mal = (await Promise.all(PRUEBAS.map(([f, ...a]) => new Promise(ok => {
  let t = ''; const p = spawn(process.execPath, [f, ...a], { cwd: join(RAIZ, 'juego'), timeout: 300000 }); for (const s of [p.stdout, p.stderr]) s.on('data', d => { t += d; });
  p.on('close', c => { di(`     ${c === 0 ? 'bien' : 'MAL '}  ${f}`); ok(c === 0 ? '' : `\n--- ${f}\n${t.trim().split('\n').slice(-12).join('\n')}`); });
})))).filter(Boolean);
if (mal.length) { di(mal.join('\n')); fuera('hay pruebas que fallan. No se ha subido nada.'); }

di('\n  2. Qué se sube: todo lo que hay en juego/');
const g = spawnSync('git', ['-c', 'core.quotepath=off', 'status', '--short', '--', 'juego', 'pi'], { cwd: RAIZ, encoding: 'utf8' }), sin = (g.stdout || '').trimEnd();
di(g.status !== 0 ? '     (no he podido mirar git)' : sin ? '     Con estos cambios sin guardar en git:\n' + sin.split('\n').map(l => '       ' + l).join('\n') : '     Todo está guardado en git.');
try { const s = await salud(); di(s.salas ? `     OJO: hay ${s.salas} ${s.salas === 1 ? 'sala abierta' : 'salas abiertas'}; al actualizar se ${s.salas === 1 ? 'pierde' : 'pierden'}.` : '     No hay ninguna sala abierta ahora.'); } catch (e) { di(`     La web no responde ahora mismo (${e.message}).`); }

if (ENSAYO) di(`\n  Haría esto:\n     scp ${COPIA.join(' ')}\n     ssh ${PI} "${ARRANCA}"\n\n  Ensayo terminado: no se ha subido nada.`);
else await publica();

async function publica() {
const rl = createInterface({ input: process.stdin, output: process.stdout }); const r = await rl.question('\n  Escribe SI para publicarlo en la web: ').catch(() => ''); rl.close();
if (!/^s[ií]$/i.test(r.trim())) fuera('no se ha subido nada.');

di('\n  3. Copiar a la Pi (puede pedir la contraseña de tu clave)');
if (spawnSync('scp', COPIA, { cwd: RAIZ, stdio: 'inherit' }).status !== 0) fuera('la copia no ha terminado. La web sigue con la versión de antes; vuelve a lanzarlo.');
di('\n  4. Construir y arrancar (tarda unos minutos)');
const s = spawnSync('ssh', [PI, ARRANCA], { cwd: RAIZ, stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8' }), t = s.stdout || '';
const huella = f => createHash('sha256').update(readFileSync(join(RAIZ, 'juego', f))).digest('hex');

di('\n  5. Comprobar');
const fallos = [], mira = (bien, que) => { di(`     ${bien ? 'bien' : 'MAL '}  ${que}`); if (!bien) fallos.push(que); };
mira(/SALUD .*"ok":true/.test(t), 'El juego arranca en la Pi'); mira(VIGILA.every(f => t.includes(`${huella(f)}  ${f}`)), 'Corre la versión de este PC'); mira(/PANEL 200/.test(t), 'El panel responde en la Pi');
let web = false; for (let i = 0; i < 6 && !web; i++) { try { web = (await salud()).ok === true; } catch { await new Promise(r => setTimeout(r, 5000)); } } mira(web, 'La web responde desde internet: ' + WEB);
if (fallos.length) { di(`\n  Para ver qué pasa:  ssh ${PI} "docker logs --tail 40 alguien-debe-morir"`); fuera('se ha subido, pero algo no está bien.'); }
di('\n  LISTO. Panel, con Tailscale encendido: http://kosmodrom:8843/');
}
