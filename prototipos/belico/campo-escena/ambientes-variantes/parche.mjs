// Ceniza: tres variantes (window.CEN), encima de las de Óxido (window.VAR)
import * as oxido from './oxido-parche.mjs';
const cambia = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('no encaja: ' + a.slice(0, 60)); return s.replace(a, () => b); };
export function pintor() { let s = oxido.pintor();
  s = cambia(s, "this.tema === 'ceniza' ? 1 : 0, this.tema", "this.tema === 'ceniza' ? (window.CEN || 1) : 0, this.tema");
  s = cambia(s, 'bool chapa = va > 0 && texelFetch', 'int ce = int(modo.x + 0.5); bool chapa = va + ce > 0 && texelFetch');
  // el filo no atraviesa el humo
  s = cambia(s, '? 1.0 : 0.0, sol = 0.0;', '? exp(-h.r * 2.5) * (hayCapa > 0.5 ? texelFetch(cuerpoDeja, p, 0).r : 1.0) : 0.0, sol = 0.0;');
  s = cambia(s, 'if (modo.x > 0.5) { float L', `if (ce > 0 && modo.z < 0.5) { float L = dot(o, vec3(0.3, 0.59, 0.11)), q = o.r > 0.74 ? clamp((o.r - o.b - 0.43) / 0.16, 0.0, 1.0) : 0.0; if (chapa) L *= 0.62; vec3 a = ce == 1 ? vec3(0.20, 0.25, 0.32) : ce == 2 ? vec3(0.05, 0.055, 0.07) : vec3(0.30, 0.34, 0.39), b = ce == 1 ? vec3(0.74, 0.81, 0.89) : ce == 2 ? vec3(0.72, 0.74, 0.77) : vec3(0.85, 0.89, 0.93);
    float k = clamp(ce == 2 ? pow(L * 1.2, 1.35) : L * 1.18, 0.0, 1.0); vec3 g = mix(mix(a, b, k), o * 0.8, chapa ? 0.22 : 0.07); g = mix(g, b, canto * 0.7); o = mix(g, o, q); }
  if (false) { float L`);
  s = cambia(s, 'if (va == 0) o *= vec3(0.2 + v', `if (ce > 0) { float L = dot(o, vec3(0.3, 0.59, 0.11)), k = ce == 3 ? pow(L, 1.5) * 1.35 : L * L * 0.5 + L * 0.6; if (chapa) k *= 0.6; vec3 a = ce == 1 ? vec3(0.21, 0.29, 0.40) : ce == 2 ? vec3(0.27, 0.36, 0.46) : vec3(0.27, 0.29, 0.33), z = ce == 1 ? vec3(0.014, 0.024, 0.042) : ce == 2 ? vec3(0.03, 0.045, 0.065) : vec3(0.02, 0.021, 0.026);
    o = z + k * a + mix(vec3(L), o, 0.5) * v * vec3(0.92, 0.74, 0.52); o = mix(o, a * 1.25, canto * 0.75); } else if (va == 0) o *= vec3(0.2 + v`);
  // niebla que cierra los bordes de la pantalla, en píxeles gordos y tramada
  s = cambia(s, 'const F_VISTA = CAB + `uniform sampler2D img;', 'const F_VISTA = CAB + VIENTO + `uniform vec4 bru; uniform sampler2D img;');
  s = cambia(s, ': vec4(texelFetch(img, q, 0).rgb, 1); }`;', `: vec4(texelFetch(img, q, 0).rgb, 1); int ce = int(bru.x + 0.5); if (ce > 0) { vec2 G = floor(vec2(gl_FragCoord.x, alto - gl_FragCoord.y) / v.z), C = vec2(bru.z, alto) / v.z * 0.5; float d = length((G - C) / C) / 1.2, n = vn((G + vec2(bru.w * 5.0, 0)) / vec2(46.0, 26.0)) * 0.65 + vn((G + vec2(bru.w * 9.0, 7.0)) / vec2(15.0, 10.0)) * 0.35; bool no = bru.y > 0.5;
    vec3 f = ce == 1 ? (no ? vec3(0.014, 0.027, 0.052) : vec3(0.70, 0.77, 0.85)) : ce == 2 ? (no ? vec3(0.20, 0.28, 0.37) : vec3(0.43, 0.45, 0.48)) : (no ? vec3(0.03, 0.033, 0.04) : vec3(0.84, 0.88, 0.92)); vec2 r = ce == 3 && !no ? vec2(0.28, 1.0) : vec2(0.5, 1.1);
    float e = smoothstep(r.x, r.y, d + (n - 0.5) * 0.5) * (ce == 3 && !no ? 0.94 : 0.86), B4 = fract(dot(mod(G, 4.0), vec2(0.4375, 0.8125))); c.rgb = mix(c.rgb, f, floor(e * 9.0 + B4) / 9.0 ); } }\`;`);
  s = cambia(s, 'g.uniform1f(u.alto, this.lienzo.height);', "g.uniform1f(u.alto, this.lienzo.height); g.uniform4f(u.bru, this.tema === 'ceniza' ? (window.CEN || 1) : 0, this.noche ? 1 : 0, this.lienzo.width, t);");
  return s; }
export const pantalla = () => cambia(oxido.pantalla(), 'particulas(lapiz, w, h, t, pintor.tema, pintor.noche, 8);', "particulas(lapiz, w, h, t, pintor.tema, pintor.noche, 8); if (pintor.tema === 'ceniza') { lapiz.globalCompositeOperation = 'destination-in'; lapiz.fillStyle = 'rgba(0,0,0,.5)'; lapiz.fillRect(0, 0, w, h); lapiz.globalCompositeOperation = 'source-over'; }");
