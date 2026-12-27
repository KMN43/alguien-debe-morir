shader_type canvas_item;
// Luz del sol sobre el relieve (luz() de fortificaciones-pintor.js). R: luz entre 2,5; G: le da el sol
render_mode unshaded, blend_disabled;
uniform sampler2D rel : filter_nearest; uniform sampler2D rel2 : filter_nearest;
const ivec2 TAM = ivec2(1280, 840);
float alto(ivec2 p) { vec2 q = floor(texelFetch(rel, clamp(p, ivec2(0), TAM - 1), 0).rg * 255.0 + 0.5); return (q.x * 256.0 + q.y) / 65535.0 * 16.0 - 8.0; }
void fragment() {
	ivec2 p = ivec2(UV * vec2(TAM)); float z = alto(p), el = radians(28.0), ce = cos(el) * 0.70710678, se = sin(el), cae = 1.41421356 * 0.25 * tan(el), s = -9.0;
	for (int k = 1; k <= 24; k++) { ivec2 q = p - k; if (q.x < 0 || q.y < 0) break; s = max(s, alto(q) - float(k) * cae); }
	float ll = z >= 0.0 ? 0.0 : -99.0, gx = (max(alto(p + ivec2(1, 0)), ll) - max(alto(p - ivec2(1, 0)), ll)) * 2.0 * 1.35, gy = (max(alto(p + ivec2(0, 1)), ll) - max(alto(p - ivec2(0, 1)), ll)) * 2.0 * 1.35;
	float nl = (gx * ce + gy * ce + se) / sqrt(1.0 + gx * gx + gy * gy) / se; bool som = s > z + 0.03;
	float L = (som ? 0.5 : 0.5 + 0.5 * clamp(nl, 0.0, 2.2)) * (z < 0.0 ? exp(z * 1.1 / (0.35 + texelFetch(rel2, p, 0).a * 4.0)) : 1.0);
	COLOR = vec4(L / 2.5, som ? 0.0 : 1.0, 0.0, 1.0);
}
