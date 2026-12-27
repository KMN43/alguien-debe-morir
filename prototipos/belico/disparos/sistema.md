# Disparos e impactos: estudio y propuesta

Ver en `http://localhost:8840/prototipos/belico/disparos/index.html`, y con el T-90 en `/proyectos/war-assets` (solo en local).
Comprobar: `node prueba.mjs` (`fotos <carpeta>` deja láminas), `node prueba-t90.mjs` y, en el navegador, `prueba-pantalla.js`.
Los módulos viven en `juego/web/disparos-*.js`; los de aquí los reexportan. Conectado al T-90 de War Assets; a trincheras, no. Aspecto elegido por Jorge: B · Cámara de dron.

## De Jorge
- Balística real, a veces tiro a tiro y a veces ráfaga corta. No todas las balas trazan. Trazadora fina. Frenan con los metros.
- Aspecto B · Cámara de dron (2026-12-26). War Assets lo usa siempre.
- Referencia de impactos: [Bradley contra T-90](https://www.youtube.com/watch?v=yrrso5JDR5I), visto desde un dron.

Todo lo demás de esta página es propuesta. Las preguntas sobre armas, escala y tiempo quedaron sin contestar; se ha seguido con todas las armas, 0,25 m por píxel y tiempo real con cámara lenta.

## Qué había
| | Calculado | Solo dibujo | Falta |
|---|---|---|---|
| Disparos (`trincheras/index.html`) | Salida a 830 m/s, frenado (60 % a 500 m), cadencia, una trazadora de 4-5 | Van en plano, sin altura; rebota el 25 % al azar y da en el punto previsto aunque haya una casa en medio | Superficie, ángulo, marca, otras armas, semilla |
| Explosiones | Receta por tipo, superficie y semilla | La onda no choca con edificios | Que las lance un proyectil |
| Vehículos | Alturas del casco en metros (`R.z`) | El daño se elige o sale al azar | Qué arma da y dónde |
| Trincheras | Terraplén y cráter que corta | — | Que paren balas |
| Terreno | Cota, alturas, cobertura y visión | — | Recorrido de un proyectil |

## Lo que se ve en el vídeo
Observado en los fotogramas; las medidas son a ojo, con el carro (unos 7 m de casco) como regla.
- La trazadora del 25 mm es una **línea recta muy fina, casi blanca**, de más de 10 m: el obturador la alarga.
- Cada impacto en el blindaje es un **destello amarillo anaranjado** que ocupa buena parte del carro y se apaga en unas décimas.
- Las **chispas suben en ramas** varios metros y duran más que el destello.
- Algunos golpes **queman la imagen** y tiñen de amarillo la nieve de alrededor.
- Detrás queda **humo gris** que se va con el viento y a veces un fuego pequeño que persiste.

## Armas
| | Salida | Fuente | Estimado |
|---|---|---|---|
| Fusil | 900 m/s | — | Velocidad, frenado, dispersión, 12 % de trazadoras |
| Ametralladora 7,62 | 838 m/s | Cadencia 650-950 por minuto [1] | Velocidad; el frenado repite el de trincheras |
| Cañón 25 mm, flecha | 1.345 m/s | 200 por minuto; la trazadora arde unos 2.000 m [2]. Las fuentes dan 1.100 o 1.345 m/s [2][3] | Frenado |
| Cañón 25 mm, explosivo | 1.100 m/s | [2] | Frenado |
| Carro, flecha | 1.700 m/s | 1.715-1.800 en el 2A46 [4] | Frenado |
| Carro, explosivo | 850 m/s | 760-850 según la fuente [4] | Que su explosión sea la del mortero |
| Cohete RPG | 117 → 294 m/s | Prende a los 11 m, humo gris azulado y rebufo de más de 20 m [5] | Aceleración; el rebufo se dibuja de 9 m para que quepa |

- La trazadora no se ve al salir: empieza entre 13 y 140 m [6]. Aquí, a los 13.
- Un cañón de carro hace una bola de fuego grande y una nube que levanta polvo [7].

## Superficies
| | Se ve | Queda | Rebota por debajo de |
|---|---|---|---|
| Tierra | Chorro de polvo hacia delante | Hoyo | 12° (estimado) |
| Calle | Polvo gris, alguna chispa | Picadura clara | 8° (superficies duras, 5-9° [8]) |
| Agua | Columna y anillos | Nada | 7° (6,5-8° [9]) |
| Muro | Polvo hacia quien dispara | Desconchado | 9° (duras [8]) |
| Tejado | Tejas | Hueco oscuro | 9° (estimado) |
| Vegetación | Hojas; la bala sigue | Nada | — |
| Sacos | Polvo corto e hilo de arena | Roto | 5° (estimado) |
| Blindaje | Destello y chispas | Rasguño | 25° (estimado) |

- **Los tiros casi horizontales rebotan mucho.** Con el tirador a ras de suelo, el ángulo con el terreno es de 1-5°, por debajo del límite de casi todo.
- El 7,62 no atraviesa con seguridad una capa de sacos a 50 m; sí a 200 m, pero no dos [7]. El 25 mm pasa hasta 90 cm de tierra, y el ladrillo es lo que más metralla suelta [7]. El proyecto todavía no copia lo de los 200 m: el fusil y la ametralladora se paran siempre en los sacos.
- La carga hueca deja un agujero pequeño en el muro [7].
- Tamaños y duraciones de polvo, trozos y chispas: **estimados**, salvo lo mirado en el vídeo.

## Cómo funciona
1. **Receta** (`recetas.js`): arma + superficie + ángulo + semilla → polvo, trozos, chispas, destello y marca, en metros y segundos.
2. **Recorrido** (`recorrido.js`): avanza de 20 en 20 cm con gravedad y frenado sobre un **campo de alturas con material**. Al tocar decide cara (suelo, tejado o fachada), ángulo, y si se para, rebota o atraviesa. Da una lista de **sucesos**.
3. **Pintor** (`pintor.js`): mundo + tanda + tiempo → píxeles. Se puede parar y rebobinar.

La misma semilla da la misma ráfaga. Aquí nadie resulta herido: cada suceso dice arma, superficie, punto, altura, dirección, ángulo y velocidad, y las reglas, cuando existan, leen eso.

**La altura manda en lo que se ve.** Desde arriba, un agujero en una fachada solo se ve si mira al sur; en las otras se ve el polvo, no el agujero. Una trazadora que pasa por detrás de una casa queda tapada.

## Con el T-90 de War Assets
Encargo de Jorge: disparos sobre el T-90 en volumen, tocando donde se quiere dar. Los otros diez modelos, después.

- **La forma** sale de los triángulos del modelo, no de un mapa de alturas: con alturas, el hueco bajo el cañón y entre las orugas sería macizo. Cada triángulo ya lleva su material y se calcula sin tarjeta gráfica, en cualquier giro, volcado o con la torreta en el suelo.
- **Materiales**: blindaje, metal, rueda u oruga y óptica. Los tres últimos están en `DE_VEHICULO`, aparte de los del terreno.
- **Tocar**: el selector «Al tocar: destruir» es lo de siempre. Con un arma elegida, tocar dispara ahí y aparece «Reparar».
- **Desde dónde**: a 70 m, desde el sitio más bajo que ve el punto. A lo que solo se ve desde arriba le tiran desde arriba. El rumbo se puede fijar en Ajustes; si desde ahí no se ve, da en lo que haya delante.
- **Puntería**: la primera bala va al punto y las demás se reparten.
- **Marcas**: van pegadas a su pieza, así que siguen a la torreta si salta. El hollín las tapa.
- La flecha rebota menos en la chapa inclinada (`muerde`, estimado); fuera de los vehículos no cambia nada.

| Archivo | Qué hace |
|---|---|
| `disparos-vehiculo.js` | Choque, puntería, marcas y la historia de disparos y daños con su hora. Se engancha en `S.capa` |
| `disparos-dano.js` | Zonas, caras y reglas. Nada de dibujo |

### Daño: propuesta, no decisión de Jorge
| Arma | Rodaje | Motor (parte de atrás del casco) | Casco | Torreta |
|---|---|---|---|---|
| Fusil, ametralladora | Aguanta | Aguanta | Aguanta | Aguanta |
| 25 mm, flecha | 3 toques: inmovilizado | 4 por detrás o arriba: quemado | Aguanta | Aguanta |
| 25 mm, explosivo | 4 toques: inmovilizado | Aguanta | Aguanta | Aguanta |
| Carro, flecha | Inmovilizado | Quemado | De frente aguanta; si no, torreta arrancada | De frente aguanta; si no, abierto |
| Carro, explosivo | Inmovilizado | Desde arriba: quemado | Aguanta | Aguanta |
| Cohete | Inmovilizado | Quemado | De frente aguanta; lado o detrás, quemado; arriba, torreta arrancada | Detrás, quemado; arriba, torreta arrancada; si no, aguanta |

Lo que rebota no cuenta. Un carro inmovilizado se puede rematar. Se cae la oruga del lado tocado. Cada regla es una línea de `REGLAS`: se borra y desaparece; «Solo marcan», en Ajustes, las apaga todas.

### Tiempos (PC de Jorge, navegador integrado, 96 × 132 píxeles)
| | Mediana | Percentil 95 |
|---|---|---|
| T-90 sin disparos | 2,5 ms | 3,3 ms |
| Con un disparo | 2,7 ms | 3,9 ms |
| Destruido, de noche y con cuarenta tandas | 5,6 ms | 20,8 ms |
| Calcular el disparo, una vez por toque | 2,2 ms | 8,4 ms |

### Qué falta para los otros diez
1. El choque ya sirve para cualquier modelo. Falta su función en `zona` (dónde acaba el rodaje, el motor, la cabina), con sus medidas; al ponerla, el selector aparece solo.
2. Reglas por clase: a un camión, un coche o la artillería sí les hace daño un fusil, y hacen falta materiales de chapa fina, lona y madera que la bala atraviese.
3. Repasar los daños que cambian de malla (partido) y las piezas remolcadas, que tienen los suyos.
4. Ampliar `prueba-t90.mjs` a todos.

## Cómo se conectaría
| Con | Cómo | Estado |
|---|---|---|
| Vehículos | El T-90, por sus triángulos (arriba). Las clases antiguas, leyendo `R.z` y su material de 32 en adelante | T-90 hecho; las antiguas solo en este prototipo, sin daño |
| Trincheras | Se lee `R.z` menos `R.hoyo` | El terraplén ya para balas; no se desgasta |
| Explosiones | El suceso lleva `explosion` (`mortero` o `dron`) y se llama a su receta | Hecho en el prototipo, sin derrumbe ni incendio |
| Terreno | `cota + alto_solido + alto_vegetacion` y el suelo de cada celda | Sin hacer; a 1,69 m por píxel una tapia no cabe en una celda |

## Aspecto: elegido B · Cámara de dron (Jorge, 2026-12-26)
| | Trazadora | Impacto |
|---|---|---|
| **A · Sobrio** | Trazo corto | Polvo suave, pocas chispas |
| **B · Cámara de dron** | Trazo largo de un píxel | Destello que quema, chispas con ramas, humo que tarda |
| **C · Pixel marcado** | A trozos | Pocos tonos, borde duro, polvo a 12 fotogramas |

A y C se quedan en el visor solo para comparar. War Assets usa B.

## Por decidir (Jorge)
1. ¿Más peso a las armas ligeras o a los cañones?
2. ¿El tiempo real o algo más lento? War Assets va en tiempo real, y a la mitad con «Lenta». A velocidad real una bala cruza la escena en una décima y solo se ven la trazadora y el golpe.
3. ¿Rojo para unos y verde para otros, como en trincheras? En War Assets se elige en Ajustes; de entrada, rojo.

## Lo que falta
- Sin probar a la escala del frente (1,69), donde las marcas serían de un píxel, ni en un móvil real: solo a tamaño de móvil en el PC. En Node, la escena de noche tarda unos 2 ms por fotograma.
- Daño acumulado: muchos tiros en el mismo sitio no abren hueco.
- Que la flecha atraviese un blindado y salga por el otro lado: aquí se para dentro y el daño lo ponen las reglas.
- Fuego pequeño que queda tras el impacto, casquillos y polvo que levanta la boca del carro.
- No hace falta PixelLab para esto: todo sale del código.

## Fuentes
Salvo la 7, leídas en el resumen del buscador, no en el documento entero.
1. [FM 3-22.68, ametralladoras](https://webarchive.library.unt.edu/web/20130213212857/http:/armypubs.army.mil/doctrine/DR_pubs/dr_a/pdf/fm3_22x68.pdf)
2. [M242 Bushmaster](https://en.wikipedia.org/wiki/M242_Bushmaster) y [ficha en inetres](https://inetres.com/gp/military/cv/weapon/M242.html)
3. [Munición de 25 mm, General Dynamics](https://www.gd-ots.com/wp-content/uploads/2025/07/25mm_BushmasterAmmunition_2021.pdf) (no queda claro a qué proyectil corresponde 1.345)
4. [Cañón 2A46](https://en.wikipedia.org/wiki/2A46_125_mm_gun); los 850 y 1.700 son de [la wiki de War Thunder](https://wiki.warthunder.com/2A46_(125_mm)/Ammunition), un juego
5. [RPG-7, boletín TRADOC](https://apps.dtic.mil/sti/pdfs/ADA393159.pdf), [Wikipedia](https://en.wikipedia.org/wiki/RPG-7) y [Army Recognition](https://armyrecognition.com/military-products/army/anti-tank-systems-and-vehicles/rocket-launcher/rpg-7-russia-uk)
6. [Trazadora 7,62 M62, RWS](https://www.rws-technology.com/en/armed-forces-law-enforcement/product/762x51-nato-tracer-m62-140gr-2427087)
7. [FM 3-06.11, capítulo 7](https://www.theblackvault.com/documents/fm/fm30611/ch7.pdf) (leído en parte)
8. [AAFS 2018, B99](https://www.aafs.org/sites/default/files/media/documents/AAFS-2018-B99.pdf): pladur, chapa, madera y vidrio, no hormigón
9. [AAFS 2012, A102](https://www.aafs.org/sites/default/files/media/documents/AAFS-2012-A102.pdf) y [rebote en agua, NCJRS](https://ojp.gov/ncjrs/virtual-library/abstracts/prediction-projectile-ricochet-behavior-after-water-impact)
