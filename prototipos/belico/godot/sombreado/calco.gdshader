shader_type canvas_item;
// Lo que la explosión deja en el suelo: color ya multiplicado y cuánto tapa. COLOR.r: cuánto ha entrado, a manchas
render_mode unshaded, blend_premul_alpha; varying float entra; void vertex() { entra = COLOR.r; }
void fragment() { vec4 c = texture(TEXTURE, UV); if (fract(sin(dot(floor(UV * 400.0), vec2(12.9898, 78.233))) * 43758.5453) > entra) discard; COLOR = c; }
