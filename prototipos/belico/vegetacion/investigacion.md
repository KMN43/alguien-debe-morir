# Vegetación y capas del terreno: investigación y propuesta (27-12-2026)

Todo es **propuesta de Claude**, salvo que la fase 1 se hace en la web (Jorge, 27-12-2026). El prototipo, en `LEEME.md`.

## Lo que ya hay
- **Suelo actual:** dos tonos en manchas del mismo tamaño y borde duro. Sin nada encima parece tela de camuflaje. Son la base para la hierba, no la hierba.
- **Reutilizable:** basura, cajas y rodadas (`fortificaciones-detalles.js`), ramas, madera y metal como materiales (`fortificaciones-relieve.js`), vehículos con 8 daños (`vehiculos-*`), cráteres con relieve y huella de paso.
- **No hay** plantas de cerca. `terreno/alturas.json` solo da alturas por tipo de suelo (arbolado 12 m, matorral 2 m).
- **Límites en Godot:** la luz del suelo busca sombras a 24 píxeles (unos 8 m). Un árbol de 10 m, con el sol a 28 grados, da unos 19 m de sombra: los árboles necesitan su propia sombra.

## Lo que se ve en las referencias (Avdiivka)
- La **linde arbolada** ordena todo: separa campos, y a su pie van caminos y trincheras.
- El campo es casi liso. Lo que le da vida son rodadas largas, cráteres oscuros y restos de hierba ocre en bordes y cunetas.
- Tras el combate, los árboles quedan ralos y rojizos; junto a los impactos, troncos y ramas por el suelo.

## Zaragoza desde el aire (PNOA, IGN)
Ocho sitios bajados a la escala exacta de la escena (320 × 210 m, 0,25 m por píxel) y en vista ancha (1280 × 840 m). Están en `referencias/zaragoza/`; `python baja.py` los vuelve a bajar. Licencia CC BY 4.0 scne.es. Mirados a media escala en dos hojas y, al 100 %, en cuatro recortes. Las especies salen de los textos, no de la foto.

| Paisaje | Qué se ve | Colores principales |
|---|---|---|
| **Monte con vales** (Torrecilla, Peñaflor) | Pinos sueltos o en masa sobre suelo casi blanco; val cultivada en el fondo, con ribazos cruzados cada 10-20 m | `#e3e2db` `#b3b1aa` `#79776b` `#525147` |
| **Laderas de yeso** (Alfajarín, Valmadrid) | Matas pequeñas y oscuras sobre suelo claro, muchas en hileras que siguen la ladera; calvas blancas en lomas | `#c9c7bf` `#9c9588` `#756b5f` `#554a3f` |
| **Secano** (Farlete) | Campos lisos de borde curvo; toda la vegetación, en ribazos y lindes de 1 a 3 m | `#c1bbac` `#bab2a3` `#978c7c` |
| **Estepa** (Planerón) | Suelo rosado casi pelado, moteado fino y cauces secos con matas | `#dfc3af` `#ceaf9a` `#b79b87` |
| **Huerta** (Pastriz) | Parcelas verdes y rastrojos con surcos; setos y acequias | `#3f4940` `#69695b` `#b5b2aa` |
| **Soto** (La Alfranca) | Copas pegadas, casi negras, y carrizal verde continuo | `#212c2f` `#34433f` `#536159` |

**Lo que cambia en la propuesta**
- **El relieve manda más que el ruido.** Fondo de val: suelo hondo, cultivo o albardín, ontina y sisallo. Ladera de yeso: romero, asnallo y gipsófila ([guía municipal](https://www.zaragoza.es/contenidos/urbanismo/pgouz/memoria/memoinfo/territo/medio/vegeta.pdf), leída solo en el buscador). La capa 1 necesita lomas y vales, y la humedad sale de ahí.
- **Hileras en curva de nivel:** parecen repoblación o aterrazado antiguo. Regla nueva para las capas 5 a 7: alinear las plantas con la ladera, de 0 a 1.
- **Ribazos:** sustituyen a la linde ucraniana en el secano. Son la capa 2, con matas en lugar de árboles.
- **Colores apagados:** nada de verde vivo. El verde de las copas es casi negro.
- **El dibujo lo hace la sombra.** De cerca, cada mata es un punto oscuro con su sombra pegada; no se distinguen hojas.
- **Contraste** (desviación del brillo, a 0,5 / 4 m): suelo del juego 11 / 4; monte con vales, 54 / 38; yesos, 42 / 29; estepa, 14 / 6. Sirve para medir si el prototipo se acerca.
- **Viento:** los yesos y la estepa son matas bajas y separadas, y ahí la ola de un prado apenas se vería. Donde encaja de verdad es en carrizal, cereal sin segar y campos abandonados con hierba alta.

## Cómo se reparte
- **Manchas:** la planta retiene agua y favorece a la de al lado; más lejos, compite. Salen manchas y claros, y en pendiente el agua se redistribuye ([Paschalis 2015](https://eprints.soton.ac.uk/388485/1/Paschalis_et_al_2015_WRR_rev2_2.pdf), [PMC11199605](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11199605/)). Son estudios de zonas áridas: vale la idea, no las medidas.
- **Lindes de la estepa:** franjas de 4 a 35 m; con los años invaden el campo ([estudio de lindes](https://reference-global.com/article/10.2478/ffp-2021-0005?tab=article) y otros, leídos solo en el buscador).
- **Campos abandonados por la guerra:** se llenan de malas hierbas y desde el satélite se ven verdes, no pardos ([NPR / NASA Harvest](https://www.npr.org/2023/10/06/1203372829/the-bruising-artillery-battle-in-ukraine-has-left-a-scar-that-is-visible-from-sp)).
- **Cráter viejo:** se rellena de sedimento y hojarasca ([Hupy y Schaetzl, Verdún](https://people.geo.msu.edu/schaetzl/PDFs/Verdun.pdf), leído solo en el buscador). Que el fondo quede más verde que el borde es suposición mía.

## Cómo se genera
- **Mapas de densidad → puntos:** cada especie tiene un mapa de 0 a 1 y un tramado decide dónde hay planta. Así lo hace [Horizon Zero Dawn](https://www.guerrilla-games.com/read/gpu-based-procedural-placement-in-horizon-zero-dawn). Solo he leído resúmenes: el PDF no se pudo abrir.
- **Poisson disk:** separación mínima entre plantas, para que no se pisen ni formen rejilla. Para árboles y arbustos; la hierba no lo necesita.
- **Matas por celdas:** [Ghost of Tsushima](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/) agrupa la hierba en matas que comparten altura, color y dirección. Justo lo que se percibe a 0,25 m por píxel.
- **Azar propio por capa:** cambiar los arbustos no debe mover los árboles.

## Cómo se ve el viento
- **Prado:** la onda es la huella de una ráfaga que pasa, y corre bastante más que el viento medio a la altura de la hierba ([APS 2023](https://meetings-archive.aps.org/dfd/2023/zc43/1)). La hierba se tumba y cambia el brillo.
- Tsushima lo resuelve con ruido que se desplaza con el viento y dos capas de ráfagas.
- **Aquí:** una hierba de 40 cm sube 1,3 píxeles. Casi todo el movimiento tiene que ser **luz**: frentes alargados, cruzados al viento, que saltan entre 3 o 4 tonos. Frentes de 10 a 40 m (valor estético, no medido).
- **Árboles:** se balancean despacio; un modelo de arce da 0,26 Hz, unos 4 s por vaivén ([Jackson 2019](https://pubmed.ncbi.nlm.nih.gov/31164076/)). En pantalla: la copa se mueve 1 o 2 píxeles, el tronco no, y las hojas brillan cuando pasa la ráfaga.
- Hierba, copas y humo leen **el mismo viento** ([2, -1]).

## Sistema propuesto
Cada capa lee las de arriba y ninguna modifica las anteriores. Mapas comunes: humedad, pendiente, alteración (pisado, removido, quemado) y ocupado.

| # | Capa | Regla | Parámetros | Mira a |
|---|---|---|---|---|
| 1 | Terreno | Lomas y vales y tipo de suelo; de ahí sale la humedad | semilla, ondulación, suelo | — |
| 2 | Trazado | Lindes o ribazos, caminos, cunetas; divide en campos | número, ancho, rumbo | 1 |
| 3 | Cráteres viejos | Más juntos cerca de lindes y trinchera; borde gastado y fondo con hierba | cantidad, edad, tamaño | 1, 2 |
| 4 | Obras y paso | Trinchera, rodadas, tierra removida (lo que ya existe) | — | 1 a 3 |
| 5 | Hierba | Densidad = humedad × manchas − alteración. Tres alturas: rala, media, alta | cobertura, tamaño de mancha, altura, sequedad | 1 a 4 |
| 6 | Árboles | En lindes, y alguno suelto; separación mínima | densidad, altura, dañados | 1 a 4 |
| 7 | Arbustos | Al pie de los árboles, en cunetas y cráteres viejos | densidad, tamaño, agrupación | 1 a 6 |
| 8 | Restos grandes | Vehículos y cascotes, junto a caminos y cráteres; aplastan lo que tienen debajo | cantidad, antigüedad | 2 a 7 |
| 9 | Restos pequeños | Vainas en las posiciones, basura en refugios, ramas bajo árboles rotos | uso, dispersión | 3 a 8 |
| 10 | Viento | No coloca nada: mueve 5, 6 y 7 | fuerza, rumbo, ráfagas | — |

Los restos grandes también restan hierba: es una segunda pasada de la capa 5, no un cambio en la 1.
Lo que pase en vivo (carro, explosión) entra por la 4: la hierba se tumba o desaparece ahí.

## Fases
1. **Hierba, arbustos y árboles con viento** sobre el terreno actual, con panel de semilla y parámetros y tres variantes: **val con cereal y pinos**, **ladera de yeso con matas** y **soto con carrizal**. Son manchas sobre el campo llano actual; el relieve de lomas y vales entra en la 2. Se comprueba: misma semilla = mismo campo, nada crece dentro de la trinchera ni en las rodadas, milisegundos con y sin viento.
2. **Trazado y terreno:** lomas y vales, ribazos o lindes, caminos, cunetas y cráteres viejos que ordenan la vegetación.
3. **Restos:** vehículos destruidos, cascotes, basura y munición con sus reglas.
4. **Reacción y ambientes:** carros que tumban hierba, explosiones que la queman, árboles rotos; Ceniza, Óxido y noche.

En la fase 1 la linde es una franja provisional, para ver los árboles agrupados.

## Monte quemado (27-12-2026)
Leído solo en resúmenes del buscador, no en los artículos completos.
- La ceniza blanca es combustión completa y el carbón negro, incompleta; mezclados dan gris. Las manchas blancas grandes suelen marcar troncos caídos consumidos ([USDA](https://fs.usda.gov/rm/pubs_other/rmrs_2013_hudak_a001.pdf), [ficha de Montana](https://www.montana.edu/extension/forestry/publications/fact-sheets/FF_BurnSeverityAssessment_PK.pdf)).
- El suelo cambia entre el sitio de cada mata y los claros ([Scientific Reports](https://www.nature.com/articles/s41598-022-26849-w.pdf)). De ahí las huellas; que en la calva casi no queme es deducción mía: falta combustible.
- PNOA: probadas ocho zonas ardidas en 2022-2023 con los vuelos de 2022, 2023 y 2024. Ninguna sale recién quemada.
