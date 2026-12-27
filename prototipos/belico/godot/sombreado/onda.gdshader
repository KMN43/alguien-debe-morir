shader_type canvas_item;
// La onda dobla lo que hay detrás y lleva el canto claro hacia el sol (pintaCuerpo, punto 2)
render_mode unshaded; uniform sampler2D pantalla : hint_screen_texture, filter_nearest; uniform float R; uniform float a; uniform float an; uniform float fuerza; uniform vec2 centro; varying vec2 m;
float tr(ivec2 p) { int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(b[(p.y & 3) * 4 + (p.x & 3)]) + 0.5) / 16.0; }
void vertex() { m = (MODEL_MATRIX * vec4(VERTEX, 0.0, 1.0)).xy; }
void fragment() { ivec2 p = ivec2(floor(m)); vec2 d = vec2(p) - centro; float dd = max(length(d), 0.001); if (dd > R + 1.0) discard; float f = max(0.0, 1.0 - (R - dd) / an), l = 0.5 - 0.5 * dot(d, vec2(0.85, 0.53)) / dd; vec2 s = vec2(0.0);
	if (f > 0.0) s = -d / dd * floor(f * (1.5 + 2.2 * fuerza) * min(1.0, a * 1.4) + 0.5); vec3 c = texture(pantalla, SCREEN_UV + s * SCREEN_PIXEL_SIZE).rgb;
	if (R - dd < 1.4 && tr(p) < a * (0.45 + l * 0.75)) c = mix(c, vec3(250.0, 244.0, 226.0) / 255.0, 0.34 + 0.4 * l); else if (f > 0.0 && f < 0.75 && tr(p) < a * 0.4 * (1.0 - l)) c *= vec3(0.84, 0.85, 0.87); else if (f == 0.0) c = mix(c, vec3(1.0, 0.973, 0.886), 0.09 * a); COLOR = vec4(c, 1.0); }
