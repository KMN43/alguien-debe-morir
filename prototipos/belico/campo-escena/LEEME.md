# Campo y escena juntos (27-12-2026)

Los vehículos de la escena de War Assets sobre el campo de `../vegetacion/`. Va por fases; hechas la **1 (vehículos)**, la **2 (disparos y daño)** y la **3 (explosiones, cráteres, trinchera y fuego de hierba)**. No cambia nada en `juego/web/` ni en `vegetacion/`: los importa.

- **Abrir:** servidor `alguien-debe-morir` (8840), `http://localhost:8840/prototipos/belico/campo-escena/index.html`. `?paisaje=val|yesos|soto&semilla=N&amb=normal-dia|normal-noche|ceniza-dia|…`.
- **Disparar**, como en la escena: con un arma marcada, se toca el punto; sin arma, se toca el carro y luego el punto. En la misma fila van las explosiones y «Prender fuego». `?humo=suave` cambia el humo de los vehículos (`humo-variantes.png`: izquierda, el de la escena; derecha, el suave). **Elegido por Jorge (27-12-2026): el tramado**, que es el que sale sin poner nada.
- **Manejo**, como en la escena: pulsar y arrastrar coloca y orienta; mantener pulsado, gira o quita; en «Mirar» se mueve la vista; rueda o dos dedos, acercar.

## Cómo está hecho
- `flota.js` (sin pantalla): dónde cabe un vehículo, rodadas, plantas caídas y trinchera aplastada.
  - No cabe sobre otro, sobre un resto ni sobre el tronco de un árbol de más de 6,5 m. Los menores caen.
  - Al quitarlo, sus rodadas y sus plantas vuelven a su sitio. La trinchera sigue hundida, como en la escena.
  - La rodada de llegada se corta en lo primero que no habría podido cruzar.
- `combate.js` (sin pantalla): disparos, daño y torretas. Puntería y reglas son las de la escena: los métodos que no tocan el suelo se toman de su `Mundo`.
- `batalla.js` (sin pantalla): explosiones y fuego. Mortero, artillería, pesada, bomba y termobárica son las del campo; dron, aire, fósforo y munición, las de la escena, con la onda del campo.
  - **Decidido por Jorge (27-12-2026):** las explosiones dañan a todos los vehículos; el fuego de hierba, solo al Ural.
  - Propuesto por Claude: el Ural prende tras 1,5 s con llama a menos de 0,8 m; la termobárica daña como la bomba aérea.
- `suelo.js` (sin pantalla): el suelo se rehace por trozos y siempre en el mismo orden: campo sembrado, trinchera y chatarra, cráteres, terrones, quemaduras, marcas. Lo mismo en el suelo ya ardido. Por eso quitar un vehículo no deja restos.
- `capas.js` (sin pantalla): humo, disparos y fuego, con los pintores de la escena, pintados sobre negro y sobre blanco. De ahí sale una capa exacta: resultado = fondo × deja + pone. El cuerpo va antes del ambiente y la noche; el brillo, después. **La onda expansiva no se puede sacar así**; la pone el sombreador del campo.
- Las luces de la escena van a la textura `luz`, ahora con una casilla por metro.
- `pintor.js`: copia del de `vegetacion/` con hasta 12 vehículos, cada uno con su textura y entre las plantas que le tocan. **Un arreglo en aquel no llega solo a este.**
- `pantalla.js`: botones, dedos, cámara y qué se manda a la gráfica (solo lo que cambia, una vez por imagen).

## Comprobar
- `node prueba.mjs val`, `yesos` y `soto`: reglas, sin dibujo.
- `node prueba-combate.mjs capas`, `suelo` y `armas`: que las capas igualan a la escena, que el suelo vuelve a su sitio y que las armas hacen lo suyo.
- `node prueba-batalla.mjs explosiones`, `dano` y `fuego`.
- `node prueba-pantalla.mjs gestos`, `ambientes`, `trinchera`, `movil`, `disparos` y `bombas`: la página dibujada con el procesador, con ratón y dedos simulados. Lanzarlas a la vez.
- `ver-sin-grafica.mjs`: capturas sueltas, también con el procesador.

## Sin comprobar
- La gráfica de Jorge: ni aspecto ni velocidad. Tampoco un móvil de verdad.

## Falta
- Fase 4, avanzar y medir.
- Las balas atraviesan árboles, restos y rocas del campo: solo dan en los vehículos colocados y en el suelo.
- Un vehículo ardiendo no prende la hierba.
- Abrir un cráter grande cuesta 90-140 ms en node: puede notarse como un tirón. Sin medir en el navegador.
- Los vehículos no se hunden en los cráteres. Aún no se pintan trincheras nuevas en esta página.
- Al cambiar de paisaje los vehículos vuelven enteros.
- El relieve es solo dibujo: los vehículos van en llano.
