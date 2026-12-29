# Ciudad (29-12-2026)

Una zona urbana real para el sandbox: avenida Compromiso de Caspe y alrededores. **Hechas las fases 1 (volumen), 2 (tejados y calle), 3 (fachadas: los 718 edificios vestidos) y 4 (daños).** Jorge eligió «Relieve» (29-12-2026); «Plana» y «Gastada» siguen como opciones. Vista de dron inclinable (elegida por Jorge).

- **Abrir:** servidor `alguien-debe-morir` (8840), `http://localhost:8840/prototipos/belico/ciudad/index.html`.
- **Manejo:** arrastrar mueve; botón derecho o Mayús gira e inclina; rueda acerca. Con dos dedos, todo a la vez. «Dron» y «Planta» colocan la vista; «Manzana» va a la 80292, la del piloto, y «Plana», «Relieve» y «Gastada» cambian la fachada de toda la zona (también `?fachada=plana`).
- **Daños:** un clic en una fachada es un impacto; en un tejado, un derrumbe de la fachada más cercana. «Dañada» reparte daños por semilla en toda la zona (cada pulsación, otra; también `?danos=4`) y «Entera» los quita todos, también los de los clics.
- **Regenerar, en este orden:** `python ciudad.py`, `python cubiertas.py`, `node tejados.mjs`, `python calle.py`, `node fachadas.mjs` (con un prefijo de referencia, solo esa manzana). **Comprobar:** `node prueba.mjs` (unos 17 s; `node prueba.mjs fachadas`, `danos`..., solo esa parte).
- **Capturas sin usar la gráfica:** `node ver-sin-grafica.mjs '{"inclina":42}'` (también prueba los mandos; `"fachada":"gastada"` elige variante). `python lamina.py` → las tres variantes, `datos/lamina-fachadas.png`; `python lamina.py zona` → conjunto y familias, `datos/lamina-zona.png`; `danos` → los tres aspectos de daño; `danada` → la zona dañada. Con `"danos":{"semilla":4}` en la vista sale dañada. `SOLO_VER=1` salta las comprobaciones de mandos, reparto y daños; `PUERTO=9378` permite otra tanda a la vez. No lanzarla junto a `prueba.mjs`: se agotan sus 55 s.

## Cómo funciona
`ciudad.py` cruza el Catastro (WFS INSPIRE: planta, plantas, año, uso, viviendas) con el relieve del IGN → `datos/avenida.json` → `volumen.js` (geometría, sin pantalla) → `visor.js`. `fuentes/` y `datos/` son de una zona real: solo en local, fuera de Git.

**Tejados.** `cubiertas.py` mira el color de cada volumen en la ortofoto: teja, plana o chapa, y su tono. `tejados.mjs` los levanta: en la teja, la altura es la distancia al alero por un 30 % de pendiente. Son alero la calle y el patio de manzana, no las medianeras ni los patios de luces (menos de 60 m²), así la cumbrera sigue de un edificio al siguiente. Las planas llevan peto de 0,8 m.

**Calle.** `calle.py` la pinta a 0,25 m por píxel con índices de paleta (otro ambiente será otra paleta) y coloca los objetos. `piel.js` pone materiales y mobiliario.

| Real | Inventado con regla |
|---|---|
| Calzadas, carriles, pasos, bici, pistas (OpenStreetMap) | Ancho de calle: carriles × 3,1 m más aparcamiento, sin comerse la acera |
| Árboles, césped y tierra (ortofoto) | Forma y altura de cada árbol |
| Teja o plana, y su color (ortofoto) | Farolas cada 24 m, contenedores y bancos |

## Fachadas (fase 3)
`fachadas.mjs` decide (→ `datos/fachadas.json`), `kit.js` dibuja las piezas y levanta la geometría (los dos, sin pantalla) y `fachada-piel.js` pinta.

- **Celda:** cada muro se parte en tramos según lo que tiene delante; el tramo, en columnas de unos 3 m; la columna, en plantas. Una celda lleva una pieza, y así la fase 4 podrá romperlas de una en una.
- **Tipo de muro:** calle; patio (hueco de 60 m² o más, a la altura de esa planta); patio de luces (menos); medianera (da a la parcela de otro edificio: siempre ciega); oculto.
- **Piezas:** 12 × 12 píxeles de 0,25 m (12 × 16 en el bajo). Cada píxel guarda un papel (marco, vidrio, persiana), no un color. Si una pieza no cabe entera, va otra menor.
- **Bajo:** si las viviendas se reparten justas entre las plantas de arriba, hay locales; si no, viviendas con reja. Desde 1990, siempre locales. Acierta en 10 de los 11 edificios de la 80292, vistas sus fotos; en el resto no se ha contrastado.
- **Locales solo con calzada enfrente** (a menos de 28 m, sin otro edificio en medio, según `calle-0/1.png`). Un paso entre bloques, un patio de colegio o un retranqueo llevan ventanas y portal, no tiendas. El portal va al tramo más largo con calzada.
- **Familias** por altura: baja (hasta 3 plantas), barrio (4 y 5), medio (6 a 8), alto (9 o más). **Clase** por uso del Catastro: vivienda (683), público (15), nave (16) y comercio (4). Colegios y naves, sin balcones, ropa ni locales; las naves, con portones.
- **Semillas por manzana:** vestir más zona no cambia lo que ya se había visto.
- **En disco:** `datos/fachadas.json` va compacto (3,1 MB en vez de 11,9); se lee con `abre()` de `kit.js`.
- **Real:** volumen, plantas, año, viviendas. **Mirado a ojo en la foto del Catastro:** color, material, ritmo y, en uno, el local (`fuentes/fichas.json`, opcional; sin ficha mandan familia y semilla). **Inventado:** dónde cae cada hueco, los locales, los rótulos, los patios y los añadidos.

| Variante | Qué es | Triángulos, 80292 | Triángulos, toda la zona | Memoria |
|---|---|---|---|---|
| Plana | Todo pintado en el muro | 6.400 | 453.000 | 45 MB |
| Relieve | Balcones, terrazas, galerías, toldos y aires salen | 13.500 | 992.000 | 99 MB |
| Gastada | Relieve con cierres echados, manchas y desconchados | 13.200 | 973.000 | 97 MB |
| Lejana (no se elige) | Plana sin añadidos ni patios de luces | | 253.000 | 25 MB |

**Reparto** (`ropero` en `fachada-piel.js`). Una malla por manzana catastral (75): la cámara descarta las que no ve. De cerca llevan la variante elegida; desde 0,7 m por píxel (`LEJOS`), la lejana. Las cercanas suman como mucho 450.000 triángulos (`TOPE`), con preferencia para las más próximas. Se levanta una manzana por cuadro y la sombra se rehace al parar. Medido sin gráfica, sin contar la pasada de la sombra: de 0,8 a 1,1 millones de triángulos por cuadro en total, hasta 116 MB de fachadas y 31 ms en el peor cuadro al cruzar la zona. Con estos valores de `LEJOS` y `TOPE` va bien en la gráfica de Jorge (29-12-2026).

PixelLab no se ha usado: a 0,25 m por píxel un aire son 4 × 3 píxeles y un rótulo no se lee; por código sale igual y la luz cuadra.

Sin resolver: la sombra del sol tiene 0,4 m por píxel, así que las barandillas no la dan y la de los balcones es basta. Los petos no se gastan en «Gastada».

- **Medianeras largas:** 29 muros de más de 15 m y 4 plantas o más (unos 500 m) quedan ciegos porque dan a la parcela de otro edificio, a veces solo de una planta. En la realidad algunos tendrán ventanas al patio de manzana (sin contrastar).
- **Solares:** no hay datos de parcelas sin edificar, así que el muro que da a un solar se trata como fachada (sin locales), no como medianera.
- **Borde de la zona:** fuera del plano de la calle no se sabe si hay calzada; se da por hecha.
- 6 edificios no tienen un tramo de calle donde quepa un portal y no lo llevan.
- En `kit.js`, la orden que oscurece el fondo de las terrazas está dentro de un comentario y no actúa. Se deja: Jorge eligió «Relieve» viéndola así.

## Daños (fase 4)
Jorge eligió «Derrumbe», daños por semilla y además por clic, y repartidos por focos (29-12-2026), con fotos de Ucrania como referencia. «Metralla» y «Boquete» quedan en `ASPECTOS` de `kit.js`, sin botón.

- **Estado:** `danos.js` guarda un byte por celda (entera, rota, hueco) en un Map de muro a estados, aparte del plan: `datos/fachadas.json` no cambia. No se guarda en disco; al recargar se pierden los clics. Un daño nunca se repara solo.
- **Rota:** ventanas negras, persiana descolgada, muro picado, medio balcón caído, antepecho partido, toldo en jirones, sin ropa y, la mitad de las veces, sin aire.
- **Hueco:** cae el muro con todo lo que sobresale y queda el arranque del balcón. Detrás hay una habitación sencilla de hasta 5 m (fondo, tabiques, suelo y techo), más corta si otro muro del edificio lo impide. Es provisional, hasta la fase 5.
- **Derrumbe:** un mordisco en V. Un hueco en la última planta se lleva su trozo de tejado (`muerde` en `piel.js`, máscara a 0,5 m), cuelgan forjados y se amontona escombro al pie. Un 30 % de lo dañado además ardió: interior calcinado y hollín dos plantas hacia arriba.
- **Semilla:** `castigo` da focos fijos en el plano y cada manzana tiene su propio azar: ampliar la zona no cambia los daños ya vistos.
- **De lejos** se ven los huecos, las ventanas rotas, el hollín y el tejado que falta; no el escombro ni los forjados que cuelgan.

| Medido sin gráfica | Entera | Semilla 1 | Semilla 4, la más dura de las probadas |
|---|---|---|---|
| Celdas rotas y huecos | 0 | 4.836 y 2.785 | 7.493 y 5.084 |
| Triángulos, toda la zona de cerca | 992.000 | 1.014.000 | 1.029.000 |
| Memoria, toda la zona de cerca | 99 MB | 101 MB | 103 MB |
| Triángulos, versión lejana | 253.000 | 258.000 | 260.000 |
| Rehacer una manzana: mediana y peor | 18 y 73 ms | 19 y 82 ms | 19 y 82 ms |

Un clic tarda unos 100 ms en total, y 83 son buscar dónde ha dado. Dañar toda la zona de golpe, unos 0,7 s. Sin probar en la gráfica de Jorge.

Sin resolver en este sistema por celdas (el de esferas, más abajo, sí rompe medianeras, saca el escombro a la calle y corrige la sombra): medianeras, muros tapados y zócalos no tienen celdas y no se rompen; la sombra del sol sigue contando el tejado y los muros que faltan; árboles, farolas y calle no se dañan; el escombro no llega a la calzada; en los patios de luces un hueco no se lleva tejado.

### Marcas: balas, metralla e incendio
En toda la zona, con el aspecto `guerra`, que es el de partida. Ejemplo preparado en la 80292: `index.html?ejemplo` (y `?ejemplo=antes` para comparar con el sistema anterior, que sigue disponible pidiendo su aspecto). Lámina: `python lamina.py marcas`.

`marcas.js` pinta un mapa por muro a 0,25 m por píxel (dos bytes: hollín, y capa con calcinado) y el sombreador lo lee encima de la fachada. Así una marca cruza ventanas y celdas, y el borde de un hueco no sigue la rejilla.

- **Capas:** revoco, ladrillo, nada. Cada golpe descubre la siguiente; si se juntan muchos, el revoco cae entero.
- **Balas:** `rafaga` (en línea) y `rociada` (nube contra una ventana): cráter oscuro con polvo claro. Van exageradas: un impacto real mide unos centímetros y aquí un píxel son 25.
- **Metralla:** ladrillo a la vista en el centro y picaduras alargadas que se alejan, más juntas cerca.
- **Incendio:** `incendia` nace en una planta y se abre hacia arriba. De cada ventana sale una lengua que se ensancha, se inclina con el viento y tizna lo de encima y el tejado; junto al dintel el hollín se quema y clarea.

### Armas y daños por semilla
`asedio.js`. Cada arma tiene un `dano` y de él sale el radio de su esfera: `radio = 0,36 × raíz cúbica del daño`, así que el volumen que se lleva es proporcional al daño (ocho veces más daño, doble radio). Los nombres son los del motor de disparos y explosiones; **los números son una propuesta** y se cambian solo en esa tabla.

- **Radios (m):** 25 mm flecha 0,4 · carro flecha 0,65 · 25 mm explosivo 0,7 · RPG 1,3 · dron 1,45 · mortero 1,8 · carro explosivo 2,1 · artillería 3 · pesada 4,3 · munición que estalla 4,9 · termobárica 6,5 · bomba 7,5.
- **Sin esfera:** fusil y ametralladora dejan ráfagas; el estallido en el aire, metralla; el fósforo, fuego. La termobárica y la munición, además de la esfera, prenden.
- **`entra`:** cuánto se mete antes de estallar. Las flechas atraviesan con una fila de esferas pequeñas.
- **En el visor:** se elige el arma y cada clic la dispara en la dirección de la vista. «Dañada» y `?danos=semilla` reparten armas por focos (`asedia`): las pequeñas, a menudo; la bomba, rara y solo donde más castigo hay.
- **Reparto del trabajo:** la zona se daña manzana a manzana, desde la más cercana, sin parar la imagen.

- **Irregulares:** cada esfera tiene bultos y entrantes propios, hasta un 24 % de su radio; el tamaño medio es el de la tabla.
- **Incendios:** cada explosión puede prender (`prende`, de 6 % en el 25 mm explosivo a 70 % en la bomba); termobárica, fósforo y munición, siempre. Tizna la fachada y deja humo y llamas quietos (`danos.focos`). De los de la semilla solo humea uno de cada tres.
- **Humo tramado** (pedido por Jorge, 29-12-2026: el del sandbox, para ahorrar triángulos): `humo()` en `miniatura.js`, con los tonos, el hollín y la trama de 4 × 4 de `explosiones-pintor.js`. 34 bocanadas por foco, cada una un plano de dos triángulos que mira a la cámara. El grano va fijo al mundo, a 0,25 m, y crece de lejos.

### Aspecto de miniatura (elegido por Jorge, 29-12-2026: A · Suave)
`miniatura.js`, botón «Miniatura»; `?mini=a` (de partida), `b` o `c` lo cambian y `?mini=0` abre sin él. Referencia de Jorge: una ciudad de juguete fotografiada de cerca. Lámina: `python lamina.py miniatura`.

- **Teleobjetivo:** de 35° a 20, 14 o 9; la cámara se aleja lo justo para encuadrar lo mismo.
- **Foco:** nítido a media altura de los edificios del centro de la vista; se pierde delante y detrás.
- **Rincones:** oclusión a dos escalas (2 y 9 m) que tira a violeta, no a negro.
- **Luz:** sol más cálido, sombra malva, color más vivo y esquinas algo oscuras.
- **Coste:** pinta a resolución completa (sin el efecto, a la mitad) con tres pasadas más. Solo al moverse o cambiar algo. **No probado en una gráfica real.**

### Disparos y explosiones animados (rama `explosiones-ciudad`)
`estallido.js`. Cada clic dispara el arma elegida: sale de un origen, vuela, impacta y rompe. En la calle hay explosión, pero no cráter. Lámina: `python lamina.py explosiones`.

- **Velocidad real** (pedido por Jorge, 29-12-2026), tabla `VUELO`: fusil 900 m/s, flecha de carro 1.650, cohete 220, dron 40. A 80 m la flecha tarda unos 50 ms: se ve el trazo que recorre en un cuadro, no una bala.
- **Origen** (`apunta`, en `visor.js`): el tiro directo sale de la calle, a la vista de la cámara si se puede, hasta 110 m y sin muros en medio. Artillería, bombas, morteros y drones vienen del cielo, sin boca a la vista. La esfera entra ya en la dirección del disparo, no en la de la cámara.
- **Polvo** (pedido por Jorge): abanico en la calle al salir, según el tamaño de la boca, y rebufo en los cohetes. En el impacto, un cono hacia fuera, un velo que resbala por el muro y el de la acera.
- **Explosión:** las recetas del sandbox (`explosiones-recetas.js`) en tres dimensiones. Contra una fachada, lo que iría hacia dentro se dobla hacia la calle. Destello y onda alumbran y recorren la ciudad.
- **Derrumbe:** hasta 420 trozos del muro que falta caen y levantan polvo. La malla rota aparece de golpe, detrás de ellos.
- **Coste:** la ciudad se pinta una vez y se guarda; mientras dura (13-15 s como mucho) solo se pinta lo que se mueve, a 30 cuadros por segundo o menos. Si el vuelo pasa de 0,1 s, el daño se calcula al llegar; si no, antes de salir.
- **Sin animación:** `?quieto`, o si el sistema pide menos movimiento. Para capturas, `"tiros":[[x,y,arma]],"en":segundos` en `ver-sin-grafica.mjs`; `VIVO=1` prueba la animación en marcha.

### Derribo: esferas restadas y edificio hundido
`derribo.js`. Con el aspecto `guerra`, un golpe es una esfera `[x, y, z, radio]` que se resta de fachada, forjados, tabiques y tejado, en cubos de 0,25 m y con borde irregular. Ver: `?ejemplo` y `?ejemplo=hundido`; ahí, cada clic resta una esfera donde da, también dentro del agujero. Lámina: `python lamina.py derribo`.

- **Planta por planta:** la planta sale de los muros del Catastro; los pilares (cada 4,5 m) y los tabiques son inventados.
- **Qué se cae:** un forjado aguanta hasta 5 m de un apoyo vivo. Un apoyo vive si no lo ha cortado una esfera y tiene forjado debajo. Con menos del 40 % de los apoyos de una planta cae todo lo de encima.
- **Cae una crujía** si un tramo de fachada pierde sus apoyos en una planta (45 % de su largo, entre 3,5 y 8 m): se viene abajo ese tramo y entre 3 y 9 m de fondo, de esa planta para arriba. El resto aguanta. Ver: `?ejemplo=parcial`.
- **Cae entero** solo si pierde la mitad de los apoyos de abajo. Si se hunde más de la mitad de un edificio, caen todas sus partes; los vecinos no.
- **Queda** un tocón de muros y un montón de escombro proporcional a las plantas caídas, que sale a la calle y no entra en el vecino.

Es una regla de juego, no un cálculo de estructuras. El derrumbe es instantáneo, sin animación ni polvo; el suelo de la calle no se excava. El interior solo se resuelve en las plantas que un agujero deja ver.

De dónde sale cada idea: la máscara sobre el muro, de Frostbite 2 (DICE, SIGGRAPH 2010); las capas, de Rainbow Six Siege; marcas según el arma y el punto, de Company of Heroes 3; el tiznado en pocos tonos, de Teardown; la forma del cráter y la del hollín, de estudios de impactos en piedra y de incendios. PixelLab se probó con dos bocetos y se descartó: hollín en franjas lisas e impactos como ojos de buey.

Los mapas de todos los muros marcados van en una textura que crece según hace falta (de 2 a 67 MB; con la semilla 4, unos 42-50) y solo se sube a la gráfica lo que cambia. Si se llenara, avisa en la consola.

## Lo que se sabe y lo que no
- 1.405 de 4.687 cubiertas son muy pequeñas o están en sombra: copian el material del resto de su edificio.
- Un 0,5 % de la teja pasa del 30 % de pendiente, en quiebros entre aleros desalineados.
- Los árboles salen de «verde menos rojo» (en sombra manda el azul). Van a la acera más cercana; copas juntas pueden contarse como una o como dos.
- El scipy de este PC no carga con su numpy: por eso aquí solo se usa numpy.
- **Alturas:** las plantas son del Catastro; los metros son estimados (bajo 4 m, cada planta 3 m: `BAJO` y `PLANTA`). Sin contrastar con LiDAR.
- El Catastro da «1 planta» a patios y pistas de colegio. Lo que queda fuera de la huella oficial del edificio no se levanta y se guarda en `abiertas`. Son 41; alguna puede ser una construcción de verdad.
- Las partes con 0 plantas sobre rasante (190) tampoco se levantan.
- El borde de la zona corta manzanas: más allá no hay edificios.

## Fases siguientes
5. Interiores (enlaza con `../edificio/`) · 6. Otra ciudad.
