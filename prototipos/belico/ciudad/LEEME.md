# Ciudad (29-12-2026)

Una zona urbana real para el sandbox: avenida Compromiso de Caspe y alrededores. **Hechas la fase 1 (volumen), la 2 (tejados y calle) y la 3 (fachadas): los 718 edificios vestidos.** Jorge eligió «Relieve» (29-12-2026); «Plana» y «Gastada» siguen como opciones. Vista de dron inclinable (elegida por Jorge).

- **Abrir:** servidor `alguien-debe-morir` (8840), `http://localhost:8840/prototipos/belico/ciudad/index.html`.
- **Manejo:** arrastrar mueve; botón derecho o Mayús gira e inclina; rueda acerca. Con dos dedos, todo a la vez. «Dron» y «Planta» colocan la vista; «Manzana» va a la 80292, la del piloto, y «Plana», «Relieve» y «Gastada» cambian la fachada de toda la zona (también `?fachada=plana`).
- **Regenerar, en este orden:** `python ciudad.py`, `python cubiertas.py`, `node tejados.mjs`, `python calle.py`, `node fachadas.mjs` (con un prefijo de referencia, solo esa manzana). **Comprobar:** `node prueba.mjs` (unos 7 s; `node prueba.mjs fachadas` o `relieve`, solo esa parte).
- **Capturas sin usar la gráfica:** `node ver-sin-grafica.mjs '{"inclina":42}'` (también prueba los mandos; `"fachada":"gastada"` elige variante). `python lamina.py` → las tres variantes, `datos/lamina-fachadas.png`; `python lamina.py zona` → conjunto y familias, `datos/lamina-zona.png`.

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
4. Daños (cada pieza entera, rota o hueco) · 5. Interiores (enlaza con `../edificio/`) · 6. Otra ciudad.
