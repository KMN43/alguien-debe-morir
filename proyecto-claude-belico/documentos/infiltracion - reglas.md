# Infiltración · prototipo

Cuatro turnos, dos jugadores en la misma página. Abrir `prototipos/belico/infiltracion/index.html` en el servidor `alguien-debe-morir` (8840). Con `?semilla=12&mision=operadores` se repite una partida.

De Jorge: objetivos al azar o por dificultad; hablar solo con botones; primero herido y luego muerto, con posibilidad de muerte instantánea. Lo demás (sucesos, cifras, lugares) son propuestas de Claude para probar.

| Archivo | Qué |
|---|---|
| `reglas.js` | Reglas puras con semilla. `REGLAS`, `MISIONES` y `SUCESOS` llevan las cifras y los textos. La pantalla solo lee `vista(S, k)` |
| `lugares.js` | Once sitios reales de Pastriz, sus tramos y los puestos fijos |
| `preparar.mjs` → `tabla.js` | Rutas y segundos a la vista, sobre `../terreno/`. Ejecutar si cambian los lugares o el terreno |
| `ataque.js` | Coloca la Chuika de `../dos-moviles/` en la partida |
| `estrategias.mjs`, `mide.mjs`, `prueba.mjs` | Jugadores automáticos y pruebas: `node prueba.mjs [partidas] [reglas\|estrategias\|dilemas]` |
| `prueba-pantalla.js` | Partidas con los botones reales, desde la consola |

## Cómo se resuelve
- **Que no te vean:** 2d6 contra un número que sale de los segundos a la vista en la ruta elegida. Restan la alerta, estar herido, cargar con otro y la última hora.
- **Localizar una patrulla:** el dron ve gente sin saber quién es; la radio da el rumbo sin distancia. Si coinciden, esa patrulla pesa un 35 %. Puede ser una falsa coincidencia.
- **Si te ven (1d6):** 1 muerto, 2-3 herido, 4-5 pierdes la hora, 6 escapas y sube más la alerta. Herido, con 1-3 mueres.
- **Huella:** radio +2, dron +1, baja 2 por turno. Cuanta más, más fácil que manden una patrulla o la Chuika.
- **Final:** cada decisión guarda lo que causó. Si te ven, se repite la cuenta sin la patrulla o la alerta que trajo esa decisión: si así habrías pasado, la culpa es suya.

## Límites
- `sim.js` y `movimiento.html` no exportan nada: sus cifras y su búsqueda de rutas están copiadas aquí. `prueba.mjs` avisa si las cifras de `sim.js` cambian.
- Los dos móviles comparten página: en pantalla estrecha, la pestaña del otro está a un toque.
- Si uno muere, el otro deja de esperarle al pasar de fase. Con dos móviles de verdad eso lo delataría.
