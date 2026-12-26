# Escena sencilla: boceto

Ver en `http://localhost:8840/prototipos/belico/escena/boceto.html`. Es un boceto: las imágenes salen de los motores, pero cada vehículo tiene ya su sitio y cada arma su resultado. No hay choques ni cálculo.

**De Jorge:** bocetar una página nueva con un solo terreno y tres acciones (colocar, disparar y mirar). War Assets se queda como taller.
**También de Jorge:** que la torreta gire por separado del casco al disparar.
**Elegida por Jorge (26-12-2026): variante A · Modos.**
**Decidido por Jorge (26-12-2026): se dispara de las dos maneras**, con los carros colocados y desde fuera de la pantalla.
**Decidido por Jorge (26-12-2026): lo colocado se gira y se quita manteniendo el dedo encima**, sin botones fijos. Detalle propuesto por Claude: arrastrar alrededor gira y sale una papelera para quitar. No está en el boceto.
**Decidido por Jorge (26-12-2026): el terreno empieza con una trinchera ya hecha.** No está en el boceto. Por resolver al programar: qué pasa al colocar un vehículo encima y al disparar a la trinchera.
**Propuesta de Claude, por juzgar:** todo lo demás de esta nota.

## Qué queda dentro
- Tres vehículos: T-90, BMP-2 y Ural.
- Tres armas: ametralladora, cañón de 25 mm y cohete.
- Daño en tres pasos: aguanta, inmovilizado y destruido.
- Un botón para suelo, tema y hora. Pasa por seis ambientes; cada tema trae su suelo (Normal, caliza; Ceniza, tierra negra; Óxido, arcilla).
- Mover y acercar con los dedos o el ratón.

## Qué se queda en el taller (War Assets)
- Los otros ocho modelos y las otras cuatro armas.
- Trazar trincheras, colocar posiciones y «Dibujar». La trinchera de la escena viene puesta.
- Elegir daño, impacto, giro, viento, velocidad, rumbo del disparo y color de trazadora.
- Combinar cualquier suelo con cualquier tema.

## Las tres variantes
| | Botones a la vista (móvil) | Colocar | Disparar desde fuera | Repetirlo | Disparar con un carro | Repetirlo | Mirar |
|---|---|---|---|---|---|---|---|
| A · Modos | 8 (5 en «Mirar») | 3 toques | 3 | 1 | 3 | 1 | 1 y arrastrar |
| B · Bandeja | 8 | 2 | 2 | 1 | 2 | 1 | arrastrar |
| C · Al tocar | 2 (5 al abrir el menú) | 2 | 2 | 2 | 2 | 1 | arrastrar |

Cuentan «Volver» y el botón de ambiente. En A, al colocar, si el vehículo ya estaba marcado, es un toque menos.

## La torreta (gesto propuesto por Claude)
Tocas un carro y luego un punto: la torreta gira hacia él por el lado más corto y dispara. El casco no se mueve. Sin botones nuevos.

| | Disparar **desde** el carro | Dispararle **a** él |
|---|---|---|
| A | En «Disparar», sin arma marcada: carro y punto | En «Disparar»: arma y carro |
| B | Sin nada marcado en la bandeja: carro y punto | Arma y carro |
| C | Tocar el carro y, con las armas abiertas, tocar un punto | Tocar el carro y elegir un arma |

- El carro elegido lleva esquinas amarillas. Se suelta tocándolo otra vez; en C, eso vuelve a abrir las armas, y un toque más lo suelta.
- El Ural se puede elegir, pero avisa «Sin torreta» y no dispara. En C sus armas salen igual, porque a él sí se le puede disparar.
- En el boceto, solo dispara un carro intacto, y su disparo inmoviliza. Es de muestra, no una regla.

## Recomendación de Claude antes de elegir: B
Todo se ve, no hay modos que recordar y repetir un disparo cuesta un toque. C deja la escena más limpia, pero hay que descubrirla y no permite disparar al suelo.

## Dudas que cambian el diseño
1. ~~¿Hacen falta las dos maneras de disparar?~~ Sí, las dos.
2. ~~¿Cómo se gira y se quita lo colocado?~~ Manteniendo el dedo encima.
3. ~~¿El terreno empieza vacío?~~ No: con una trinchera ya hecha.

## Para cuando se programe
- Los disparos solo funcionan de verdad sobre el T-90. BMP-2 y Ural necesitan sus propias zonas de daño; aquí se han usado las del T-90 solo para sacar la imagen.
- El motor de vehículos dibuja uno por escena, con la sombra centrada y un corte a los 60 m. Para juntar varios hay que ampliarlo (en `sacar.html` se ve cómo se ha sorteado).
- La torreta gira ya en una copia (`sacar.html`), en 24 posiciones, con el T-90 y el BMP-2. El cañón no sube ni baja por separado. El fogonazo y el trazo del carro están dibujados a mano en el boceto; el impacto es del motor.
- Las rodadas se cortan a unos 45 m del vehículo: en el ordenador se ve el final.

## Archivos
`boceto.html` (las variantes), `pantalla.html?v=a|b|c` (una pantalla suelta), `img/` (se rehace con `node sacar.mjs` y abriendo `sacar.html` en el puerto 8857).
