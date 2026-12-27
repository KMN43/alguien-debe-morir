# Sistema de terreno del juego bélico

Primero el sistema y luego el dibujo: las capas y elementos que se pongan sobre el mapa salen de reglas que leen el terreno, y el dibujo solo lee lo decidido.

## Pisos (cada uno solo lee los de abajo)

| Piso | Qué | Dónde | Estado |
|---|---|---|---|
| 0. Terreno | Suelo por celda (OSM), cota (IGN, 5 m), alturas de edificios y vegetación, pendiente y escalones | `terreno.py` → `datos/<mapa>/` | hecho (Pastriz y Las Fuentes) |
| 1. Análisis | Coste a pie y en vehículo, cobertura (protege del fuego), ocultación (tapa a la vista de un dron), visibilidad | `terreno.py` y `vision.js` | hecho (Pastriz y Las Fuentes) |
| 2. Situación | Bandos, frente, control de zonas, zona de muerte | — | pendiente |
| 3. Obras | Trincheras, puntos fuertes, obstáculos, minas, drones y guerra electrónica, suministro | `../trincheras/` (por separar) | pendiente |
| 4. Huella | Cráteres, ruinas, vehículos quemados, rodadas, humo: un pasado simulado | — | pendiente |
| 5. Partida | Unidades, huella de los jugadores, detecciones | — | pendiente |

## Reglas del sistema
1. **Cada valor guarda su porqué.** El piso 1 guarda la regla que decidió cada valor (`regla_*.bin` y `meta.json → reglas`); los edificios, de dónde sale su altura. El visor lo enseña al pasar el ratón.
2. **Las dependencias van hacia abajo.** Si una obra cambia la cobertura, se recalcula el piso 1 en una segunda pasada.
3. **Todo en metros y con semilla.** La huella de `meta.json` cambia si cambia cualquier capa.
4. **Comprobaciones automáticas.** `python terreno.py` y `node prueba.mjs` fallan si el terreno no tiene sentido.

## Uso
- `python terreno.py [mapa]`: genera `datos/<mapa>/` y lo comprueba. `mapa` es un id de `mapa-capas/mapas/indice.json` (por defecto Pastriz, `41-6204-0-7843`; el tablero es `las-fuentes`). El relieve se baja del WCS del IGN a `fuentes/mdt-<mapa>.asc` la primera vez (solo España).
- `node prueba.mjs [mapa]`: comprueba la visibilidad.
- Visor: servidor `alguien-debe-morir` (8840), `prototipos/belico/terreno/visor.html?mapa=<id>`. En «Visibilidad», toca el mapa para poner al observador.
- Para un sitio nuevo: primero el visor de capas (`python mapa-barrio/visor.py`) lo da de alta en el índice, luego `python terreno.py <id>`.
- Mockup de cómo moverse (lugares y rutas, casillas o libre) sobre el terreno de Pastriz: `movimiento.html`.
- Alturas, costes, cobertura y ocultación por tipo: `alturas.json` (valores estimados, para ajustar).

## Cualquier mapa
- La proyección es la del dibujo (`dibuja.py`): el recuadro sale de `indice.json` (o, para `las-fuentes`, el fijo de `dibuja.py`). El recorte vertical del tablero se mide solo, casando las calles con `calle.png` (sale 18 px en los dos mapas probados).
- Los ríos que vienen en varios tramos se unen en anillos antes de rellenarlos; los puentes se pintan después del agua.
- En calles, caminos y vías no se aplica la pendiente: en puentes y terraplenes el relieve del IGN es el suelo desnudo.
- El observador mide su altura desde el suelo; dentro de un edificio mira desde una ventana y su edificio no le tapa.

## Lo que se sabe y lo que no
- OSM de Pastriz no trae plantas de edificios ni `tree_row`: las alturas son estimadas por tipo (lo dice el porqué). Las lindes arboladas que hay están como `natural=wood` estrechas.
- El modelo de superficies del IGN (altura real de árboles y edificios) no está en el WCS: solo en el Centro de Descargas del CNIG.
- Las Fuentes: 1.270 de 3.517 edificios con plantas o altura de OSM; el resto, estimado. Escalones de 0,4-0,7 m por todo el casco (rasantes, plazas, rampas); los de más de 0,7 m (7,5 %) son orillas, el cauce del Huerva y terraplenes de las rondas.
- Fuera de España no hay relieve del IGN: haría falta otra fuente (Copernicus GLO-30).
- El relieve muestra bancales con escalones de 0,3 a 1,5 m entre campos y el escarpe del Ebro (hasta 31°). Un escalón de ~1 m tapa a alguien tumbado a 150 m, no a alguien de pie.
- La cobertura de los escalones aún no tiene dirección en el piso 1 (se guarda el rumbo en `escalon_rumbo` para cuando haya enemigo, piso 2).
- El mapa dibujado solo marca como agua la orilla del Ebro, no el cauce: el terreno sí lo tiene entero.
- El dron a 150 m mira de lado a más de 1 km y los árboles hacen sombras de vista de ~100 m.
