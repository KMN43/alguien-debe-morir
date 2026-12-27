// Lee datos/<sitio>.json (de relieve.py). En la página, ?sitio=; en Node, la variable SITIO
const web = typeof document !== 'undefined', id = (web ? new URLSearchParams(location.search).get('sitio') : process.env.SITIO) || 'val-torrecilla'; if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Sitio: ' + id);
const url = new URL(`./datos/${id}.json`, import.meta.url), J = web ? await (await fetch(url)).json() : JSON.parse((await import('node:fs')).readFileSync(url, 'utf8'));
const lee = t => { const b = Uint8Array.from(atob(t), c => c.charCodeAt(0)); return new Float32Array(b.buffer); };
export const SITIO = { ...J, ...Object.fromEntries(Object.entries(J.capas).map(([k, t]) => [k, lee(t)])), capas: undefined };
