shader_type canvas_item;
// Huellas que se suman. R: cuánto se ha arrastrado la oruga (entre 2); G: reborde; B: suelo pisado. COLOR.r trae |giro| × tiempo
render_mode unshaded, blend_add;
varying vec4 dato;
void vertex() { dato = COLOR; }
void fragment() {
	float A = 4.27 / 2.0, V = 2.79 / 2.0, F = 0.29, B = V + F + 0.5;
	float a = (0.5 - UV.y) * 2.0 * A, b = (UV.x - 0.5) * 2.0 * B, l = abs(abs(b) - V) - F;
	COLOR = vec4(l <= 0.0 ? abs(a) * dato.r / 2.0 : 0.0, l > 0.0 && l < 0.3 ? 1.0 : 0.0, 1.0, 1.0);
}
