shader_type canvas_item;
// Sombra del humo, tramada; se junta en una capa para que no se acumule. INSTANCE_CUSTOM.y: cuánto se ve
render_mode unshaded; varying vec2 m; varying flat float v; varying flat vec3 centro;
float tr(ivec2 p) { int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(b[(p.y & 3) * 4 + (p.x & 3)]) + 0.5) / 16.0; }
void vertex() { v = INSTANCE_CUSTOM.y; centro = vec3((MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xy, length(MODEL_MATRIX[0].xy)); m = (MODEL_MATRIX * vec4(VERTEX, 0.0, 1.0)).xy; }
void fragment() { ivec2 p = ivec2(floor(m)); vec2 k = (vec2(p) - centro.xy) / centro.z; float q = dot(k, k); if (q > 1.0 || v * (1.0 - q * q) * 255.0 <= tr(p) * 110.0) discard; COLOR = vec4(0.0, 0.0, 0.0, 1.0); }
