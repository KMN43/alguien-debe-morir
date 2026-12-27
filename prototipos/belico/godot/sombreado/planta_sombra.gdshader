shader_type canvas_item;
render_mode unshaded, blend_mul;
// Sombra de árboles y matas en el suelo: V_SOMBRA y F_SOMBRA de vegetacion/pintor.js, sin fuego ni árboles caídos.
// La web se queda con el máximo; aquí no hay esa mezcla. Como el suelo solo distingue cuatro niveles, cada canal guarda si se pasa un umbral (0, sí) y multiplicar equivale al máximo
#include "viento.gdshaderinc"
uniform sampler2D silueta : filter_nearest; uniform sampler2D plantas : filter_nearest; uniform sampler2D fichas : filter_nearest;
varying flat ivec4 org; varying flat ivec4 lim; varying flat vec3 s; varying vec2 pos;

void vertex() {
	ivec2 i = ivec2((INSTANCE_ID % 512) * 2, INSTANCE_ID / 512); vec4 a = texelFetch(plantas, i, 0); int n = int(texelFetch(plantas, i + ivec2(1, 0), 0).x + 0.5);
	vec4 e = texelFetch(fichas, ivec2(0, n), 0), cs = texelFetch(fichas, ivec2(3, n), 0); vec2 base = floor(a.xy);
	s = vec3(viento.xy * vaiven(e, a.w, rafaga(a.xy / 4.0)) * balanceo, e.z * 10.6); org = ivec4(ivec2(base), ivec2(texelFetch(fichas, ivec2(2, n), 0).zw)); lim = ivec4(cs);
	pos = base - 24.0 + mix(cs.xy - 5.0, cs.zw + 5.0, VERTEX); VERTEX = pos; }
void fragment() {
	ivec2 p = ivec2(floor(pos)) - org.xy; p -= ivec2(round(s.xy * clamp(float(p.x + p.y) / s.z, 0.0, 1.0))); p += 24;
	float v = any(lessThan(p, lim.xy)) || any(greaterThanEqual(p, lim.zw)) ? 0.0 : texelFetch(silueta, org.zw + p, 0).r;
	COLOR = vec4(v * 3.0 >= 0.5 ? 0.0 : 1.0, v * 3.0 >= 1.5 ? 0.0 : 1.0, v * 3.0 >= 2.5 ? 0.0 : 1.0, 1.0); }
