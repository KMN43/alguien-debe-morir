class_name Carros extends Node2D
# Los T-90. Cada uno tiene su celda en una lámina 3D a 4 × la resolución; de ahí sale su dibujo pixelado. Este nodo los pone en el mapa.
const CELDA := 22.0; const LADO := 88
var lista: Array[Marcha] = []; var mallas: Array[ArrayMesh] = []; var pares: Array = []; var cols := 1; var filas := 1; var marco: Vector3
var v_sol: SubViewport; var v_fino: SubViewport; var v_junta: SubViewport; var espera := 0; var antes: PackedFloat64Array = []
var datos: Dictionary; var paleta: Texture2D; var mapas: Array = []

func malla(n: String) -> ArrayMesh:
	var f := Suelo.lee(n).to_float32_array(); var v := PackedVector3Array(); var no := PackedVector3Array(); var uv := PackedVector2Array()
	for i in range(0, f.size(), 8): v.append(Vector3(f[i], f[i + 1], f[i + 2])); no.append(Vector3(f[i + 3], f[i + 4], f[i + 5])); uv.append(Vector2(f[i + 6], f[i + 7]))
	var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = v; a[Mesh.ARRAY_NORMAL] = no; a[Mesh.ARRAY_TEX_UV] = uv; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); return m
func prepara(d: Dictionary) -> void:
	datos = d; mallas = [malla("t90-casco.bin"), malla("t90-torre.bin")]; paleta = Suelo.textura("paleta.bin", 8, 64)
	for k: String in ["casco1", "torre1"]: var q: Dictionary = d.mapa[k]; mapas.append([Suelo.textura("mapa-%s.bin" % k, int(q.w), int(q.h), Image.FORMAT_R8), Vector4(q.a0, q.b0, q.w / q.ppm, q.h / q.ppm)])
func lamina(t: Vector2i) -> SubViewport:
	var s := Suelo.lienzo(t); s.disable_3d = false; s.own_world_3d = true; s.msaa_3d = Viewport.MSAA_DISABLED; var c := Camera3D.new(); c.projection = Camera3D.PROJECTION_ORTHOGONAL; c.position = Vector3(0, 0, 50); s.add_child(c); add_child(s); return s
func pon(l: Array[Marcha]) -> void:
	lista = l; pares.clear(); antes.clear(); espera = 8
	for v: SubViewport in [v_sol, v_fino, v_junta]:
		if v: v.queue_free()
	if l.is_empty(): v_sol = null; v_fino = null; v_junta = null; queue_redraw(); return
	cols = ceili(sqrt(l.size())); filas = ceili(float(l.size()) / cols); var t := Vector2i(cols, filas) * LADO; var plano := Vector2(cols, filas) * CELDA
	v_sol = lamina(t * 4); v_fino = lamina(t * 4); v_junta = Suelo.lienzo(t); add_child(v_junta)
	var m_sol := Suelo.material("sol", { "plano": plano }); var ms: Array = []
	for i in 2: ms.append(Suelo.material("carro", { "plano": plano, "sol": v_sol.get_texture(), "mapa": mapas[i][0], "caja": mapas[i][1], "pintura": float((datos.rampas as Array).find("oliva")) }))
	var m_piso := Suelo.material("carro", { "plano": plano, "sol": v_sol.get_texture(), "piso": true }); var cuadro := QuadMesh.new(); cuadro.size = Vector2(CELDA, CELDA)
	for i in l.size():
		var par: Array = []; var c := centro(i)
		for k in 2:
			for q in 2: par.append(cuerpo(mallas[k], [m_sol, ms[k]][q], [v_sol, v_fino][q], c))
		cuerpo(cuadro, m_piso, v_fino, c); pares.append(par); antes.append(INF)
	var r := TextureRect.new(); r.texture = Suelo.blanco(); r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; r.size = t; r.material = Suelo.material("junta", { "fino": v_fino.get_texture(), "tam": Vector2(t) }); v_junta.add_child(r)
	material = Suelo.material("pinta_carro", { "datos": v_junta.get_texture(), "paleta": paleta, "tam": Vector2(t) })
func cuerpo(m: Mesh, mat: Material, v: SubViewport, c: Vector3) -> MeshInstance3D: var o := MeshInstance3D.new(); o.mesh = m; o.material_override = mat; o.position = c; o.extra_cull_margin = 16384.0; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; v.add_child(o); return o
func centro(i: int) -> Vector3: return Vector3((i % cols + 0.5) * CELDA, -(floorf(float(i) / cols) + 0.5) * CELDA, 0)
func avanza() -> void:
	if not v_sol: return
	for i in lista.size():
		var S := lista[i]
		if S.ang != antes[i]:
			antes[i] = S.ang; espera = maxi(espera, 3); var b := Basis(Vector3(0, 0, 1), -deg_to_rad(S.ang)); var c := centro(i)
			for k in 2: pares[i][k].transform = Transform3D(b, c); pares[i][2 + k].transform = Transform3D(b, c + b * Vector3(0, -0.35, 1.05))
	for v: SubViewport in [v_sol, v_fino, v_junta]: v.render_target_update_mode = SubViewport.UPDATE_ALWAYS if espera > 0 else SubViewport.UPDATE_DISABLED
	espera = maxi(0, espera - 1); queue_redraw()
func _draw() -> void:
	if not v_junta: return
	var o := range(lista.size()); o.sort_custom(func(a: int, b: int) -> bool: return lista[a].y < lista[b].y)
	for i: int in o: draw_texture_rect_region(v_junta.get_texture(), Rect2(Vector2(roundf(lista[i].x * 4.0), roundf(lista[i].y * 4.0)) - Vector2(LADO, LADO) / 2.0, Vector2(LADO, LADO)), Rect2(Vector2(i % cols, floorf(float(i) / cols)) * LADO, Vector2(LADO, LADO)))
