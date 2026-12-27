class_name Suelo extends Node
# El terreno: cadena de capas en la gráfica. Huellas acumuladas → relieve → luz → color. Solo se recalcula cuando cambia algo.
const TAM := Vector2i(1280, 840); const PPM := 4.0
var mat_rel: Array[ShaderMaterial] = []; var salida: SubViewport; var cadena: Array[SubViewport] = []; var sellos: Array[SubViewport] = []
var crateres: Array[Vector4] = []; var tramos: Array = [];
var _roce: Sellador; var _tacos: Sellador; var _borra: Array[Sellador] = []; var _hunde: Sellador; var espera := 0; var _sello := 0; var entra := -1.0

class Sellador extends Node2D:
	# Dibuja una vez los sellos pendientes: [centro en metros, ángulo, tamaño en metros, color]
	var lista: Array = []; var blanca: Texture2D
	func _draw() -> void:
		for s: Array in lista: draw_set_transform(s[0] * PPM, s[1], Vector2.ONE); draw_texture_rect(blanca, Rect2(-s[2] * PPM / 2.0, s[2] * PPM), false, s[3])
		lista.clear()

static func lee(n: String) -> PackedByteArray: return FileAccess.get_file_as_bytes("res://datos/" + n)
static var _guardadas := {}   # cada textura se lee del disco una sola vez
static func textura(n: String, w := TAM.x, h := TAM.y, f := Image.FORMAT_RGBA8) -> ImageTexture:
	if not _guardadas.has(n): _guardadas[n] = ImageTexture.create_from_image(Image.create_from_data(w, h, false, f, lee(n)))
	return _guardadas[n]
static func material(n: String, d := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://sombreado/%s.gdshader" % n)
	for k: String in d: m.set_shader_parameter(k, d[k])
	return m
static func lienzo(t: Vector2i) -> SubViewport:
	var s := SubViewport.new(); s.size = t; s.transparent_bg = true; s.disable_3d = true; s.render_target_update_mode = SubViewport.UPDATE_DISABLED; s.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST; return s
static func blanco() -> ImageTexture: var i := Image.create(4, 4, false, Image.FORMAT_RGBA8); i.fill(Color.WHITE); return ImageTexture.create_from_image(i)

func capa(m: ShaderMaterial) -> SubViewport:
	var s := lienzo(TAM); var r := TextureRect.new(); r.texture = blanco(); r.size = TAM; r.stretch_mode = TextureRect.STRETCH_SCALE; r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; r.material = m; s.add_child(r); add_child(s); cadena.append(s); return s
func acumula(l: Array) -> SubViewport:
	var s := lienzo(TAM); s.render_target_clear_mode = SubViewport.CLEAR_MODE_ONCE; sellos.append(s); add_child(s)
	for n: Sellador in l: s.add_child(n)
	return s
func sellador(n: String) -> Sellador: var s := Sellador.new(); s.blanca = blanco(); s.material = material(n); return s

func _init() -> void:
	_roce = sellador("roce"); _tacos = sellador("tacos"); _hunde = sellador("hunde"); _borra = [sellador("borra"), sellador("borra")]
	var a := acumula([_roce, _borra[0]]); var b := acumula([_tacos, _borra[1]]); var c := acumula([_hunde]); var g := textura("g.bin")
	var d := { "z0": textura("z.bin", TAM.x, TAM.y, Image.FORMAT_RF), "ta": textura("a.bin"), "tb": textura("b.bin"), "tg": g, "n1": textura("n1.bin"), "n2": textura("n2.bin"), "roce": a.get_texture(), "tacos": b.get_texture(), "hundido": c.get_texture() }
	mat_rel = [material("relieve", d), material("relieve", d)]; mat_rel[1].set_shader_parameter("salida", 1)
	var r := capa(mat_rel[0]); var r2 := capa(mat_rel[1]); var l := capa(material("luz", { "rel": r.get_texture(), "rel2": r2.get_texture() }))
	salida = capa(material("suelo", { "rel": r.get_texture(), "rel2": r2.get_texture(), "luz": l.get_texture(), "campo": textura("campo.bin"), "tg": g, "paleta": textura("paleta.bin", 8, 64) })); espera = 6

func inicia(q: Array) -> void:
	for t: Array in q: tramos.append([Vector2(t[0], t[1]), 0.0])
func sella(s: Sellador, dato: Array) -> void: s.lista.append(dato); s.queue_redraw(); _sello = 2; espera = 4
# lo que pisan ahora las dos orugas; dt: cuánto tiempo resume este sello
func rueda(S: Marcha, dt: float) -> void:
	var t := Vector2(2.0 * (1.395 + 0.29 + 0.5), 4.27); var p := Vector2(S.x, S.y); var a := deg_to_rad(S.ang)
	sella(_roce, [p, a, t, Color(absf(S.gira()) * dt, 0, 0)]); sella(_tacos, [p, a, t, Color(fposmod(S.siz, 1.0), fposmod(S.sde, 1.0), 0)])
func aplasta(S: Marcha) -> void:
	var p := Vector2(S.x, S.y)
	if p.x < 108 or p.x > 206 or p.y < 90 or p.y > 146: return
	sella(_hunde, [p, deg_to_rad(S.ang), Vector2(3.59 + 1.7, 6.95 + 1.7), Color(0, 0, 0, 1)])
	for T: Array in tramos:
		var u := Vector2.UP.rotated(deg_to_rad(S.ang)); var d: Vector2 = T[0] - p
		if T[1] < 1.0 and Vector2(maxf(0, absf(d.dot(u)) - 3.475), maxf(0, absf(d.dot(u.orthogonal())) - 1.795)).length() < 0.8: rebaja(T, 1.0)
func rebaja(T: Array, cuanto: float) -> void:
	var q: float = minf(1.0, T[1] + cuanto) - T[1]
	if q > 0.0: T[1] += q; sella(_hunde, [T[0], 0.0, Vector2(7, 7), Color(0, q, 0, 0)])
func revienta(p: Vector2, R: float, fuerza: float, alcance: float) -> void:
	crateres.append(Vector4(p.x, p.y, R, 0.0)); entra = 0.0
	if crateres.size() > 16: crateres.pop_front()
	for b in _borra: sella(b, [p, 0.0, Vector2(R, R) * 3.0, Color.WHITE])
	for T: Array in tramos:
		var f: float = 1.0 - (T[0] - p).length() / alcance
		if f > 0.0: rebaja(T, fuerza / 100.0 * minf(1.0, f * 1.5))

func limpia() -> void:
	crateres.clear(); espera = 6
	for T: Array in tramos: T[1] = 0.0
	for s in sellos: s.render_target_clear_mode = SubViewport.CLEAR_MODE_ONCE; s.render_target_update_mode = SubViewport.UPDATE_ONCE
func avanza(dt: float) -> void:
	if entra >= 0.0:
		entra += dt / 0.25; crateres[-1].w = minf(1.0, entra); espera = maxi(espera, 3)
		if entra >= 1.0: entra = -1.0
	for m in mat_rel: m.set_shader_parameter("crateres", crateres.size()); m.set_shader_parameter("crater", crateres)
	if _sello > 0:
		if _sello == 2:
			for s in sellos: s.render_target_update_mode = SubViewport.UPDATE_ONCE
		_sello -= 1
	for s in cadena: s.render_target_update_mode = SubViewport.UPDATE_ALWAYS if espera > 0 else SubViewport.UPDATE_DISABLED
	espera = maxi(0, espera - 1)
