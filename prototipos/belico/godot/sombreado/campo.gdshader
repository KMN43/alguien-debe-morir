shader_type canvas_item;
render_mode unshaded, blend_disabled;
// Suelo y hierba con viento: F_CAMPO de vegetacion/pintor.js, sin fuego, ceniza, rodadas ni sombras de árboles
uniform vec4 viento;   // rumbo x, y, fuerza, tamaño de ráfaga (m)
uniform float contraste = 1.0; uniform float balanceo = 0.96; uniform float t = 0.0;
uniform sampler2D suelo : filter_nearest; uniform sampler2D hierba : filter_nearest; uniform vec3 rampa[24];
const ivec2 T = ivec2(1280, 840); const float K = 3.2;

float h21(vec2 p) { uvec2 q = uvec2(ivec2(p)); uint n = q.x * 374761393u ^ q.y * 668265263u; n = (n ^ (n >> 13u)) * 1274126177u; return float((n ^ (n >> 16u)) & 65535u) / 65535.0; }
float vn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y); }
// 0: calma, 1: ráfaga. Frentes alargados cruzados al viento, que corren con él y se deforman
float rafaga(vec2 m) {
	vec2 w = viento.xy; float s = viento.w, v = 3.0 + 9.0 * viento.z, a = dot(m, w), c = dot(m, vec2(-w.y, w.x)); a += (vn(vec2(c, a - v * t * 0.8) / s * 0.9 + 40.0) - 0.5) * s * 1.1;
	float g = vn(vec2((a - v * t) / s, c / (s * 2.4)) + 100.0) * 0.6 + vn(vec2((a - v * 1.15 * t) / (s * 0.36), c / (s * 0.9)) + 300.0) * 0.4, lento = vn(vec2(a - v * 0.6 * t, c) / (s * 5.0) + 500.0);
	return smoothstep(0.36, 0.74, g + (lento - 0.5) * 0.35) * min(1.0, viento.z * 1.6); }
vec4 hi(ivec2 p) { return texelFetch(hierba, clamp(p, ivec2(0), T - 1), 0); }

void fragment() {
	ivec2 p = ivec2(UV * vec2(T)); vec2 m = (vec2(p) + 0.5) / 4.0; float g = rafaga(m), hf = 1.0, z = 0.0; vec4 h = vec4(0.0); int k = 9;
	for (; k >= 0; k--) {
		float dobla = g * balanceo * float(k) * 0.28; ivec2 q = p + ivec2(int(round(-viento.x * dobla)), k + int(round(viento.y * dobla * 0.5))); h = hi(q); if (h.a < 0.5) { continue; }
		z = h.r * 3.0 * K * (0.72 + 0.5 * h21(vec2(float(q.x), float(q.y >> 1)))); if (z >= float(k) - 0.4) { hf = z < 1.5 ? 1.0 : clamp((float(k) + 0.6) / z, 0.0, 1.0); break; } }
	vec4 s = texelFetch(suelo, p, 0); vec3 o;
	if (k < 0) { o = s.rgb; for (int j = 1; j <= 10; j++) { vec4 q = hi(p - j); if (q.a > 0.5 && q.r * 3.0 * 5.3 > float(j) + 0.5) { o *= vec3(0.6, 0.585, 0.58); break; } } }
	else {
		int r = int(h.b * 255.0 + 0.5) * 6; float n = h21(vec2(p)), mech = mix(vn(vec2(p) * 0.42 + 9.0), vn(vec2(p) * vec2(0.5, 0.34)), 0.4), alto = min(1.0, h.r * 1.9);
		float l = 0.2 + 0.34 * hf + (h.g - 0.5) * 0.55 + (mech - 0.5) * 0.5 + (n - 0.5) * 0.22 + (g - 0.38) * contraste * (0.3 + 0.7 * alto) * 0.62; o = rampa[r + int(clamp(l * 6.0, 0.0, 5.0))] / 255.0; }
	float rl = s.a * 1.9922; rl = floor(rl * 14.0 + h21(vec2(p) + 7.0)) / 14.0 + 0.036; o *= rl < 1.0 ? mix(vec3(rl), vec3(1.0), vec3(0.0, 0.015, 0.05)) : vec3(rl);
	COLOR = vec4(min(o, vec3(1.0)), 1.0);
}
