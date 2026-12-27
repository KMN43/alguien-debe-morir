shader_type canvas_item;
// Dibujo de los tacos: R, par o impar; G, hay huella. COLOR.rg trae lo andado por cada oruga (módulo 1 m)
render_mode unshaded;
varying vec4 dato;
void vertex() { dato = COLOR; }
void fragment() {
	float A = 4.27 / 2.0, V = 2.79 / 2.0, F = 0.29, B = V + F + 0.5;
	float a = (0.5 - UV.y) * 2.0 * A, b = (UV.x - 0.5) * 2.0 * B;
	if (abs(abs(b) - V) - F > 0.0) discard;
	COLOR = vec4(mod(floor(((b < 0.0 ? dato.r : dato.g) + a) / 0.5), 2.0), 1.0, 0.0, 1.0);
}
