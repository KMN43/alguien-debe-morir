shader_type canvas_item;
// Humo, polvo y fuego: esferas de cuatro tonos con el borde tramado (pintaCuerpo, punto 4)
// INSTANCE_CUSTOM: familia + 8 si es hilo o penacho, visible, hollín, lado. COLOR: calor (0 = sin fuego), semilla / 100
render_mode unshaded;
uniform sampler2D colores : filter_nearest; varying vec2 m; varying flat vec4 d; varying flat vec4 f; varying flat vec3 centro;
float tr(ivec2 p) { int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(b[(p.y & 3) * 4 + (p.x & 3)]) + 0.5) / 16.0; }
uint hash_i(ivec2 p) { uint h = uint(p.x) * 374761393u + uint(p.y) * 668265263u; h = (h ^ (h >> 13u)) * 1274126177u; return h ^ (h >> 16u); }
void vertex() { d = INSTANCE_CUSTOM; f = COLOR; centro = vec3((MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xy, length(MODEL_MATRIX[0].xy)); m = (MODEL_MATRIX * vec4(VERTEX, 0.0, 1.0)).xy; }
void fragment() { ivec2 p = ivec2(floor(m)); vec2 q2 = (vec2(p) - centro.xy) / centro.z; float q = dot(q2, q2); if (q > 1.0) discard;
	int fam = int(d.x + 0.5); bool hilo = fam >= 8; fam &= 7; float t = tr(p); if (t > d.y * (hilo ? 1.0 - q * 0.75 : (1.0 - q * q * q) * 1.2)) discard;
	float nz = sqrt(1.0 - q), sem = f.g * 100.0, l = (-q2.x * 0.5 - q2.y * 0.45) * 0.72 + nz * 0.3 + 0.27 + d.w * 0.3 + (float(hash_i(ivec2((p.x >> 1) + int(sem), p.y >> 1)) >> 8u) / 16777216.0 - 0.5) * 0.2 + (t - 0.5) * 0.22; bool arde = false; int n = l > 0.84 ? 3 : l > 0.5 ? 2 : l > 0.16 ? 1 : 0;
	if (f.r > 0.0) { float g = (1.0 - f.r) * 4.6 + (1.0 - nz) * 1.5 + (t - 0.5) * 0.7; if (g < 4.6) { COLOR = vec4(texelFetch(colores, ivec2(clamp(int(floor(g)), 0, 4), 7), 0).rgb, 1.0); arde = true; } }
	if (!arde) COLOR = vec4(texelFetch(colores, ivec2(n, t < d.z ? 6 : fam), 0).rgb, 0.95); }
