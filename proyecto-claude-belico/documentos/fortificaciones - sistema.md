# Fortificaciones: sistema

Propuesta para el juego bélico. Ver en `http://localhost:8840/prototipos/belico/fortificaciones/index.html`.
Comprobar: `node prueba.mjs`. Guías para PixelLab: `node exporta.mjs`.

**De Jorge:** la tierra que se saca se echa como parapeto a ambos lados, como un terraplén; y el realismo está en los detalles (basura, cajas de munición tiradas, deterioro, rodadas de coche, camión y tanque). Todo lo demás es propuesta.

## La idea
Una trinchera no es un dibujo: es un hoyo y la tierra que salió de él. El sistema cava, echa la tierra a los lados y pone el sol. El dibujo sale solo.

1. **Receta** (`recetas.js`): pieza o conjunto + semilla → plano en metros: zanjas, pozos, techos, objetos.
2. **Detalles** (`detalles.js`): añade basura, munición, desprendimientos y rodadas donde toca.
3. **Relieve** (`relieve.js`): el plano → altura de cada casilla. Aquí se cuadran las cuentas de la tierra.
4. **Pintor** (`pintor.js`): relieve → píxeles, con sol bajo (28°) del noroeste y sombra al sureste.

La misma semilla da siempre lo mismo. Como la luz se calcula, una posición puede mirar a cualquier lado sin que la sombra se equivoque.

## Qué se ve en las fotos
| Foto | Qué se saca |
|---|---|
| ref-2 | Montones redondeados a los dos lados, discontinuos, de 3-4 m de ancho; a ratos uno alto y el otro casi nada. Refugio = montículos alrededor de una boca negra de unos 2,5 m. Mancha blanca de ceniza. Franja ancha de barro con muchas pasadas. |
| ref-3 | Zanja de alrededor de 1 m (el blindado de al lado da la escala). Ramales que rodean un macizo de tierra. Papeles blancos, restos turquesa, una lona gris sobre la zanja, ramas y tablas cruzadas. |
| ref-4 | Red de grietas cortas que se ramifican dentro de la linde. La tierra casi no se ve entre la vegetación. Franja negra revuelta de una columna. |
| ref-5 | Rodadas dobles que se trenzan y un bucle para dar la vuelta. |

**Dos correcciones a las notas de Avdiivka:**
- La «zanja larga» de `zanja-vehiculos.jpg` parece la **rodada de la columna**: acaba justo en el primer blindado y en `hoja2.jpg` hace un bucle. No sirve para justificar una zanja antitanque.
- `trinchera-dentro.jpg` está borrosa: solo se distingue luz por un hueco y un palo cruzado. Vale como pista de tramo cubierto, no para medir.

## Sección tipo
| | Trinchera | Comunicación | Puesto de tiro |
|---|---|---|---|
| Ancho arriba / abajo | 1,2 / 0,7 m | 1,0 / 0,6 m | 0,95 / 0,7 m |
| Profundidad | 1,4 m | 1,2 m | 1,05 m |
| Berma (repisa limpia) a cada lado | 0,45 m | 0,45 m | 0,45 m |
| Terraplén a cada lado, de media en caliza | 2,6 × 0,5 m | 2,2 × 0,45 m | según sitio |

Del fondo a la cima quedan unos 2 m: se anda de pie sin asomar.

**La altura del terraplén no se elige, sale de la cuenta:**
- tierra a los lados = excavado × esponjamiento − 10 % (esparcida, pisada o en sacos) − la que va a los techos;
- cada lado recibe la mitad de media, con montones (`reparto` lo cambia);
- alto = √(1,5 × área ÷ talud); ancho = alto × talud.

Al final se mide todo el relieve y se ajusta para que cuadre. Ese ajuste sale entre 0,71 y 1,25: las medidas eran coherentes de partida.

**Contraste:** la lección EN0065 del ejército de EE. UU. dice lo mismo que Jorge. La tierra va a los dos lados en paladas alternas, con berma de 45 cm, parapeto de unos 2 m de base y trinchera de 1,35 a 1,7 m; el de atrás puede ser más alto que el de delante, para no recortarse contra el cielo. `trincheras/reglas.md` y su dibujo hacen lo contrario (2,5 m brillantes delante; 1,5 m apagados detrás) y son bandas planas, sin relieve.

**La excepción** es la zanja antitanque: a máquina, 4,5 × 2,2 m, casi toda la tierra al lado propio.

## Piezas
| Pieza | De dónde | Regla |
|---|---|---|
| Tramo | ref-2, ref-4 | Ondea en tramos de 4-7 m, sin ritmo fijo |
| Quiebro | ref-2 | Redondeado, nunca a escuadra |
| Cruce en T | ref-4 | La comunicación entra por detrás |
| Cruce con isla | ref-3 | Dos ramales alrededor de un macizo |
| Final y rampa | ref-3, ref-4 | Ciego con tierra alrededor, o salida en rampa sin tierra delante |
| Comunicación | ref-4 | Más estrecha; mitad y mitad siempre |
| Posición de tiro | ref-4 | Entrante de 1,9 m hacia el enemigo, cada 7-10 m, con aspillera |
| Nido | manual | 2,6 × 1,7 m, sacos en U, media cubierta, boca en abanico |
| Refugio | ref-2 | Pozo de 3 × 2,4 m bajo troncos y tierra; la boca mira a la trinchera |
| Tramo cubierto | trinchera-dentro (dudoso) | 5 m de troncos y tierra |
| Mortero | manual | Redondo, 2,9 m, anillo bajo, nicho de munición |
| Cañón remolcado | manual | 8,4 m de ancho y solo 0,6 m de hondo, para sacarlo; anillo abierto por detrás y dos nichos |
| Autopropulsado | manual | Caja con rampa; tierra en U |
| Zanja antitanque | reglas.md | La excepción |
| Tramo hundido | ref-3, ref-4 | Lo deja un impacto |

Las medidas de los pozos de armas son mías, de orden de magnitud: el manual da la forma, pero sus tablas no se han podido leer.

## Cómo encajan
- Las piezas no se pegan por los bordes: **se suman los huecos y luego se echa la tierra.** En los cruces la tierra se corta sola y nunca tapa otra zanja.
- **Punto fuerte** (120 × 88 m): línea con puestos, un nido adelantado en cada punta, tres refugios detrás con su ramal, comunicación que arranca en isla y mortero colgado de ella.
- **Batería** (120 × 88 m): dos cañones y un autopropulsado, refugio común y ruta por detrás. Están mucho más juntos que en la realidad para que quepan.
- El trazado sobre el terreno sigue siendo el de `trincheras`: aquí se define qué forma tiene lo que se cava.

## Fases
| Fase | Trinchera | Cañón |
|---|---|---|
| 1 | Pozos de tirador sueltos | La pieza en el suelo |
| 2 | Zanja a media profundidad que los une | Medio pozo, munición en hoyos |
| 3 | Zanja completa, refugios techados | Anillo completo |
| 4 | Sacos, media cubierta en los nidos, redes | Munición bajo techo |

El punto fuerte de prueba pasa de 38 a 137 y a 267 m³ cavados. Sirve de coste de obra; no he encontrado un ritmo de cavado fiable para pasarlo a horas.

## Qué lo cambia
**Suelo**
| | Crece al cavar | Talud | Aspecto |
|---|---|---|---|
| Caliza | 40 % | 5 | Tierra clara sobre campo claro: se lee por la sombra |
| Arcilla | 30 % | 4,4 | Naranja, montones más altos |
| Tierra negra | 27 % | 5,4 | Labios oscuros sobre campo pálido, más tendidos |

Arcilla y tierra están dentro de lo publicado (20-40 % y 25-30 %). En caliza la roca rota llega al 63-80 %; 40 % es para tierra con piedra. Encharcada, hay agua en el fondo y charcos en las rodadas.

**Edad:** la tierra se asienta (hasta un 30 % menos), se extiende y se cubre; la zanja pierde un 28 % de fondo.

**Impactos** (radio del cráter)
| | Efecto |
|---|---|
| Hasta 1 m al lado | Muerde el terraplén; la zanja aguanta |
| 1 m dentro | Hunde un par de metros |
| 2,4 m | Corta la trinchera |
| 3,6 m | Borra unos 7 m con sus terraplenes |
| Sobre un techo | Menos de 2 m, lo muerde; más, lo hunde |

## Detalles
Nada cae al azar: cada resto sale de lo que se hace en ese sitio. `uso` va de 0 (sin estrenar) a 1 (semanas).

| Sitio | Deja |
|---|---|
| Cañón, autopropulsado | Vainas en montón a la derecha, cajas llenas apiladas a la izquierda, vacías abiertas y tiradas detrás, tubos de carga, bidones |
| Mortero | Cajas y tubos detrás |
| Nido, puesto | Casquillos a la derecha del arma |
| Refugio | Un corro de basura junto a la boca, tablas, a veces una lona |
| Trinchera | Basura en corros tirada por encima del parapeto de atrás, tierra desprendida dentro, alguna lona, ramas caídas |
| Impacto | Metralla oxidada alrededor |
| Donde se pisa | La hierba desaparece |

**Rodadas**
| | Entre huellas | Huella | |
|---|---|---|---|
| Coche | 1,5 m | 0,25 m | Una pasada |
| Camión | 2,0 m | 0,5 m | Llega por detrás, descarga y da la vuelta (ref-5) |
| Tanque | 2,7 m | 0,6 m | Con marca de tacos |

Cada pasada se desvía de la anterior, así que una ruta usada se trenza y ensucia toda la franja. En tierra negra se hunden más; con agua, el doble.

La basura es de un píxel y casi toda blanca sucia: más grande o más colorida parece confeti.

## Elegido por Jorge (2026-12-24)
- **Dibujo:** C · Con altura.
- **Tierra:** amontonada.

Los otros dibujos y terraplenes siguen en el visor solo para comparar.

## En la vista de trincheras
`trincheras/adaptador.js` convierte su trazado en un plano de aquí. Para mapas grandes, `ventana(plano, x0, y0, x1, y1)` calcula solo un trozo; los vecinos casan si comparten `ajuste`. `capaMapa` da la capa suelta para guardarla.
Al llevarlo allí se corrigieron dos cosas: los cráteres salían como discos planos (ahora la pared del sureste recibe el sol) y a escala de mapa la tierra tenía un halo gris.

## Lo que falta
- Noche: la luz de una explosión debería dar sombra en el terraplén.
- Árboles: ref-4 vive dentro de una linde y aquí solo hay campo y ramas sueltas.
- Ciudad: sigue pendiente, como en `reglas.md`.
- Encharcada: el agua del fondo casi no se distingue en una zanja de cinco píxeles; hay que darle brillo.
- Sin medir en un móvil real. En el PC, un punto fuerte con detalles tarda unos 0,3 s; se calcula una vez y se guarda.

## Fuentes
- [EN0065, lección 2: trincheras](https://www.globalsecurity.org/military/library/policy/army/accp/en0065/le2.htm) y [lección 1: emplazamientos](https://www.globalsecurity.org/military/library/policy/army/accp/en0065/le1.htm)
- [Esponjamiento de suelos y rocas](https://engineeringtoolbox.com/soil-rock-bulking-factor-d_1557.html)
