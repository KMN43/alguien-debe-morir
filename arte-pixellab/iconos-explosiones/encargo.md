# Iconos de los tipos de explosión (PixelLab)

Para los botones de `/proyectos/explosiones`. 24-12-2026. Una sola llamada, 15 generaciones, 64 candidatos de 40x40 (ocho por tipo).

## Elegidos

| Archivo | Original | Qué se ve | Alternativas |
|---|---|---|---|
| `mortero.png` | c06 | granada con aletas que se clava, estallido de tierra | c04, c05 (sin estallido) |
| `dron.png` | c14 | cuatrimotor con bomba colgada | c10 (desde arriba, carga roja), c13 |
| `aire.png` | c18 | estallido arriba, metralla hacia abajo | c17, c22 |
| `artilleria.png` | c27 | proyectil fino en diagonal | c29, c31 |
| `pesada.png` | c38 | proyectil muy ancho, vertical | c33, c37 |
| `bomba.png` | c42 | bomba con aletas cayendo, líneas de velocidad | c45, c47 |
| `fosforo.png` | c51 | brasas blancas con hilos de humo | c49, c55 |
| `municion.png` | c60 | caja con balas y bola de fuego | c57, c62 |

- `originales/cNN.png`: los 64 candidatos tal como salieron, ya a 40x40 (los elegidos no llevan retoque).
- `python hoja.py`: copia los elegidos, comprueba tamaño, transparencia y paleta, y rehace `hoja.png`. Para cambiar uno, cambia su número en `ELEGIDOS`.

## Llamada

Herramienta `create_1_direction_object`, `size=40`, `view=sidescroller`, objeto `0bda6ba9-b525-4a93-a388-2a03a4ecdf80` (sigue «en revisión» en la cuenta).

Paleta: `#231a16 #3b2d25 #f2e7cc #c8b27c #e6d6b0 #8f8878 #b3261e #e0ae3c`, nombre «Alguien debe morir».

Descripción común:

> set of military ordnance icons for a gritty war game, bold readable silhouette filling the frame, one single centered subject, side view, light from the upper left, thick dark outline, few flat colours, no text, no letters

Descripción de cada candidato:

- c00-c01: mortar bomb: small teardrop-shaped shell with thin tail and fins, nose down, diagonal
- c02-c03: mortar bomb: small teardrop-shaped shell with thin tail and fins, nose down, vertical
- c04: mortar bomb with tail fins, sand coloured body with a yellow band, diagonal
- c05: mortar bomb with tail fins, metal grey body with a red nose, diagonal
- c06-c07: mortar bomb with tail fins hitting the ground with a small burst of earth
- c08-c09: FPV quadcopter drone, four propellers on X arms, carrying a small warhead underneath, front view
- c10-c11: FPV quadcopter drone, four propellers on X arms, seen from above, red warhead in the middle
- c12-c13: FPV drone with four light propellers, three-quarter view, rocket grenade strapped under it
- c14-c15: kamikaze quadcopter drone, light grey frame, four big propellers, bomb hanging below
- c16-c18: airburst: yellow star-shaped explosion at the top, shrapnel fragments raining straight down in a cone
- c19-c21: shell exploding in mid-air at the top, cone of light shrapnel streaks going down
- c22-c23: round yellow and red flak burst high up with many metal splinters falling below
- c24-c25: single slim artillery shell, pointed nose up, brass yellow casing, standing vertical
- c26-c27: single slim artillery shell, pointed nose, sand body, red band, diagonal
- c28-c29: single slim artillery projectile, metal grey body with yellow driving band, diagonal
- c30-c31: single slim artillery projectile, sand body, metal tip, standing vertical
- c32-c33: huge fat heavy howitzer shell filling the whole frame, very wide body, pointed nose up, red band
- c34-c35: huge fat heavy howitzer shell filling the whole frame, very wide body, metal grey, two yellow bands, vertical
- c36-c37: huge fat heavy siege shell filling the whole frame, diagonal, sand body, red nose
- c38-c39: giant thick naval shell, very wide, filling the frame, sand body with red band, vertical
- c40-c41: aerial bomb falling nose down, round fat body, big square tail fins on top, vertical
- c42-c43: aerial bomb falling nose down, diagonal, big tail fins, speed lines behind
- c44-c45: classic aircraft bomb falling, metal grey body, yellow ring, four tail fins, diagonal
- c46-c47: classic aircraft bomb falling, sand body, red ring, box tail fins, vertical nose down
- c48-c50: white phosphorus shower: many bright cream embers falling, each with a curved smoke trail from one point at the top
- c51-c53: white phosphorus burst: cream smoke tendrils arching down like a palm tree with glowing white tips
- c54-c55: jellyfish-shaped cloud of white smoke streamers ending in white hot sparks
- c56-c58: wooden ammunition crate exploding, red and yellow fireball bursting out of the open top
- c59-c61: ammo box with bullets inside, big fireball rising above it
- c62-c63: sand coloured ammunition crate broken open by a large round fireball, flying planks
