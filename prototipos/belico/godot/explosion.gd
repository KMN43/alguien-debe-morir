class_name Explosion extends Node2D
# Una explosión de la web (la misma receta, con su semilla) dibujada con la gráfica. t: segundos desde que estalla
const SOL := Vector2(0.85, 0.53); const ALZA := 0.85 * 4.0; const VIENTO := Vector2(2, -1); const FAM := ["humo", "blanco", "gris", "cascote", "agua", "tierra"]
var rec: Dictionary; var t := 0.0; var bolas: MultiMeshInstance2D; var granos: MultiMeshInstance2D; var sombras: MultiMeshInstance2D; var suelos: MultiMeshInstance2D; var onda: ColorRect; var luz: ColorRect; var calco: Sprite2D
static var colores: ImageTexture
static func tabla() -> ImageTexture:
	if colores: return colores
	var l := [[[74, 74, 80], [122, 120, 120], [172, 167, 158], [212, 206, 192]], [[150, 156, 164], [192, 196, 198], [224, 225, 220], [246, 245, 238]], [[92, 90, 88], [134, 130, 124], [170, 165, 155], [198, 192, 180]], [[118, 106, 94], [160, 147, 130], [198, 185, 166], [226, 215, 196]], [[128, 156, 164], [172, 196, 200], [212, 226, 226], [244, 249, 247]], [[132, 110, 82], [172, 148, 112], [208, 184, 146], [232, 214, 178]], [[28, 26, 27], [44, 41, 41], [66, 62, 60], [92, 87, 82]], [[255, 252, 232], [255, 226, 128], [247, 164, 52], [205, 86, 32], [112, 46, 34]]]
	var i := Image.create(8, 8, false, Image.FORMAT_RGBA8)
	for f in l.size():
		for k in l[f].size(): i.set_pixel(k, f, Color8(l[f][k][0], l[f][k][1], l[f][k][2]))
	colores = ImageTexture.create_from_image(i); return colores
func muchos(n: int, mat: Material, donde: Node) -> MultiMeshInstance2D:
	var q := QuadMesh.new(); q.size = Vector2(2, 2); var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_2D; m.use_colors = true; m.use_custom_data = true; m.mesh = q; m.instance_count = n; m.visible_instance_count = 0
	var o := MultiMeshInstance2D.new(); o.multimesh = m; o.texture = Suelo.blanco(); o.material = mat; donde.add_child(o); return o
# p: dónde, en píxeles del mapa. capa_suelo: bajo los carros; capa_sombra: el lienzo donde se juntan las sombras
func abre(r: Dictionary, n: String, p: Vector2, capa_suelo: Node, capa_sombra: Node) -> void:
	rec = r; position = Vector2.ZERO; set_meta("p", p); calco = Sprite2D.new(); calco.texture = Suelo.textura("calco-%s.bin" % n, 400, 400); calco.position = p; calco.material = Suelo.material("calco"); capa_suelo.add_child(calco)
	suelos = muchos(rec.eyecta.size(), null, self); sombras = muchos(rec.bolas.size(), Suelo.material("sombra_bola"), capa_sombra)
	if rec.get("onda"):
		var b := BackBufferCopy.new(); b.copy_mode = BackBufferCopy.COPY_MODE_VIEWPORT; add_child(b); onda = ColorRect.new(); onda.material = Suelo.material("onda", { "centro": Vector2(p.x, p.y - rec.onda.h * ALZA), "fuerza": rec.onda.fuerza }); var R: float = rec.onda.R * 4.0 + 4.0; onda.size = Vector2(R, R) * 2.0; onda.position = Vector2(p.x, p.y - rec.onda.h * ALZA) - Vector2(R, R); add_child(onda); onda.set_meta("copia", b)
	granos = muchos(rec.eyecta.size(), null, self); bolas = muchos(rec.bolas.size(), Suelo.material("bola", { "colores": tabla() }), self); luz = ColorRect.new(); luz.material = Suelo.material("destello", { "semilla": rec.semilla, "molde": rec.molde }); add_child(luz); avanza(0.0)
static func caja(x: float, y: float, r: float) -> Transform2D: return Transform2D(Vector2(r, 0), Vector2(0, r), Vector2(x, y))
func avanza(dt: float) -> bool:
	t += dt; var p: Vector2 = get_meta("p"); var B: Array = []; var ancho: float = rec.ancho
	calco.self_modulate = Color(clampf(t / 0.25, 0, 1) * 0.35 + clampf((t - 0.6) / 1.6, 0, 1) * 0.65, 0, 0)
	for b: Dictionary in rec.bolas:
		var u: float = t - b.t0
		if u <= 0.0 or u >= b.vida: continue
		var hilo: bool = b.get("penacho") or b.get("hilo"); var vis: float = b.op * minf(1, (b.vida - u) / (b.vida * 0.5)) * minf(1, u * 9.0)
		if vis < 0.05: continue
		var fr: float = 1.0 - exp(-1.9 * u); var arr: float = maxf(0, u - 0.5) * b.viento * minf(1, u / 3.0); var r: float = maxf(0.7, (b.r0 + (b.r1 - b.r0) * (1.0 - pow(1.0 - minf(1, u / b.crece), 3)) + u * 0.12) * 4.0); var hh: float = b.h + b.sube * b.vida * 0.6 * (1.0 - exp(-u / (b.vida * 0.6)))
		var o := Vector2(b.x + b.vx * fr, b.y + b.vy * fr); var lado := 0.0 if hilo else clampf(-o.dot(SOL) / ancho + b.h / ancho * 0.5 - 0.1, -1, 1); var fuego: float = b.get("fuego", 0.0) if b.get("fuego") else 0.0
		B.append([hh, p + (o + VIENTO * arr) * 4.0, r, vis, hilo, lado, maxf(0, 1.0 - u / fuego) if fuego > 0.0 else 0.0, b, maxf(0, (b.negro if b.get("negro") else 0.0) * (1.0 - u / (b.vida * 1.1)) * 1.15)])
	B.sort_custom(func(a: Array, c: Array) -> bool: return a[0] < c[0]); var M := bolas.multimesh; var N := sombras.multimesh; var s := 0; M.visible_instance_count = B.size()
	for i in B.size():
		var q: Array = B[i]; var g: Vector2 = q[1]; M.set_instance_transform_2d(i, caja(g.x, g.y - q[0] * ALZA, q[2])); M.set_instance_custom_data(i, Color(maxi(0, FAM.find(q[7].fam)) + (8 if q[4] else 0), q[3], q[8], q[5])); M.set_instance_color(i, Color(q[6], floorf(q[7].t0 * 97.0) / 100.0, 0, 1))
		if q[3] > (0.42 if q[7].get("penacho") else 0.2) and not q[7].get("hilo"): var z: Vector2 = g + q[0] * SOL * 4.0; N.set_instance_transform_2d(s, caja(z.x, z.y, q[2] * 0.95)); N.set_instance_custom_data(s, Color(0, q[3], 0, 0)); s += 1
	N.visible_instance_count = s; var k := 0; var G := granos.multimesh; var W := suelos.multimesh; var tonos := [Color8(78, 60, 44), Color8(122, 98, 70), Color8(222, 204, 168)]
	if t < 4.0:
		for e: Dictionary in rec.eyecta:
			var u: float = (t - e.t0) / e.T
			if u <= 0.0 or u >= 1.0: continue
			var D: float = e.D * (0.25 * u + 0.75 * (1.0 - (1.0 - u) * (1.0 - u))); var H: float = 4.0 * e.H * u * (1.0 - u); var w := p + Vector2(cos(e.a), sin(e.a)) * D * 4.0; var g := maxf(1, roundf(e.g * 4.0 * (1.0 + H / 40.0)))
			G.set_instance_transform_2d(k, caja(roundf(w.x) + g / 2.0, roundf(w.y - H * ALZA) + g / 2.0, g / 2.0)); G.set_instance_color(k, tonos[0 if e.tono < 0.45 else 1 if e.tono < 0.82 else 2]); w += H * SOL * 2.4; W.set_instance_transform_2d(k, caja(roundf(w.x) + 0.5, roundf(w.y) + 0.5, 0.5)); W.set_instance_color(k, Color(0, 0, 0, 0.25)); k += 1
	G.visible_instance_count = k; W.visible_instance_count = k; luz.visible = false
	for d: Dictionary in rec.destellos:
		var u: float = t - d.t
		if u >= 0.0 and u < d.dura: var R: float = d.R * 4.0 * (0.75 + u / d.dura * 0.5); var c := p + Vector2(d.x * 4.0, d.y * 4.0 - rec.aire * ALZA); luz.visible = true; luz.size = Vector2(R, R) * 4.0; luz.position = c - Vector2(R, R) * 2.0; (luz.material as ShaderMaterial).set_shader_parameter("R", R); (luz.material as ShaderMaterial).set_shader_parameter("centro", c)
	if onda: var O: Dictionary = rec.onda; var q: float = t / O.dura; onda.visible = t >= 0.04 and q <= 1.0; (onda.get_meta("copia") as BackBufferCopy).visible = onda.visible; var m := onda.material as ShaderMaterial; m.set_shader_parameter("R", O.R * 4.0 * (1.0 - pow(maxf(0, 1.0 - q), 1.9))); m.set_shader_parameter("a", pow(maxf(0, 1.0 - q), 1.15) * O.fuerza); m.set_shader_parameter("an", maxf(2.5, O.R * 0.4))
	return t < rec.fin
func cierra() -> void: sombras.queue_free(); queue_free()
