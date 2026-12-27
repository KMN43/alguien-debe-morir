# Escena sencilla: primera versión real

Variante A · Modos del boceto, con los motores de `juego/web/` importados sin cambiarlos. Se abre en `http://localhost:8840/prototipos/belico/escena/escena.html` (servidor `alguien-debe-morir`). `?amb=normal-dia|normal-noche|ceniza-dia|ceniza-noche|oxido-dia|oxido-noche` elige el ambiente.

## Cómo se maneja
- **Colocar y orientar:** se elige vehículo, se pulsa en el terreno y se arrastra: aparece y mira hacia el dedo o el ratón; al soltar, se queda. Un toque suelto lo pone con la última orientación. Otro dedo lo cancela.
- **Disparar desde fuera:** se marca un arma o una explosión y se toca un punto. **Desde un carro:** sin arma marcada, se toca el carro y luego el punto; gira la torreta, no el casco. Otro toque al carro lo suelta.
- **Girar y quitar:** con el dedo encima del vehículo salen el cuadro del morro y la papelera. Se arrastra alrededor para girar; tocar fuera lo cierra.
- **Limpiar:** la escoba de arriba a la derecha quita todo y deja el terreno como al empezar, en el mismo ambiente. Pide un segundo toque, porque no se puede deshacer.
- **Mover y acercar:** en «Mirar», un dedo mueve. En cualquier modo, dos dedos mueven y acercan, y la rueda acerca. De lejos se ven 320 m de ancho en el ordenador y casi los 210 m de alto en el móvil.

- **Avanzar (solo el T-90):** en «Avanzar» se toca el carro y luego el punto; si solo hay uno, ya sale elegido. Una marca amarilla señala el destino. Tocar otro punto en marcha cambia el destino; tocar el carro lo para, y otro toque lo suelta. Al pasar a «Disparar» sigue elegido. Con `?avance=arrastrar` no hay botón: se tira del carro hasta el punto, y un toque lo para. **Falta que Jorge elija una de las dos.**

## Decidido por Jorge (26-12-2026)
- Tres modos; las dos maneras de disparar; girar y quitar con el dedo encima; el terreno empieza con una trinchera.
- Un vehículo colocado sobre la trinchera **la aplasta**, y sin él sigue hundida.
- **Todas las armas van dañando** la trinchera, según su fuerza, hasta derrumbar el tramo.
- T-90, BMP-2 y Ural; ametralladora, cañón y cohete; daño en tres pasos (aguanta, inmovilizado, destruido); un botón de ambiente con seis.

- Después de probarla: pulsar y arrastrar para orientar al colocar, todos los tipos de disparo y de explosión, y alejar más la vista.

- Que el T-90 avance hasta donde se toque, con sus rodadas al pasar (27-12-2026). Aún sin ataque ni soldados.

## Propuesto por Claude, sin decidir
- **Trinchera:** el T-90 la cruza a unos 9 km/h y la aplasta por donde pasa.
- **Rodadas:** las que lleva al colocarlo son «por donde vino». Al arrancar pasan a ser del terreno y las nuevas siguen desde ahí. Las de un carro que ha andado se quedan aunque se quite; solo las borra un cráter. Sin andar, al quitarlo se van, como antes.
- **Obstáculos:** frena y para antes de tocar un vehículo, un resto o una torreta caída («No puede pasar»). No los rodea.
- No da marcha atrás: si el punto está detrás, pivota. A menos de 4 m, «Demasiado cerca».
- La torreta que ya ha apuntado guarda su rumbo aunque el casco gire; si no ha apuntado, va con el casco. Puede disparar en marcha.
- Si lo inmovilizan o destruyen en marcha se queda en seco donde estaba.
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

## La marcha del T-90
En `MARCHA` (`reglas.js`) y `marcha.js`. Cada oruga lleva su velocidad y ninguna va hacia atrás: girar es frenar una, y girar en el sitio, pivotar sobre la que está parada. Así gira la familia del T-72; no hace girar las orugas en sentidos contrarios. Va a pasos fijos de 1/60 s: misma salida y misma orden, mismo recorrido, vaya a los fotogramas que vaya.

| Cifra | Valor | De dónde sale |
|---|---|---|
| Entre orugas, ancho de oruga, largo que pisa | 2,79 m, 58 cm, 4,27 m | T-72A, descripción técnica del ministerio soviético y [Wikipedia en ruso](https://ru.wikipedia.org/wiki/Т-72); la misma oruga se vende para el [T-90A](https://bmz.ru/172-55-010sb-1-gusenica) |
| Campo a través | 45 km/h | T-90, [GlobalSecurity](https://www.globalsecurity.org/military/world/russia/t-90-specs.htm), leído solo en el buscador; otras fuentes dan 35-40 de media en pista para el T-72 |
| De 0 a 32 km/h | 12 s | T-90 de 950 CV, [recopilación de Bergter](https://defence.bergter.com/blog/acceleration): fuente secundaria, leída solo en el buscador |
| Giro en el sitio | 36° por segundo, 2,79 m de radio | T-72, [Tankograd](https://thesovietarmourblog.blogspot.com/2017/12/t-72-part-2.html): unos 10 s la vuelta |
| Frenada, giro en marcha, paso de la trinchera | 3 m/s², 2,5 m/s², 2,5 m/s | **Estimados** |

En trayectos de 60 m apenas pasa de 28 km/h: pesa y tarda en coger velocidad.

Las rodadas son una capa del terreno (`rueda()` y `surca()` en `terreno.js`): la huella marca sus tacos, el reborde sube a los lados y, donde la oruga se arrastra de lado, la tierra queda revuelta.

## Tiempo por fotograma
### Avanzando
En el PC de Jorge, a 60 fotogramas por segundo, el 27-12-2026. Milisegundos: mediana y, entre paréntesis, el percentil 97. Para ir a 60 hay que estar por debajo de 16; a 30, de 33.

| De día | 375 × 812, cerca | 375 × 812, lejos | 1280 × 800, cerca | 1280 × 800, lejos |
|---|---|---|---|---|
| Un T-90 girando | 1 (6) | 4 (16) | 1 (7) | 3 (20) |
| Un T-90 recto | 0,2 (5) | 0,2 (6) | 0,2 (15) | 0,1 (8) |
| Tres girando a la vez | 2 (14) | 4 (22) | 3 (20) | 4 (29) |
| Tres rectos | 1 (14) | 3 (18) | 1 (15) | 2 (15) |
| Tres rectos y disparando | 2 (18) | 4 (27) | 2 (18) | 6 (42) |
| Ocho girando a la vez | 19 (45) | 30 (51) | 22 (52) | 28 (51) |
| Ocho rectos | 6 (40) | 7 (43) | 6 (37) | 7 (42) |

- De noche, con uno y tres, sale parecido: percentil 97 de hasta 27 en móvil y 45 en escritorio.
- Hay fotogramas sueltos de 50 a 85 ms, sobre todo en el primer disparo y al arrancar.
- El gasto es redibujar el carro cuando gira: unos 4 ms cada uno, y a veces hasta 14, porque hay que esperar a que la tarjeta gráfica devuelva la imagen. En línea recta el dibujo solo se mueve.
- Se mide con `medida-avance.js`.

**Seguir con el motor propio o probar Godot:** seguir. Tres carros a la vez van sobrados en el PC. Con ocho girando juntos se cae por debajo de 30 por segundo en los peores momentos, y tiene arreglo sin cambiar de motor: guardar el carro ya dibujado en cada rumbo (unas 120 imágenes) y no volver a pedirlo. Antes del ataque completo hay que probar esto en un móvil de verdad. Godot tendría sentido si el móvil no aguanta ni así, o si se quieren muchas decenas de vehículos y soldados.

### Quieta, ardiendo y con disparos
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
- `node prueba.mjs` (2655 comprobaciones, unos 15 s): marcha, rodadas, obstáculos y cruce de la trinchera; terreno, reglas, choques, colocar, orientar, girar, quitar, las siete armas, las ocho explosiones y todos los daños.
- `await (await import('/prototipos/belico/escena/prueba-pantalla.js')).default()` en la consola de la escena recién cargada (510 comprobaciones, o 429 con `?avance=arrastrar`; con `{ mide: false }` se salta las medidas): gestos con dedos simulados, cada arma y explosión desde su botón, 44 px sin pisarse, y que repintar por zonas no deja nada viejo. Sin fallos de día y de noche a 1280 × 800 y a 375 × 812.

- El 27-12-2026 se arregló un fallo de antes: al apagarse una explosión, los terrones que habían caído lejos se quedaban un tono más oscuros hasta que algo repintaba esa zona.

## Sin comprobar
- **Un móvil de verdad:** ni el tacto, ni la velocidad, ni el calor o la batería. Tampoco iPhone ni otros navegadores.
- 12 vehículos a la vez, en velocidad. Con ocho T-90 andando, sí.
- Los tiempos se tomaron con el panel del navegador tapado, que puede dar picos de más.

## Limitaciones
- El cañón gira con la torreta, pero no sube ni baja.
- La sombra de un vehículo no cae sobre otro.
- Un disparo desde fuera a un carro en marcha va a donde estaba al tocar: vuela décimas de segundo y casi no se nota.
- El carro no cabecea ni se inclina con el terreno.
- No se guarda nada: al recargar, empieza de nuevo.

## Archivos
La página y los módulos viven en `juego/web/` (`escena.html` y `escena-*.js`), y la web los sirve en `/proyectos/war-assets/escena`; los de esta carpeta solo los reexportan, y `escena.html` lleva a la de allí. `escena.html` y `escena-pantalla.js` (botones, dedos y cámara), `mundo.js` (qué pasa), `marcha.js` (cómo anda el T-90), `terreno.js` (suelo, trinchera y rodadas), `vehiculo.js` (cada vehículo), `reglas.js` (los números), `prueba.mjs`, `prueba-pantalla.js`, `medida-bomba.js` y `medida-avance.js`. El boceto sigue como estaba.
