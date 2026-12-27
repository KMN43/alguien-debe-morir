// Godot pasa el color por una conversión aproximada (cúbica) y vuelve con la exacta; esto la deshace, para que a la lámina llegue el número que se pide
vec3 exacto(vec3 v) { vec3 q = pow((v + 0.055) / 1.055, vec3(2.4)), c = max(v, vec3(0.002));
	for (int i = 0; i < 6; i++) c = max(vec3(0.0), c - (c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878) - q) / (c * (c * 0.915918033 + 1.364342222) + 0.012522878)); return c; }
