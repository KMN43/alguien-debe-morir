# Alguien debe morir

Juego de zombis con N-1 plazas: versión física y versión digital de prueba (sola contra IA, en pareja con un móvil cada uno, y un archivo único para compartir). Responde en español.

## Comprobar los cambios
- `node prueba.js 300`, `node prueba-red.js 300` y `node prueba-muertos.js` en `juego/`: reglas, que en pareja no se filtre nada privado y que un muerto que deja el móvil no atasque la partida.
- `node prueba-mapa.js` en `juego/`: incendios de cada partida (misma semilla, mismo mapa en todos los móviles; márgenes).
- En pantalla: servidor `alguien-debe-morir` del navegador integrado (puerto 8840) y, en la consola de `juego/index.html`, `await (await import('./prueba-pantalla.js')).default(semilla)`. Pareja: `node servidor.js --local` y `prueba-pareja.js` desde `http://localhost:8841/` (crea su sala).
- Varias salas: `node prueba-salas.js 30` en `juego/` (que no se mezclen, memoria, máximo y caducidad); con una dirección detrás, contra ese servidor.
- Partida de prueba de la web: `node prueba-tutorial.js 200` en `juego/` (`--ver` la enseña paso a paso). Si cambian las reglas de `motor.js`, el guion puede dejar de cuadrar.
- Estadísticas: `node prueba-estadisticas.js` en `juego/`.
- Docker para la Pi: `pi/` (pasos en `pi/LEEME.md`). En el PC: `docker build -f pi/Dockerfile -t alguien-debe-morir .`
- Mirar cada cambio visual en móvil: `Ver como en el móvil.html` (o `?tactil` en la dirección para jugar a toques).
- Después, `python empaquetar.py` regenera `Alguien debe morir.html`.
- Terreno del juego bélico (`prototipos/belico/terreno/`, ver `sistema.md`): `python terreno.py [mapa]` y `node prueba.mjs [mapa]` (Pastriz por defecto, `las-fuentes`...); visor en `visor.html?mapa=<id>` (8840).
- App de Windows (`pc/`, Electron): `npm.cmd start` la abre y `npm.cmd run dist` hace el instalador `pc/dist/alguien-debe-morir-pc.exe`. Usa la portada de `app/src` (con textos del PC) y la misma `juego/sala.js`; la sala abre el puerto 8841 al wifi solo al «Crear partida» (`ADM_PRUEBA_SALA=1` la abre al arrancar, para probar). `release.mjs` también la compila y la sube.
- App Android (`app/`): `npm.cmd run apk` compila la APK firmada (clave de BiblioScan, `mobile/keystore.properties`). `npm.cmd run release` la publica en GitHub Releases (`KMN43/alguien-debe-morir`): solo cuando Jorge lo confirme. Desde Git Bash, `node release.mjs --notes "..."` en `app/` (npm.cmd rompe las comillas de las notas). Iconos: `python make-icons.py` desde `logo-original.jpg`. El servidor del móvil anfitrión (`ServidorSala.java`) se prueba en el PC: `javac -encoding UTF-8 -d app/prueba/clases app/android/app/src/main/java/com/kmn43/alguiendebemorir/ServidorSala.java app/prueba/PruebaServidor.java` y `java -cp app/prueba/clases PruebaServidor juego 8842 app/prueba/sala-node.js`; luego `prueba-pareja.js` desde `http://localhost:8842/vacia.html`.

## Lo que no se ve a simple vista
- Pantalla del móvil: `medir()` en `pantalla.js` calcula el alto libre (ventana menos barras del sistema) y pone `compacto`/`mini` en la raíz; `cabePanel()` añade `lleno` y `votando` si el panel no cabe. Los estilos de esas clases están en `index.html`. Las medidas se ven al final de «Cómo se juega».
- Un archivo nuevo en `juego/` hay que añadirlo a la lista de `servidor.js`, a `empaquetar.py`, a `app/build-www.mjs` y a `pc/build-www.mjs`.
- La sala de red está en `juego/sala.js` y la usan los dos servidores: `servidor.js` (PC) y la app (`anfitrion.html` + `puente.js` + `ServidorSala.java`). Un cambio en la sala va ahí, no en los servidores. Solo `servidor.js` lleva varias salas (código de 4 letras, `window.SALA`); la app y el PC siguen con una.
- Web (solo `servidor.js`, no las apps): portada, explorador y estilos en `juego/web/`; `/mapa/<id>-<modo>.json` da un mapa en un modo; `/tutorial` es `index.html` con `tutorial.js` (guion fijo y ventanas que señalan). Lo que se añada a `juego/web/` se sirve solo.
- Estadísticas (`juego/estadisticas.js`, panel `estadisticas.html`): solo números, nunca nombres, IP ni códigos. Solo se guardan con `DATOS=carpeta`, y el panel sale en `PUERTO_PANEL`, nunca por el del juego. Pruebas en el servidor real: `/qr?prueba` y `/tutorial?prueba`.
- Repositorio propio y local (`git init` aquí); el de BiblioScan, que es público, ignora esta carpeta. Ni claves en git.
- Mapas del juego (`juego/mapas.js`, lo anima `juego/mapa.js`): Las Fuentes ('barrio'), El Gancho y Actur, cada uno en los cuatro estilos de paleta del visualizador (los elige quien crea la partida). Para rehacerlos: `python mapa-barrio/regenerar.py <id>` (capas y `sitios.json`, los ocho lugares), en el visualizador servido por `visor.py` (8850) `paraJuego()` y `fetch('/api/juego', {method:'POST', body: JSON.stringify(paraJuego())})` por cada mapa con los ajustes por defecto, y `python mapa-barrio/para-juego.py`. Con el panel del navegador oculto el mapa no se anima.
- Incendios de cada partida: `mapas.js` lleva el día y la noche sin fuegos ni luces, y `luz` (plano, edificios que pueden arder, parches de los monumentos quemados); `juego/mapa.js` lo compone con la semilla visual (`sala.fuegos`), que nunca es la del motor. Quien pinte un mapa debe usar `Mapa.pon()`, no leer `noche`. Los efectos de la luz (`FUEGO`, `LUZ`) se prueban en `prototipos/incendios/`.
- Mapa por capas de cualquier sitio: `python mapa-barrio/visor.py` (http://localhost:8850, servidor `mapa-visor`) busca en OpenStreetMap y genera con `mapa-barrio/generar.py`; reglas de capas en `mapa-barrio/capas.md`. Los mapas generados quedan en `prototipos/mapa-capas/mapas/`, fuera de git.
- Mapas de barrios reales: fuera del repositorio de código, pero pueden ir dentro de la APK publicada en GitHub (Jorge: «nadie sabe dónde vivo, no es privado ni preocupante»).
- Sonido: `juego/sonido.js` (Web Audio, botón de silencio) y `juego/sonido-datos.js`, que se genera: cambia `sonido/elegidos.json` y ejecuta `python sonido/construir.py` (ffmpeg). Los candidatos (`sonido/candidatos/`, fuera de git) se bajan con `sonido/urls*.txt`.
- Las decisiones van en la ficha de Kosmodrom (`01 Projects/Alguien debe morir.md`): solo las de Jorge, no propuestas mías. Él lleva la iniciativa creativa.

## Diseño
- Variante A de `guia-estilo/`: paleta cerrada, letra pixelada propia (`fuente.py`), interfaz mínima en el móvil (mapa, cartas y jugadores en una pantalla).
- Botones: acción = rojo sólido; pulsado o seleccionado = amarillo; varias opciones = tono actual con borde liso. Nunca líneas discontinuas en botones. Excepción: las etiquetas de los lugares del mapa siguen oscuras, y la elegida en crema.
- Mapa: sin llamas (humo sí) y sin texto, nombres de calles ni números. La luz respeta los edificios.
