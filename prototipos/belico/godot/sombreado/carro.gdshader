shader_type spatial;
// El carro intacto a 4 × la resolución: qué material es, cuánta luz le da y a qué altura está (FRAG de vehiculos-volumen3d.js)
render_mode unshaded, cull_disabled, shadows_disabled, fog_disabled;
#include "exacto.gdshaderinc"
uniform vec2 plano; uniform sampler2D sol : filter_nearest, repeat_disable; uniform sampler2D mapa : filter_nearest; uniform vec4 caja; uniform float pintura; uniform bool piso = false; uniform float vidrio;
const float CELDA = 22.0; varying vec3 vL; varying vec3 vN; varying vec3 vNl; varying vec3 vW; varying vec2 vM; varying flat vec2 vC;
void vertex() { vL = VERTEX; vNl = NORMAL; vM = UV; vW = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; vN = normalize(mat3(MODEL_MATRIX) * NORMAL); vC = (floor(MODEL_MATRIX[3].xy / CELDA) + 0.5) * CELDA;
	POSITION = vec4(2.0 * vW.x / plano.x - 1.0, -2.0 * (vW.y + 0.8 * vW.z) / plano.y - 1.0, 0.5 + (vW.z - 0.8 * (vW.y - vC.y)) / 100.0, 1.0); }
float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
float en_sombra(vec3 w, float margen) { vec3 q = w - vec3(vC, 1.0); float el = radians(28.0); vec3 s = vec3(-cos(el) * 0.70710678, cos(el) * 0.70710678, sin(el)), u = normalize(cross(vec3(0.0, 0.0, 1.0), s)), v = cross(s, u);
	vec2 k = vec2(dot(q, u), dot(q, v)); if (max(abs(k.x), abs(k.y)) > CELDA / 2.0) return 0.0; vec2 p = vC + k; vec2 uv = vec2(p.x / plano.x, -p.y / plano.y); vec2 t = floor(texture(sol, uv).rg * 255.0 + 0.5); return (t.x * 256.0 + t.y) / 65535.0 > max(0.001, dot(q, s) / 26.0 + 0.5 + margen / 26.0) ? 1.0 : 0.0; }
void fragment() { vec3 c;
	if (piso) c = vec3(200.0 / 255.0, en_sombra(vW, 0.1), 0.0);
	else { vec3 n = normalize(vN); float a = vL.y, b = vL.x + vL.z * 0.6, m = floor(vM.x + 0.5), id = m, tono = vM.y; if (m > 30.5) id = pintura;
		if (m > 30.5 && vNl.z > 0.6 && caja.z > 0.0) { vec2 u = (vec2(vL.y, vL.x) - caja.xy) / caja.zw; if (u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0) { float k = texture(mapa, u).r; if (k > 0.0) tono = tono * 0.5 + ((k * 255.0 - 1.0) / 254.0 * 5.0 - 2.0) * 0.55; } }
		tono += (r(vec2(a, b) * 1.1) - 0.5) * 0.35; float sz = sin(radians(28.0)), nl = dot(n, vec3(-cos(radians(28.0)) * 0.70710678, cos(radians(28.0)) * 0.70710678, sz)) / sz, l = 0.5 + 0.5 * clamp(nl, 0.0, 2.2);
		if (nl <= 0.0 || en_sombra(vW + n * 0.05, 0.1) > 0.5) l = 0.2 + 0.16 * n.z - 0.06 * max(0.0, -n.z);
		if (n.z < 0.5) l -= 0.28 * (1.0 - clamp(vW.z / 1.3, 0.0, 1.0));
		c = vec3((id + 1.0) / 255.0, clamp((0.1 + 0.56 * l + tono * 0.3) / 1.6 + 0.2, 0.0, 1.0), clamp((vW.z + 2.0) / 14.0, 0.0, 1.0)); }
	ALBEDO = exacto(c);
}
