shader_type spatial;
// El carro visto desde el sol: guarda a qué distancia está lo primero que toca la luz
render_mode unshaded, cull_disabled, shadows_disabled, fog_disabled;
#include "exacto.gdshaderinc"
uniform vec2 plano; const float CELDA = 22.0; varying float hondo;
void vertex() { vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; vec2 c = (floor(MODEL_MATRIX[3].xy / CELDA) + 0.5) * CELDA; vec3 q = w - vec3(c, 1.0);
	float el = radians(28.0); vec3 s = vec3(-cos(el) * 0.70710678, cos(el) * 0.70710678, sin(el)), u = normalize(cross(vec3(0.0, 0.0, 1.0), s)), v = cross(s, u); hondo = dot(q, s) / 26.0 + 0.5;
	vec2 p = c + vec2(dot(q, u), dot(q, v)); POSITION = vec4(2.0 * p.x / plano.x - 1.0, -2.0 * p.y / plano.y - 1.0, 0.2 + hondo * 0.6, 1.0); }
void fragment() { float q = floor(clamp(hondo, 0.0, 1.0) * 65535.0), a = floor(q / 256.0); vec3 c = vec3(a, q - a * 256.0, 0.0) / 255.0; ALBEDO = exacto(c); }
