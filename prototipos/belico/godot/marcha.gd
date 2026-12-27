class_name Marcha extends RefCounted
# Cómo anda el T-90: escena-marcha.js, cuenta por cuenta. Metros, segundos y grados (0 = norte). Un paso son 1/60 s.
const VIA := 2.79; const CAMPO := 12.5; const ARRANCA := 1.29; const GIRO := 36.0; const FRENA := 3.0; const LATERAL := 2.5; const ZANJA := 2.5; const PIVOTA := 40.0; const SALE := 12.0
const PASO := 1.0 / 60.0; const RAD := PI / 180.0; const LARGO := 6.95; const ANCHO := 3.59
var x: float; var y: float; var ang: float
var iz := 0.0; var de := 0.0; var siz := 0.0; var sde := 0.0
var mx := 0.0; var my := 0.0; var anda := false; var pivota := false; var parar := ""; var parado := 0.0; var cerca := INF; var sin_avanzar := 0.0
var vecinos: Array = []   # otros carros que podría tocar
var tramos: PackedVector2Array = []   # trinchera que aún puede tener delante

func _init(px := 0.0, py := 0.0, a := 0.0) -> void: x = px; y = py; ang = a
func ordena(px: float, py: float) -> void: mx = px; my = py; parar = ""; parado = 0.0; cerca = INF; sin_avanzar = 0.0; pivota = false; anda = true
func gira() -> float: return (iz - de) / VIA
static func corto(d: float) -> float: return fposmod(d + 180.0, 360.0) - 180.0

func libre(px: float, py: float, a: float) -> bool:
	for q: Marcha in vecinos:
		var dx := q.x - px; var dy := q.y - py
		if dx * dx + dy * dy < 68.0 and choca(px, py, a, q): return false
	return true
func choca(px: float, py: float, a: float, q: Marcha) -> bool:
	var dx := q.x - px; var dy := q.y - py; var c := absf(cos((a - q.ang) * RAD)); var s := absf(sin((a - q.ang) * RAD)); var L := LARGO / 2.0; var W := ANCHO / 2.0
	for r: float in [a * RAD, q.ang * RAD]:
		var ux := sin(r); var uy := -cos(r)
		if absf(dx * ux + dy * uy) > L + L * c + W * s + 0.3 or absf(-dx * uy + dy * ux) > W + W * c + L * s + 0.3: return false
	return true
func lento() -> float:
	var ux := sin(ang * RAD); var uy := -cos(ang * RAD); var m := INF
	for T in tramos:
		var dx := T.x - x; var dy := T.y - y; var a := dx * ux + dy * uy
		if a < -4.5 or a > 34.0 or absf(-dx * uy + dy * ux) > 3.4: continue
		m = minf(m, sqrt(ZANJA * ZANJA + 2.0 * FRENA * 0.7 * maxf(0.0, a - 4.5)))
	return m
func lleva(q: float, m: float) -> float: return minf(m, q + ARRANCA * (1.0 - q / CAMPO) * PASO) if m > q else maxf(m, q - FRENA * PASO)

func paso() -> String:
	var h := PASO; var v := (iz + de) / 2.0; var dx := mx - x; var dy := my - y; var d := sqrt(dx * dx + dy * dy); var e := corto(atan2(dx, -dy) / RAD - ang) if d > 0.01 else 0.0; var E := absf(e)
	var pasado := d < 1.5 and E > 90.0; var hecho := parar != "" or d < 0.2 or pasado; var quiere := 0.0; var vira := 0.0
	if hecho:
		if parar == "": parar = "llega"
	else:
		if E > PIVOTA: pivota = true
		elif E < SALE: pivota = false
		if d > 1.0 and E > 0.2: vira = signf(e) * minf(minf(GIRO * RAD, E * RAD * 1.4), LATERAL / v if v > 0.5 else 9.0)
		if not pivota: quiere = minf(minf(minf(CAMPO, sqrt(2.0 * FRENA * 0.8 * d)), lento()), minf(maxf(2.0, CAMPO * (1.0 - E / 50.0)) if E > 6.0 and d > 1.0 else 99.0, GIRO * RAD * 0.7 * d / (2.0 * sin(E * RAD)) if E > 3.0 and d > 1.0 else 99.0))
		if vecinos:
			var ux := sin(ang * RAD); var uy := -cos(ang * RAD); var ve := v * v / (2.0 * FRENA) + 1.5; var hueco := ve; var q := 0.25
			while q <= ve:
				if not libre(x + ux * q, y + uy * q, ang): hueco = q - 0.25; break
				q += 0.25
			if hueco < ve: quiere = minf(quiere, sqrt(2.0 * FRENA * 0.8 * maxf(0.0, hueco - 0.1)))
	var medio := absf(vira) * VIA / 2.0; var dentro := maxf(0.0, quiere - medio); var fuera := dentro + 2.0 * medio
	if fuera > CAMPO: dentro -= fuera - CAMPO; fuera = CAMPO
	var i2 := lleva(iz, fuera if vira >= 0.0 else dentro); var d2 := lleva(de, dentro if vira >= 0.0 else fuera); var w := (i2 - d2) / VIA; var an := ang + w * h / RAD; var am := (ang + w * h / RAD / 2.0) * RAD; var V := (i2 + d2) / 2.0
	var nx := x + sin(am) * V * h; var ny := y - cos(am) * V * h
	if (V > 0.0 or w != 0.0) and vecinos and not libre(nx, ny, an): iz = 0.0; de = 0.0; anda = false; return "bloqueado"
	iz = i2; de = d2; x = nx; y = ny; ang = fposmod(an, 360.0); siz += i2 * h; sde += d2 * h
	if hecho and iz == 0.0 and de == 0.0: anda = false; return "llega" if parar == "llega" else "para"
	if d < cerca - 0.1: cerca = d; sin_avanzar = 0.0
	elif V > 0.05 and not pivota: sin_avanzar += h
	parado = parado + h if V < 0.05 and absf(w) < 0.02 else 0.0
	if parado > 1.0 or sin_avanzar > 15.0: anda = false; return "bloqueado"
	return ""
