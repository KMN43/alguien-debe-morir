# Sistema de terreno del juego bélico

Primero el sistema y luego el dibujo: las capas y elementos que se pongan sobre el mapa salen de reglas que leen el terreno, y el dibujo solo lee lo decidido.

## Pisos (cada uno solo lee los de abajo)

| Piso | Qué | Dónde | Estado |
|---|---|---|---|
| 0. Terreno | Suelo por celda (OSM), cota (IGN, 5 m), alturas de edificios y vegetación, pendiente y escalones | `terreno.py` → `datos/` | hecho (Pastriz) |
| 1. Análisis | Coste a pie y en vehículo, cobertura (protege del fuego), ocultación (tapa a la vista de un dron), visibilidad | `terreno.py` y `vision.js` | hecho (Pastriz) |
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
- `python terreno.py`: genera `datos/` y lo comprueba. Si falta `fuentes/mdt-pastriz.asc`, lo baja del WCS del IGN.
- `node prueba.mjs`: comprueba la visibilidad.
- Visor: servidor `alguien-debe-morir` (8840), `prototipos/belico/terreno/visor.html`. En «Visibilidad», toca el mapa para poner al observador.
- Alturas, costes, cobertura y ocultación por tipo: `alturas.json` (valores estimados, para ajustar).

## Lo que se sabe y lo que no
- OSM de Pastriz no trae plantas de edificios ni `tree_row`: las alturas son estimadas por tipo (lo dice el porqué). Las lindes arboladas que hay están como `natural=wood` estrechas.
- El modelo de superficies del IGN (altura real de árboles y edificios) no está en el WCS: solo en el Centro de Descargas del CNIG.
- El relieve muestra bancales con escalones de 0,3 a 1,5 m entre campos y el escarpe del Ebro (hasta 31°). Un escalón de ~1 m tapa a alguien tumbado a 150 m, no a alguien de pie.
- La cobertura de los escalones aún no tiene dirección en el piso 1 (se guarda el rumbo en `escalon_rumbo` para cuando haya enemigo, piso 2).
- El mapa dibujado solo marca como agua la orilla del Ebro, no el cauce: el terreno sí lo tiene entero.
- El dron a 150 m mira de lado a más de 1 km y los árboles hacen sombras de vista de ~100 m.
