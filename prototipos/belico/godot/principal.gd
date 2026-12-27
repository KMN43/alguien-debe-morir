extends Node2D
# Prueba de la escena bélica en Godot. Uso: ratón y botones. Con «-- --prueba», «-- --fotos» o «-- --mide» comprueba, saca imágenes o mide, y se cierra.
var datos: Dictionary; var suelo: Suelo; var carros: Carros; var mundo: SubViewport; var vista: Sprite2D; var sombra: SubViewport; var bajo: Node2D; var encima: Node2D; var estallidos: Array[Explosion] = []
var zoom := 3.0; var mira := Vector2(640, 420); var modo := "Avanzar"; var elegido := 0; var resto := 0.0; var paso_n := 0; var solo := false; var cuenta: Label; var semilla := 0; var modos: Dictionary = {}; var cpu := 0.0
const DANO := { "mortero": [35, 3], "artilleria": [90, 6], "pesada": [160, 11], "bomba": [250, 16] }

func _ready() -> void:
	datos = JSON.parse_string(FileAccess.get_file_as_string("res://datos/datos.json")); var a := OS.get_cmdline_user_args()
	if "--prueba" in a: prueba(); return
	suelo = Suelo.new(); add_child(suelo); suelo.inicia(datos.tramos); sombra = Suelo.lienzo(Suelo.TAM); add_child(sombra); mundo = Suelo.lienzo(Suelo.TAM); mundo.transparent_bg = false; mundo.render_target_update_mode = SubViewport.UPDATE_ALWAYS; add_child(mundo)
	pinta(suelo.salida.get_texture()); bajo = Node2D.new(); mundo.add_child(bajo); carros = Carros.new(); mundo.add_child(carros); carros.prepara(datos); pinta(sombra.get_texture()).self_modulate = Color(1, 1, 1, 0.36); encima = Node2D.new(); mundo.add_child(encima)
	vista = Sprite2D.new(); vista.texture = mundo.get_texture(); vista.centered = false; add_child(vista)
	for t: String in DANO:
		for i in 3: Suelo.textura("calco-%s-%d.bin" % [t, i], 400, 400)
	if "--manos" in a: botones(); coloca([[142, 128, 60]]); encuadra(); manos(); return
	if "--fotos" in a: solo = true; fotos(); return
	if "--mide" in a: solo = true; mide(); return
	botones(); coloca([[142, 128, 60]]); encuadra()
func pinta(t: Texture2D) -> Sprite2D: var s := Sprite2D.new(); s.texture = t; s.centered = false; mundo.add_child(s); return s
func coloca(l: Array) -> void:
	var m: Array[Marcha] = []
	for q: Array in l:
		var S := Marcha.new(q[0], q[1], q[2]); m.append(S)
		for T: Array in suelo.tramos: S.tramos.append(T[0])
	carros.pon(m); elegido = 0
	for S in m: S.vecinos = m.filter(func(o: Marcha) -> bool: return o != S); suelo.aplasta(S)
func estalla(tipo: String, p: Vector2, cual := -1) -> void:
	if cual < 0: cual = semilla % 3; semilla += 1
	var r: Dictionary = datos.explosiones[tipo][cual]; var e := Explosion.new(); encima.add_child(e); e.abre(r, "%s-%d" % [tipo, cual], p * 4.0, bajo, sombra); estallidos.append(e)
	if r.get("crater"): suelo.revienta(p, r.crater.R, DANO[tipo][0], DANO[tipo][1])
func limpia() -> void:
	for e in estallidos: e.cierra()
	estallidos.clear(); suelo.limpia()
	for n in bajo.get_children(): n.queue_free()
# un trozo de tiempo: marcha a pasos fijos de 1/60 s y lo demás detrás
func pasa(dt: float) -> void:
	var h := Time.get_ticks_usec(); resto += dt
	while resto >= Marcha.PASO - 1e-9:
		resto -= Marcha.PASO; paso_n += 1
		for S in carros.lista:
			if not S.anda: continue
			S.paso()
			if paso_n % 4 == 0 or not S.anda: suelo.rueda(S, Marcha.PASO * 4.0); suelo.aplasta(S)
	for e: Explosion in estallidos.duplicate():
		if not e.avanza(dt): estallidos.erase(e); e.cierra()
	sombra.render_target_update_mode = SubViewport.UPDATE_ALWAYS if estallidos else SubViewport.UPDATE_ONCE; carros.avanza(); suelo.avanza(dt); cpu = (Time.get_ticks_usec() - h) / 1000.0
func _process(dt: float) -> void:
	if solo or not carros: return
	pasa(minf(dt, 0.1)); cuenta.text = "%d fps · CPU %.1f ms · %d carros" % [Engine.get_frames_per_second(), cpu, carros.lista.size()]
func encuadra() -> void: vista.scale = Vector2(zoom, zoom); vista.position = (get_viewport_rect().size / 2.0 - mira * zoom).round()

func botones() -> void:
	var c := CanvasLayer.new(); add_child(c); var f := HBoxContainer.new(); f.position = Vector2(12, 12); c.add_child(f)
	for k: String in ["Avanzar", "Mirar", "mortero", "artilleria", "pesada", "bomba"]: var b := boton(f, k.capitalize(), func() -> void: elige(k)); b.toggle_mode = true; modos[k] = b
	for n: int in [1, 8, 30]: boton(f, "%d T-90" % n, func() -> void: limpia(); coloca(fila(n)); mira = Vector2(640, 420); zoom = 3.0 if n == 1 else 1.0; encuadra())
	boton(f, "Todos adelante", func() -> void:
		for S in carros.lista: S.ordena(clampf(320.0 - S.x, 10, 310), S.y))
	boton(f, "Limpiar", limpia); cuenta = Label.new(); cuenta.add_theme_color_override("font_outline_color", Color.BLACK); cuenta.add_theme_constant_override("outline_size", 6); f.add_child(cuenta); elige("Avanzar")
func boton(f: Control, n: String, que: Callable) -> Button: var b := Button.new(); b.text = n; b.focus_mode = Control.FOCUS_NONE; b.custom_minimum_size.y = 44; b.pressed.connect(que); f.add_child(b); return b
func elige(k: String) -> void:
	modo = k
	for q: String in modos: modos[q].button_pressed = q == k
func fila(n: int) -> Array:
	if n == 1: return [[142, 128, 60]]
	var l := []
	for i in n: var c := i / 15; l.append([90.0 - c * 16.0, 12.0 + (i % 15) * 13.0 + (0.0 if n > 15 else 48.0), 270.0])
	return l
func _unhandled_input(e: InputEvent) -> void:
	if solo or not vista: return
	if e is InputEventMouseMotion and (e.button_mask & (MOUSE_BUTTON_MASK_RIGHT | MOUSE_BUTTON_MASK_MIDDLE) or (modo == "Mirar" and e.button_mask & MOUSE_BUTTON_MASK_LEFT)): mira -= e.relative / zoom; encuadra()
	if not (e is InputEventMouseButton and e.pressed): return
	var p: Vector2 = (e.position - vista.position) / zoom / 4.0
	if e.button_index == MOUSE_BUTTON_WHEEL_UP: zoom = minf(6, zoom + 1); encuadra()
	elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN: zoom = maxf(1, zoom - 1); encuadra()
	elif e.button_index == MOUSE_BUTTON_LEFT and modo != "Mirar":
		if modo != "Avanzar": estalla(modo, p); return
		for i in carros.lista.size():
			if Vector2(carros.lista[i].x, carros.lista[i].y).distance_to(p) < 3.5: elegido = i; return
		if elegido < carros.lista.size(): carros.lista[elegido].ordena(clampf(p.x, 7, 313), clampf(p.y, 7, 203))

# ---- comprobaciones ----
func prueba() -> void:
	var peor := 0.0; var mal := 0
	for r: Dictionary in datos.rutas:
		var o: Array = r.orden; var S := Marcha.new(o[0], o[1], o[2]); S.ordena(o[3], o[4]); var k := 0; var fin := ""
		while fin == "" and k < 6000:
			fin = S.paso()
			if k % 30 == 0: var q: Array = r.cada30[k / 30]; peor = maxf(peor, maxf(absf(S.x - q[0]), maxf(absf(S.y - q[1]), absf(Marcha.corto(S.ang - q[2])))))
			k += 1
		if k != int(r.pasos) or fin != r.fin: mal += 1; print("MAL ", o, " ", k, " ", fin)
	print("marcha: %d recorridos, %d mal, mayor diferencia %.9f" % [datos.rutas.size(), mal, peor]); get_tree().quit(1 if mal or peor > 1e-6 else 0)
func foto(n: String) -> void:
	for i in 3: await RenderingServer.frame_post_draw
	mundo.get_texture().get_image().save_png("res://ref/godot-%s.png" % n)
func corre(s: float) -> void:
	for i in roundi(s * 60.0): pasa(1.0 / 60.0); await get_tree().process_frame
func quieto() -> void:
	for i in 10: pasa(0.0); await get_tree().process_frame
func fotos() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	await quieto(); await foto("suelo"); var im := mundo.get_texture().get_image(); im.convert(Image.FORMAT_RGBA8); var a := im.get_data(); var b := FileAccess.get_file_as_bytes("res://ref/terreno-web.rgba"); var igual := 0; var suma := 0
	for i in range(0, a.size(), 4): var d := maxi(absi(a[i] - b[i]), maxi(absi(a[i + 1] - b[i + 1]), absi(a[i + 2] - b[i + 2]))); suma += d; igual += 1 if d <= 2 else 0
	print("suelo: %.2f %% de los píxeles iguales a la web; diferencia media %.2f de 255" % [igual * 400.0 / a.size(), suma * 4.0 / a.size()])
	coloca([[142, 128, 60]]); await quieto(); await foto("t90"); print(materiales()); carros.lista[0].ordena(190, 90); await corre(6.0); await foto("marcha-6"); await corre(14.0); await foto("marcha-fin")
	limpia(); coloca([[120, 150, 60]]); await quieto(); estalla("artilleria", Vector2(150, 120), 0); var antes := 0.0
	for t: float in [0.1, 0.5, 1.5, 4.0, 10.0, 30.0]: await corre(t - antes); antes = t; await foto("artilleria-%s" % str(t).replace(".", "_"))
	get_tree().quit()
func toma(n: int, f := Callable()) -> String:
	var l: Array[float] = []; var c: Array[float] = []; var h := Time.get_ticks_usec()
	for k in n:
		if f.is_valid(): f.call(k)
		pasa(1.0 / 60.0); c.append(cpu); await get_tree().process_frame; var q := Time.get_ticks_usec(); l.append((q - h) / 1000.0); h = q
	l.sort(); c.sort(); return "%.1f / %.1f / %.1f   (cuentas en CPU %.1f / %.1f)" % [l[n / 2], l[int(n * 0.97)], l[n - 1], c[n / 2], c[int(n * 0.97)]]
func mide() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED); Engine.max_fps = 0; print("ms por fotograma, sin límite: mediana / percentil 97 / peor. ", RenderingServer.get_video_adapter_name(), " ", get_viewport_rect().size)
	for n: int in [1, 8, 30]:
		limpia(); coloca(fila(n)); zoom = 1.0; encuadra(); await quieto(); await toma(120); print("%d quietos: %s" % [n, await toma(200)])
		for S in carros.lista: S.ordena(230, S.y)
		print("%d girando: %s" % [n, await toma(150)]); await corre(2.0); print("%d rectos: %s" % [n, await toma(200)])
		print("%d rectos y artillería cada 2/3 s: %s" % [n, await toma(200, func(k: int) -> void:
			if k % 40 == 0: estalla("artilleria", Vector2(170 + k / 5.0, 100)))])
	limpia(); carros.pon([] as Array[Marcha]); await quieto(); estalla("bomba", Vector2(160, 100), 0); print("bomba aérea sola, 1,5 s: ", await toma(90)); print("bomba aérea sola, después: ", await toma(200)); get_tree().quit()
# qué materiales hay en la lámina de los carros: para vigilar que los números llegan enteros a la gráfica
func materiales() -> Dictionary:
	var r := {}
	for v: Array in [["fino", carros.v_fino], ["junta", carros.v_junta]]:
		var i: Image = v[1].get_texture().get_image(); var h := {}; r[v[0] + " formato"] = i.get_format()
		for y in i.get_height():
			for x in i.get_width(): var c := i.get_pixel(x, y); var k := "%d/%d" % [roundi(c.r * 255.0), roundi(c.a * 255.0)]; h[k] = h.get(k, 0) + 1
		r[v[0]] = h
	return r
# botones y ratón de verdad, con sucesos simulados
func toca(p: Vector2) -> void:
	for baja: bool in [true, false]: var e := InputEventMouseButton.new(); e.button_index = MOUSE_BUTTON_LEFT; e.pressed = baja; e.position = p; e.global_position = p; Input.parse_input_event(e); await get_tree().process_frame
func manos() -> void:
	for i in 20: await get_tree().process_frame
	var S := carros.lista[0]; await toca(Vector2(900, 300)); var anda := S.anda; var destino := Vector2(S.mx, S.my); var b: Button = modos["artilleria"]; await toca(b.get_global_rect().get_center()); var m := modo; await toca(Vector2(400, 500)); var n := estallidos.size()
	for i in 50: await get_tree().process_frame
	for i in 240: await get_tree().process_frame
	print("fps con pantalla sincronizada: ", Engine.get_frames_per_second())
	get_viewport().get_texture().get_image().save_png("res://ref/ventana.png"); var bien := anda and m == "artilleria" and n == 1 and suelo.crateres.size() == 1; print("manos: ", "bien" if bien else "MAL", " ", [anda, destino, m, n]); get_tree().quit(0 if bien else 1)
