extends Node2D
# Campo con hierba, árboles y viento, aparte de la escena de los carros. Todo el movimiento lo hacen los sombreadores; aquí solo corre el reloj.
# Orden: sombras de las plantas → suelo y hierba → plantas, de arriba abajo del mapa
# -- --fotos: tres instantes y otro con los mandos cambiados, en ref/godot-campo-*.png · --manos: mandos, rueda y arrastre · --mide: tiempos · --solo-cpu: se cierra si iba a dibujar una gráfica de verdad
const Capas := preload("res://suelo.gd"); const TAM := Vector2i(1280, 840); const FOTOS := [0.0, 1.5, 3.0]
const OTROS := {"Fuerza": 0.9, "Ráfagas": 40.0, "Contraste": 1.7, "Balanceo": 1.6}   # los mismos que web-campo.js
var mats: Array[ShaderMaterial] = []; var campo: SubViewport; var sombra: SubViewport; var vista := Node2D.new(); var fps := Label.new(); var t := 0.0; var quieto := false; var arrastra := false; var reglas := {}; var parar: Button
var viento := {"Fuerza": 0.6, "Ráfagas": 22.0, "Contraste": 1.0, "Balanceo": 1.0}

func _ready() -> void:
	var args := OS.get_cmdline_user_args(); print("Dibuja: ", RenderingServer.get_video_adapter_name())
	if "--solo-cpu" in args and not RenderingServer.get_video_adapter_name().contains("SwiftShader"): push_error("No es SwiftShader: me cierro"); set_process(false); get_tree().quit(3); return
	var suelo := Capas.textura("campo-suelo.bin"); var color: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://datos/campo-copas.json"))
	var d := {"plantas": tabla("campo-plantas.bin", 1024), "fichas": tabla("campo-fichas.bin", 4)}; var n := int(color["plantas"])
	sombra = capa(); var blanco := ColorRect.new(); blanco.size = TAM; sombra.add_child(blanco)
	sombra.add_child(plantas(n, "planta_sombra", d.merged({"silueta": Capas.textura("campo-silueta.bin", 2048, 1536, Image.FORMAT_R8)})))
	campo = capa(); var r := TextureRect.new(); r.texture = Capas.blanco(); r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; r.size = TAM; campo.add_child(r)
	r.material = material_viento("campo", {"suelo": suelo, "hierba": Capas.textura("campo-hierba.bin"), "sombra": sombra.get_texture(), "rampa": colores(JSON.parse_string(FileAccess.get_file_as_string("res://datos/campo-rampas.json")))})
	campo.add_child(plantas(n, "planta", d.merged({"dibujo": Capas.textura("campo-dibujo.bin", 1024, 768), "suelo": suelo, "sombra": sombra.get_texture(), "copa": colores(color["copa"]), "madera": colores(color["madera"])}))); sopla()
	var s := Sprite2D.new(); s.texture = campo.get_texture(); s.centered = false; vista.add_child(s); add_child(vista); mandos()
	if "--fotos" in args: fotos()
	elif "--manos" in args: manos()
	elif "--mide" in args: mide()

func colores(l: Array) -> PackedVector3Array:
	var v := PackedVector3Array()
	for c: Array in l: v.append(Vector3(c[0], c[1], c[2]))
	return v
func tabla(n: String, w: int) -> ImageTexture: var b := Capas.lee(n); return ImageTexture.create_from_image(Image.create_from_data(w, b.size() / 16 / w, false, Image.FORMAT_RGBAF, b))
func capa() -> SubViewport: var s := Capas.lienzo(TAM); s.render_target_update_mode = SubViewport.UPDATE_ALWAYS; add_child(s); return s
func material_viento(n: String, d: Dictionary) -> ShaderMaterial: var m := Capas.material(n, d); mats.append(m); return m
# todas las plantas de una vez: un cuadrado repetido n veces que el sombreador lleva a su sitio con las tablas
func plantas(n: int, sombreador: String, d: Dictionary) -> MultiMeshInstance2D:
	var l := []; l.resize(Mesh.ARRAY_MAX); l[Mesh.ARRAY_VERTEX] = PackedVector2Array([Vector2(0, 0), Vector2(1, 0), Vector2(0, 1), Vector2(1, 1)])
	var cuadro := ArrayMesh.new(); cuadro.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLE_STRIP, l); var mm := MultiMesh.new(); mm.mesh = cuadro; mm.instance_count = n
	for i in n: mm.set_instance_transform_2d(i, Transform2D.IDENTITY)
	var p := MultiMeshInstance2D.new(); p.multimesh = mm; p.material = material_viento(sombreador, d); RenderingServer.canvas_item_set_custom_rect(p.get_canvas_item(), true, Rect2(Vector2.ZERO, TAM)); return p

func pon(k: String, v: Variant) -> void:
	for m in mats: m.set_shader_parameter(k, v)
func sopla() -> void:
	var w := Vector2(2, -1).normalized(); pon("viento", Vector4(w.x, w.y, viento["Fuerza"], viento["Ráfagas"]))
	pon("contraste", viento["Contraste"]); pon("balanceo", viento["Balanceo"] * viento["Fuerza"] * 1.6)

func mandos() -> void:
	var c := CanvasLayer.new(); add_child(c); var p := PanelContainer.new(); p.position = Vector2(12, 12); c.add_child(p); var v := VBoxContainer.new(); v.custom_minimum_size.x = 190; p.add_child(v); v.add_child(fps)
	for d: Array in [["Fuerza", 0.0, 1.0], ["Ráfagas", 8.0, 60.0], ["Contraste", 0.0, 2.0], ["Balanceo", 0.0, 2.0]]:
		var e := Label.new(); e.text = d[0]; v.add_child(e); var h := HSlider.new(); h.min_value = d[1]; h.max_value = d[2]; h.step = 0.01; h.value = viento[d[0]]; v.add_child(h); reglas[d[0]] = h
		h.value_changed.connect(func(x: float) -> void: viento[d[0]] = x; sopla())
	var b := Button.new(); b.text = "Parar"; b.toggle_mode = true; v.add_child(b); parar = b; b.toggled.connect(func(x: bool) -> void: quieto = x; b.text = "Seguir" if x else "Parar")

func _process(d: float) -> void:
	if not quieto: t += d
	pon("t", t); fps.text = "%d fps" % Engine.get_frames_per_second()

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseButton:
		if e.button_index == MOUSE_BUTTON_RIGHT: arrastra = e.pressed
		elif e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
			var z := clampf(vista.scale.x + (1.0 if e.button_index == MOUSE_BUTTON_WHEEL_UP else -1.0), 1.0, 8.0); coloca(e.position - (e.position - vista.position) * z / vista.scale.x, z)
	elif e is InputEventMouseMotion and arrastra: coloca(vista.position + e.relative, vista.scale.x)

func coloca(p: Vector2, z: float) -> void:
	vista.scale = Vector2(z, z); vista.position = p.clamp((get_viewport_rect().size - TAM * z).min(Vector2.ZERO), Vector2.ZERO).round()

func pinta() -> void: await RenderingServer.frame_post_draw; await RenderingServer.frame_post_draw
func foto(i: int, cuando: float) -> void: t = cuando; await get_tree().process_frame; await pinta(); campo.get_texture().get_image().save_png("res://ref/godot-campo-%d.png" % i)
func fotos() -> void:
	quieto = true
	for i in FOTOS.size(): await foto(i, FOTOS[i])
	for k: String in OTROS: reglas[k].value = OTROS[k]
	await foto(3, 1.5)
	coloca(Vector2(-1500, -1200), 4.0); await get_tree().process_frame; await pinta(); get_viewport().get_texture().get_image().save_png("res://ref/godot-campo-ventana.png"); print("Fotos hechas"); get_tree().quit()
func raton(boton: int, pulsa: bool, p: Vector2) -> void: var e := InputEventMouseButton.new(); e.button_index = boton; e.pressed = pulsa; e.position = p; _unhandled_input(e)
func manos() -> void:
	var mal := 0; var di := func(n: String, bien: bool) -> int: print("bien  " if bien else "MAL   ", n); return 0 if bien else 1
	await pinta(); var a := t; await get_tree().create_timer(0.3).timeout; mal += di.call("el reloj corre", t > a); parar.button_pressed = true; a = t; await get_tree().create_timer(0.3).timeout; mal += di.call("Parar lo detiene", t == a and parar.text == "Seguir")
	# las copas, las sombras y el prado, del mismo instante: si algo fuera un fotograma por detrás, la segunda foto cambiaría
	t = 7.0; await get_tree().process_frame; await RenderingServer.frame_post_draw; var uno := campo.get_texture().get_image(); await pinta(); await pinta(); mal += di.call("sin fotogramas de retraso", uno.get_data() == campo.get_texture().get_image().get_data())
	for k: String in OTROS:
		var antes := campo.get_texture().get_image().get_data(); reglas[k].value = OTROS[k]; await get_tree().process_frame; await pinta(); mal += di.call("deslizador " + k, antes != campo.get_texture().get_image().get_data())
	raton(MOUSE_BUTTON_WHEEL_UP, true, Vector2(640, 400)); mal += di.call("la rueda acerca", vista.scale.x == 2.0); a = vista.position.x; raton(MOUSE_BUTTON_RIGHT, true, Vector2(640, 400))
	var m := InputEventMouseMotion.new(); m.relative = Vector2(-50, -20); _unhandled_input(m); mal += di.call("botón derecho mueve", vista.position.x == a - 50); raton(MOUSE_BUTTON_RIGHT, false, Vector2(640, 400)); raton(MOUSE_BUTTON_WHEEL_DOWN, true, Vector2(640, 400)); mal += di.call("la rueda aleja", vista.scale.x == 1.0)
	parar.button_pressed = false; a = t; await get_tree().create_timer(0.3).timeout; mal += di.call("Seguir lo reanuda", t > a); get_tree().quit(mal)
func mide() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED); await get_tree().create_timer(2.0).timeout; var l: Array[float] = []
	for i in 600: var a := Time.get_ticks_usec(); await get_tree().process_frame; l.append((Time.get_ticks_usec() - a) / 1000.0)
	l.sort(); print("ms por fotograma: mediana %.2f, percentil 97 %.2f" % [l[300], l[582]]); get_tree().quit()
