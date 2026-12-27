# Terreno y vegetación con viento, fases 1 y 2: prototipo (27-12-2026)

Página aparte sobre el terreno de la escena web, en Normal de día. Lee `juego/web/` y no cambia nada allí. Jorge eligió hacerlo **en la web**; lo demás (paisajes, números, colores) es propuesta sin decidir. El porqué, en `investigacion.md`.

- **Abrir:** servidor `alguien-debe-morir` (8840), `http://localhost:8840/prototipos/belico/vegetacion/index.html`. `?paisaje=val|yesos|soto&semilla=N`. Rueda o dos dedos: acercar. Arrastrar: mover.
- **Comprobar:** `node prueba.mjs val`, `yesos`, `soto` e `hileras` (se pueden lanzar a la vez) y `node prueba-arboles.mjs`; relieve: `node prueba-relieve.mjs val`, `yesos` y `soto`. «Medir» da los milisegundos.

## Cómo está hecho
- `relieve.js` (fase 2): el terreno, común a todos los paisajes; un bioma nuevo es otra fila de números en `PAISAJES`. Base elegida: el val con cereal (Jorge lo dejó a mi criterio).
  - **Lomas y barrancos:** erosión simulada en rejilla de 2 m. La ladera sube, toda el agua sale al fondo y cada cauce excava según lo que recoge. Encima, regueros finos, a rodales: un ruido corrido cuesta abajo por la pendiente real de cada punto. (Estirarlo siempre en vertical parecía un peine; `prueba-relieve.mjs` lo vigila.)
  - **Caminos:** la ruta más barata entre bordes del mapa. Evitan cuestas, sembrado y trinchera; los secundarios buscan el principal. Dos rodadas, lomo con hierba y arcén.
  - **Ribazos:** islas de maleza entre bancales, curvas, de ancho desigual y afiladas en las puntas, con un desnivel suave (0,4 m); casi nunca llegan a los dos bordes, como en el PNOA de Torrecilla. Cada bancal tiene su altura y su tono, y alguno está segado. **Cráteres viejos:** cubeta gastada, labio pelado y hierba dentro; más juntos cerca de la trinchera.
  - **Qué manda en las plantas:** lomos pelados, barrancos con más mata, pinos en la ladera que mira al norte, hileras por la curva de nivel, nada en las rodadas, y el camino corta el fuego en parte.
  - **Tierra:** de arcilla rojiza a marga gris, manchas de 3 y 19 m, regueros, cantos sueltos con su sombra y vetas de roca que asoman por la curva de nivel. **Rocas** (deslizador «Piedras»): de 0,3 a 1,5 m de radio, en cuestas, vetas, cauces, bordes de cráter y lindes; nunca en trinchera, camino ni sembrado. Son solo dibujo.
  - **No desplaza el suelo en pantalla:** el relieve se ve por luz y sombra (canal alfa de `suelo`, 128 = llano). Vehículos y disparos seguirían en llano, y la trinchera no cambia.
- `siembra.js`: reglas, sin pantalla. Obra → fondo y ladera → suelo → hierba → árboles → matas. Cada capa tiene su sorteo: cambiar las matas no mueve los árboles. Con el relieve tarda unos 3 s al cambiar algo, y la página se para mientras.
- `pintor.js`: WebGL2. Sombras → suelo y hierba → plantas → pantalla. La CPU no repinta nada; por eso el campo entero puede moverse. `rafaga()` es el único viento: lo leen hierba, copas y sombras.
- `arboles.js`: cada árbol se modela en 3D (tronco, ramas, ramilletes y miles de hojas sueltas) y se calcula cuánto sol atraviesa la copa. De ese modelo salen el dibujo, a triple tamaño y promediado, y la sombra, que es la silueta real con sus claros. Cada píxel guarda su opacidad según las hojas que atraviesa la mirada: deja ver el suelo y las ramas (deslizador «Copas tupidas»). 6 variantes por talla, unas cerradas y otras claras; 5 tallas; 2 árboles, 2 matas, muertos y quemados. Tarda cerca de 1 s al abrir. No hay imágenes de fuera: PixelLab no cargó en la sesión y traería su propia luz.

- **Muertos y quemados:** «Muertos» seca árboles sueltos; «Quemado» dibuja manchas de monte ardido con ceniza, sin hierba ni matas, árboles calcinados dentro y chamuscados (hoja parda) en el borde. Solo cambian el estado: ningún árbol se mueve de sitio. De cada tres dibujos, uno conserva hojas secas y otro está tronchado. Cantidades por defecto: propuesta sin decidir.
- **Suelo quemado:** el carbón oscurece la tierra que hay debajo en vez de taparla. Quema según lo que había: en las calvas apenas. Borde con lenguas, islas sin quemar, hierba a medio comer y hollín alrededor; ceniza estirada con el viento; huella clara y tocón donde ardió una mata, algún tronco consumido y surcos en el cereal. Basado en estudios de severidad (fuentes en `investigacion.md`); sin foto propia de contraste: en el PNOA, Ateca (2022) ya ha rebrotado.

## Medido (Radeon RX 6650 XT, navegador integrado)
| | Val | Yesos | Soto |
|---|---|---|---|
| Fotograma completo, mediana / percentil 97 (ms) | 1,5 / 2,1 | 2,7 / 4,1 (antes de las rocas) | 1,3 / 2,3 |
| Contraste a 1 m, en la fase 1, antes de lo quemado y el relieve (PNOA: 52, 40 y 17; el suelo sin plantas, 10) | 45 | 43 | 27 |

Solo terreno y vegetación: sin carros ni explosiones. La ola avanza unos 4 m al este y 1-2 al norte cada medio segundo, como el viento [2, -1].

## Falta
- Juntarlo con la escena: hoy es CPU y canvas 2D; esto, WebGL. Vehículos, humo y explosiones tendrían que ir entre el suelo y las copas. No está probado.
- Que el relieve cuente en el juego (altura, tapar la vista, cuestas para los vehículos): `relieve.alto(x, y)` ya da los metros, pero nada lo usa.
- Restos: vehículos destruidos, cascotes, basura y munición (fase 3).
- Ceniza, Óxido, noche, carros que tumban hierba, y fuego que avance y queme en directo (fase 4; `esp` ya permite pasar un árbol de vivo a quemado, pero hoy se decide al sembrar). Sin probar en un móvil de verdad.

## Fase 3: restos de batalla
- `restos.js` decide dónde queda cada cosa (sin pantalla) y pinta en el suelo lo menudo; `restos-vehiculos.js` dibuja los vehículos con los modelos de War Assets (`juego/web/vehiculos-3d.js`, sin tocarlos).
- **Vehículos:** se alternan blindados (cara a la trinchera, a unos 30 m, evitando cuestas) y camiones o coches (en el camino). Daño por clase. Unos con hollín, otros ya con óxido, algo apagado para que no cante. Rodadas de llegada que chafan la mies; se quitan las plantas que pisan, el resto no se mueve.
- **Cascotes** junto a caminos y lindes; **munición** alrededor de la trinchera y los blindados; **basura** a rodales en trinchera, cunetas y vehículos.
- El material 15 del relieve son detalles sueltos por todo el mapa: no vale para saber dónde está la trinchera.
- La sombra de un carro sobre la mies va en el alfa de `suelo` (la luz del relieve), porque la hierba se pinta encima.
- `sal` en cada paisaje cambia los restos sin depender de los deslizadores.
- Probar: `node prueba-restos.mjs [val|yesos|soto]` (no cubre el dibujo de los vehículos, que necesita navegador).
- Falta: los restos son dibujo, no dan cobertura ni frenan; no humean.

## Fase 4: reacción y ambientes
- **Carro** (`carro.js`, sin pantalla): busca la ruta más barata (casillas de 1 m; evita trinchera, vehículos, cuestas y árboles de más de 6,5 m) y anda con la física de `escena-marcha.js`. Chafa hierba y matas y tumba los árboles pequeños hacia donde va. `carro-dibujo.js` guarda un dibujo del T-90 cada 3° de rumbo; en marcha solo se mueve el dibujo. Los costes de la ruta van en `Float64Array`: con `Float32Array` la búsqueda se repetía sin fin.
- **Fuego** (`fuego.js`, sin pantalla): casillas de 1 m, pasos fijos de 0,1 s, repetible con la semilla. La hierba arde en 1,6-3 s; una mata, en 5-11 s y puede prender a otra a 2 m. Corre a favor del viento y a tirones.
  - **Se apaga solo:** hay rodales húmedos y claros donde muere, y cada foco pierde aliento con lo que lleva quemado («Alcance de cada foco», 600 m² de media). Bajo los árboles pasa por el suelo: la mayoría se chamusca y alguno prende entero.
  - **Lo quemado sustituye:** `calcina()` prepara al sembrar el campo entero ya ardido (`sueloQ`, `hierbaQ`); al pasar el fuego, cada punto cambia al suyo según su aguante. No es una capa encima.
  - **Llama:** se suma el calor de lo que arde debajo y el ruido la rompe; sin contorno, y el humo la tapa en parte.
- **Carro asentado:** sombra de contacto (`peso`), la tierra y la hierba de delante tapan el pie de las orugas, rodadas con borde y fondo, y polvo de las dos orugas.
- **Cuelgue de la gráfica (27-12-2026):** Windows apuntó dos (LiveKernelEvent 141, 15:33 y 15:35), los dos durante pruebas de esta página. Sospechoso, sin demostrar: el bucle con `discard` y `break` del dibujo del carro, que la RX 6650 XT pintaba mal y el procesador bien. Quitado. Reglas desde entonces: en un bucle, `textureLod` y nunca `texture` ni `discard`; las subidas a la gráfica, una vez por imagen (`sube()`), y todo sombreador nuevo se mira antes con `ver-sin-grafica.mjs`.
- **Pintor:** lo que cambia va en texturas pequeñas (`pisado`, `quema`, `luz`), no se vuelve a crear el campo. La pasada `aire` pone humo, tema, noche y llamas, por ese orden: el fuego conserva su color.
- **Ambientes:** Normal, Ceniza y Óxido, de día o de noche, con las fórmulas de `war-assets-temas.js` y `explosiones-pintor.js` pasadas a la gráfica. Copos y polvo, en una hoja 2D encima (`particulas`, `luzDe`).
- En la página: «Mover carro» y «Prender fuego» deciden qué hace un toque. También `&tema=ceniza|oxido`, `&noche` y `&ajustes`. Desde la consola, `prototipo.toca(x, y, 'carro'|'fuego')` y `prototipo.anda(1/60)` para adelantar.
- Probar: `node prueba-reaccion.mjs [val|yesos|soto]`.
- Falta: el fuego no afecta al carro ni a los vehículos, el carro queda tapado bajo las copas grandes, y nada está unido a la escena de War Assets.
- Fuentes del fuego: llama de 0,3-3 m de fondo y 0,3-1,8 m de alto ([JFSP](https://www.firescience.gov/ords/prd/jf_jfsp/file/getfile/PRODUCTS/32961)), matorral mediterráneo a 0,4-7 m/min, por debajo de un 60 % de pasto continuo el fuego se corta ([PMC9245651](https://pmc.ncbi.nlm.nih.gov/articles/PMC9245651)), y un pino solo prende si la llama alcanza la copa ([Aleppo](https://agris.fao.org/search/en/records/65dfcd204c5aef494fe577f7)). Leídas en resúmenes del buscador.

## Trincheras y explosiones
- **Uso:** «Pintar trinchera» y arrastrar («Quitar la última» la borra). «Explosión», elegir calibre y tocar. En consola: `prototipo.traza([[x, y], …])` y `prototipo.estallidos.lanza('mortero|artilleria|pesada|bomba|termobarica', x, y, hora)`.
- `crater.js`: un cráter suelto (cuenco, labio, manto en rayos, terrones) con el mismo sol que las trincheras. `edad` 0 = recién abierto; los viejos de `relieve.js` usan el mismo dibujo. `tierra()` pasa la tierra de las zanjas al color del paisaje, también la de la trinchera original.
- `obra.js`: aplica zanjas y cráteres sobre los mapas ya sembrados y sube solo la caja `sucio`; no resiembra. Actualiza también lo quemado, el paso del carro (`duro`, `blando`), el `pasto` y las plantas (`estado` 2 = ya no está). Quitar una zanja respeta los cráteres posteriores.
- `estallido.js`: tamaños y chorros de `explosiones-recetas.js`. Cada terrón lleva su vuelo entero en una fórmula: se sube una vez y lo mueve la gráfica. Al caer, los grandes se quedan en el suelo; en una trinchera saltan tablas.
- Lo que salta es casi todo polvo y arena; apenas hay terrones (petición de Jorge). La onda es una cúpula de vaho en escorzo, breve (`BREVE`), tramada con la rejilla de 4 × 4 en solo tres niveles, que se apaga antes cuanto más cerca del suelo (`hz`, altura del punto de la cúpula), blanca y cálida junto al fuego; su opacidad sale de `onda.fuerza` (referencia de Jorge: youtube.com/watch?v=DbXHM4IW8WA, su «ejemplo más exagerado» = `termobarica`, que se deriva de `bomba` en `estallido.js`). A su paso levanta una falda de polvo: motas de `Humo` con `e` negativo, que esperan a que llegue el frente. Entre cañas altas levanta menos.
- La tierra en masa va en el alfa de la textura de humo (`tipo` 2 en `Humo.echa`).
- Prueba: `node prueba-explosiones.mjs [val|yesos|soto]`.
- Falta: la explosión no daña al carro ni a los vehículos, y los tramos de zanja cortados siguen contando como zanja para el carro.
