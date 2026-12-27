shader_type canvas_item;
// Del material y la luz al color, con seis pasos por paleta y sombra al pie de lo que sube
render_mode unshaded;
uniform sampler2D datos : filter_nearest; uniform sampler2D paleta : filter_nearest; uniform vec2 tam;
vec4 dame(ivec2 p) { vec4 c = texelFetch(datos, p, 0); if (c.r > 0.7) c.r = 0.0; return c; }
void fragment() { ivec2 p = ivec2(UV * tam); vec4 c = texelFetch(datos, p, 0); int m = int(c.r * 255.0 + 0.5); if (m == 0) discard;
	if (m == 200) COLOR = vec4(0.0, 0.0, 0.0, 0.435);
	else { vec4 s = dame(p + ivec2(0, 1)), nt = dame(p - ivec2(0, 1)), e = dame(p + ivec2(1, 0)), o = dame(p - ivec2(1, 0)); float t = (c.g - 0.2) * 1.6, z = c.b * 14.0;
		if ((nt.r > 0.0 && nt.b * 14.0 - z > 0.3) || (o.r > 0.0 && o.b * 14.0 - z > 0.3) || (e.r > 0.0 && e.b * 14.0 - z > 0.3)) t -= 0.2;
		else if ((s.r > 0.0 && z - s.b * 14.0 > 0.17 && (c.g - s.g) * 1.6 > 0.08) || (nt.r > 0.0 && o.r > 0.0 && max(z - nt.b * 14.0, z - o.b * 14.0) > 0.22)) t += 0.15;
		float v = floor(clamp(t, 0.0, 1.0) * 6.0 + 0.5) / 6.0 * 3.0; int k = min(2, int(v)), f = 28 + m - 1; COLOR = vec4(mix(texelFetch(paleta, ivec2(k, f), 0).rgb, texelFetch(paleta, ivec2(k + 1, f), 0).rgb, v - float(k)), 1.0); } }
