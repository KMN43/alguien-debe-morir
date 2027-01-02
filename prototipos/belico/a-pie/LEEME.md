# LKP a pie (1-1-2027)

**Resultado: no engancha** (Jorge, tras jugarla). Fallan el manejo, la cámara, los enemigos y la propia idea; ningún momento le gustó. No seguir por aquí. Se queda como prueba técnica: colisiones, huecos, visión y caminos sobre la ciudad funcionan.

Prueba jugable para una sola pregunta: **¿apetece seguir jugando a los cinco minutos?** Una parcela de cuatro manzanas, un fusil, una carga y cinco enemigos. Sin vehículos, dron, historia ni tema.

Abrir: servidor `alguien-debe-morir`, `http://localhost:8840/prototipos/belico/a-pie/`. Usa los módulos y datos de `../ciudad/` sin cambiarlos.

**Decidido por Jorge:** cámara que te sigue como un dron (zoom, giro e inclinación) y algunos muros ya abiertos al empezar.

| Tecla | Hace |
|---|---|
| WASD, Mayús, C, Espacio | andar, correr, agacharse, saltar algo bajo |
| Ratón | apuntar y disparar; sobre el cuerpo, la altura cuenta (la cabeza mata) |
| R, F | recargar; poner la carga y, otra vez, volarla |
| Botón derecho o Q/E, rueda | girar e inclinar, acercar |
| Esc, M, Intro | pausa, silencio, otra partida al acabar |

## Archivos
- `mundo.js`: colisiones, rayos y suelo. Pregunta al derribo de la ciudad qué muro falta, así que hueco visto = hueco por el que se pasa, se ve y se dispara.
- `boquetes.js`: elige seis muros por semilla y comprueba que se entra. Radio de 1,5 m: con más, se viene abajo la fachada.
- `rastro.js`: caminos en casillas de 0,5 m. `juego.js`: la partida, sin pantalla; los números, en la tabla `N`.
- `escena.js` (pintado y corte de lo que tapa), `figura.js`, `sonido.js` (sintetizado), `pantalla.js` (mandos y cámara).

## Reglas puestas por Claude, por validar
- Solo se dibujan los enemigos que tu personaje podría ver; a los demás se les oye (`?ver` los enseña siempre).
- Dos heridas se aguantan (cojeas y no corres); la tercera mata, y un tiro en la cabeza también. Ellos aguantan una.
- Cuatro cargadores de 20; pasar junto a un caído da otro. Los que quedan se ven en la espalda.
- Si te pierden, dos van a la silueta y el resto rodea hacia donde ibas. Sin pistas, rondan cada vez más cerca.

## Probar
- `node prueba.mjs` (unos 11 s; una parte: `node prueba.mjs busca`).
- Sin gráfica: `node ver.mjs <carpeta> <semilla> "expresión"…`, con `lkp` en la consola (`lkp.avanza(segundos, mando)`).
- Medido en la Radeon RX 6650 XT: 60 imágenes por segundo (tope puesto), 2,5 ms por cuadro; el peor, 50 ms, al volar la carga.

## Límites
- Solo la planta baja; no se sube a pisos. Las trincheras de la parcela y sus vehículos militares no están.
- Los cristales y escaparates paran las balas: la ciudad no tiene nada detrás hasta que se abre un hueco.
