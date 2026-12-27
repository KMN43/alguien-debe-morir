shader_type canvas_item;
// Color del suelo y altura en pantalla: colores() y pinta() de fortificaciones-pintor.js, estilo «C · Con altura»
render_mode unshaded, blend_disabled;
uniform sampler2D rel : filter_nearest; uniform sampler2D rel2 : filter_nearest; uniform sampler2D luz : filter_nearest; uniform sampler2D campo : filter_nearest; uniform sampler2D tg : filter_nearest; uniform sampler2D paleta : filter_nearest;
const ivec2 TAM = ivec2(1280, 840); const float K = 3.2;
ivec2 cl(ivec2 p) { return clamp(p, ivec2(0), TAM - 1); }
float alto(ivec2 p) { vec2 q = floor(texelFetch(rel, cl(p), 0).rg * 255.0 + 0.5); return (q.x * 256.0 + q.y) / 65535.0 * 16.0 - 8.0; }
int mat7(ivec2 p) { return int(texelFetch(rel, cl(p), 0).b * 255.0 + 0.5); }
float lz(ivec2 p) { return texelFetch(luz, cl(p), 0).r * 2.5; }
vec3 pal(int f, int k) { return texelFetch(paleta, ivec2(k, f), 0).rgb * 255.0; }
vec3 rampa(int f, float n, float t) { t = clamp(t, 0.0, 1.0) * (n - 1.0); float k = min(n - 2.0, floor(t)); return mix(pal(f, int(k)), pal(f, int(k) + 1), t - k); }
vec3 color(ivec2 p) {
	vec4 R = texelFetch(rel, p, 0), Q = texelFetch(rel2, p, 0), G = texelFetch(tg, p, 0), S = texelFetch(luz, p, 0); int m = int(R.b * 255.0 + 0.5) & 31, tr = int(R.a * 255.0 + 0.5), red = tr / 64; float tono = float(tr & 63) / 63.0, b = S.r * 2.5, hoyo = Q.b * 4.0; bool sol = S.g > 0.5;
	vec3 base = texelFetch(campo, p, 0).rgb * 255.0, c; if (Q.r > 0.0) base += (pal(20, 2) * 0.92 - base) * (G.g < Q.r * 1.25 ? 0.5 : 0.14);
	float f = b < 0.62 ? 0.56 : b < 0.9 ? 0.82 : b < 1.12 ? 1.0 : 1.1; vec3 su = base * f * (f < 1.0 ? vec3(0.97, 1.0, 1.05) : vec3(1.0));
	if (m == 0) { c = su; if (G.g < Q.g * 0.34) c += (rampa(20, 5.0, sol ? 0.72 : 0.3) - c) * 0.75; }
	else if (m == 11) c = su * (tono > 0.7 ? 0.74 : 0.6) + pal(21, 2) * 0.24;
	else if (m == 13) { int k = int(tono * 97.0) % 11; c = pal(23 + k / 8, k % 8) * (sol ? 1.0 : 0.62); }
	else if (m == 1) { float v = (lz(p) * 2.0 + lz(p - ivec2(1, 0)) + lz(p + ivec2(1, 0)) + lz(p - ivec2(0, 1)) + lz(p + ivec2(0, 1)) + (lz(p - 1) + lz(p + 1)) / 2.0) / 7.0 - tono * 0.5; c = rampa(20, 5.0, v < 0.5 ? 0.0 : v < 0.74 ? 0.25 : v < 1.02 ? 0.5 : v < 1.3 ? 0.75 : 1.0); }
	else if (m == 2 || m == 3) { c = rampa(21, 4.0, floor(clamp((b - 0.12) / 0.85, 0.0, 1.0) * 3.0 + 0.5) / 3.0); if (G.r < 0.08) c = c * 1.25 + 4.0; }
	else { float t = 0.1 + b * 0.55 + (tono - 0.5) * 0.25; if (m == 7) t = b * 0.8 + (G.r < 0.1 ? 0.3 : 0.0); c = rampa(m, texelFetch(paleta, ivec2(0, m), 0).a * 255.0, floor(clamp(t, 0.0, 1.0) * 4.0 + 0.5) / 4.0); }
	if (red > 0) { if ((p.x * 2 + p.y) % 5 < 4 && G.r > 0.12) c = pal(22, red - 1) * (sol ? 1.05 : 0.8); else c *= 0.6; }
	if (hoyo < 0.06 && m <= 1 && red == 0 && sol && (texelFetch(rel2, cl(p + ivec2(1, 0)), 0).b * 4.0 > 0.3 || texelFetch(rel2, cl(p + ivec2(0, 1)), 0).b * 4.0 > 0.3)) c += (pal(20, 4) - c) * 0.55;
	return c;
}
void fragment() {
	ivec2 q = ivec2(UV * vec2(TAM)); int hor = q.y + 12, prev = -1; vec3 c = vec3(0.0);
	for (int y = min(q.y + 11, TAM.y - 1); y >= max(0, q.y - 14); y--) { ivec2 p = ivec2(q.x, y); float z = alto(p); int sy = max(0, int(floor(float(y) - z * K + 0.5))); if (sy >= hor) continue;
		if (sy > q.y) { hor = sy; prev = y; continue; }
		int mm = mat7(p), m = mm & 31, n = q.y - sy; if ((mm & 64) != 0 && n > 1 && prev >= 0) { c = color(ivec2(q.x, prev)); break; }
		float zs = alto(p + ivec2(0, 1)); bool pared = y < TAM.y - 1 && zs < -0.25 && z - zs > 0.15 && m <= 3 && (mat7(p + ivec2(0, 1)) & 32) == 0;
		if (pared && n > 0) c = pal(21, n <= 1 ? 1 : 0); else c = color(p) * (hor - sy > 2 && m != 0 && n > 1 ? 0.7 : 1.0); break; }
	COLOR = vec4(floor(clamp(c, 0.0, 255.0) + 0.5) / 255.0, 1.0);
}
