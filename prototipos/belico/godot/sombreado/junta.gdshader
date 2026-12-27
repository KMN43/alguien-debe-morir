shader_type canvas_item;
// De 4 × 4 muestras a un píxel: gana el material más repetido. R: material (200, sombra en el suelo), G: luz, B: altura
render_mode unshaded, blend_disabled;
uniform sampler2D fino : filter_nearest; uniform vec2 tam;
void fragment() { ivec2 p = ivec2(UV * tam) * 4; int id[16]; vec2 q[16]; int n = 0; float som = 0.0;
	for (int i = 0; i < 16; i++) { vec4 c = texelFetch(fino, p + ivec2(i & 3, i >> 2), 0); id[i] = c.a < 0.5 ? 0 : int(c.r * 255.0 + 0.5); q[i] = c.gb; if (id[i] == 200) { som += step(0.5, c.g); id[i] = 0; } if (id[i] > 0) n++; }
	if (n * 2 < 16) COLOR = som > float(16 - n) / 2.0 ? vec4(200.0 / 255.0, 0.0, 0.0, 1.0) : vec4(0.0);
	else { int gana = 0, votos = 0; for (int i = 0; i < 16; i++) { if (id[i] == 0) continue; int v = 0; for (int k = 0; k < 16; k++) if (id[k] == id[i]) v++; if (v > votos) { votos = v; gana = id[i]; } } vec2 s = vec2(0.0); for (int i = 0; i < 16; i++) if (id[i] == gana) s += q[i]; COLOR = vec4(float(gana) / 255.0, s / float(votos), 1.0); } }
