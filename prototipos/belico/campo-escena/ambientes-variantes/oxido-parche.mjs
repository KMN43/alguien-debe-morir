import { readFileSync } from 'node:fs';
const B = 'C:/Users/jrgcs/OneDrive/Escritorio/JORGE/1. SOFTWARE/0. SELF TOOLS/alguien-debe-morir/prototipos/belico/campo-escena/';
const cambia = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('no encaja: ' + a.slice(0, 60)); return s.replace(a, () => b); };
export function pintor() { let s = readFileSync(B + 'pintor.js', 'utf8');
  s = cambia(s, "this.tema === 'oxido' ? 1 : 0", "this.tema === 'oxido' ? (window.VAR || 1) : 0");
  s = cambia(s, 'if (modo.x + modo.y > 0.5) { float L', `int va = int(modo.y + 0.5); bool chapa = va > 0 && texelFetch(img, p, 0).a < 0.5; float canto = chapa && texelFetch(img, max(p - 1, ivec2(0)), 0).a > 0.5 ? 1.0 : 0.0, sol = 0.0;
  if (va > 0) { vec2 m = vec2(p) / 4.0; float u = (m.x + m.y) * 0.707, v = (m.x - m.y) * 0.707, s = vn(vec2(v / 12.0, u / 40.0) + 7.0) * 0.6 + vn(vec2(v / 4.5, u / 15.0) + 20.0) * 0.3 + vn(m / 1.3) * 0.1 + clamp(dot(o, vec3(0.3, 0.59, 0.11)) - 0.42, -0.25, 0.25) * 0.3, corte = va == 1 ? 0.5 : va == 2 ? 0.42 : 0.63, an = modo.z > 0.5 ? 0.2 : va == 2 ? 0.16 : 0.05; sol = floor(smoothstep(corte - an, corte + an, s) * 5.0 + tr) / 5.0; }
  if (va > 0 && modo.z < 0.5) { float L = dot(o, vec3(0.3, 0.59, 0.11)), k = clamp(L * 1.25, 0.0, 1.0) * 3.0;
    vec3 sm = va == 2 ? vec3(0.74, 0.50, 0.50) : va == 1 ? vec3(0.44, 0.53, 0.62) : vec3(0.40, 0.45, 0.58), fria = mix(vec3(L), o, chapa ? 0.75 : 0.4) * sm * (chapa ? 1.1 : 1.0) + (va == 2 ? vec3(0.07, 0.03, 0.04) : vec3(0.015, 0.025, 0.04));
    vec3 cal = k < 1.0 ? mix(vec3(0.17, 0.06, 0.07), vec3(0.62, 0.22, 0.09), k) : k < 2.0 ? mix(vec3(0.62, 0.22, 0.09), vec3(0.98, 0.50, 0.14), k - 1.0) : mix(vec3(0.98, 0.50, 0.14), vec3(1.0, 0.82, 0.42), k - 2.0); if (chapa) cal = mix(cal, o * vec3(1.25, 0.95, 0.55), 0.6);
    o = mix(fria, cal, sol * smoothstep(0.1, 0.3, L)); if (va == 2) { float ca = vn(m / 34.0 + 3.0) * 0.7 + vn(m / 11.0) * 0.3; o = mix(o, vec3(0.93, 0.60, 0.31), floor(smoothstep(0.3, 0.8, ca) * 6.0 + tr) / 6.0 * (chapa ? 0.16 : 0.32)); }
    o = mix(o, vec3(1.0, 0.74, 0.30), canto * mix(0.5, 0.85, sol)); }
  if (modo.x > 0.5) { float L`.replace('vec2 m = vec2(p) / 4.0; float u', 'float u').replace('if (va > 0) { float u', 'vec2 m = vec2(p) / 4.0; if (va > 0) { float u'));
  s = cambia(s, 'o *= vec3(0.2 + v, 0.24 + v * 0.82, 0.36 + v * 0.5); if (modo.y > 0.5) o *= vec3(1.45, 0.95, 0.6); }', `if (va == 0) o *= vec3(0.2 + v, 0.24 + v * 0.82, 0.36 + v * 0.5); else { float L = dot(o, vec3(0.3, 0.59, 0.11)); vec3 a = va == 1 ? mix(vec3(0.27, 0.25, 0.37), vec3(0.62, 0.34, 0.27), sol) : va == 2 ? vec3(0.23, 0.31, 0.40) + vec3(0.20, 0.05, -0.03) * smoothstep(0.35, 0.8, L) : vec3(0.41, 0.36, 0.30) * mix(0.72, 1.2, sol); vec3 b = mix(vec3(L), o, chapa ? 0.7 : va == 2 ? 0.25 : 0.35);
    o = b * a * (chapa ? 1.2 : 1.0) + o * v * vec3(1.0, 0.70, 0.40); o = mix(o, va == 1 ? vec3(0.78, 0.45, 0.33) : va == 2 ? vec3(0.45, 0.55, 0.64) : vec3(0.68, 0.60, 0.48), canto * 0.6); } }`);
  return s; }
export const pantalla = () => cambia(readFileSync(B + 'pantalla.js', 'utf8'), "fondo = pintor.tema === 'oxido' ?", 'fondo = false ?');
