// Publica una versión nueva de la app en GitHub Releases (como BiblioScan). Solo cuando Jorge lo confirme.
//
//   npm.cmd run release                 → sube el último número (0.1.0 → 0.1.1)
//   npm.cmd run release -- minor        → 0.1.1 → 0.2.0   (o "major", o una versión exacta: 1.0.0)
//   npm.cmd run release -- minor --notes "Mapa nuevo"
//
// Qué hace: sube la versión (package.json y versionCode/versionName de Android), compila la APK firmada con la clave
// de BiblioScan, la copia a ../Alguien debe morir.apk, hace commit y etiqueta vX.Y.Z, los sube y crea la
// Release en GitHub (KMN43/alguien-debe-morir) con la APK y el instalador de Windows (../pc, Electron). Las apps instaladas la verán en «Buscar actualización».
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, '..'), REPO = 'KMN43/alguien-debe-morir';
const run = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', cwd: AQUI, ...opts });
const out = cmd => execSync(cmd, { cwd: AQUI, encoding: 'utf8' }).trim();
const falla = msg => { console.error('\n✗ ' + msg); process.exit(1); };

const args = process.argv.slice(2), ni = args.indexOf('--notes');
const notas = ni >= 0 ? args.splice(ni, 2)[1] : '';
const tipo = args[0] || 'patch';

if (out('git status --porcelain')) falla('Hay cambios sin guardar en git. Haz commit primero.');
if (!existsSync(join(RAIZ, '..', 'mobile', 'keystore.properties'))) falla('Falta mobile/keystore.properties: sin la clave, la APK no se instalaría encima de la anterior.');
const GH = ['gh', 'C:\\Program Files\\GitHub CLI\\gh.exe'].find(g => { try { execSync(`"${g}" --version`, { stdio: 'ignore' }); return true; } catch { return false; } });
if (!GH) falla('No encuentro la CLI de GitHub (gh).');
try { execSync(`"${GH}" repo view ${REPO} --json name`, { stdio: 'ignore' }); } catch { falla(`No existe el repositorio ${REPO} en GitHub (o gh no tiene sesión).`); }
const env = { ...process.env };
if (!env.JAVA_HOME || !existsSync(env.JAVA_HOME)) {
  const base = 'C:\\Program Files\\Microsoft', jdk = existsSync(base) && readdirSync(base).filter(d => /^jdk-21/.test(d)).sort().pop();
  if (!jdk) falla('No encuentro Java 21 (JAVA_HOME).');
  env.JAVA_HOME = join(base, jdk);
}

const pkgRuta = join(AQUI, 'package.json'), pkg = JSON.parse(readFileSync(pkgRuta, 'utf8'));
const [ma, mi, pa] = pkg.version.split('.').map(Number);
const version = /^\d+\.\d+\.\d+$/.test(tipo) ? tipo
  : tipo === 'major' ? `${ma + 1}.0.0` : tipo === 'minor' ? `${ma}.${mi + 1}.0` : tipo === 'patch' ? `${ma}.${mi}.${pa + 1}` : falla(`Versión no válida: ${tipo}`);
const tag = 'v' + version;
if (out(`git tag -l ${tag}`)) falla(`La etiqueta ${tag} ya existe.`);
const gradleRuta = join(AQUI, 'android', 'app', 'build.gradle');
let gradle = readFileSync(gradleRuta, 'utf8');
const code = Number((gradle.match(/versionCode (\d+)/) || [])[1] || 0) + 1;
gradle = gradle.replace(/versionCode \d+/, `versionCode ${code}`).replace(/versionName "[^"]*"/, `versionName "${version}"`);
console.log(`\n→ Alguien debe morir ${pkg.version} → ${version}  (versionCode ${code})\n`);
pkg.version = version;
writeFileSync(pkgRuta, JSON.stringify(pkg, null, 2) + '\n');
writeFileSync(gradleRuta, gradle);
const pcRuta = join(RAIZ, 'pc', 'package.json'), pcPkg = JSON.parse(readFileSync(pcRuta, 'utf8'));
pcPkg.version = version; writeFileSync(pcRuta, JSON.stringify(pcPkg, null, 2) + '\n');

run('node build-www.mjs');
run('npx.cmd cap sync android');
run(`"${join(AQUI, 'android', 'gradlew.bat')}" assembleRelease`, { cwd: join(AQUI, 'android'), env });
const apk = join(AQUI, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!existsSync(apk)) falla('No se ha generado la APK.');
const copia = join(tmpdir(), 'alguien-debe-morir.apk');
copyFileSync(apk, copia); copyFileSync(apk, join(RAIZ, 'Alguien debe morir.apk'));

// la versión de Windows: mismo número, mismo juego
run('npm.cmd run dist', { cwd: join(RAIZ, 'pc') });
const exe = join(RAIZ, 'pc', 'dist', 'alguien-debe-morir-pc.exe');
if (!existsSync(exe)) falla('No se ha generado el instalador de Windows.');

run('git add app/package.json app/android/app/build.gradle pc/package.json', { cwd: RAIZ });
run(`git commit -m "Alguien debe morir ${version}"`, { cwd: RAIZ });
run(`git tag ${tag}`, { cwd: RAIZ });
run('git push', { cwd: RAIZ });
run(`git push origin ${tag}`, { cwd: RAIZ });
const cuerpo = (notas ? notas + '\n\n' : '') + '**Android**: alguien-debe-morir.apk. **Windows**: alguien-debe-morir-pc.exe (Windows avisará de que es de un editor desconocido: «Más información» → «Ejecutar de todas formas»).\n\nSi ya tienes la app, toca «Buscar actualización» en la pantalla de inicio e instala encima.';
const notasRuta = join(tmpdir(), `adm-${tag}-notas.md`);
writeFileSync(notasRuta, cuerpo);
run(`"${GH}" release create ${tag} "${copia}" "${exe}" --repo ${REPO} --title "Alguien debe morir ${version}" --notes-file "${notasRuta}"`);
console.log(`\n✓ Publicada ${tag}`);
