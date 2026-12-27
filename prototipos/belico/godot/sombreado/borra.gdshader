shader_type canvas_item;
// Un cráter se lleva las huellas que hubiera
render_mode unshaded;
void fragment() { if (length(UV - 0.5) > 0.5) discard; COLOR = vec4(0.0, 0.0, 0.0, 1.0); }
