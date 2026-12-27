# Sandbox bélico en pixel art: contexto

Resumen de lo hecho y decidido hasta el 26 de diciembre de 2026.

## Qué es
Un **entorno sandbox de guerra moderna en pixel art**, pseudorrealista en físicas, dimensiones, mapas y vehículos. El objetivo final no está definido. Primero se construyen las herramientas gráficas y visuales; con ellas en la mano se orientará hacia un estilo de juego u otro.

Nació el 20 de diciembre como idea de juego cooperativo, a partir de otro proyecto de Jorge, *Alguien debe morir* (zombis). De ahí vienen los mapas y parte de la estética. Aquel es otro juego y sus reglas no se aplican aquí.

## Qué es firme y qué está abierto

| Firme | Abierto |
|---|---|
| Pixel art | Género y objetivo del juego |
| Pseudorrealista: físicas, dimensiones, mapas, vehículos | Cooperativo o no, y cuántos jugadores |
| Mapas de lugares reales | Por turnos o en tiempo real |
| Guerra moderna | Qué controla el jugador: un soldado, una escuadra, un frente |
| Primero las herramientas, luego el juego | Escala principal: mapa entero o de cerca |

## Decisiones visuales de Jorge

| Tema | Decisión |
|---|---|
| Método | Primero un sistema de capas coherente; el dibujo se adapta a él |
| Mapas | Realistas, parecidos a una foto de satélite |
| Integración | Los elementos deben fundirse con el ambiente |
| Explosiones | Estilo **C · Con altura**: lo que sube, sube en pantalla. Con variación. El mortero no deja humo; onda expansiva suave; penacho en cono estrecho desde el origen; varios calibres |
| Impactos | El cráter depende de dónde cae. En un edificio que aguanta no hay cráter; la artillería puede derrumbarlo o incendiarlo |
| Trincheras | La tierra excavada va **a ambos lados**, como terraplén. Dibujo **C · Con altura**, tierra **amontonada** |
| Detalles | Basura, cajas de munición, deterioro, rodadas de coche, camión y tanque |
| Vehículos destruidos | Varias clases y daños. Casco **por partes** (óxido, hollín y pintura según dónde ardió) y **llamas a ratos** |
| Disparos | Balística verosímil: tiro a tiro o ráfagas, no todas las balas son trazadoras, y frenan con la distancia |
| Temas | Normal, **Ceniza** (cae y cubre como la nieve) y **Óxido** (cambia también la luz). Día y noche |
| Trazado a mano | Lo que queda lejos de una trinchera no se une a ella |

## Las herramientas que ya existen

| Herramienta | Qué hace | Sobre qué escenario |
|---|---|---|
| **Mapas** | Genera el mapa en capas de un lugar real desde OpenStreetMap, con daños, humo, día y noche | Cualquier sitio |
| **Terreno** | Relieve del IGN, altura de edificios y vegetación, coste de paso, cobertura, ocultación y visibilidad | Probado en Pastriz y Las Fuentes. Relieve, solo España |
| **Trincheras** | Traza un frente entero siguiendo la cobertura: puntos fuertes, nidos, morteros, obstáculos y cráteres. Animación con impactos, humo, trazadoras y noche | Pastriz |
| **Fortificaciones** | 15 piezas. Cava, calcula la tierra que sale y la ilumina. Con fases de obra, edad, suelos e impactos | Terreno suelto |
| **Explosiones** | 8 tipos sobre tierra, calle, edificio o agua, con derrumbes e incendios | Las Fuentes |
| **Vehículos** | 6 clases con medidas reales, intactos o con 8 daños; fuego y humo con sus fases | Terreno suelto |
| **War Assets** | Catálogo que reúne vehículos y trincheras. En «Dibujar» se trazan trincheras con el dedo, se colocan posiciones y se lanzan explosiones | Terreno suelto |

«War Assets · Dibujar» es hoy lo más parecido a un sandbox.

**Para verlo**
- War Assets: https://alguiendebemorir.com/proyectos/war-assets
- Explosiones: https://alguiendebemorir.com/proyectos/explosiones
- El resto, solo en el PC de Jorge, con el servidor `alguien-debe-morir` (puerto 8840).

## Cómo está construido
- JavaScript sin librerías, sobre canvas. El terreno y los mapas se generan con Python.
- **Receta → relieve → pintor.** La receta da datos en metros con una semilla; el relieve calcula alturas; el pintor pone los píxeles.
- La luz se calcula (sol bajo del noroeste), así que todo puede girar sin que la sombra se equivoque.
- El tiempo es un dato de entrada: vehículos y explosiones se pueden parar, rebobinar o grabar.
- PixelLab se usa para objetos con forma propia (sprites, iconos). El terreno y la tierra los hace el código.

**Escalas**

| Vista | Metros por píxel |
|---|---|
| De cerca (táctica, vehículos, War Assets) | 0,25 |
| Animación del frente | 1,69 |
| Mapa entero de Pastriz (3 × 1,7 km) | 3,38 |
| Mapa web de Las Fuentes | 3,9 |

## Qué hay de física

| Calculado | Simplificado o sin hacer |
|---|---|
| Volumen de tierra cavada, esponjamiento y talud | La onda no choca con los edificios |
| Relieve, pendientes y línea de visión | Los escombros caen sin rebotar |
| Frenado de las balas (830 m/s de salida; a 500 m, en torno al 60 %) | Las balas son solo visuales: no hieren ni rompen nada |
| Cráteres que hunden el terreno y cortan trincheras | Los derrumbes van por probabilidad, no por estructura |
| Humo que se inclina con el viento | Los vehículos no tienen conducción ni peso |

## Lo que falta para un sandbox único
Valoración de Claude, por validar:

1. **Un solo escenario.** Cada herramienta tiene su página y su mapa. Falta una escena común donde el terreno real, las trincheras, los vehículos y las explosiones convivan.
2. **El relieve real no se usa todavía en el dibujo.** El sistema de terreno lo tiene calculado, pero las trincheras parten de sus propias capas planas.
3. **Vehículos que se muevan.** Los detallados están quietos. La columna que avanza en la animación usa un dibujo más simple.
4. **Personas.** No hay soldados ni animaciones de personas, salvo las figuras sencillas de la escena de la Chuika.
5. **Ciudad.** Trincheras y defensas están pensadas para campo; en la ciudad está sin hacer.
6. **Paso entre escalas.** No hay un zoom continuo del mapa a la vista de cerca.
7. **Árboles y lindes** en la vista de cerca.
8. **Móvil real.** No se ha medido. En el PC, las bombas grandes tardan unos 20 ms por fotograma, con picos cercanos a 50.

En `documentos/terreno - sistema.md` hay un plan por pisos (terreno, análisis, situación, obras, huella, partida) que puede servir de armazón. Los dos primeros están hechos.

## Exploraciones de juego (no son el rumbo decidido)
Pruebas para ver qué permite el entorno.

**Ideas de Jorge:** guerra moderna con drones, inteligencia, guerra electrónica y redes sociales del enemigo; tono duro con decisiones difíciles, como *This War of Mine*; defender una posición, ir de A a B, o infiltrarse y reunirse tras las líneas; en infiltración, objetivos al azar o por dificultad, hablar solo con botones, y herido antes que muerto salvo mala suerte.

| Prototipo | Qué prueba |
|---|---|
| Frente de Pastriz | Mockup por cartas y fases, con cálculos de huella electrónica, estrés y karma |
| Moverse por el terreno | Tres maneras: lugares y rutas, casillas de 40 m o libre |
| Dos móviles | Cada jugador ve una parte distinta. Escena de la Chuika, el detector que capta el vídeo del dron enemigo |
| Infiltración | Partida completa de cuatro turnos para dos, con tres misiones |

Las cifras, sucesos y textos de estos prototipos son propuestas de Claude, no decisiones. Falta probarlos con personas.

## Estado
- Las pruebas automáticas de los ocho módulos con pruebas pasan (26 de diciembre).
- War Assets y Explosiones están publicados. **War Assets, Explosiones, Fortificaciones, Vehículos, los prototipos «Dos móviles» e «Infiltración» y los últimos cambios de Trincheras siguen sin guardar en git.**
- Hay dos encargos para PixelLab escritos y sin lanzar (restos y armas; explosiones).

## Avisos al leer los documentos
- Son los originales de cada módulo: donde dice «juego bélico cooperativo», léase este sandbox.
- El de terreno da las obras por pendientes porque es anterior a Fortificaciones y Vehículos.
- La norma «sin llamas» de `mapa - capas.md` es de *Alguien debe morir*. Aquí los vehículos sí llevan llamas.
- `ficha de la idea.md` es la nota original; su enfoque cooperativo es una de las opciones.
