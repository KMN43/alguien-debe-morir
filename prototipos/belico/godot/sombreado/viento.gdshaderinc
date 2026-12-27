// Lo que comparten el prado, las plantas y sus sombras: VIENTO y VAIVEN de vegetacion/pintor.js, sin la onda de las explosiones
uniform vec4 viento;   // rumbo x, y, fuerza, tamaño de ráfaga (m)
uniform float contraste = 1.0; uniform float balanceo = 0.96; uniform float t = 0.0;
const ivec2 T = ivec2(1280, 840);

float h21(vec2 p) { uvec2 q = uvec2(ivec2(p)); uint n = q.x * 374761393u ^ q.y * 668265263u; n = (n ^ (n >> 13u)) * 1274126177u; return float((n ^ (n >> 16u)) & 65535u) / 65535.0; }
float vn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y); }
// 0: calma, 1: ráfaga. Frentes alargados cruzados al viento, que corren con él y se deforman
float rafaga(vec2 m) {
	vec2 w = viento.xy; float s = viento.w, v = 3.0 + 9.0 * viento.z, a = dot(m, w), c = dot(m, vec2(-w.y, w.x)); a += (vn(vec2(c, a - v * t * 0.8) / s * 0.9 + 40.0) - 0.5) * s * 1.1;
	float g = vn(vec2((a - v * t) / s, c / (s * 2.4)) + 100.0) * 0.6 + vn(vec2((a - v * 1.15 * t) / (s * 0.36), c / (s * 0.9)) + 300.0) * 0.4, lento = vn(vec2(a - v * 0.6 * t, c) / (s * 5.0) + 500.0);
	return smoothstep(0.36, 0.74, g + (lento - 0.5) * 0.35) * min(1.0, viento.z * 1.6); }
// cuánto se va la copa con el viento, en píxeles. e: especie, ancho, alto (m), árbol
float vaiven(vec4 e, float fase, float g) {
	bool ar = e.w > 0.5; if (e.x > 3.5) { g *= 0.3; } float hz = ar ? 0.26 * sqrt(12.0 / e.z) : 1.3;
	return g * e.z * (ar ? 0.2 : 0.55) + sin(t * 6.2832 * hz + fase * 6.2832) * (0.25 + g) * e.z * (ar ? 0.09 : 0.3); }
