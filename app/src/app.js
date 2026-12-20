/* Pantalla de inicio: versión, buscar actualización (última Release de GitHub) y compartir la app. Como en BiblioScan. */
const $ = id => document.getElementById(id);
const REPO = 'KMN43/alguien-debe-morir';
const APP_URL = `https://github.com/${REPO}/releases/latest/download/alguien-debe-morir.apk`;
const MIA = window.APP_VERSION || '0.0.0';
const NATIVO = !!window.Capacitor?.isNativePlatform?.(), PC = window.pc || null;   // PC: la app de Windows (pc/preload.js)
const Installer = NATIVO ? Capacitor.registerPlugin('ApkInstaller') : null;
const Share = NATIVO ? Capacitor.registerPlugin('Share') : null;
$('version').textContent = 'Versión ' + MIA;

const partes = v => String(v || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
const masNueva = (a, b) => { const x = partes(a), y = partes(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
async function ultima() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { cache: 'no-store' });
  if (r.status === 404) return { tag: null };
  if (!r.ok) throw Error('GitHub respondió ' + r.status);
  const rel = await r.json(), apk = (rel.assets || []).find(a => (PC ? /\.exe$/i : /\.apk$/i).test(a.name));
  return { tag: rel.tag_name, apk: apk?.browser_download_url || null };
}

/* aviso arriba: un mensaje y, si hay versión nueva, el botón para instalarla */
const aviso = (texto, boton) => {
  $('nueva').hidden = false;
  $('nueva').innerHTML = `<p>${texto}</p>` + (boton ? `<button class="boton" id="instalar">${boton}</button>` : '');
  if (boton) $('instalar').onclick = () => instala(window._apk);
};
let instalando = false;
const esperaPermiso = () => new Promise(res => {
  const t0 = Date.now(), mira = async () => {
    let ok = false; try { ok = (await Installer.canInstall()).allowed; } catch {}
    if (ok || Date.now() - t0 > 180000) return res(ok); setTimeout(mira, 1000);
  }; setTimeout(mira, 1000);
});
async function instala(url) {
  if (PC) { PC.abrir(url); aviso('Se descarga en tu navegador: ábrelo y se instala encima.'); return; }
  if (!Installer) { location.href = url; return; }
  if (instalando) return; instalando = true;
  try {
    if (!(await Installer.canInstall()).allowed) {
      aviso('Activa «Permitir de esta fuente» y vuelve a la app.');
      await Installer.openInstallSettings();
      if (!(await esperaPermiso())) { aviso('Sin permiso para instalar. Vuelve a intentarlo.', 'Descargar e instalar'); return; }
    }
    aviso('Descargando… 0 %');
    const h = await Installer.addListener('progress', p => { if (p.percent >= 0) aviso(`Descargando… ${p.percent} %`); });
    let r; try { r = await Installer.download({ url }); } finally { h.remove(); }
    aviso('Abriendo el instalador…');
    await Installer.install({ path: r.path });
  } catch (e) { aviso('No se ha podido actualizar: ' + (e?.message || e), 'Reintentar'); }
  finally { instalando = false; }
}

async function busca(avisarSiNada) {
  if (avisarSiNada) aviso('Buscando…');
  try {
    const { tag, apk } = await ultima();
    if (tag && apk && masNueva(tag, MIA)) { window._apk = apk; aviso(`Hay una versión nueva: ${tag.replace(/^v/, '')}.`, 'Descargar e instalar'); }
    else if (avisarSiNada) aviso(`Tienes la última versión (${MIA}).`);
  } catch (e) { if (avisarSiNada) aviso('Sin conexión: no se ha podido mirar si hay versión nueva.'); }
}
$('buscar').onclick = () => busca(true);
busca(false);

$('compartir').onclick = () => {
  const q = qrcode(0, 'M'); q.addData(APP_URL); q.make();
  $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  $('panelqr').hidden = false;
};
$('cerrarqr').onclick = () => { $('panelqr').hidden = true; };
$('enviar').onclick = async () => {
  try {
    if (Share) await Share.share({ title: 'Alguien debe morir', text: 'Instala «Alguien debe morir» para Android', url: APP_URL, dialogTitle: 'Compartir la app' });
    else { await navigator.clipboard.writeText(APP_URL); $('enviar').textContent = 'Enlace copiado'; }
  } catch (e) { /* cancelado */ }
};
