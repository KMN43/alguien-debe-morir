shader_type canvas_item;
render_mode unshaded, blend_disabled;
// Suelo y hierba con viento: F_CAMPO de vegetacion/pintor.js, sin fuego, ceniza, rodadas ni carro
#include "viento.gdshaderinc"
uniform sampler2D suelo : filter_nearest; uniform sampler2D hierba : filter_nearest; uniform sampler2D sombra : filter_nearest; uniform vec3 rampa[24];
const float K = 3.2;

vec4 hi(ivec2 p) { return texelFetch(hierba, clamp(p, ivec2(0), T - 1), 0); }

void fragment() {
	ivec2 p = ivec2(UV * vec2(T)); vec2 m = (vec2(p) + 0.5) / 4.0; float g = rafaga(m), hf = 1.0, z = 0.0; vec4 h = vec4(0.0); int k = 9;
	for (; k >= 0; k--) {
		float dobla = g * balanceo * float(k) * 0.28; ivec2 q = p + ivec2(int(round(-viento.x * dobla)), k + int(round(viento.y * dobla * 0.5))); h = hi(q); if (h.a < 0.5) { continue; }
		z = h.r * 3.0 * K * (0.72 + 0.5 * h21(vec2(float(q.x), float(q.y >> 1)))); if (z >= float(k) - 0.4) { hf = z < 1.5 ? 1.0 : clamp((float(k) + 0.6) / z, 0.0, 1.0); break; } }
	vec3 u = texelFetch(sombra, p, 0).rgb; float sm = floor(3.5 - u.r - u.g - u.b) / 3.0; bool som = sm > 0.5;   // sombra de las plantas, de 0 a 1 en tercios
	vec4 s = texelFetch(suelo, p, 0); vec3 o;
	if (k < 0) { o = s.rgb; if (!som) { for (int j = 1; j <= 10; j++) { vec4 q = hi(p - j); if (q.a > 0.5 && q.r * 3.0 * 5.3 > float(j) + 0.5) { sm = 1.0; break; } } } o *= mix(vec3(1.0), vec3(0.6, 0.585, 0.58), sm); }
	else {
		int r = int(h.b * 255.0 + 0.5) * 6; float n = h21(vec2(p)), mech = mix(vn(vec2(p) * 0.42 + 9.0), vn(vec2(p) * vec2(0.5, 0.34)), 0.4), alto = min(1.0, h.r * 1.9);
		float l = 0.2 + 0.34 * hf + (h.g - 0.5) * 0.55 + (mech - 0.5) * 0.5 + (n - 0.5) * 0.22 + (g - 0.38) * contraste * (0.3 + 0.7 * alto) * 0.62; if (som) { l = l * 0.6 - 0.06; }
		o = rampa[r + int(clamp(l * 6.0, 0.0, 5.0))] / 255.0; if (som) { o *= vec3(0.9, 0.93, 1.0); } }
	float rl = s.a * 1.9922; rl = floor(rl * 14.0 + h21(vec2(p) + 7.0)) / 14.0 + 0.036; o *= rl < 1.0 ? mix(vec3(rl), vec3(1.0), vec3(0.0, 0.015, 0.05)) : vec3(rl);
	COLOR = vec4(min(o, vec3(1.0)), 1.0);
}
