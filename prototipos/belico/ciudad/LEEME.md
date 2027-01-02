# Ciudad (29-12-2026)

Una zona urbana real para el sandbox: avenida Compromiso de Caspe y alrededores. **Hechas las fases 1 (volumen), 2 (tejados y calle), 3 (fachadas: los 718 edificios vestidos) y 4 (daños).** Jorge eligió «Relieve» (29-12-2026); «Plana» y «Gastada» siguen como opciones. Vista de dron inclinable (elegida por Jorge).

- **Abrir:** servidor `alguien-debe-morir` (8840), `http://localhost:8840/prototipos/belico/ciudad/index.html`.
- **Parcela:** `index.html?parcela` levanta solo cuatro manzanas; `?parcela=80292,81291`, las que se digan. Para probar efectos sin cargar la zona.
- **Manejo:** arrastrar mueve; botón derecho o Mayús gira e inclina; rueda acerca. Con dos dedos, todo a la vez. «Dron» y «Planta» colocan la vista; «Manzana» va a la 80292, la del piloto, y «Plana», «Relieve» y «Gastada» cambian la fachada de toda la zona (también `?fachada=plana`).
- **Daños:** un clic en una fachada es un impacto; en un tejado, un derrumbe de la fachada más cercana. «Dañada» reparte daños por semilla en toda la zona (cada pulsación, otra; también `?danos=4`) y «Entera» los quita todos, también los de los clics.
- **Regenerar, en este orden:** `python ciudad.py`, `python cubiertas.py`, `node tejados.mjs`, `python calle.py`, `node fachadas.mjs` (con un prefijo de referencia, solo esa manzana). **Comprobar:** `node prueba.mjs` (unos 20 s; `node prueba.mjs fachadas`, `danos`..., solo esa parte).
- **Capturas sin usar la gráfica:** `node ver-sin-grafica.mjs '{"inclina":42}'` (también prueba los mandos; `"fachada":"gastada"` elige variante). `python lamina.py` → las tres variantes, `datos/lamina-fachadas.png`; `python lamina.py zona` → conjunto y familias, `datos/lamina-zona.png`; `danos` → los tres aspectos de daño; `danada` → la zona dañada. Con `"danos":{"semilla":4}` en la vista sale dañada. `SOLO_VER=1` salta las comprobaciones de mandos, reparto y daños; `PUERTO=9378` permite otra tanda a la vez; `MAS='&parcela'` añade algo a la dirección; `VENTANA=900,600` pinta menos y va más deprisa; `PELI=24` saca 24 fotogramas seguidos de cada vista; `LIMITE=100` amplía el tiempo. No lanzarla junto a `prueba.mjs`: se agotan sus 55 s.

## Cómo funciona
`ciudad.py` cruza el Catastro (WFS INSPIRE: planta, plantas, año, uso, viviendas) con el relieve del IGN → `datos/avenida.json` → `volumen.js` (geometría, sin pantalla) → `visor.js`. `fuentes/` y `datos/` son de una zona real: solo en local, fuera de Git.

**Tejados.** `cubiertas.py` mira el color de cada volumen en la ortofoto: teja, plana o chapa, y su tono. `tejados.mjs` los levanta: en la teja, la altura es la distancia al alero por un 30 % de pendiente. Son alero la calle y el patio de manzana, no las medianeras ni los patios de luces (menos de 60 m²), así la cumbrera sigue de un edificio al siguiente. Las planas llevan peto de 0,8 m.

**Calle de cerca** (elegido por Jorge, 31-12-2026: con uso en toda la ciudad, de guerra por zonas, y el borde entre acera y asfalto siempre recto). `suelo.js` la dibuja al vuelo a 12,5 cm, en la dirección de cada calle. El bordillo no sale de un mapa de píxeles sino de la distancia exacta a los ejes (`campo`, en `calle.py`, guardada en `calle-campo.png` y `calle-eje.png`), con las esquinas redondeadas (`ESQUINA`). Cada calle tiene un solo ancho.
- *Zonas de guerra* (`zonas`): unos frentes fijos y, además, alrededor de cada impacto, cráter e incendio. Se limpian con «Entera».
- Para comparar: `?calle=b` (sin guerra), `?calle=c` (toda en guerra) y `?calle=antes`.
- Los bordes de jardines, carril bici y pistas siguen a 25 cm. El desgaste está inventado con regla.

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

**Reparto** (`ropero` en `fachada-piel.js`). Una malla por manzana catastral (75): la cámara descarta las que no ve. De cerca llevan la variante elegida; desde 0,7 m por píxel (`LEJOS`), la lejana. Las cercanas suman como mucho 450.000 triángulos (`TOPE`), con preferencia para las más próximas. Se levantan a ratos, 4 ms por cuadro al pasear (`RATO`) y 9 con daños pendientes (`RATO_DANOS`); mientras, se ve la que había. La sombra se rehace al parar. Medido sin gráfica, sin contar la pasada de la sombra: de 0,8 a 1,1 millones de triángulos por cuadro en total, hasta 116 MB de fachadas y 31 ms en el peor cuadro al cruzar la zona. Con estos valores de `LEJOS` y `TOPE` va bien en la gráfica de Jorge (29-12-2026).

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
- **Esquirlas** (pedido por Jorge, 31-12-2026): toda explosión pica, descascarilla y ensucia las fachadas que la ven, hasta `esquirlas(arma)` metros (`asedio.js`), sin abrir huecos. Se pinta en el paso 2 bis de `pinta` con la misma visibilidad que los cristales (`onda`, campo `esq`). Las balas y las flechas no sueltan. Los alcances son de juego.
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
- **Ametralladora y fusil** (pedido por Jorge, 31-12-2026), tabla `RAFAGA`: bala a bala. La ametralladora tira por clic tres ráfagas de 6 a 9, a 650 por minuto y 825 m/s, y solo se ve la trazadora, una de cada cinco, con un trazo de 5 m. El fusil, dos ráfagas de 2 o 3, sin trazadoras. Cada bala deja su marca (`bala`), su polvo y dos esquirlas; alguna trazadora rebota. En la calle, los impactos se alargan. Si un nido ve el blanco, tira él. Cadencia, velocidad y trazadoras son datos publicados; largo de ráfaga, pausas y dispersión, estimaciones. Las ráfagas de la ciudad dañada siguen siendo las de antes.
- **Origen** (`apunta`, en `visor.js`): el tiro directo sale de la calle, a la vista de la cámara si se puede, hasta 110 m y sin muros en medio. Artillería, bombas, morteros y drones vienen del cielo, sin boca a la vista. La esfera entra ya en la dirección del disparo, no en la de la cámara.
- **Polvo** (pedido por Jorge): abanico en la calle al salir, según el tamaño de la boca, y rebufo en los cohetes. En el impacto, un cono hacia fuera, un velo que resbala por el muro y el de la acera.
- **Sin bolas a la vista** (pedido por Jorge, 30-12-2026): en `materialHumo` cada bocanada se estira, gira y se rasga con ruido, y la luz va por sus bultos y no por la esfera. `irregular` en `ESTALLA`: el de `explosion` vale para el humo y las llamas, el de `impacto` para todo el polvo; 0 devuelve las bolas lisas.
- **La luz llega al humo y al polvo** (pedido por Jorge, 30-12-2026): `ilumina` y `alumbra` en `estallido.js`. La nube mira el mapa de sombras de la ciudad: donde le da, el color del sol o la luna; donde no, el del cielo; y se enciende cerca de fuegos y fogonazos. El humo de los incendios toma los mismos colores del ambiente (`claro` y `umbra` en `fuego.js`).
- **Valores por defecto:** los del JSON de Jorge del 30-12-2026 (`datos/fuego-jorge.json`), fuego y explosiones.
- **Tope de humo:** `TOPE` en `fuego.js`, 7.000 planos entre todos los incendios. Con pocos no cambia nada; con la ciudad dañada (más de 60 focos) cada columna lleva menos bocanadas y más gordas.
- **Luz del fuego con línea de visión** (31-12-2026): `vision.js` guarda, alrededor de cada luz, qué muros tapan y hasta qué altura; `FONDO` (`miniatura.js`) solo alumbra lo que se ve. Desde la calle no se encienden tejados ni calles de detrás. El latido está en `lumbre.js` (`LUZ`, «Luz del fuego» en el panel): sube y baja, parpadea, el origen baila hasta metro y medio y a ratos suelta una columna de chispas. La sombra solo sigue al origen en altura: de lado, rayaría la fachada. Cuesta 0,6 ms por luz nueva; las quietas, nada. Los árboles no tapan.
- **Onda expansiva**: la cúpula del sandbox en una esfera de verdad (en `FONDO`); se deshace de abajo arriba. Sus mandos, en `ESTALLA.onda` y en el panel («Onda expansiva»).
- **Mandos comunes** (`ESTALLA.comun`): punto, irregularidad, deformación, densidad, viento y color del polvo valen para todos los humos y polvos. Los JSON anteriores se siguen leyendo. **Escombros** según la potencia (`escombros`). Ninguna munición suelta gotas de fuego.
- **Fachada que cae** (31-12-2026): `pedazos.js` parte la malla que ya se veía en láminas irregulares (sin grosor, a petición de Jorge) y las mueve la gráfica. El tiro no sale hasta tener calculado el daño (`cola`, `pega` en `visor.js`; unas 0,1-0,2 s, o durante el vuelo si es largo), y malla, trozos y explosión cambian en el mismo cuadro. Se pintan con las luces de la ciudad en la capa 1 (`vida.sueltos`).
- **Kit de árboles** (31-12-2026): `arboles.js`, 9 especies de Zaragoza con 3 siluetas cada una, de 20 a 46 triángulos. Las hojas se dibujan por código a 12,5 cm por píxel, en tres tonos planos, y la transparencia hace el borde. La especie de cada árbol es una suposición (`REPARTO`): la foto solo da sitio y tamaño.
- **Kit de enseres** (31-12-2026): 30 piezas urbanas, militares y de azotea. Norma de Jorge: **12,5 cm por píxel** (elegido en `catalogo.html`; las fachadas siguen a 25), contorno recto hecho por la geometría, sin transparencias, y tonos planos con algo de luz, sombra, suciedad o quemado. **Excepción: cables, cuerdas y alambres** (`hilo`) son líneas finas de color liso. Lo hecho con `barra` o `cinta` nunca baja de 1,25 píxeles de ancho (`FINO` y `TOPE`, en `laminas.js`), para que de lejos no salga a trozos. Lo que mide más que su dibujo lo repite. Forma, pintura y colores, en `piezas.js` (`RECETAS`; la pintura se define en metros con lo de `catalogo.js`); `enseres.js` las coloca. `<pieza>-roto` es la versión quemada y abollada (coche, furgoneta y contenedor). Los sitios, `python enseres.py` -> `datos/enseres.json`. Un puesto (`puesto`) corta la calle. Ver: `kit.html?kit=arboles|ciudad|militar|azotea`. Sin ellos: `?objetos=antes`. Los disparos no los dañan todavía. En total, unos 680.000 triángulos; lo más fino (`fina`) no se dibuja desde lejos. En `enseres/` quedan los dibujos de PixelLab, sin usar.
- **Cráteres** (31-12-2026): `crateres.js`. Un tiro explosivo contra la calle abre un hoyo con el firme cortado (asfalto, zahorra, tierra), losas levantadas con el dibujo de lo que había (`pisoEn`, en `piel.js`), tierra en lenguas, y en los grandes una tubería rota y a veces agua. El radio sale del daño del arma (`CRATER.radio`; `suelo` en `ARMAS` lo cambia); por debajo de 0,8 m solo mancha. La calle pierde esos metros (`agujerea`) y la malla del cráter los tapa. Se cortan entre sí y, casi en el mismo sitio, se juntan en uno mayor. Coches y contenedores quedan quemados o salen despedidos, los árboles se tronchan (`tocon`) y lo menudo desaparece (`alcanza`). Las fachadas cercanas se pican; el muro solo cae con artillería pesada o más (`DERRIBA`) y pegada (`alSuelo`). La semilla del sitio elige forma (cuenco, cubeta, embudo o escalón), hondura, alargado, borde, losas, grietas y tono (`nuevo`). «Dañada» siembra hasta 70. Desde fuera: `ciudad.dana({ crateres: [[x, y, radio]] })`. Abrir uno: unos 8 ms.
- **Trincheras** (31-12-2026): `trincheras.js`. Tipos, trazado, sección, berma, tierra y enseres son los del sandbox, importados sin tocarlos (`fortificaciones-*`, `war-assets-trazado`): combate y comunicación por puntos; puesto, nido, refugio y cubierta de un toque; sin mortero, artillería ni antitanque. Propio de la ciudad: no pisan edificios (`libre`), el firme se corta por capas, cascotes en vez de ramas, tablones en paredes y suelo, y se llevan árboles, coches y mobiliario (`cubre`). `planea` hace el plano, `levanta` el relieve y `malla` la geometría: rejilla de 0,5 m cortada por líneas de igual distancia, contorno recto. Las obras que se tocan se calculan juntas (`agrupa`). Un cráter encima lo pinta la obra (`toma`) y hunde la zanja. Las de serie las coloca `node trincheras.mjs` → `datos/trincheras.json` (sitios inventados); `?trincheras=0` las quita. En pantalla, selector «Obras», «Hecho» (o Intro) y «Deshacer»; el enemigo queda hacia arriba.
- **Constructor de obras** (31-12-2026): choca con los edificios levantados (`edificado`), no con el dibujo de la calle: valen solares y patios. Si las curvas tropiezan, las suaviza. No monta piezas unas sobre otras ni una trinchera a lo largo de otra (cruzarse, sí). Vista previa: amarillo, cabe; rojo, no, y por qué. Las piezas de un toque se orientan pulsando, arrastrando y soltando; en las líneas, «Girar» (R) cambia el lado del enemigo. «Borrar una obra» quita cualquiera; «Deshacer», solo las propias.
- **Boca en fachada** (pedido por Jorge, 31-12-2026): en el constructor, si una punta queda a menos de 4,5 m de una fachada a la calle (`JUNTO`), la zanja acaba a 2,4 m del muro y se pone la pieza `boca`. Cae con su trozo de muro. No, si la punta se engancha a otra trinchera ni en las obras de serie.
- **Fortificación urbana** (31-12-2026): propuestas y fuentes en `fortificaciones-urbanas.md`. Piezas en `piezas-urbanas.js` (`prop`, `mide`, `fuente` F o P: dato o estimación), colocadas en la parcela por `fortines.js` (`?fortines=0`, sin ellas; desplegable «Ver ejemplo…»). Catálogo: `catalogo-fortificaciones.html?prop=1..6`. Lo que va en fachada cae con su trozo de muro (`caeCon` en `visor.js`, que pregunta a `corteDe`).
- **Cristales** (31-12-2026): `onda` en `marcas.js`. Toda explosión rompe ventanas hasta `cristales(arma)` metros (mortero 12, artillería 21, bomba 45; contra una fachada, un 25 % menos), solo en las que ve y más cuanto más cerca; con mucha fuerza arranca también persianas. Va en el mapa del muro: capas 6 a 11, las de 0 a 5 sin cristal; 12, sin cristal ni persiana. No cambia la geometría.
- **Vehículos** (31-12-2026, con la referencia de Jorge): `piezas-vehiculos.js`, con UAZ-469, Tigr, Ural-4320, BTR-80 y T-90 a medida real, entre 350 y 1.100 triángulos. Láminas de serie en verde y arena, y versión quemada. Se ven en `kit.html?kit=vehiculos` y en la parcela, tras las barricadas y en la calle de abastecimiento. Son piezas quietas: ni se mueven ni disparan, y en la ciudad entera no hay ninguna.
- **Cómo hacer una pieza nueva** (guía que pasó Jorge, 31-12-2026: https://i.pinimg.com/736x/f1/d3/91/f1d39162031aa0d18d0053e887742de1.jpg):
  1. Volúmenes: pocas cajas grandes, un color distinto por parte, hasta que la silueta y las proporciones se reconozcan sin pintura.
  2. Silueta: lo que sobresale (parachoques, faros, retrovisores, portaequipajes) va con cajas propias, no pintado; las ruedas, de 8 lados y con el cubo hundido.
  3. Pintura: dos o tres tonos base por pieza, a 12,5 cm por píxel; el borde de arriba más claro, y los huecos y bajos, oscuros.
  4. Acentos: uno o dos toques de color pequeños (piloto, intermitente). Suciedad o quemado, encima y en manchas grandes.
  Se enseña primero el paso 1 o 2 si la pieza es grande (un carro, un camión).
- **Azoteas** (31-12-2026): con fotos de Jorge como referencia: ocho tipos de antena (`antena*`, de unos 2 a 7 m, y cada una hasta un 28 % más alta o un 22 % más baja) en grupos de una a cuatro, racimos de parabólicas sobre chimeneas de obra con el ladrillo a la vista, chimeneas con tejadillo, tubos, aire, climatizadoras, depósitos, placas y torres. `node azoteas.mjs` -> `datos/azoteas.json`: tejados y plantas reales, piezas inventadas con regla. Si falta el tejado, desaparecen (`cae`).
- **Láminas UV para Aseprite** (31-12-2026): `laminas/<pieza>.png`, una por pieza; las escribe `node laminas.mjs` sin pisar las que ya estén. Una variante es una copia con apellido (`coche-taxi.png`), al mismo tamaño o a ×2, ×3 o ×4; entra sola en la calle y sale sin teñir. `kit.html?uv=coche` enseña la pieza y su lámina con las partes marcadas, y se relee al volver a la ventana. Las variantes de serie (`coche-teja.png`, `coche-azul.png`...) también se pueden repintar.
- **Catálogo del píxel** (31-12-2026): `catalogo.html`, tres piezas de prueba (`catalogo.js`) con el contorno en la geometría y la pintura definida en metros, a 25, 12,5, 8,33 y 6,25 cm (otros: `?px=20,10`), limpias, sucias y destruidas. Es para que Jorge elija la resolución general; la ciudad aún no lo usa.
- **Disparo del carro** (31-12-2026): `carroHE` tiene su propia secuencia (`bolaDeCarro` en `estallido.js`) con los tiempos de un vídeo real: bola blanca al impactar, la mayor a los 0,08 s, naranja a los 0,3, sin fuego al segundo, humo oscuro por encima del tejado hasta los 5-6 s. En la boca (los dos carros), fogonazo de 0,16 s y polvo a ras de suelo que se va en unos 3 s. Le valen los mandos de «Explosión» (la bola sigue a fogonazo, llama, tamaño, cantidad y duración; esas medidas son con los mandos a 1) y «Polvo del disparo». Antes y ahora: `datos/lamina-carro.png`.
- **Disparar sin tirones** (30-12-2026): en vivo, el daño se reparte entre cuadros (`encarga` y `avanza` en `fachada-piel.js`, con `derribaA`, `construyeA` y `emiteA`, que se paran a trozos). La manzana vieja sigue a la vista hasta que la nueva está entera; lo que se derrumba sale entonces, como una segunda explosión (`solo` en `estallido`). En las capturas (`quieto`) y con «Dañada» se sigue haciendo de golpe. El clic se busca por casillas (`busca.js`). Medido sin gráfica: el cuadro más largo pasa de 150-215 ms a menos de 30.
- **Escombros en cono** (pedido por Jorge, 30-12-2026): salen del impacto dentro de un cono cuyo eje es la perpendicular a la superficie (`eje`: fachada, calle o tejado con su inclinación). `cono` (grados, 56) y `lanza` (fuerza) en `ESTALLA.explosion`. En un derrumbe, los trozos junto al impacto salen despedidos y el resto se desploma. Los mayores dejan estela de polvo.
- **La nube se deforma** (pedido por Jorge, 30-12-2026): tras el golpe el ruido hierve con la hora, cada bocanada da vueltas y se hincha a su ritmo (`revuelve`) y al gastarse se rompe en jirones. Mando `deforma`, en `explosion` (humo) e `impacto` (todo el polvo).
- **Explosión:** las recetas del sandbox (`explosiones-recetas.js`) en tres dimensiones. Contra una fachada, lo que iría hacia dentro se dobla hacia la calle. Destello y onda alumbran y recorren la ciudad.
- **Derrumbe:** hasta 420 trozos del muro que falta caen y levantan polvo. La malla rota aparece de golpe, detrás de ellos.
- **Grano:** el polvo y el humo de las explosiones van en una rejilla de 10 cm (antes 25), que de lejos no pasa mucho de un píxel de pantalla; pedido por Jorge (30-12-2026). Está en `materialHumo`, en `miniatura.js`. El de los incendios sigue en 25 cm.
- **Ajustes** (pedido por Jorge, 30-12-2026): el panel «Ajustes» lleva también la explosión y el polvo del impacto, del disparo y del derrumbe; repite el tiro contra la misma fachada mientras se mueven los mandos y todo va en el mismo JSON. Son la tabla `ESTALLA` de `estallido.js`: casi todo multiplica la receta, y con 1 sale tal cual.
- **Viento:** el humo y el polvo siguen el viento elegido, como los incendios (`orea`); de cara, resbalan por la fachada.
- **Coste:** la ciudad se pinta una vez y se guarda; mientras dura (13-15 s como mucho) solo se pinta lo que se mueve, a 30 cuadros por segundo o menos. Si el vuelo pasa de 0,1 s, el daño se calcula al llegar; si no, antes de salir.
- **Sin animación:** `?quieto`, o si el sistema pide menos movimiento. Para capturas, `"tiros":[[x,y,arma]],"en":segundos` en `ver-sin-grafica.mjs`; `VIVO=1` prueba en marcha los disparos y los fuegos dibujados.

### Parcela y fuego dibujado (30-12-2026, fuego con volumen)
**Parcela** (`parcela.js`): recorta los datos antes de levantar nada, con la misma geometría que la zona entera (lo comprueba `node prueba.mjs parcela`). Las cuatro de partida, 80282, 80286, 80292 y 81291, rodean un cruce; la calle de en medio mide unos 180 m, larga para un tiro de carro.

| Medido sin gráfica | Zona entera, en planta | Parcela |
|---|---|---|
| Edificios | 718 | 38 |
| Triángulos por cuadro | 1.146.000 | 73.000 |
| Órdenes de dibujo | 56 | 17 |
| Memoria de fachadas | 80 MB | 4,2 MB |

**Fuego con volumen** (`fuego.js`), aprobado por Jorge el 30-12-2026: los tres sirven, cada uno para lo que se quema. Por código, sin PixelLab. Cada foco son bocanadas que nacen donde hay algo que arda, suben, se enfrían y se deshacen; cada una es un plano que pinta una bola con relieve y profundidad, así que se cortan entre sí y con los edificios, y el sol les da por su lado. Todas las de un foco comparten la rejilla de 0,25 m. Sin bucle, a 12 pasos por segundo.

| Tipo | `?fuego=` | Cuándo (propuesta) | Sube, sin viento | Dura de media |
|---|---|---|---|---|
| Edificio | `d` | Cualquier explosión que prende | 70 m | 60 s |
| Combustible | `e` | Termobárica, fósforo y munición (`arde` en `asedio.js`) | 100 m | 90 s |
| Vehículo | `f` | Aún nadie: no hay vehículos en la ciudad. Con el selector, o `"incendios":[[x,y,ancho,1,3,"vehiculo"]]` | 48 m | 45 s |

- **Valores:** los ajustó Jorge con el panel (30-12-2026); su JSON está en `datos/fuego-jorge.json`.
- **De partida, «según lo que arde»**; el selector «Fuego» puede forzar uno. `?fuego=` vacío deja el tramado quieto.
- **Dispersión** (dibujo de Jorge): 100 % al salir, la mitad a medio camino y nada al final.
- **Viento:** fuerza y rumbo en los selectores o con `?viento=10,90` (m/s y grados hacia donde va; 90 es el este). Con más viento la columna se tumba, se alarga y se deshace antes.
- **Semilla:** sale del punto donde prende. Cambia altura, grosor, tono, ritmo, giro del viento, llamas y duración; el ancho del incendio marca el tamaño de la columna.
- **Dónde arde** (`arde` en `visor.js`, `sitios` en `derribo.js`): suelos que quedan junto al agujero, el escombro de lo caído y, solo si el muro sigue en pie, sus ventanas.
- **Partes estrechas** (`derribo.js`, `esbelta` y `niveles`): el Catastro da como parte propia cada hueco de ascensor o escalera (menos de 60 m² y muy alta). Se apoyan en lo que tocan en un tercio de su contorno y caen con ello; el apoyo se reparte desde los cuerpos anchos, para que dos torrecillas no se sostengan entre sí. Dentro de una planta rota, el resto demasiado pequeño para su altura también cae.
- **Se apaga** (como lo pidió Jorge): no salen menos volutas; la columna se afina, baja y se vuelve tenue hasta quedar en un hilo que sigue tras las llamas (`cola`: 2,05 veces en edificio, 1,5 en combustible y 1,25 en vehículo). Luego deja de pintarse. En las capturas quietas los incendios preparados no se apagan.
- **Panel de ajustes** (`ajustes.js`, botón «Ajustes» o `?ajustes`): deslizadores en vivo para cada tipo, con cuatro fuegos de prueba que no se apagan. «Copiar JSON» saca los tres tipos y el viento; para fijarlos, se pasan a la tabla `VOLUMEN`. «Aplicar» mete un JSON pegado. Lo tocado se recuerda en ese navegador, y se olvida si cambia la tabla. Valores de serie elegidos por Jorge el 1-1-2027 (oclusión, lluvia, humo de ocultación y bengalas): cada uno en la tabla de su módulo.
- **Coste:** hasta 210 planos por foco. **Falta medirlo en la gráfica de Jorge con muchos focos.** Todo se ajusta en la tabla `VOLUMEN`.

**Interfaz** (`interfaz.js`, pedida por Jorge el 31-12-2026): barra de videojuego con cuatro modos (Observar, Disparar, Construir, Ambiente; teclas 1 a 4), bandeja de iconos y menú de pausa (Esc). Solo en «Disparar» el clic dispara. No sustituye a los controles de siempre: los esconde y los maneja, así que un control nuevo se añade primero en `index.html` y `visor.js`. `?interfaz=antes` enseña los de antes. Iconos: `interfaz/iconos/*.png` (32 px, dos tonos; PixelLab, salvo `viento`, `bloques`, `techo`, `apagon`, `escarcha`, `mandos`, `aguacero`, `lunalluvia` y `consulta`, hechos a mano); si se cambia uno, `python interfaz/iconos.py`. Propuestas de clima y luz: `ambientaciones.md`.

**Consultar un edificio** (`consulta.js`): en «Observar», al pasar por un edificio se marca su silueta y sale una lupa; la lupa o un clic abren su ficha (plantas, altura, año, estado…), sin referencia catastral ni dirección. La silueta se saca de la imagen ya pintada (`PLANTA` y `SILUETA` en `miniatura.js`), así que sigue tejados, balcones y boquetes, y solo marca lo que se ve.

**Oclusión ambiental** (`oclusion.js`, 1-1-2027, prueba pedida por Jorge para la parcela): dos escalas (patios y calles; rincones y balcones), calculadas a media resolución con la profundidad. Encendida en `?parcela`; en la ciudad, apagada salvo con `?ao=1` (`?ao=0` la quita). Mandos en Ajustes > Oclusión ambiental, o desde la bandeja de Ambiente. Sustituye al «roce» fijo de Miniatura. Se aplica antes del fuego, el humo y la bruma, y no se recalcula mientras la ciudad no cambie. Límite: solo sabe de lo que se ve en pantalla, y «Respeta lo que está al sol» se guía por el brillo, así que un muro blanco en sombra también se libra algo.

**Hora dorada** (`dorada-tarde`, 1-1-2027, a partir de fotos de Jorge): sol a ras del suroeste que dora lo alto y deja la calle en sombra azul. Jorge eligió la b, bajo la nube; las otras siguen en `DORADAS`, con `?amb=dorada-tarde&dorada=a|c` (limpia, rosa). Lámina: `datos/grande/lamina-dorada.png`.
- **Reflejos** (`CRISTAL` y `DORA`, en `fachada-piel.js`): brilla parte de los cristales enteros a los que da el sol, a corros, y cambian al girar la cámara. Solo se tiene en cuenta el giro, no la altura: con el sol a ras, el reflejo exacto nunca subiría hasta el dron. Mandos en `cristal`; el resplandor, en `destello`.
- No brillan los escaparates lejanos sin sol, los coches ni los trozos de fachada que caen.

**Tres ambientes más** (31-12-2026, elegidos por Jorge de `ambientaciones.md`):
- **Techo de humo:** ceniciento, con sombras que cruzan la ciudad con el viento y rayos de luz por los claros. Mancha y rayo salen de la misma función (`claro`, en `AIRE`), así que siempre casan; los rayos no tienen en cuenta los edificios. Se ajusta en el panel, «Rayos de luz» (último icono de la bandeja de Ambiente); los valores por defecto están en `RAYOS`. Con todo quieto, `pasea()` repinta solo la última pasada.
- **Apagón:** `ventanas.js` enciende una de cada 120 ventanas (`VELAS`), siempre las mismas; se apagan si se rompen o si estalla algo a menos de 26 m. `halo` es la bruma encendida por los fuegos.
- **Escarcha:** el manto no cuaja en fuegos, cráteres ni trincheras (`calvas`, los 24 sitios más cercanos a donde se mira).
- **Lluvia, día y noche** (31-12-2026): lo mojado se oscurece, charcos a la rejilla de 25 cm solo en la calle y azoteas llanas, que reflejan el cielo y en estela los fuegos que alumbran ese suelo, aros de gotas y rayas finas a rachas que siguen al viento (`rayas`). `mojado` y `lluvia` en la tabla. No apaga los incendios. Mandos en «Ajustes > Lluvia» (`LLUVIA`): multiplican los valores de los dos ambientes.
- Campos opcionales: `techo`, `halo`, `velas`, `calvas`, `rincon`, `sombra`, `color` y `limpio`; sin ellos, un ambiente sale como siempre. Lámina: `python lamina.py cielos`.

**Ambientes** (`ambiente.js`, selector «Ambiente» o `?amb=oxido-dia`, `oxido-noche`, `ceniza-dia`, `ceniza-noche`). Pedidos por Jorge el 30-12-2026; siguen lo que eligió en el sandbox (D1, N2, C2 y CN1), pero con luz de verdad: sol rasante con sombras largas, luna fría, cielo y bruma por altura y distancia. En Ceniza, manto gris en lo que mira hacia arriba. De noche los fuegos alumbran mucho más y el humo se apaga con la luz. Copos y polvo van en una hoja aparte, con el viento elegido, sin repintar la ciudad. Todo se ajusta en la tabla `AMBIENTES`. Sin ambiente, la ciudad sale como antes. Lámina: `python lamina.py ambientes`. **Valores míos, a la espera de Jorge; coste sin medir en su gráfica** (una pasada más a pantalla completa).

**Interiores rotos.** Lo que se ve por un agujero lleva su propio material (`MAT.DENTRO`): revoco caído, ladrillo, grietas y mugre; si cerca hubo un incendio, negro y ceniza. En los suelos abiertos, cascotes de tres triángulos cerca del agujero, como mucho unos 160 por volumen. Los patios y muros traseros que no tocó la explosión siguen limpios.

**Los dibujados, descartados** (`figuras.js`): pixel art fotograma a fotograma dentro del 3D. Cada dibujo es un plano vertical de dos triángulos que mira a la cámara; un píxel son 0,25 m, como en las fachadas. Lo tapan los edificios de delante, alumbra y da sombra. Con `?fuego=a` se ve Brasa; `ciudad.fuego('b')` y `('c')` en la consola, los otros. **De partida, la página abre con el tramado quieto.** Lámina y vídeo: `python lamina.py fuego` → `datos/lamina-fuego.png` y `datos/fuego-animado.mp4` (unos 3 min).

| Propuesta | De dónde sale | Planos por foco | Dibujos en memoria |
|---|---|---|---|
| Tramado (el de ahora) | Por código, quieto | 34, más 14 conos | 0 |
| A · Brasa | GIF de Jorge: fuego y humo, un solo cuerpo | 1 | 1,1 MB |
| B · Columna | Columna de humo de ansimuz: densa, a damero, luz de un lado | 4 a 8 | 1,1 MB |
| C · Recorte | Explosión de Kelync y las nubes del planeta: planas, borde duro | 4 a 8 | 1,1 MB |

- Las referencias solo sirvieron de guía: ninguna imagen suya se ha usado ni subido.
- **Movimiento:** 12 dibujos por segundo en bucle (24 en A, 32 en B y C). Solo se repinta el fuego; la ciudad guardada, no.
- **Color:** el sombreador deshace la corrección de la miniatura, así que en pantalla salen las tintas del dibujo.
- **Rehacer:** los fotogramas salen de PixelLab (`create_image_pro_flash` y `animate_image_pixminimax`, con el primer dibujo también al final para cerrar el bucle) y `python figuras.py <carpeta>`, con una subcarpeta de PNG por figura, monta `figuras/`.
- **Sin resolver:** el desenfoque de la miniatura ablanda la punta del humo. El humo de C apenas se mueve. El fuego dibujado no se apaga ni cambia de tamaño con el arma.
- **No probado en una gráfica real.**

**Vídeo del carro** (referencia de Jorge, visto fotograma a fotograma, sin sonido), para la fase siguiente:
- **Impacto:** bola blanca y amarilla en un solo fotograma, unas 4 plantas de alto a los 0,08 s; naranja con lenguas a los 0,2-0,4 s; sin fuego al segundo. Humo oscuro y roto sobre el tejado entre 1 y 2 s; trozos ardiendo que caen de 1,7 a 3,5 s, con polvo claro al pie; de 4 a 6 s, bruma y llamas pequeñas en las ventanas.
- **Disparo:** la imagen se quema en un fotograma, sin fuego a los 0,16 s; polvo claro y bajo que se abre a los lados y tarda 2-3 s en irse.
- **Del disparo al impacto** no se puede medir: son planos distintos, montados. Se mantiene la velocidad real de `VUELO`.

### Bengalas (31-12-2026)
`bengalas.js`: blanca, ámbar, roja y verde, en la bandeja de Disparar; «Bengalas de vez en cuando» y sus ajustes, en Ambiente. Suben, se abren a 90 m, bajan a 1,8 m/s con el viento durante 40 s y se apagan. No hacen daño.
- La luz se suma en la pasada viva (`FONDO` de `miniatura.js`), hasta ocho a la vez (`JUNTAS`; la novena apaga la más vieja), cada una con su color. La sombra sale de mirar la ciudad desde la bengala (`faros`): un retrato de 1280 × 1280 por bengala, y no más de 20 por segundo entre todas. La ciudad no se repinta.
- *Mejorado el 31-12-2026 (pedido por Jorge):* la luz cae con el cuadrado de la distancia, así que al bajar el foco se cierra y se aviva; la sombra tiene penumbra y solo mira lo que la bengala alcanza (unos 25 cm por punto); el objeto recupera su color, que la noche apaga; un rebote suave evita sombras negras; de día se nota poco.
- La altura es menor que la real, para que las sombras giren entre las casas. Valores en `BENGALA`, por ajustar.

### Humo de ocultación (31-12-2026)
`humareda.js`: granada de humo y cortina, en la bandeja de Disparar; «Ajustar el humo» abre su panel (densidad, tamaño, altura, duración, arrastre del viento, color…). No hace daño.
- La cortina se traza arrastrando: cae un bote cada 8 m y el humo se une. Un toque suelto la pone atravesada a la vista (elegido por Jorge). Como mucho, 24 botes y 1.100 bocanadas entre todas (`ajustaTope`).
- Cada bote mira a qué distancia tiene los muros (`encierra`, 32 rayos), y el humo se estira por la calle en vez de atravesar las casas.
- Medidas de partida, del bote 3D6 de 81 mm: 10-30 m de ancho, 3-10 m de alto, 60-90 s ([1](https://thesovietarmourblog.blogspot.com/p/81mm-smoke-grenades.html), [2](https://ddpdoo.gov.in/product/products/product-details/grenade-dischrge-81-mm-smoke-3d6)).
### Salva de cohetes (31-12-2026; estela rehecha el 1-1-2027)
`salva.js`: 16 cohetes sobre un círculo de 28 m alrededor de donde se pulsa, más juntos hacia el centro. Entran en parábola desde 560 m y el primero tarda unos 4-5 s. «Ajustar la salva»: cuántos, área, cadencia, ángulo, velocidad y estela.
- Cada cohete hace su daño (`asedio.js`, `salva`) en turnos de 7 ms por cuadro. Si el muro aún no está listo, el cohete estalla a su hora y el muro cae un instante después.
- La estela tiene tope (unas 1.400 volutas entre todas). Al quitar volutas se sigue `ORDEN` y las que quedan se ensanchan según la separación: quitarlas al azar dejaba huecos de 10 m.
- Una tabla de ajustes nueva va en `CLAVE` como `undefined`, o se pierde lo que Jorge tenga guardado en su navegador.
### Construir por categorías (1-1-2027, elegida por Jorge: A · Pestañas)
Siete categorías (`CATEGORIAS`, en `obras-urbanas.js`) y «Borrar». Las descartadas siguen en `construir-variantes.html`.
- **Edificio:** «Fortificar entero» cierra los bajos, tapia casi todo hasta la segunda planta y deja cada vez menos piezas más arriba, con tiradores en el tejado. El reparto es fijo en cada casa y distinto entre casas, y respeta lo puesto a mano. Las piezas sueltas van a la ventana, portal o muro que se pulsa; una sustituye a otra. «Quitar del edificio» lo limpia.
- **Calle:** un toque coloca y arrastrar orienta. La lona y el toldo se ajustan solos de fachada a fachada (hasta 18 m). No se pisan entre ellas ni van en edificios, agua, orilla, puentes (`veta`) ni trincheras; cada negativa dice por qué. Los coches y farolas de debajo se apartan, y vuelven al borrar.
- «Deshacer» recorre piezas y trincheras en orden. Lo construido no se guarda al recargar, igual que las trincheras.
- Las de muro caen con su trozo (`caeCon`); las de calle entran en `cosas`, así que los cráteres se las llevan y los vehículos las cuentan como estorbo. Todo lo que entre en `cosas` necesita `boundingSphere`, o falla la zona grande.
- Miniaturas: `interfaz/piezas.png` sale de `interfaz/piezas.html` (`ciudad.foto()` da la hoja), en el orden de `PIEZAS`. Pruebas: `node prueba.mjs construir`.
### Helicópteros (1-1-2027)
`piezas-helicopteros.js`: Mi-24V y Mi-8MT a medida real, volumen aprobado por Jorge y pintados a 12,5 cm por píxel. Son piezas del kit (`aereo: 1` en `ENSERES`): `mi24` y `mi8`, en verde y en arena, y su versión quemada (`-roto`: sobre la panza, cola caída, palas vencidas y una partida).
- **Las hélices van aparte** para poder girarlas: `helice24`, `helice8` y `helicecola`. Se colocan en `HELICOPTEROS[k].buje` y `.cola.eje`. En el quemado, el buje baja 0,8 m.
- Láminas en `laminas/`, como las demás: se pueden repintar en Aseprite.
- Para verlos: `helicopteros.html?k=mi24` o `mi8` (`&ver=verde`, `arena` o `roto`; `&vista=lado`, `frente` o `planta`) y `kit.html?kit=aereos`.
- **En la ciudad** se mandan desde «Mandar», como los vehículos: Mi-24 y Mi-8 se despliegan con su botón y llegan volando. Un toque los mueve (también sobre un tejado); «Atacar» lanza cohetes; «Ametrallar» usa la de morro (solo el Mi-24: el V lleva una de 12,7 mm, no cañón); «Posarse» busca sitio cerca del punto tocado o dice por qué no cabe. Mover a uno posado lo despega.
- `aire.js`, sin pantalla: `AEREOS` (velocidad, giro, aguante, armas), `AIRE` (holguras y cadencia), `vuela`, `posadero`, `asomadero` (desde dónde se ve el blanco) y `desploma` (cae hacia la calle, sin atravesar casas). **Los números son de juego, por ajustar.**
- `escuadrilla.js`: dibujo, órdenes y armas. En vuelo van en la capa viva, con sombra sencilla; posados y con el rotor parado pasan a la ciudad pintada. `junta(tierra, aire)` es lo que el visor y la interfaz ven como `ciudad.tropa`.
- El enfoque de maqueta deja nítido lo que vuela cerca de la cámara (`cerca` en `miniatura.js`).
- Pruebas: `node prueba.mjs aire`.

### Visión: quién ve qué (2-1-2027, en pruebas: las cuatro fases)

`index.html?parcela&vision`. Se toca una acera, una ventana o un tejado, la persona aparece ahí y un contorno amarillo rodea lo que ve, en 360°. Sin `?vision` no se carga nada y la ciudad sale idéntica (comparada byte a byte).

- `mirada.js`: la regla, sin pantalla. La visibilidad va de 0 a 1: rayo libre × distancia × lo que dejan pasar humo, copas y penumbra. Los números, en `MIRADA` (claro hasta 45 m, nada a 170 m: de partida, se cambian con «Alcance»).
- **Generosa a propósito (Jorge, 2-1-2027):** un sitio se ve si se vería algo de un metro puesto ahí o al lado (`AMABLE.margen`; 0, lo estricto), en el dibujo y en la regla. Así no salen huecos tras balcones, coches y hoyos. No atraviesa muros.
- Los objetos y vehículos tapan con la misma forma que se pinta (`pieza`), no como cajas. Las redes, antenas y postes no tapan.
- `mirada-pinta.js`: el dibujo. Seis caras de distancias desde el ojo y una pasada que las compara con cada punto de la pantalla. Al final cierra agujeros y rendijas pequeños, sin quitar nada de lo visto. El retrato solo se rehace si se mueve la persona o cambia la ciudad.
- `mirada-prueba.js`: los botones y los toques. `ciudad.vision.compara([[punto, normal]…])` enfrenta dibujo y regla; `ver-vision.mjs` lo ejecuta sin gráfica. Lejos de los bordes no casa un 0,3 % de los puntos.
- **Dron** (idea de Jorge): un cono que mira recto hacia abajo, con altura (60 m) y abertura (32° a cada lado) en «Ajustes». Se pone con un toque y se arrastra; la cámara no se mueve mientras. Contorno blanco.
- `termica.js`: todo lo que queda tras el cono se ve en térmica (elegido por Jorge, 2-1-2027), en grises o en colores, con un botón. Calientes: personas, tropa y fuegos (`D.focos`); lo demás sale de su color, su orientación y si es verde. Dos pasadas: temperatura y revelado (desenfoque con el foco en la calle, grano y ruido de sensor, que se mueven unas 12 veces por segundo). El dron vuela con inercia (`vuelo-dron.js`, sin pantalla): persigue el punto donde se pone o se arrastra, alabea y cabecea según acelera, y parado corrige su sitio todo el rato. La cámara va estabilizada: el cono se desplaza con él, pero no se inclina. Lo que tapan los edificios se rehace cada metro y medio de vuelo y al pararse, no con los temblores. Con `?quieto` se coloca de golpe. Explosiones, fogonazos, fuegos y bengalas deslumbran: se saca de lo que añaden a la ciudad ya pintada (`vivo` menos `cuadro`), se difumina a un cuarto de tamaño y ese resplandor tira de la imagen y la hace temblar; cada impacto deja caliente solo el hueco que abre, con borde roto y según la munición (`huella()`): la artillería, su cráter, unos 20 s. Lo que no estalla (balas y flechas) abre un agujero muy pequeño y deja una rosa de Sarajevo en muros, calle y tejados (`rosas.js`, calcomanías con grano de 6 cm, hasta 600; una explosión cercana, un hundimiento o «reparar» las quitan); en la térmica se ve esa misma forma, tibia, unos segundos. Si prende fuego, además brilla el fuego, que aguanta 20 s vivo antes de enfriarse (`ascuas()`). La luz de las bengalas no calienta: `miniatura.js` guarda en el alfa lo que arde sin contarla (`ARDIENTE`), y el halo de las que están delante del cono se suma encima sin filtrar (`BRILLO`). El humo que queda tras el borde del cono no tapa la térmica; el que está entre la cámara y el cono se ve normal, igual que llamas, cascotes y bengalas: se compara su distancia con la de entrada en el cono (`entraCono`). Lo que está detrás del cono se pierde en ruido a 35 m de su borde, para que no sirva de prismáticos. Es solo dibujo: la línea blanca marca lo que el dron ve de verdad, y la regla no usa la térmica.
- `turbio.js`, sin pantalla: lo que tapa a medias, `exp(-σ·metros)`; las mismas cuentas van en GLSL (`TURBIO`). **Copas:** elipsoides sacados de los árboles que siguen en pie (`bultos` en `arboles.js`); cuentan las 64 más cercanas. Los troncos tapan del todo. **Humo:** bocanadas de botes y explosiones y columnas de incendio (`columna`, aproximada, sin remolinos) en una rejilla que se rehace como mucho 10 veces por segundo. **Penumbra:** metros bajo techo desde el punto hacia quien mira, si este está fuera; de noche cuenta un 15 %. Bengalas y fuegos no aclaran los interiores.
- A la persona le tapan las tres cosas; al dron, que mira en térmica, las copas a medias, el humo casi nada y la oscuridad nada. Mandos en «Ajustes». **Números de partida, por ajustar.**
- **Enemigo** (`enemigo.js`): el primer toque lo coloca y los siguientes lo mandan andando por la calle; a una ventana o un tejado va de golpe. Se le mira con rayos a cabeza, pecho y piernas, sin el margen generoso: nítido desde 0,5, silueta a tramas por debajo, nada si no llega al umbral. Cuenta la media de los tres puntos y el observador que mejor lo ve. Por el cono del dron solo sale si el dron lo ve. «Descubrir» enseña dónde está de verdad.
- **Última posición** (`avistado.js`, sin pantalla): al perderlo queda el sitio donde se le vio y una duda que crece 2,6 m por segundo, hasta 80 m; se olvida a los 90 s. Se marca con un círculo que crece, sin rodear edificios, y dentro el fantasma desenfocado de lo que se vio, en la postura en que se le vio, que se emborrona y se apaga (elegido por Jorge frente a la mancha por las calles y la silueta). Números en `DUDA` y `FANTASMA`.
- Pruebas: `node prueba.mjs mirada`.

### Inercia de lo que se mueve (1-1-2027)
`inercia.js`, sin pantalla: un valor sigue a otro con peso (segundo orden; sale del vídeo de t3ssel8r que pasó Jorge, <https://www.youtube.com/watch?v=KPoeNZZ6H4s>). Solo cambia lo que se ve: rutas, puntería y choques no dependen de esto.
- Se ajusta en la tabla `PESO`: `f` rapidez, `z` rebote (menos de 1 rebota, 1 llega sin pasarse), `r` arranque (0 suave, 2 sujeto a su motor, negativo coge impulso). En los vehículos, `blando` y `curva` son los grados que se inclina al frenar y al girar. **Números de juego, por ajustar.**
- Helicópteros: cabeceo y alabeo. Vehículos: casco (`bambolea`) y torre. El retroceso del cañón sigue en `mece`.
- Pruebas: `node prueba.mjs inercia`.

### Tropa: vehículos que se mueven, disparan y arden (31-12-2026)
Modo **Mandar** (tecla 5): un toque elige; en la calle, mueve; en un edificio, dispara; «Atacar» sirve para cualquier blanco. Los iconos de vehículo despliegan otro. En la parcela ya hay una escuadra y varios vehículos; en la ciudad entera hay que desplegarlos.
- `rutas.js`, sin pantalla: calle en casillas de 1 m (`terreno`), tabla `MOVILES` (anchura, fuerza, velocidad, arma, `retro`) y tabla `OBSTACULOS` (fuerza para aplastarlo, daño que lo destruye, coste a pie). `trato` dice si uno pasa, aplasta, tira o no puede; `ruta` busca el camino o dice qué lo corta. **Los números son de juego, por ajustar.**
- `tropa.js`: parado, el vehículo está en la ciudad pintada, con su sombra; en marcha pasa a la capa viva, con sombra sencilla, para no repintar la ciudad. `rotos` guarda los obstáculos destruidos; `crateres.js` los quita (`falta`) y quedan restos bajos que ya no estorban. «Ciudad entera» lo repone todo.
- El tiro sale de la boca real del arma (`torre.boca` en `piezas-vehiculos.js`) y usa los mismos `tira` y explosiones que Disparar.
- Retroceso (`retro`, `patada`, `mece`): el cañón recula dentro de la torre y vuelve; el casco se levanta por donde dispara, cede y se frena con un muelle. En ráfaga, un golpe por bala. Casco, torre y cañón son las partes 0, 1 y 2 de la malla (`parte`).
- Un impacto que supere `aguanta` quema el vehículo: modelo `-roto` y fuego de tipo `vehiculo`.
- Pruebas: `node prueba.mjs rutas`.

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

## Zona grande (31-12-2026)
`index.html?zona=grande`: 2.250 × 1.440 m, 2.295 edificios, del casco a los campos y con la ribera del Ebro. Es el visor de siempre con otros datos (`datos/grande/`), así que valen los daños, las armas, los ambientes y la tropa. Sin ese parámetro sale la ciudad de siempre.
- **Regenerar:** `python zona.py` y después, con `ZONA=grande` en el entorno (en PowerShell, `$env:ZONA='grande'`; al acabar, `Remove-Item Env:ZONA`), `python singulares.py`, `python cubiertas.py`, `node tejados.mjs` (30 s), `python calle.py` (95 s), `python enseres.py` (30 s), `node fachadas.mjs` (20 s), `node azoteas.mjs`, `node trincheras.mjs`, `python obras.py`, `python verde.py` (20 s) y `python remates.py`. Sin esa variable, los mismos programas hacen la ciudad de siempre.
- **Fluidez (1-1-2027):** con «Medir» a doble velocidad y sin gráfica, el trabajo del procesador pasa de 16 ms en 2 cuadros de 360 (antes, en 76), y el 99 % baja de 14 ms (antes, de 67). Con «Ciudad dañada» los cuadros ya no tardan 1 s: 16-40 ms, a cambio de que los daños lejanos tarden más en salir. Probado y descartado: objetos en cuadros de 250 m, que dan menos triángulos pero un 45 % más de dibujos y más trabajo por cuadro.
- **Comprobar:** `node prueba.mjs grande`. **Capturas:** `SOLO_VER=1 LIMITE=150 MAS='&zona=grande' node ver-sin-grafica.mjs`.
- **Origen:** el de siempre (677832, 4612620.5), que ya no es el centro de la caja. Los 718 edificios de siempre van los primeros y con sus partes en el mismo orden, porque ese orden numera los muros y sus semillas; el Catastro lo cambia de una petición a otra.
- **Por piezas** (`piezas-zona.js`): suelo y tejados, en cuadros de 250 m que comparten vértices; los objetos, de 500 m, y no se pintan cuando no llegarían a un píxel. La sombra cubre lo que se mira y se rehace a saltos (`sombraDe`). El mapa de agujeros del tejado cubre solo lo dañado (`ventana`).
- **`zona.js`:** los botones de sitios y «Medir», un vuelo de 12 s que dice cómo va en cada gráfica.
- **Límite:** `calle-eje.png` admite 4.095 tramos de calle, y la zona usa unos 3.800. Para crecer más habrá que partirla.
- **Ríos, puentes, vías y campos:** `python obras.py` con `ZONA=grande` (6 s, después de `calle.py`) saca los datos y `obras-zona.js` los dibuja. El MDT trae los puentes como diques de tierra: se quitan, se hunde el cauce y el agua va a 190,12 m (187,25 pasado el azud). Jorge eligió (31-12-2026) la variante B con los campos de la C; las otras siguen con `&obras=a|b|c` o `rio=`, `puentes=`, `vias=`, `campos=`, y `&obras=0` no pone nada. Lámina: `datos/grande/lamina-fase-3.png`.
- **Parques, Huerva, estanques y pistas (1-1-2027):** `verde.py` saca los datos y `verde-zona.js` los dibuja. Jorge eligió la C, abandonado: maleza, sendas comidas, piscinas vacías. Sale también en la ciudad de siempre (`datos/verde.json` y `.png`, un recorte que hace el mismo `verde.py`); en `?parcela`, no. Las otras siguen con `&verde=a|b|c` (a, de verano; b, de riego) o `parques=`, `huerva=`, `deporte=`; `&verde=0` no pone nada. Láminas: `datos/grande/lamina-verde-1.png` a `-3.png`.
  - **Cauce:** el relieve a 5 m enterraba el agua. Las casillas junto al río llevan el suyo a 1 m (`suelo.fino` en `volumen.js`), y todo lo que pregunta por `cota` lo nota. El agua queda como un tablero: no se entra ni se abren cráteres.
  - **Calles junto al cauce:** el relieve las inclinaba hacia el río. Se ponen a nivel con su lado bueno y se sujetan con muro y barandilla (`MUROS`). Un cráter se lleva el muro, pero un tiro que no abra hoyo no lo daña.
  - **Trincheras:** no se abren en la orilla, en un muro ni en un puente (`veta`); las que ya estaban ahí no salen.
  - **Real:** eje de la Huerva, sendas, láminas de agua y color de las pistas (OpenStreetMap y ortofoto); las pistas del Alberto Maestro, a mano sobre la ortofoto. **A ojo:** anchura del agua (8 m), talud, altura y forma de los muros, redes y canastas.
- **Qué se pisa:** en un puente, el tablero; en el río, el agua (`piso` y `firme` en `visor.js`). La tropa cruza por los puentes, no entra al agua y no pasa por debajo de un tablero alto: cada punto del mapa tiene una sola altura. En agua y tableros no se abren cráteres; en campos y vías, sí, y rompen surcos y raíles.
- **Real y a ojo:** ejes, anchos, cotas, vanos del puente de la Unión (93-145-93 m), parcelas y grava, de los datos o la ortofoto; pilas de la Z-30 y del tren, altura del arco y de las compuertas, a ojo. El Puente de Hierro queda fuera de la caja.
- **Provisional:** alrededor de la caja queda una franja sin calles. En el tablero de la Unión se ve pintado el cruce con la calle que pasa por debajo.
- **Casco antiguo:** los edificios nuevos anteriores a 1940 (año del Catastro) llevan revoco claro, balcones de forja y algún mirador, sin terrazas, galerías ni garaje (`antiguo` en `fachadas.mjs`). Es una regla, no un dato de cada casa. En una calle estrecha no salen voladizos, y a una calle peatonal también dan portal y locales. Los 718 de siempre no cambian.
- **Remates:** `python remates.py` con `ZONA=grande`, el último paso: quita lo que roza las fachadas y las antenas y placas de iglesias y palacios, y escribe `singulares.json`.
- **Singulares (17):** la Seo, la Magdalena, San Miguel, San Gil, el Teatro Romano... con modelo propio. `singulares.py`, justo después de `zona.py`, cambia las alturas por plantas del Catastro por las del láser del IGN (`alturas.py`: MDS de edificación a 2,5 m), separa las torres como volúmenes y escribe `remates.json`; `singulares-zona.js` levanta campanarios, cúpulas, almenas, gradas y cubiertas. El Catastro sin tocar queda en `avenida-catastro.json`: si se repite `zona.py`, bórralo antes.
  - **Medido:** alturas de naves y torres (láser), plantas y posición (ortofoto y Catastro). La torre de la Seo, 90 m, es dato publicado: el láser la corta a 40.
  - **Interpretado:** dibujo de arcos, lazos y cornisas, colores, y el alzado de las gradas.
  - **Daños:** los muros se rompen como los demás; un remate cae con su volumen o con un impacto fuerte (`golpe`). En el teatro cae primero la cubierta y luego las gradas, por gajos.
- **Láminas:** `datos/grande/lamina-singulares.png` y `lamina-singulares-2.png`. El plano de la zona, en `plano-zona.jpg`.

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
- **Aplazado (Jorge, 31-12-2026): el movimiento y los vehículos necesitan mucha mejora.** Lo que hay (`rutas.js`, `tropa.js`, `piezas-vehiculos.js`) es una primera versión. No se toca hasta que Jorge lo retome y diga qué mejorar.
5. Interiores (enlaza con `../edificio/`) · 6. Otra ciudad.

## En la web

Es «Last Known Position» en `alguiendebemorir.com/proyectos`. `node a-la-web.mjs` copia a `juego/ciudad/` los módulos, los datos que nombran y los dibujos, comprimidos (35 MB), y calcula la versión que va en la dirección. Hay que lanzarlo tras cada cambio y subir después con `Actualizar la Pi.cmd`. `<body data-web>` distingue esa copia: el menú añade «Otros proyectos» y quita los catálogos.
