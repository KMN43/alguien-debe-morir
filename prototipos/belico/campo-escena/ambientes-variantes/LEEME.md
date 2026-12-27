# Variantes de ambiente (27-12-2026)

**Óxido (D1 y N2) y Ceniza (C2 y CN1) ya están en la página.**

## Óxido
**Elegido por Jorge: D1 de día y N2 de noche.** Desde el 27-12-2026, D1 conserva los colores, pero su reparto de sol ya no son franjas pintadas: se calcula con el sol en el horizonte (`RASANTE`, en `pintor.js`; primer prototipo en `oxido-sol-parche.mjs`, que parte del `pintor.js` anterior). El resto se guarda por si sirve para otro ambiente, hora o tiempo.
Código de las seis: `oxido-parche.mjs` (`va` = 1, 2, 3). Hojas: `oxido/`.

| | Idea | Reparto de sol (`corte`, `an`) | Sombra / luz ambiente |
|---|---|---|---|
| **D1 (elegida)** | Sol rasante: naranja intenso y sombra pizarra | 0.5, borde 0.05 | (0.44, 0.53, 0.62) |
| D2 | Calima dorada: bruma cálida y sombra malva | 0.42, borde 0.16 | (0.74, 0.50, 0.50) + bruma (0.93, 0.60, 0.31) hasta 0.32 |
| D3 | Último sol: casi todo en sombra fría | 0.63, borde 0.05 | (0.40, 0.45, 0.58) |
| N1 | Rescoldo: rojo apagado sobre violeta | 0.5, borde 0.2 | (0.27, 0.25, 0.37) → (0.62, 0.34, 0.27) |
| **N2 (elegida)** | Fría: azul gris, óxido solo en la tierra clara | sin reparto | (0.23, 0.31, 0.40) + (0.20, 0.05, -0.03) según claridad |
| N3 | Luna entre polvo: ocre sin color | 0.63, borde 0.2 | (0.41, 0.36, 0.30) × 0.72-1.2 |

### Lo aprendido
- El color no es un filtro: es un reparto. Arde lo que toca el sol; lo demás, frío.
- Franjas de sol: ruido estirado de NO a SE, la dirección de la luz del campo. Con el borde liso parecen focos; se arregla sumando ruido fino y la claridad del suelo.
- Los vehículos se reconocen por alfa < 0,5 en `img`. Conservan parte de su color y llevan un filo de luz al NO. Aclararlos mucho es peor: se igualan al suelo claro.
- La luz del fuego, en ámbar (1.0, 0.70, 0.40) y sobre el color sin teñir. Multiplicar por encima del tinte es lo que daba la mancha roja.
- El haz de `luzDe` sobra en estas variantes: se quita.

### Pendiente al llevarlo a la página
- Hecho: el humo tapa el filo y el reparto de sol va en una textura.
- Sin comprobar: gráfica de Jorge, móvil, disparos y avisos. Vidrios en dorado, cuando haya edificios.

## Repetir las capturas
`ambientes.mjs`, `lejos.js` y `cerca.js` están en `../ambientes-antes/`. `variantes.mjs` importa `./parche.mjs`, que cambia los sombreadores al vuelo. Siempre SwiftShader, nunca la gráfica.

## Ceniza
**Elegido por Jorge: C2 de día y CN1 de noche.** El resto se guarda.
Pedido por Jorge: duro, menos saturación, bordes cerrados por bruma y niebla. Código: `parche.mjs` (`ce` = 1, 2, 3; monta encima de `oxido-parche.mjs`). Hojas: `ceniza/`.

| | Idea |
|---|---|
| C1 | Acero: un solo azul apagado, negros levantados, niebla clara (la más fiel a la referencia) |
| **C2 (elegida)** | Hollín: gris casi neutro, más contraste, niebla sucia y oscura |
| C3 | Cerrada: niebla blanca densa, solo se ve bien el centro |
| **CN1 (elegida)** | Medianoche: azul marino apagado que cae a casi negro en los bordes (la más fiel) |
| CN2 | Bruma clara: los bordes se cierran en azul gris, no en negro |
| CN3 | Carbón: casi sin color |

- La niebla va en `F_VISTA`, pegada a la pantalla y no al terreno: en píxeles gordos, tramada y con dos ruidos que se mueven.
- Vehículos: siluetas oscuras con ceniza en el canto. Aclararlos los funde con las matas; subirles el contraste, con el suelo (medido).
- El filo ya no atraviesa el humo (`exp(-h.r * 2.5)` y `cuerpoDeja`): vale también para Óxido.
- Copos a la mitad de fuerza, para que no parezcan impactos.

## Plan (visto bueno de Jorge, 27-12-2026)
1. **Hecha.** Óxido D1 y N2 en la página. Normal y Ceniza, idénticos; Óxido, igual a lo elegido.
2. **Hecha.** Ceniza C2 y CN1 en la página, idéntica a lo elegido salvo el contorno de los vehículos, añadido por el T-90 en soto: la silueta oscura se perdía en la maleza. Aclarar la chapa no vale: de noche desaparece en suelo claro.
   - Al medir contraste, centrar la vista en el vehículo: en los bordes se mide la niebla.
3. **Hecha.** Disparos, explosiones, avisos, camino del T-90, menú y móvil (390 × 844) en los cuatro ambientes. Un arreglo: de noche, en Óxido y Ceniza, las explosiones alumbran en cálido (`crudo` en `F_AIRE`); antes multiplicaban el azul del fondo.
   - La trazadora se ve como en Normal. El polvo del impacto, menos en Ceniza: gris sobre gris.
   - Para medir balas: mismo instante con y sin `F.sims` (`pag6.mjs`, `g-balas.mjs`); comparar con un fotograma anterior mide las motas del aire.
4. **Hecha (27-12-2026).** En el móvil de Jorge va fluido en todos los ambientes, según él; sin cifras de fps. En su gráfica, una RX 6650 XT: Sin cuelgues, errores ni pérdida de contexto. Milisegundos de gráfica por imagen (mediana), en val:

| | Vacío, 1024 × 768 | 3 vehículos, humo y hierba ardiendo, 1920 × 1080 |
|---|---|---|
| Normal, día / noche | 2,2 / 2,2 | 5,1 / 5,1 |
| Óxido, día / noche | 2,2 / 2,1 | 5,3 / 5,1 |
| Ceniza, día / noche | 2,7 / 2,6 | 5,6 / 5,6 |

   Con una bomba en Ceniza de noche, 6,2. Lo caro son las llamas, que ya estaban. Entrar en Óxido de día por primera vez: 44 ms. Un pico de 13 ms en Normal con fuego, sin repetir. El procesador gasta aparte unos 5 ms en las capas de humo y disparos. Los fps no se midieron: el panel estaba oculto.

`parche.mjs` y `oxido-parche.mjs` parten del `pintor.js` anterior a la fase 1: guardan las recetas, pero ya no encajan sobre el actual.
Las pruebas de pantalla a veces fallan al cargar porque el servidor 8840 se satura: repetir la que falle, sola, antes de buscar un fallo.
