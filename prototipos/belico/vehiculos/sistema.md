# Vehículos destruidos

Jorge pidió varias clases, destruidas de formas distintas, que ardan y humeen, y eligió casco y llamas (abajo). El resto es propuesta. Ya está en la vista de trincheras.

- Visor: `index.html` (servidor `alguien-debe-morir`, `/prototipos/belico/vehiculos/index.html`). La vista «Para elegir» compara las variantes.
- Prueba: `node prueba.mjs` (unos 4 s).

## La idea

Un vehículo no es una imagen. Es una receta en metros (clase + daño + semilla) que se monta encima del relieve de `../fortificaciones/`. Por eso la luz, la sombra y la altura son las mismas que las de la tierra, y sirve cualquier orientación. La misma semilla da siempre el mismo vehículo y el mismo humo.

| Archivo | Qué hace |
|---|---|
| `recetas.js` | Clases, daños, estados. `vehiculo()` da volúmenes, chatarra, rodadas y focos. `suma()` pone en el plano lo que toca el suelo |
| `volumen.js` | `monta()` lo levanta sobre el relieve, con su pintura, hollín y óxido |
| `escena.js` | `tizna()` quema la tierra. `escena()` lo junta todo en una estampa |
| `fuego.js` | Llamas y brasas. El humo, las chispas y la noche los pinta `../explosiones/pintor.js` |

## Clases

Medidas del casco en metros, sin cañón. Las formas son genéricas; el modelo solo da la talla.

| Clase | Largo × ancho × alto | De dónde |
|---|---|---|
| Carro de combate | 6,95 × 3,59 × 2,23 | [T-72](https://en.wikipedia.org/wiki/T-72) |
| Blindado de infantería | 6,74 × 3,15 × 2,45 | [BMP-2](https://en.wikipedia.org/wiki/BMP-2) |
| Transporte de ruedas | 7,65 × 2,90 × 2,35 | [BTR-80](https://man.fas.org/dod-101/sys/land/row/btr-80.htm) |
| Camión | 7,37 × 2,50 × 2,72 | [Ural-4320](https://en.wikipedia.org/wiki/Ural-4320) |
| Autopropulsado | 7,77 × 3,25 × 3,05 | [2S3](https://en.wikipedia.org/wiki/2S3_Akatsiya) |
| Coche o furgoneta | 4,30 × 1,75 × 1,45 | Estimación, sin fuente |

## Daños

| Daño | Carro | Infantería | Ruedas | Camión | Coche | Autoprop. |
|---|---|---|---|---|---|---|
| Torreta arrancada | sí | sí | sí | | | sí |
| Quemado hasta el óxido | sí | sí | sí | sí | sí | sí |
| Abierto por dentro | sí | sí | sí | | | sí |
| Inmovilizado y abandonado | sí | sí | sí | sí | sí | sí |
| Volcado | sí | sí | sí | sí | sí | sí |
| Caído en un cráter | sí | sí | sí | sí | sí | sí |
| Partido | | sí | sí | sí | sí | |
| Cabina calcinada | | | | sí | sí | |

La torreta sale despedida cuando [estalla la munición de dentro](https://en.wikipedia.org/wiki/Jack-in-the-box_effect). Aquí cae a entre 4,9 y 9,6 m; esa distancia es mía, la fuente no da cifra. Las rodadas llegan hasta el vehículo y se paran ahí.

## Fuego y humo

| Estado | Desde | Qué se ve |
|---|---|---|
| Recién alcanzado | 0 min | Munición que salta: destellos, chispas, humo gris |
| Ardiendo | 2 min | Llamas por las aberturas, humo oscuro |
| Humo negro | 15 min | Combustible y goma, columna densa y larga |
| Rescoldo | 60 min | Brasas y un hilo gris |
| Frío | 180 min | Óxido y ceniza, sin humo |

Los minutos son orientativos. El único dato es de coches: en los [ensayos del NIST](https://www.nist.gov/node/1879381) el pico llega a los 10–18 min y el ensayo dura 94–114. `estadoA(minutos)` da el estado.

- El viento tumba y estira la columna. Su sombra cae al suelo, separada según la altura.
- De noche, los focos alumbran alrededor y parpadean.
- Los que casi no ardieron (abandonado, volcado, en el cráter) humean mucho menos.

## Lo que eligió Jorge (2026-12-24)

- **Casco: C · Por partes.** Donde más ardió, óxido y ceniza; luego hollín; lejos del fuego queda pintura.
- **Llamas: 2 · A ratos.** En este juego bélico los vehículos sí llevan llamas. La norma «sin llamas (humo sí)» sigue en Alguien debe morir.

Son los valores con los que abre el visor. Las otras variantes siguen ahí para comparar.

## En la vista de trincheras

- La página pone el sitio y el tipo. `vehiculosDe()` (`../trincheras/adaptador.js`) saca de la semilla clase, daño, estado y orientación: sigue la calle, y casi todos iban hacia la línea.
- `obrero.js` monta el vehículo dentro de cada trozo de relieve, así que se guarda con él.
- El fuego se pinta en vivo en las tres vistas, a 10 pasos por segundo en el mapa y la táctica, y solo si algo arde. `cuerpoFuego()` va antes de la noche y `brilloFuego()` después.
- Si cae una explosión a menos de 6 m, el fuego vuelve: 25 s recién alcanzado, luego ardiendo hasta los 90 s. El casco no cambia de aspecto.

El reparto de clases, daños y estados, y esos tiempos, son propuesta mía.

## En volumen (War Assets)

Once modelos 3D: T-90M, BMP-2, BTR-82A, 2S3, Ural-4320, Grad, coche, furgoneta, Msta-B, D-30 y mortero de 120 mm. three.js solo calcula forma, luz y sombra; el color sale de las mismas rampas, a 0,25 m por píxel.

- Módulos en `juego/web/`: `vehiculos-3d.js` (escena y lo que usa War Assets), `-volumen3d.js` (dibujo con WebGL), `-t90m.js`, `-modelos3d.js`, `-piezas3d.js` (artillería, con receta y daños propios), `-texturas3d.js` (PixelLab, solo T-90) y `three.*.js`. `tres-d/` los reexporta y guarda el visor que los compara con la extrusión.
- La receta de siempre sigue decidiendo daño, trozos, focos y suelo. El modelo solo le da sus medidas.
- Sin WebGL 2, si la carga falla o tarda más de 12 s, o si se pierde el contexto, War Assets vuelve a las seis clases de antes. `?plano` en la dirección lo fuerza.
- `Escena.capa` deja que otro módulo pinte dentro del dibujo, antes y después de la noche. Lo usan los disparos sobre el T-90 (`../disparos/sistema.md`). Sin capa no cambia nada.
- Cada escena ocupa memoria de la tarjeta gráfica: quien la descarte debe llamar a `tira()`.
- Pruebas: `node tres-d/prueba.mjs` (sin pantalla) y `prueba-pantalla.js` desde `tres-d/index.html`.
- A ojo: la posición de los detalles, el alto de la furgoneta y el mortero, que además es más grueso que el real para que se vea.
- La vista de trincheras, la miniatura y las láminas siguen con las clases de antes.

## Lo que falta

- A escala de animación y de mapa entero es una mancha oscura con rodadas, humo y un punto de luz: no se distingue la clase.
- El estado no avanza con el tiempo: cada vehículo se queda en el suyo.
- La columna blindada de la animación sigue con su dibujo sencillo.
- Nadie lo ha visto en un móvil de verdad.
