shader_type canvas_item;
render_mode unshaded, blend_mix;
// Árboles y matas: V_PLANTA y F_PLANTA de vegetacion/pintor.js, sin fuego, ceniza ni árboles caídos. Donde la web descarta, aquí alfa 0
#include "viento.gdshaderinc"
uniform sampler2D dibujo : filter_nearest; uniform sampler2D plantas : filter_nearest; uniform sampler2D fichas : filter_nearest; uniform sampler2D sombra : filter_nearest; uniform sampler2D suelo : filter_nearest;
uniform vec3 copa[42]; uniform vec3 madera[6]; uniform float tupidas = 0.5;
varying flat ivec4 org; varying flat vec4 f; varying flat vec3 s; varying flat float rl; varying vec2 pos;   // f: tono, fase, especie, a la sombra de otro

void vertex() {
	ivec2 i = ivec2((INSTANCE_ID % 512) * 2, INSTANCE_ID / 512); vec4 a = texelFetch(plantas, i, 0); int n = int(texelFetch(plantas, i + ivec2(1, 0), 0).x + 0.5);
	vec4 e = texelFetch(fichas, ivec2(0, n), 0), caja = texelFetch(fichas, ivec2(1, n), 0); vec2 base = floor(a.xy); float g = rafaga(a.xy / 4.0);
	org = ivec4(ivec2(base), ivec2(texelFetch(fichas, ivec2(2, n), 0).xy)); s = vec3(viento.xy * vaiven(e, a.w, g) * balanceo, g); rl = texelFetch(suelo, clamp(ivec2(base), ivec2(0), T - 1), 0).a * 1.9922;
	ivec2 ojo = ivec2(base) - (e.w > 0.5 ? int(e.y * 1.5) + 2 : 3); f = vec4(a.z, a.w, e.x, 1.0 - texelFetch(sombra, clamp(ojo, ivec2(0), T - 1), 0).g);
	pos = base + mix(caja.xy - 4.0, caja.zw + 5.0, VERTEX); VERTEX = pos; }
void fragment() {
	ivec2 p = ivec2(floor(pos)) - org.xy; vec4 q = vec4(0.0); float al = clamp(float(-p.y) / 34.0, 0.0, 1.0); bool fuera = false;
	for (int i = 0; i < 2; i++) {
		ivec2 l = p - ivec2(round(s.xy * al)); fuera = fuera || abs(l.x) > 31 || l.y < -54 || l.y > 9;
		q = fuera ? vec4(0.0) : texelFetch(dibujo, org.zw + l, 0); fuera = fuera || (q.a <= 0.0 && i == 1); if (q.a > 0.0) { al = q.g; } }
	bool palo = q.b > 0.75, arbol = f.z < 1.5 || f.z > 3.5; float ve = palo ? q.a : pow(q.a, exp2((0.5 - tupidas) * 4.0)); ve = fuera ? 0.0 : floor(ve * 6.0 + 0.5) / 6.0;
	float hoja = h21(vec2(floor(q.b * 255.0), floor(t * 5.0 + f.y * 9.0))), l = q.r + (f.x - 0.5) * 0.16; l += s.z * contraste * (hoja - 0.35) * (f.z > 0.5 && f.z < 1.5 ? 0.34 : 0.17) * q.g; l *= mix(1.0, rl, arbol ? 0.45 : 0.75);
	if (f.w > 0.5) { l *= arbol ? mix(0.5, 1.0, smoothstep(0.1, 0.75, q.g)) : 0.55; }   // a la sombra de otro: la copa asoma y el pie se oscurece
	vec3 o; if (palo) { o = madera[int(f.z + 0.5)] / 255.0 * (0.4 + 0.75 * floor(clamp(l, 0.0, 1.0) * 5.0) / 5.0); }
	else { o = copa[int(f.z + 0.5) * 7 + int(clamp(l * 7.0, 0.0, 6.0))] / 255.0 * mix(vec3(0.98, 1.0, 1.02), vec3(1.05, 1.0, 0.94), f.x); }
	COLOR = vec4(o, ve); }
