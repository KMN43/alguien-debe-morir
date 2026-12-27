# Encargo para PixelLab (sin lanzar)

PixelLab solo carga en sesiones abiertas en la carpeta `alguien-debe-morir`. Antes de generar: `get_balance`, decirle a Jorge el coste y esperar su visto bueno. Precios y herramientas, de `https://api.pixellab.ai/mcp/docs` (2026-12-24): confirmarlos con `get_pro_flash_capabilities`, que es gratis.

## Qué le pedimos y qué no
- **El relieve lo hace el sistema.** Una pieza dibujada trae la luz pintada, no puede girar con el frente y no casa con la siguiente en cualquier ángulo.
- **PixelLab gana en lo que tiene forma propia:** armas, cajas, restos, sacos. Ahí el código es tosco.
- Aun así, el bloque 1 prueba lo que pidió Jorge, trincheras hechas por PixelLab, partiendo de nuestras guías para que la tierra esté bien echada.

## Coste
| Bloque | Qué | Generaciones |
|---|---|---|
| 1 | 4 piezas de trinchera × 5 | 20 |
| 2 | Hoja de restos (hasta 64 dibujos de 32 px) | 10 |
| 3 | 3 armas × 5 | 15 |
| 4 | Textura de tierra removida | 10 |
| | **Total de una pasada** | **55** |

Con una repetición de todo, 110. Orden recomendado: **2 y 3 primero (25)**, porque valen con cualquier estilo; el 1 solo si Jorge quiere comparar.

## Común a todo
- 0,25 m por píxel. Vista **cenital de verdad**: `straight overhead, camera pointing vertically down, only top surfaces visible`. Sin decirlo sale en tres cuartos.
- Fondo transparente, sin sombra en el suelo (la pone el sistema), sin texto.
- Paleta cerrada: con `palette` al crear. Al editar (bloque 1) no existe ese ajuste; se usa `use_color_palette_correction: true`, que obliga a los colores de la guía. Colores:
  - **Caliza:** `#221914 #3e2f24 #4e3c2c #846e52 #ac9470 #d0b892 #e8d6b2`
  - **Arcilla:** `#1a100e #362018 #40261c #68402a #925c3a #b67c52 #d09e74`
  - **Objetos:** `#121216 #282a2e #42464a #686c6e #1e2218 #3a402a #565e3c #7a8056 #2c2018 #543e2c #7c6044 #a08260 #543e1c #967432 #cca854`

## 1 · Piezas de trinchera
`edit_image_pro_flash`, 96 × 80, con la guía de `guias/` como imagen de partida y `use_color_palette_correction: true`. Luz del noroeste. Estas **no se giran**; trasponerlas (x por y) sí conserva la luz.

Texto común, delante de cada una:
> Repaint this as detailed pixel art seen from straight overhead, camera pointing vertically down. Keep the exact layout, position and width of every shape, and keep the trench touching the image edges where it does now. It is a hand-dug trench: a narrow dark crack about 5 pixels wide, a thin clean ledge on each side, and on BOTH sides a rounded bank of loose excavated earth, lumpy, uneven, dumped by the shovelful. Low sun from the upper left: slopes facing the upper left are bright, slopes facing the lower right are dark. Hard-edged colour areas, no blur, no grass, no people, transparent background.

| Guía | Se añade |
|---|---|
| `tramo-caliza` | `A single winding trench crossing from left to right.` |
| `isla-caliza` | `The trench splits around a small island of earth and rejoins; another trench leaves downward.` |
| `puestos-caliza` | `Three short firing bays stick out toward the top, each with a few sandbags and a gap in the bank.` |
| `refugio-caliza` | `At the end of the short branch, a covered dugout: a low mound of earth over logs with one black doorway facing up toward the trench.` |

Si alguna sale bien, repetir con su versión `-arcilla` y seguir con `quiebro` y `nido`.

## 2 · Restos
`create_1_direction_object`, `size: 32` (10 generaciones, 64 candidatos), paleta de objetos. Pasar en `style_images` los sprites actuales más cenitales (`arte-pixellab/belico/mapa/sacos-recto.png`, `dientes-dragon.png`), porque el estilo por defecto es de tres cuartos. Los objetos deben ir a su tamaño real, pequeños dentro del cuadro.

`description`:
> Small battlefield debris seen from straight overhead, camera pointing vertically down, only the top surface visible, flat even light with no cast shadow, muted dirty colours, hard-edged pixel art, transparent background

`item_descriptions`:
1. `closed wooden ammunition crate, 4 by 2 pixels, rope handles`
2. `open empty wooden ammunition crate with its lid lying beside it`
3. `neat stack of six wooden ammunition crates`
4. `three broken crate planks`
5. `heap of about ten spent brass artillery shell cases`
6. `four scattered brass shell cases`
7. `three black cardboard propellant tubes`
8. `olive metal ammunition box, open, with a loose belt`
9. `small patch of tiny brass cartridges`
10. `small pile of rubbish: white paper, tins, plastic bottles`
11. `loose scraps of white paper and plastic wrap`
12. `crumpled grey-blue tarpaulin, 9 by 7 pixels`
13. `torn olive tarpaulin`
14. `torn camouflage net scrap`
15. `rusty fuel drum lying on its side`
16. `two olive jerrycans`
17. `burst sandbag spilling earth`
18. `row of four sandbags`
19. `leafless fallen branch, pale grey wood`
20. `splintered tree trunk, pale broken end`
21. `worn truck tyre`
22. `rusty torn metal sheet`
23. `short wooden ladder`
24. `wooden pallet`

## 3 · Armas
`create_image_pro_flash`, 64 × 64, `no_background`, paleta de objetos, mirando arriba. **Luz plana:** así se pueden girar a 8 direcciones, y la sombra la pone el sistema con su altura. Las guías `canon`, `autopropulsado` y `mortero` dan tamaño y silueta; pasarlas como `style_image` solo por el tamaño.

Texto común, al final de cada una:
> Seen from straight overhead, camera pointing vertically down, only the top surfaces show. Barrel pointing exactly up. Flat even light, no cast shadow, no highlights from one side. Hard-edged pixel art, olive drab, worn paint, transparent background, no crew, no ground.

| Arma | Empieza por | Tamaño del dibujo |
|---|---|---|
| Cañón | `Towed 152 mm field howitzer in firing position: long thin barrel with muzzle brake, small shield, two wheels, two trail legs spread in a V toward the bottom.` | unos 38 px de largo |
| Autopropulsado | `Tracked self-propelled howitzer: rectangular hull with visible tracks along both sides, large boxy turret set back, one long barrel.` | unos 38 × 13 px |
| Mortero | `Light infantry mortar: short tube, bipod, round base plate.` | unos 6 px; generarlo a 32 × 32 |

## 4 · Textura
`create_texture`, 32 px, solo grises (`#202020 #505050 #808080 #b0b0b0 #e0e0e0`) para teñirla con cualquier suelo:
> Freshly dug loose earth with clods and small stones, seen from straight overhead, even light, no direction, seamless

## Después
1. Guardar en `arte-pixellab/belico/fortificaciones/` y los descartes en `candidatos/`.
2. Los restos sustituyen a los objetos de `relieve.js` (paso 8): misma posición y ángulo, el sprite encima y su altura para la sombra.
3. Comparar en el visor con los de código, al mismo tamaño, antes de quedarse con ninguno.
