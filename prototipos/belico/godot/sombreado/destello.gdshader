shader_type canvas_item;
render_mode unshaded; uniform float R; uniform vec2 centro; uniform float semilla; uniform float molde; varying vec2 m;
float tr(ivec2 p) { int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(b[(p.y & 3) * 4 + (p.x & 3)]) + 0.5) / 16.0; }
void vertex() { m = (MODEL_MATRIX * vec4(VERTEX, 0.0, 1.0)).xy; }
void fragment() { ivec2 p = ivec2(floor(m)); vec2 d = vec2(p) - centro; float a = atan(d.y, d.x), q = length(d) / (R * (1.0 + 0.14 * sin(a * 5.0 + semilla) + 0.1 * sin(a * 9.0 + molde)));
	if (q < 0.7) COLOR = vec4(1.0, 0.988, 0.91, 1.0); else if (q < 1.0) COLOR = vec4(1.0, 0.886, 0.502, 1.0); else if (q < 1.7 && tr(p) < (1.7 - q) * 0.75) COLOR = vec4(1.0, 0.886, 0.502, 0.7); else discard; }
