shader_type canvas_item;
// Relieve de ahora: el de partida, más cráteres, hundidos y rodadas (relieve(), hunde() y surca() de la web)
// salida 0: RG altura, B material + 32 cuenco + 64 vuela, A tono (6 bits) + red (2). salida 1: pisoteo, polvo, hoyo, hondura
render_mode unshaded, blend_disabled;
uniform sampler2D z0 : filter_nearest; uniform sampler2D ta : filter_nearest; uniform sampler2D tb : filter_nearest; uniform sampler2D tg : filter_nearest; uniform sampler2D n1 : filter_nearest; uniform sampler2D n2 : filter_nearest;
uniform sampler2D roce : filter_nearest; uniform sampler2D tacos : filter_nearest; uniform sampler2D hundido : filter_nearest;
uniform vec4 crater[16]; uniform int crateres = 0; uniform int salida = 0;
float h1(float k, float s) { return fract(sin(k * 12.9898 + s * 78.233) * 43758.5453); }
void fragment() {
	ivec2 p = ivec2(UV * vec2(1280.0, 840.0)); vec2 X = (vec2(p) + 0.5) / 4.0;
	float z = texelFetch(z0, p, 0).r; vec4 a = texelFetch(ta, p, 0), b = texelFetch(tb, p, 0), g = texelFetch(tg, p, 0), r1 = texelFetch(n1, p, 0);
	int mat = int(a.r * 255.0 + 0.5) / 8, red = int(b.r * 255.0 + 0.5) / 40, f = int(b.a * 255.0 + 0.5) / 16;
	float tono = a.g * 3.0 - 1.0, pis = a.b, polvo = a.a, hoyo = b.g * 4.0, hon = b.b * 4.0; bool vuela = (f & 1) != 0, cuenco = (f & 2) != 0, tierra = (f & 4) != 0;
	for (int i = 0; i < crateres; i++) { vec4 c = crater[i]; vec2 d = X - c.xy; float q = length(d) / c.z + (g.a - 0.5) * 0.35; if (q > 2.2 || c.z <= 0.0) continue;
		float hondo = c.z * 0.36 * c.w, k = (atan(d.y, d.x) * 3.0 + 30.0), rayo = mix(h1(floor(k), c.x), h1(floor(k) + 1.0, c.x), smoothstep(0.0, 1.0, fract(k)));
		if (q < 1.0) { float v = -hondo * (1.0 - q * q); z = max(v - 0.15, z < v ? z * 0.25 + v * 0.75 : v); mat = 1; tono = 0.3 * (1.0 - q); cuenco = true; vuela = false; red = 0; hon = max(hon, (1.0 - q) * c.z); }
		else { float e = clamp((2.2 - q) / 1.2, 0.0, 1.0), an = hondo * 0.42 * e * e * (0.5 + rayo); if (z < -0.1) z = min(-0.12, z * clamp((q - 0.9) / 1.1, 0.2, 1.0) + an); else z += an; if (an > 0.06 && mat == 0) mat = 1; polvo = max(polvo, clamp(2.4 - q, 0.0, 1.0) * rayo); } }
	vec4 hu = texelFetch(hundido, p, 0); bool obra = hoyo > 0.06 || tierra;
	if (hu.g > 0.0 && obra) { float n = r1.g, v = clamp((hu.g * 1.25 - n) * 3.0, 0.0, 1.0); bool den = hoyo > 0.06;
		if (v >= 0.04) { float meta = den ? -0.3 + 0.22 * r1.b : z > 0.0 ? min(z, 0.12 + 0.1 * n) : z; z += (meta - z) * v; if (den) hoyo = max(0.05, min(hoyo, -z)); if (v > 0.3 && mat != 0) { mat = 1; tono = den ? 0.45 * v : 0.15; vuela = false; if (v > 0.6) red = 0; } } }
	if (hu.r > 0.0 && (hoyo > 0.05 || tierra)) { float v = hu.r; z += (-0.04 + 0.06 * (texelFetch(n2, p, 0).r - 0.5) - z) * v; hoyo = max(0.0, min(hoyo, -z)); if (v > 0.4) { mat = 1; tono = 0.25; vuela = false; red = 0; hon = 0.0; } }
	vec4 ro = texelFetch(roce, p, 0), t = texelFetch(tacos, p, 0);
	if (ro.b > 0.5 && z >= -0.35) { pis = max(pis, 0.32);
		if (t.g > 0.5) { if (ro.r * 2.0 > 0.55 + 0.7 * r1.r) { z = -0.12 + 0.3 * r1.g; mat = 1; tono = 0.1 + 0.5 * r1.b; } else { z = min(z, -0.14 * (0.6 + 0.6 * r1.a)); mat = 11; tono = t.r > 0.5 ? 0.9 : 0.5; } }
		else if (ro.g > 0.5 && mat == 0) z = max(z, 0.077); }
	if (salida == 0) { float q = clamp((z + 8.0) / 16.0, 0.0, 1.0) * 65535.0, al = floor(q / 256.0); COLOR = vec4(al / 255.0, floor(q - al * 256.0) / 255.0, float(mat + (cuenco ? 32 : 0) + (vuela ? 64 : 0)) / 255.0, (floor(clamp(tono, 0.0, 1.0) * 63.0 + 0.5) + float(red) * 64.0) / 255.0); }
	else COLOR = vec4(pis, polvo, hoyo / 4.0, hon / 4.0);
}
