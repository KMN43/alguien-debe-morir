# Trincheras y defensas: reglas del generador

Propuesta para el juego bélico. El generador (`index.html`) las aplica sobre el mapa de Pastriz (3,38 m por píxel). Todas las medidas están en metros y se pasan a píxeles al dibujar, así que sirven igual para la vista operativa (el mapa entero) que para la táctica (un punto fuerte de cerca, 0,25 m por píxel).

## De dónde salen las formas (lo que se ve en las fotos de satélite del frente)
- **No hay una línea continua, sino puntos fuertes.** Cada uno es un tramo de trinchera de 100-250 m que cubre un sector, separado del siguiente por 300-600 m. Entre ellos, a veces, solo una trinchera de enlace o nada.
- **Las trincheras se pegan a lo que tapa:** lindes de arbolado, bordes de campos, acequias, caminos con cuneta y casas del borde del pueblo. En campo abierto se cavan solo si no hay otra cosa.
- **Nunca son rectas.** Van en zigzag (tramos de 6-10 m) o en greca (asientos de tiro con traviesas). Así una explosión o un tirador que entre en un tramo no barre toda la trinchera.
- **La tierra sacada se ve más que el hueco.** Desde arriba, una trinchera es una grieta oscura fina con tierra removida **a los dos lados, más o menos por igual** (Jorge; lo confirman ref-2 y el manual EN0065). Son montones sueltos: a ratos un lado queda más alto que el otro. Con el tiempo la tierra se oscurece y se cubre de hierba.
- **Detrás de la línea:** refugios cubiertos (troncos y tierra) cada 20-30 m en el lado de atrás, trincheras de comunicación en zigzag hacia el pueblo o un camino, pozos de mortero a 100-200 m.
- **En los extremos:** nidos de ametralladora adelantados que cruzan el fuego por delante del vecino.
- **Por delante, la franja de obstáculos** (doctrina de líneas fortificadas largas), a 300-800 m: zanja antitanque cavada a máquina en tramos rectos largos (la única que echa casi toda la tierra a un lado, el propio), dientes de dragón en tresbolillo (3-5 filas) justo detrás, alambrada y campo de minas antes de las trincheras. Los caminos que la cruzan dejan un paso con erizos que se cierra cuando hace falta.
- **Ojo con `referencias/avdiivka/zanja-vehiculos.jpg`:** no es una zanja, es la rodada de una columna. Acaba en el primer blindado y hace un bucle. No justifica la zanja antitanque, que sale de la doctrina.
- **La artillería lo cambia todo:** los cráteres se concentran donde están las posiciones (la artillería apunta a lo que ve) y hunden tramos de trinchera. Donde hubo un asalto fallido quedan vehículos quemados en los caminos, delante de la franja de obstáculos.

## Algoritmo
1. **Coste del terreno** por píxel: campo abierto 4; a menos de 2 píxeles de algo que tape (monte, parque, linde, camino, acequia, borde de edificio) 1; calle 6; dentro de un edificio 60; agua, imposible.
2. **Traza de la línea:** una recta perpendicular a la dirección del enemigo, a la distancia elegida del pueblo. Se busca el camino más barato (A*) entre sus dos extremos sumando una penalización por alejarse de la recta (cuadrática, hasta el desvío máximo). Sale una línea que se pega a la cobertura sin perder la dirección del frente.
3. **Puntos fuertes:** a lo largo de la traza, puntuación = cobertura cercana + campo de tiro (cuánto terreno abierto hay en un cono de 150 m hacia el enemigo). Se eligen los mejores con una separación mínima. Se cava un tramo alrededor de cada uno según la continuidad (de 0, solo puntos fuertes, a 1, línea continua).
4. **Forma de la trinchera:** la traza se remuestrea cada «tramo» metros y se desplaza a un lado y a otro (zigzag), en escalón (greca) o en onda, con algo de azar.
5. **Comunicación:** desde cada punto fuerte, A* hasta el edificio o la calle más cercana hacia atrás, prefiriendo la cobertura, en zigzag más cerrado.
6. **Refugios, nidos y morteros:** refugios cada N metros en el lado de atrás; un nido en cada extremo, adelantado; pozos de mortero a 100-200 m detrás de cada punto fuerte.
7. **Obstáculos:** una paralela a la línea, por delante, simplificada a tramos rectos largos. Zanja, dientes en filas, alambrada entre la zanja y las trincheras y franja de minas. Se cortan en el agua y en los edificios, y dejan paso con erizos en los caminos.
8. **Artillería:** cráteres con densidad gaussiana alrededor de las posiciones (σ de 50 m) más algunos al azar. Un cráter que cae encima de la trinchera la hunde. Vehículos quemados en los caminos que cruzan la franja de obstáculos.
9. **Edad:** la tierra removida va de clara (recién cavada) a casi del color del suelo.

## Las dos escalas
- **Operativa** (mapa entero, 3,38 m por píxel): el mismo relieve de cerca, reducido: grieta de 1 px con tierra a los lados, cráteres de 1-5 px, vehículo de 2 × 1 px, con su humo. La animación (1,69 m por píxel) sale de los mismos cálculos.
- **Táctica** (0,25 m por píxel, un punto fuerte): relieve de `../fortificaciones/` (dibujo C · Con altura, tierra amontonada). De PixelLab (`arte-pixellab/belico/mapa/`) quedan solo los erizos.
- **Vehículos destruidos** (las tres vistas): salen de `../vehiculos/`, con su relieve, rodadas y tierra quemada. Clase, daño, orientación y estado del fuego dependen de la semilla. La capa «Vehículos» los quita del todo. Para verlos de cerca, el selector tiene, tras los puntos fuertes, cada vehículo; también vale pulsarlos en el mapa.
- **Llamas:** en este juego los vehículos llevan llamas a ratos (Jorge, 2026-12-24). La norma «sin llamas (humo sí)» sigue en Alguien debe morir.
- **Noche:** el ajuste vale también en el mapa y en la táctica, no solo en la animación.

## Del trazado al relieve
- `adaptador.js` pasa el trazado (píxeles del mapa) a un plano en metros de `fortificaciones/`. **No cambia el trazado:** redondea las esquinas, engancha ramales y comunicación a la trinchera y añade puestos de tiro, detalles y rodadas con su propio azar.
- `obrero.js` cava y pinta en segundo plano, repartido entre hasta cuatro procesos, en trozos de 32 × 32 píxeles del mapa y solo donde hay algo. Empieza por el punto fuerte elegido.
- Lo calculado se guarda hasta que cambia el trazado, la edad o una capa. Cambiar de vista o ampliar no recalcula nada.
- La tierra no tapa casas ni agua.
- Los dientes de dragón van 4 m más atrás que antes, para dejar sitio al terraplén de la antitanque.
- Comprobar: `node prueba.mjs` aquí y en `../fortificaciones/`.

| Tiempos en el PC de Jorge | |
|---|---|
| Mapa entero, 98 trozos | 1,3-1,6 s, y se va viendo según llega |
| Punto fuerte de cerca | 0,5-0,6 s la primera vez; después, 0-2 ms |
| Fotograma de la animación | 9,5 ms (antes 9,1) |
| Mover un deslizador | 130-160 ms (casi todo, el trazado de siempre) |

## En ciudad (pendiente)
Las posiciones son edificios del borde con troneras; los cruces se cierran con sacos, erizos y coches atravesados; las trincheras se sustituyen por paso de casa en casa y por sótanos. Mismo método: coste por calle o edificio y puntos fuertes en los cruces con más campo de tiro.
