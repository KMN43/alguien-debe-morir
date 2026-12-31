# Alguien debe morir · fases y decisiones pendientes

Estado a 19-12-2026. Última versión publicada: **0.1.7**.

## Decisiones que te tocan a ti

| # | Qué hay que decidir | Dónde se decide | Bloquea |
|---|---|---|---|
| 1 | **Publicar la 0.1.8** con lo ya hecho sin publicar (ver abajo) | — | — |
| 2 | **Mapa según dónde juguéis**: visto bueno para bajar datos de OpenStreetMap y empezar la fase 1 | — | Mapa por ubicación |
| 3 | **Ideas del grupo** pendientes de valorar: sabotear en secreto las salidas, atacar a otros jugadores | — | — |

## Fases del plan del feedback

| Fase | Qué | Estado |
|---|---|---|
| 1 | Reglas: barricada sin tope, Bombero carga 2 y traje, ruido con 6 vivos | **Hecha y publicada (0.1.7)** |
| 2 | Vista del refugio: balanza de la noche, cartas de la barricada con su desgaste, tres fondos según la vida, quién está y el traje del Bombero | **Hecha** (sin publicar) |
| 3 | Cuándo usar cada carta: dar cartas solo en la Preparación; curas y piezas de la furgoneta siempre, salvo en combate o con la defensa activa | **Hecha** (sin publicar) |
| 4 | Preparación y votación a la vez, votos en directo (solo números), cierre con «Listo», empates al azar, sin delatar el robo | **Hecha** (sin publicar). Las marcas por persona van con la fase 6 |
| 5 | Dados nuevos de PixelLab con la animación C | **Hecha** (sin publicar) |
| 6 | Señal de fase, opción D: barra de fases, mapa que cambia, marcas ✓ ... ↗, cartel al cambiar de fase | **Hecha** (sin publicar) |

Orden recomendado: **4 y 6 juntas** (las dos tocan las marcas de «listo» y la pantalla de cada fase), luego 3.

## Plan: jugar en local o en red (24-12-2026)

Al crear partida se podrá elegir: **en local** (la sala en tu móvil o PC, por el mismo wifi, como ahora) o **en red** (la sala en la Pi, con código de 4 letras y QR, cada uno desde donde esté). Quien se une no elige: escanea el QR o escribe el código.

| Paso | Qué | Estado |
|---|---|---|
| 1 | Instalar el servidor en la Pi kosmodrom siguiendo `pi/LEEME.md` y jugar una partida en casa con móviles reales | **Instalado el 24-12-2026** en `http://192.168.1.85:8841/`; 30 salas de prueba a la vez, 118 MB. Hecho: probado con móviles reales en el paso 2 |
| 2 | Jugar desde fuera: dominio `alguiendebemorir.com` (comprado el 24-12-2026 en Hostinger; ya gestionado por Cloudflare), túnel de Cloudflare con `cloudflared` en `pi/compose.yml`, `URL_PUBLICA` con el dominio, límite de intentos por persona (crear salas y probar códigos) y prueba con datos móviles | **En marcha desde el 24-12-2026** en `https://alguiendebemorir.com` (túnel `kosmodrom`, límite de intentos). Partida con datos móviles probada por Jorge: funciona |
| 3 | Los dos modos en la portada de las apps de Android y Windows, con hueco para el código y aviso si el servidor no responde. Antes, variantes de la portada para elegir | **Siguiente.** La dirección ya está: `https://alguiendebemorir.com` |
| 4 | Probar las apps en móviles reales y publicarlas, solo cuando Jorge lo confirme | Pendiente, después del 3 |

- La clave del túnel va solo en el `.env` de la Pi, nunca en git.
- Las apps comparten `sala.js`, `pantalla.js` y `motor.js` con el servidor y no se han probado desde el commit `d57a5f9`.

## Panel de estadísticas (después de la landing)

Para saber si la gente juega. Maqueta aprobada por Jorge el 24-12-2026: `prototipos/estadisticas/panel.html` (datos inventados). **En la Pi desde el 24-12-2026; falta abrirlo a Tailscale** (paso 2 del panel en `pi/LEEME.md`).

- **Radar de visitas** (diseño aprobado por Jorge el 27-12-2026, `prototipos/estadisticas/radar.html`): el panel pasa a estilo radar CRT y suma el tráfico de la web con la ciudad de cada visita. **Publicado en la Pi el 27-12-2026** con `Actualizar la Pi.cmd`; los archivos de antes están en la Pi, en `anterior-2026-12-27-radar`. La ciudad depende de «Add visitor location headers» en Cloudflare (`pi/LEEME.md`). **Segundo tema, «Consola»** (29-12-2026, en `estadisticas.html`): todo en una pantalla, según una referencia de Jorge; con filtro CRT que se puede quitar; publicado en la Pi el 29-12-2026.
- **Qué se guarda**: visitas (página, ciudad aproximada, origen, móvil o no); salas creadas y si entra alguien; partidas empezadas (personas, bots, mapa, oficios); terminadas (resultado, noches, duración, cuántas personas escapan y cuántas ganan según su objetivo); abandonadas (noche y fase); tutorial empezado y acabado.
- **Privacidad**: números y, desde el radar, la ciudad de cada visita (decidido por Jorge el 27-12-2026). Ni nombres, ni IP, ni nada que identifique a nadie, así que las personas se cuentan con repetidas.
- **Dónde**: en la Pi, en un puerto aparte del juego y abierto solo por Tailscale (decidido por Jorge). El túnel de Cloudflare no debe llegar a él; comprobarlo desde fuera.
- **Datos**: un archivo pequeño en la Pi que sobreviva a las actualizaciones (el contenedor es de solo lectura: hace falta un volumen) y que entre en las copias de seguridad. Las partidas de prueba, marcadas aparte.
- **Límites**: solo cuenta las partidas en red, desde el día en que se instale.
- **Falta**: Tailscale en el PC, si Jorge quiere verlo también ahí.

## Hecho sin publicar todavía

- **Cuentas a la vista** (31-12-2026): tras el dado, fichas que suman (zombis y jugadores) en el saqueo y en la noche.
- **Planear huida** (31-12-2026): con la última pieza, desde la Defensa y quedándose en la base; sustituye al robo con dos dados.
- **Animaciones finales**: huida B y caída A en la pantalla final.
- **Arreglo**: fallo si el vehículo se completaba en plena preparación.

- **Fase 6, señal de fase**: barra de fases, mapa que cambia, marcas por jugador y cartel al cambiar.

- **Fase 4, a la vez**: preparación y votación simultáneas con «Listo», recuento en directo, avisos de los demás sin cerrar tu pregunta, sin delatar a quien puede robar.
- **Fase 3, cuándo usar cartas**: dar solo en la Preparación; curas y piezas en cualquier momento salvo en combate o defensa.

- **Fase 5, los dados**: animación C en la pelea, la horda y la Médica, con cartel del resultado.

- **Fase 2, la base**: balanza «defensa contra horda» con veredicto, cartas de la barricada dibujadas (mordidas y rotas en pedazos), nuevas marcadas, tres fondos del refugio según la vida, quién está con el traje del Bombero.

- Aviso «Las calles están cada vez más infestadas…» las noches en que sale una persona menos, y recordatorio al votar.
- Ayuda corregida: la defensa ya no «se gasta», se queda en la barricada.

## Fallos conocidos

- **El robo se delata en pareja**: tras aportar, si alguien tiene la correa y todas las piezas que faltan, los demás ven «Esperando a [esa persona]…». Hay que arreglarlo con la fase 4 (en las fases secretas, esperar a todos por igual).
- Sin probar en móviles reales: la prueba a dos móviles en el PC (`prueba-pareja.js`) no se ha pasado desde la 0.1.7.

## Para más adelante, sin fecha

- Animación de la furgoneta escapando (final con huida) y de la base echando humo (derrota).
- Ojo en un lugar mirado con el plano, que al tocarlo muestre sus cartas.
- Mapa generado según dónde juguéis (decisión 2).
- Psicópata: se queda difícil a propósito (decidido); revisar cuando haya partidas reales.
- **Repasar los parámetros que generan el mapa pintado** (Jorge, 26-12-2026): carreteras, zombis por la calle, coches, etc.; es una versión que se puede mejorar. Las calles y los edificios están en `mapa-barrio/dibuja.py`, los sliders en `prototipos/mapa-capas/index.html` y las reglas en `mapa-barrio/capas.md`.
