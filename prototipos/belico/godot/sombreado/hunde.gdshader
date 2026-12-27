shader_type canvas_item;
// Trinchera que cede. COLOR.a > .5: la aplasta un carro (R); si no, un tramo dañado (G) con la fuerza de COLOR.g
render_mode unshaded, blend_add;
varying vec4 dato;
void vertex() { dato = COLOR; }
void fragment() {
	if (dato.a > 0.5) { vec2 m = vec2(3.59, 6.95) / 2.0, p = abs(UV - 0.5) * (m * 2.0 + 1.7) - m; float f = length(max(p, 0.0)); COLOR = vec4(clamp(1.0 - (f - 0.15) / 0.7, 0.0, 1.0), 0.0, 0.0, 1.0); }
	else { float q = length(UV - 0.5) * 7.0; COLOR = vec4(0.0, dato.g * clamp((3.5 - q) / 1.7, 0.0, 1.0), 0.0, 1.0); }
}
