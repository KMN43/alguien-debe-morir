# Campo y escena juntos (27-12-2026)

Los vehículos de la escena de War Assets sobre el campo de `../vegetacion/`. Va por fases; hechas la **1 (vehículos)**, la **2 (disparos y daño)**, la **3 (explosiones, cráteres, trinchera y fuego de hierba)** y la **4 (el T-90 avanza)**, a falta de medir. No cambia nada en `juego/web/` ni en `vegetacion/`: los importa.

- **Abrir:** servidor `alguien-debe-morir` (8840), `http://localhost:8840/prototipos/belico/campo-escena/index.html`. `?paisaje=val|yesos|soto&semilla=N&amb=normal-dia|normal-noche|ceniza-dia|…`.
- **Dos botones abajo** (elegido por Jorge, 27-12-2026: variante B de `../campo-escena-variantes/`): último vehículo y última arma. Al tocarlos se cogen y abren su cajón; el aspa los suelta. Con algo en la mano, un toque coloca o dispara. `?humo=suave` cambia el humo de los vehículos (`humo-variantes.png`: izquierda, el de la escena; derecha, el suave). **Elegido por Jorge (27-12-2026): el tramado**, que es el que sale sin poner nada.
- **Tocar un vehículo** con la mano vacía saca sus acciones: avanzar o parar (T-90), disparar (T-90 y BMP-2), girar y quitar. La orden sigue activa para varios puntos. El camino y el destino se ven en pixel art, en la rejilla del campo (`#camino`).
- **Trincheras** (elegido por Jorge, 27-12-2026: variante B, por puntos; `../campo-escena-variantes/trincheras-variantes.png`): en el cajón de colocar, pestaña «Obras». Cada toque pone un punto, arrastrar sigue moviendo la vista y «Hecho» (o Intro) la cava. La flecha quita el último punto y, sin puntos, la última obra. Mínimo, 6 m.
- **Las demás obras de War Assets**, sin mortero, artillería ni zanja antitanque (decidido por Jorge, 27-12-2026; `../campo-escena-variantes/obras.png`): comunicación, por puntos; puesto de tiro, nido, refugio y cubierta, de un toque. La cubierta va encima de una trinchera.
- **«···»:** paisaje, ambiente y limpiar. Limpiar pide dos toques; cambiar de paisaje, solo si hay daños que se perderían.
- **Manejo:** arrastrar mueve la vista; desde un vehículo recién puesto, mantenido o en «girar», lo orienta. Rueda o dos dedos, acercar y alejar hasta ver el campo entero (elegido por Jorge, 27-12-2026; `../campo-escena-variantes/lejos-fase-1.png`). Esc suelta y Supr quita.

## Cómo está hecho
- `flota.js` (sin pantalla): dónde cabe un vehículo, rodadas, plantas caídas y trinchera aplastada.
  - No cabe sobre otro, sobre un resto ni sobre el tronco de un árbol de más de 6,5 m. Los menores caen.
  - Al quitarlo, sus rodadas y sus plantas vuelven a su sitio. La trinchera sigue hundida, como en la escena.
  - La rodada de llegada se corta en lo primero que no habría podido cruzar.
- `combate.js` (sin pantalla): disparos, daño y torretas. Puntería y reglas son las de la escena: los métodos que no tocan el suelo se toman de su `Mundo`.
- `batalla.js` (sin pantalla): explosiones y fuego. Mortero, artillería, pesada, bomba y termobárica son las del campo; dron, aire, fósforo y munición, las de la escena, con la onda del campo.
  - **Decidido por Jorge (27-12-2026):** las explosiones dañan a todos los vehículos; el fuego de hierba, solo al Ural.
  - Propuesto por Claude: el Ural prende tras 1,5 s con llama a menos de 0,8 m; la termobárica daña como la bomba aérea.
- `marcha.js` (sin pantalla): el T-90 en marcha. Orugas de `escena-marcha.js` y buscador de camino de `../vegetacion/carro.js`.
  - **Decidido por Jorge (27-12-2026):** cruza la zanja solo por tramos derrumbados, despacio, y rodea los obstáculos.
  - Propuesto por Claude: hacen falta dos tramos seguidos (6 m); un cráter grande se rodea, salvo el que ha roto la zanja; si rodear es más rápido que cruzar, rodea.
  - Si no puede seguir ni pivotar sin rozar, planea una maniobra corta, con marcha atrás lenta si no hay otra. En la escena nunca va hacia atrás.
  - Desde que anda, sus rodadas y las plantas que tumba son del terreno: se quedan aunque se quite.
- `trincheras.js` (sin pantalla): las trincheras nuevas. El trazado es `Obra.zanja()` de `../vegetacion/obra.js`, sin tocarlo; el resultado se suma a `ter.P` y `ter.tramos`, y por eso vale para ellas todo lo de la que ya había. Con puntas a menos de 4,5 m de otra, se unen.
  - Propuesto por Claude: no se cava bajo un vehículo destruido del campo; bajo uno colocado, nace aplastada; cavar encima de una hundida la rehace; quitarla no deshace los cráteres ni lo quemado después.
  - Las demás obras (`OBRAS`) siguen las reglas de `construye()`, de War Assets: miran al norte y, a menos de 16 m de una trinchera, se unen con un ramal. Nido, refugio y puesto suelto llevan un tramo propio para poder romperse y aplastarse.
  - `viste()` reparte ramas por todo el plano: solo se guardan los enseres de al lado de la obra.
  - Los cráteres que haya debajo pasan a ser parte del campo: si no, taparían la zanja.
- `suelo.js` (sin pantalla): el suelo se rehace por trozos y siempre en el mismo orden: campo sembrado, trinchera y chatarra, cráteres, terrones, quemaduras, marcas. Lo mismo en el suelo ya ardido. Por eso quitar un vehículo no deja restos.
- `capas.js` (sin pantalla): humo, disparos y fuego, con los pintores de la escena, pintados sobre negro y sobre blanco. De ahí sale una capa exacta: resultado = fondo × deja + pone. El cuerpo va antes del ambiente y la noche; el brillo, después. **La onda expansiva no se puede sacar así**; la pone el sombreador del campo.
- Las luces de la escena van a la textura `luz`, ahora con una casilla por metro.
- `pintor.js`: copia del de `vegetacion/` con hasta 12 vehículos, cada uno con su textura y entre las plantas que le tocan. **Un arreglo en aquel no llega solo a este.**
- **Óxido** (en `F_AIRE`), ya no es el de `war-assets-temas.js`: atardecer con sol rasante de día y noche fría. **Elegido por Jorge (27-12-2026): D1 y N2.** De día, el sol se calcula (pedido por Jorge, 27-12-2026): casi en el horizonte, al noroeste, da en copas, lomas y lo alto del humo, y no en el fondo del barranco. `techa()` saca una vez por paisaje a qué altura pasa la sombra del relieve y los árboles; suelo, plantas, vehículos y humo apuntan cuánto asoman (texturas `alza` y `sube`) y `F_AIRE` los colorea. Se ajusta en `RASANTE`. No cuentan los cráteres, las trincheras ni los árboles caídos, y el humo de disparos y vehículos ardiendo toma siempre luz. Variantes, recetas y capturas: `ambientes-variantes/LEEME.md`.
- **Ceniza** (en `F_AIRE` y `F_VISTA`), tampoco es ya la de `war-assets-temas.js`: hollín de día y medianoche de noche. **Elegido por Jorge (27-12-2026): C2 y CN1.** La niebla de los bordes va pegada a la pantalla, no al terreno. Los vehículos llevan contorno: claro hacia la luz y oscuro al otro lado.
- **Zoom:** píxeles enteros hasta 1; el tope de lejos (`zMin`) es lo justo para que quepa el campo, y por debajo de 1 se dibuja a 1280 × 840 y lo encoge el navegador, sin sombreadores nuevos. El lienzo ocupa solo el trozo de pantalla con campo (`lienza`); lo demás, negro.
- **De lejos** (`deLejos`: un píxel del campo mide menos que uno de pantalla; `../campo-escena-variantes/lejos-fase-2.png`, antes y después): contorno crema en los vehículos sin destruir (`contorno`), camino y trazo más gruesos (`gordo`) y viento en calma solo al dibujar (`CALMO`, los ajustes `balanceo` y `contraste` del pintor), porque lo que parpadea son las copas. Píxeles que saltan entre dos imágenes: de 1,64 a 0,53 % con 187 m y de 0,47 a 0,05 % con el campo entero (en los seis ambientes, 0,23 % como mucho; `../campo-escena-variantes/lejos-fase-3.png`).
- `pantalla.js`: botones, dedos, cámara y qué se manda a la gráfica (solo lo que cambia, una vez por imagen).

## Comprobar
- `node prueba.mjs val`, `yesos` y `soto`: reglas, sin dibujo.
- `node prueba-combate.mjs capas`, `suelo` y `armas`: que las capas igualan a la escena, que el suelo vuelve a su sitio y que las armas hacen lo suyo.
- `node prueba-batalla.mjs explosiones`, `dano` y `fuego`.
- `node prueba-marcha.mjs zanja`, `varios` y `rodea val|yesos|soto`.
- `node prueba-trincheras.mjs cava`, `cruza`, `rompe` y `obras`, con `val|yesos|soto`.
- `node prueba-pantalla.mjs gestos`, `ambientes`, `trinchera`, `movil`, `disparos`, `bombas`, `marcha`, `cavar`, `cavar-movil`, `obras` y `lejos`: la página dibujada con el procesador, con ratón y dedos simulados. Lanzarlas de dos en dos, separadas unos 4 segundos: con más, el servidor rechaza conexiones o se agota el tiempo.
- `ver-sin-grafica.mjs`: capturas sueltas, también con el procesador.

## Sin comprobar
- Los fps exactos en el móvil de Jorge: según él, va fluido en todos los ambientes (27-12-2026). En su gráfica va bien (27-12-2026): 2-3 ms por imagen, 5-6 con fuego a 1920 × 1080. Medidas en `ambientes-variantes/LEEME.md`; faltan los fps a la vista.
- La vista del campo entero y las obras nuevas, en la gráfica de Jorge y en un móvil de verdad.

## Falta
- Entre árboles muy juntos (soto) a veces el T-90 no encuentra salida y se para: 2 de 24 viajes de prueba.
- El BMP-2 y el Ural no andan, como en la escena.
- Las balas atraviesan árboles, restos y rocas del campo: solo dan en los vehículos colocados y en el suelo.
- Un vehículo ardiendo no prende la hierba.
- Abrir un cráter grande cuesta 90-140 ms en node: puede notarse como un tirón. Sin medir en el navegador.
- Los vehículos no se hunden en los cráteres.
- De lejos, el nido casi no se ve: mide unos 5 píxeles.
- Cavar tarda en node unos 150 ms con 43 m y 430 ms con 291 m; sin medir en el navegador ni en un móvil.
- Al cambiar de paisaje los vehículos vuelven enteros.
- El relieve es solo dibujo: los vehículos van en llano.
