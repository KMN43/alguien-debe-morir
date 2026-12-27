extends Node2D
# Campo con hierba y viento, aparte de la escena de los carros. Todo el movimiento lo hace sombreado/campo.gdshader; aquí solo corre el reloj.
# -- --fotos: tres instantes en ref/godot-campo-*.png · --mide: tiempos · --solo-cpu: se cierra si iba a dibujar una gráfica de verdad
const Capas := preload("res://suelo.gd"); const TAM := Vector2i(1280, 840); const FOTOS := [0.0, 1.5, 3.0]
var mat: ShaderMaterial; var campo: SubViewport; var vista := Node2D.new(); var fps := Label.new(); var t := 0.0; var quieto := false; var arrastra := false
var viento := {"Fuerza": 0.6, "Ráfagas": 22.0, "Contraste": 1.0, "Balanceo": 1.0}

func _ready() -> void:
	var args := OS.get_cmdline_user_args(); print("Dibuja: ", RenderingServer.get_video_adapter_name())
	if "--solo-cpu" in args and not RenderingServer.get_video_adapter_name().contains("SwiftShader"): push_error("No es SwiftShader: me cierro"); set_process(false); get_tree().quit(3); return
	var rampa := PackedVector3Array(); for c: Array in JSON.parse_string(FileAccess.get_file_as_string("res://datos/campo-rampas.json")): rampa.append(Vector3(c[0], c[1], c[2]))
	mat = Capas.material("campo", {"suelo": Capas.textura("campo-suelo.bin"), "hierba": Capas.textura("campo-hierba.bin"), "rampa": rampa}); sopla()
	campo = Capas.lienzo(TAM); campo.render_target_update_mode = SubViewport.UPDATE_ALWAYS; add_child(campo)
	var r := TextureRect.new(); r.texture = Capas.blanco(); r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; r.size = TAM; r.material = mat; campo.add_child(r)
	var s := Sprite2D.new(); s.texture = campo.get_texture(); s.centered = false; vista.add_child(s); add_child(vista); mandos()
	if "--fotos" in args: fotos()
	elif "--mide" in args: mide()

func sopla() -> void:
	var w := Vector2(2, -1).normalized(); mat.set_shader_parameter("viento", Vector4(w.x, w.y, viento["Fuerza"], viento["Ráfagas"]))
	mat.set_shader_parameter("contraste", viento["Contraste"]); mat.set_shader_parameter("balanceo", viento["Balanceo"] * viento["Fuerza"] * 1.6)

func mandos() -> void:
	var c := CanvasLayer.new(); add_child(c); var p := PanelContainer.new(); p.position = Vector2(12, 12); c.add_child(p); var v := VBoxContainer.new(); v.custom_minimum_size.x = 190; p.add_child(v); v.add_child(fps)
	for d: Array in [["Fuerza", 0.0, 1.0], ["Ráfagas", 8.0, 60.0], ["Contraste", 0.0, 2.0], ["Balanceo", 0.0, 2.0]]:
		var e := Label.new(); e.text = d[0]; v.add_child(e); var h := HSlider.new(); h.min_value = d[1]; h.max_value = d[2]; h.step = 0.01; h.value = viento[d[0]]; v.add_child(h)
		h.value_changed.connect(func(x: float) -> void: viento[d[0]] = x; sopla())
	var b := Button.new(); b.text = "Parar"; b.toggle_mode = true; v.add_child(b); b.toggled.connect(func(x: bool) -> void: quieto = x; b.text = "Seguir" if x else "Parar")

func _process(d: float) -> void:
	if not quieto: t += d
	mat.set_shader_parameter("t", t); fps.text = "%d fps" % Engine.get_frames_per_second()

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseButton:
		if e.button_index == MOUSE_BUTTON_RIGHT: arrastra = e.pressed
		elif e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
			var z := clampf(vista.scale.x + (1.0 if e.button_index == MOUSE_BUTTON_WHEEL_UP else -1.0), 1.0, 8.0); coloca(e.position - (e.position - vista.position) * z / vista.scale.x, z)
	elif e is InputEventMouseMotion and arrastra: coloca(vista.position + e.relative, vista.scale.x)

func coloca(p: Vector2, z: float) -> void:
	vista.scale = Vector2(z, z); vista.position = p.clamp((get_viewport_rect().size - TAM * z).min(Vector2.ZERO), Vector2.ZERO).round()

func pinta() -> void: await RenderingServer.frame_post_draw; await RenderingServer.frame_post_draw
func fotos() -> void:
	quieto = true
	for i in FOTOS.size(): t = FOTOS[i]; await get_tree().process_frame; await pinta(); campo.get_texture().get_image().save_png("res://ref/godot-campo-%d.png" % i)
	coloca(Vector2(-1500, -1200), 4.0); await get_tree().process_frame; await pinta(); get_viewport().get_texture().get_image().save_png("res://ref/godot-campo-ventana.png"); print("Fotos hechas"); get_tree().quit()
func mide() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED); await get_tree().create_timer(2.0).timeout; var l: Array[float] = []
	for i in 600: var a := Time.get_ticks_usec(); await get_tree().process_frame; l.append((Time.get_ticks_usec() - a) / 1000.0)
	l.sort(); print("ms por fotograma: mediana %.2f, percentil 97 %.2f" % [l[300], l[582]]); get_tree().quit()
