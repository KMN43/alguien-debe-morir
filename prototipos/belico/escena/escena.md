# Escena sencilla: primera versión real

Variante A · Modos del boceto, con los motores de `juego/web/` importados sin cambiarlos. Se abre en `http://localhost:8840/prototipos/belico/escena/escena.html` (servidor `alguien-debe-morir`). `?amb=normal-dia|normal-noche|ceniza-dia|ceniza-noche|oxido-dia|oxido-noche` elige el ambiente.

## Cómo se maneja
- **Colocar y orientar:** se elige vehículo, se pulsa en el terreno y se arrastra: aparece y mira hacia el dedo o el ratón; al soltar, se queda. Un toque suelto lo pone con la última orientación. Otro dedo lo cancela.
- **Disparar desde fuera:** se marca un arma o una explosión y se toca un punto. **Desde un carro:** sin arma marcada, se toca el carro y luego el punto; gira la torreta, no el casco. Otro toque al carro lo suelta.
- **Girar y quitar:** con el dedo encima del vehículo salen el cuadro del morro y la papelera. Se arrastra alrededor para girar; tocar fuera lo cierra.
- **Mover y acercar:** en «Mirar», un dedo mueve. En cualquier modo, dos dedos mueven y acercan, y la rueda acerca. De lejos se ven 320 m de ancho en el ordenador y casi los 210 m de alto en el móvil.

## Decidido por Jorge (26-12-2026)
- Tres modos; las dos maneras de disparar; girar y quitar con el dedo encima; el terreno empieza con una trinchera.
- Un vehículo colocado sobre la trinchera **la aplasta**, y sin él sigue hundida.
- **Todas las armas van dañando** la trinchera, según su fuerza, hasta derrumbar el tramo.
- T-90, BMP-2 y Ural; ametralladora, cañón y cohete; daño en tres pasos (aguanta, inmovilizado, destruido); un botón de ambiente con seis.

- Después de probarla: pulsar y arrastrar para orientar al colocar, todos los tipos de disparo y de explosión, y alejar más la vista.

## Propuesto por Claude, sin decidir
- `EXPLOSIONES` y `AGUANTE`, en `reglas.js`: a cuántos metros destruye o inmoviliza cada explosión (el T-90 aguanta más y el Ural, menos) y cuánto hunde la trinchera. El estallido en el aire y el fósforo solo pueden con el Ural.
- Las explosiones cavan cráteres con relieve (se guardan los 60 últimos) y se ven a la vez las 6 últimas.
- El terreno pasa de 160 × 105 a 320 × 210 m, con la misma trinchera en medio, para poder alejar la vista.
- Los números de `reglas.js`. Para derrumbar un tramo de unos 3 m: 35 toques de fusil, 10 de ametralladora, 3 de cañón o de flecha de carro, y 2 de cohete o de explosivo. El T-90 usa las reglas de daño del motor; las del BMP-2 y el Ural son nuevas.
- El T-90 dispara su cañón y el BMP-2, el suyo de 25 mm. El Ural avisa «Sin torreta».
- Un carro inmovilizado sigue disparando; uno destruido, no.
- No se puede colocar ni girar un vehículo encima de otro («Aquí no cabe»). Máximo, 12.
- Si hay otro vehículo en medio, la bala le da a él.
- Al quitar un vehículo se van también sus rodadas y su quemadura.
- Los vehículos dañados no se reparan: se quitan y se vuelven a colocar.

## Tiempo por fotograma
En el PC de Jorge (Radeon RX 6650 XT), en el navegador integrado, el 26-12-2026. Milisegundos: mediana y, entre paréntesis, casi el peor. Para ir a 30 por segundo hay que estar por debajo de 33. Quieta, la escena no redibuja nada.

| De cerca (zoom 3), tres vehículos, según el ambiente | 375 × 812 | 1280 × 800 |
|---|---|---|
| Ardiendo | 4–13 (23) | 6–16 (54) |
| Ardiendo y con disparos | 4–12 (27) | 6–16 (55) |
| Los tres redibujándose a la vez | 14–19 (31) | 15–22, y 50 en Normal de noche (69) |

| De lejos (zoom 1), de noche | 375 × 812 | 1280 × 800 |
|---|---|---|
| Tres vehículos ardiendo | 3 (17) | 3 (17) |
| Con cohetes | 7 (22) | 9 (26) |
| Con una de artillería | 13 (35) | 19 (40) |
| Bomba aérea sola, primer segundo y medio | 21 (33) | 30 (64) |
| Bomba aérea sola, después | 14 (26) | 14–19 (24) |
| Bomba aérea y tres ardiendo, primer segundo y medio | 38 (62) | 47 (93) |
| Bomba aérea y tres ardiendo, después | 23–33 (40) | 28–34 (56) |

- La bomba aérea se aligeró el 27-12-2026 sin cambiar su imagen: la noche se calcula con una tabla (`anochece()` en `mundo.js`, idéntica a la del motor) y, pasado lo gordo, solo se repinta hasta donde llega el humo. Quitarle humo se probó y se descartó: apenas ahorraba y perdía la corona de polvo. Se mide con `medida-bomba.js`.
- Aún puede dar un tirón corto al estallar si hay más cosas ardiendo.
- Solo se repinta la zona con actividad (`zonas()` en `mundo.js`). La tabla de cerca es anterior al último ajuste de márgenes, que solo la puede bajar.
- Medidas de una pasada y con un PC de sobremesa: **no dicen cómo irá en un móvil**.
- Preparar el terreno entero cuesta 0,8 s en node, al abrir y al cambiar de ambiente; un cráter de bomba, 50 ms.

## Comprobado
- `node prueba.mjs` (2160 comprobaciones, unos 14 s): terreno, reglas, choques, colocar, orientar, girar, quitar, las siete armas, las ocho explosiones y todos los daños.
- `await (await import('./prueba-pantalla.js')).default()` en la consola de la escena recién cargada (369 comprobaciones; con `{ mide: false }` se salta las medidas): gestos con dedos simulados, cada arma y explosión desde su botón, 44 px sin pisarse, y que repintar por zonas no deja nada viejo. Sin fallos de día y de noche a 1280 × 800 y a 375 × 812.

## Sin comprobar
- **Un móvil de verdad:** ni el tacto, ni la velocidad, ni el calor o la batería. Tampoco iPhone ni otros navegadores.
- 12 vehículos a la vez, en velocidad.

## Limitaciones
- El cañón gira con la torreta, pero no sube ni baja.
- La sombra de un vehículo no cae sobre otro.
- No se guarda nada: al recargar, empieza de nuevo.

## Archivos
`escena.html` y `pantalla.js` (botones, dedos y cámara), `mundo.js` (qué pasa), `terreno.js` (suelo y trinchera), `vehiculo.js` (cada vehículo), `reglas.js` (los números), `prueba.mjs`, `prueba-pantalla.js` y `medida-bomba.js`. El boceto sigue como estaba.
