# Capas del mapa: reglas para superponerlas

El mapa final se compone en este orden, de abajo arriba. Cada capa solo puede pintar donde su regla lo permite. Así el resultado es coherente aunque se muevan los sliders.

## Orden de pintado

| # | Capa | Dónde puede ir | Qué tapa |
|---|------|----------------|----------|
| 1 | **Suelo**: calles, agua, parques y solares | Todo el mapa | Nada |
| 1b | **Texturas**: grietas, manchas de aceite y de quemado, basura, sangre y hierba quemada | Grietas, manchas y basura solo en la calle. Sangre, más cerca de las hordas. Hierba quemada en los parques, junto a impactos y fuegos | Suelo |
| 2 | **Impactos de artillería**: cráteres | Suelo al aire libre: calles, parques y solares. Nunca agua. Un impacto sobre un edificio no deja cráter: suma daño a ese edificio | Suelo |
| 2b | **Calle**: coches abandonados, barricadas improvisadas, controles militares, muro y otros refugios con foco | Coches: atascos en las calles grandes, aparcados en las pequeñas; más quemados cerca de las ruinas. Barricadas de lado a lado en calles pequeñas. Controles militares en calles grandes. Refugios: edificio sano y grande, con el foco en su calle | Suelo; por debajo de las fachadas |
| 3 | **Edificios**, cada uno con su estado: intacto, tocado, quemado o en ruinas. Incluye su sombra y sus escombros | Su huella. La sombra y los escombros caen en el suelo vecino | Suelo y cráteres que caigan dentro de la huella |
| 4 | **Hordas** | Solo calles y suelo libre. Nunca dentro de edificios en pie ni en el agua. Evitan el fuego (radio ajustable) | Todo lo de abajo |
| 5 | **Luz del día o de la noche**: un filtro que oscurece y enfría todo lo anterior | Todo el mapa | — |
| 6 | **Fuego**: resplandor y brasas, que dan luz | Solo edificios quemados, y algunas ruinas que aún arden | No se oscurece de noche: es luz |
| 7 | **Humo**: animado, con viento | Nace en el fuego, en las ruinas recientes y en los impactos recientes. Sube y se va con el viento por encima de todo | Todo. De noche, su base toma el color del fuego |

## Reglas de coherencia

1. **El daño decide el estado de cada edificio.** Cada edificio tiene un daño de 0 a 1 que sale de tres cosas:
   - la intensidad de la guerra en su zona;
   - los impactos cercanos, que pesan más cuanto más cerca caen;
   - un azar propio de cada edificio, siempre el mismo con la misma semilla.

   Unos umbrales ajustables lo convierten en estado: tocado, quemado o en ruinas.
2. **No hay fuego sin combustible.** El fuego solo nace en edificios quemados (o parques secos, si se activa). Todo fuego echa humo.
3. **Puede haber humo sin fuego.** Las ruinas y los impactos recientes humean un rato sin llamas.
4. **El viento es uno para todo el mapa.** Todo el humo se inclina en la misma dirección. Al cierzo de Zaragoza le toca, por defecto, el sureste.
5. **Las ruinas no dan sombra alta.** Un edificio derrumbado pierde la sombra y deja escombros en la calle de al lado.
6. **Las hordas van por la calle.** Se juntan en grupos, más densos cerca de las ruinas y lejos del fuego.
7. **De noche** (como una ciudad vista desde el cielo):
   - **la luz solo alumbra la calle y las fachadas**, nunca los tejados, y los edificios hacen sombra. Un incendio no alumbra su propio tejado;
   - hay dos luces: los incendios (naranja) y los focos de los controles, del muro y de otros refugios (blancos, fijos, con caída gradual);
   - el fuego tiñe la base del humo;
   - las hordas se ven peor;
   - no hay luces eléctricas, salvo alguna ventana suelta con vela si se activa.
8. **Sin llamas dibujadas** (regla del juego): el fuego se ve como resplandor y brasas. Las llamas existen como opción, apagadas por defecto.
9. **Sin texto** en el mapa: ni nombres de calles ni números.
10. **Fuegos de tamaño variado**: muchos pequeños, algunos medianos y pocos grandes (al azar con la semilla). Siempre hay al menos un **gran incendio** en un edificio señalado de OpenStreetMap (iglesia, edificio público, hospital, palacio, colegio, monumento); si el mapa no tiene ninguno, en uno de los más grandes. `capas.py` marca los señalados con `i` en `edificios.json`.
11. **Parques medio secos**: nadie riega. Una máscara de ruido de nubes (4 escalas) decide qué manchas de césped y de copas de árbol se agostan; en el borde, trama. El porcentaje, el tamaño de las manchas y la dureza del borde se ajustan.
13. **Atardecer (paleta Óxido)**: el sol bajo alarga las sombras según la altura de cada edificio, todas hacia el mismo lado; una sombra se corta en un edificio más alto. Lo que da el sol se calienta (más en fachadas y tejados); lo que queda en sombra, o las fachadas de espaldas al sol, se oscurece y enfría. Solo de día.
14. **Neblina (paleta Enfermizo)**: dos capas de ruido de nubes en mosaico que se desplazan despacio en direcciones distintas; pocas tonalidades con trama, verdosa de día y casi negra de noche. Va por encima del humo.
12. **De noche, halo y titileo**: la luz de fuegos, focos y velas se esparce en el aire alrededor de su fuente (sin cortar por los edificios, porque es el aire el que brilla). Las velas suben y bajan cada una a su ritmo y a veces casi se apagan; el resplandor de los fuegos late.

15. **En el juego, cada partida tiene sus incendios**: una semilla visual elige el monumento del gran incendio (hasta siete por mapa; solo el que arde sale quemado), qué otros edificios quemados o en ruinas arden y con qué fuerza, y qué ruinas humean, entre el 60 % y el 140 % de los originales. No arde un edificio con hordas pegadas.
16. **En el juego, la luz de los incendios se mueve y la de los focos no**: respira (los grandes más despacio), se pasea, la avivan las ráfagas, hay derrumbes y cambia de color. En cuatro tonos con algo de trama.

## Cómo se ven las ruinas (referencias de Mariupol y Bajmut, 2022–2023)

Desde el aire:

- **Bloques altos:** se hunde un tramo entero, normalmente un portal, de arriba abajo. Queda un hueco con un cono de escombros gris claro, y el resto del bloque sigue en pie, negro de hollín.
- **Casas bajas:** se quedan sin tejado. Se ve la cuadrícula de los muros interiores y montones de escombro gris claro. Apenas queda color.
- **Hollín:** manchas negras que suben desde las ventanas. Los tejados quemados quedan gris oscuro, casi negro.
- **Escombros:** salen por los lados hacia la calle. Son de hormigón gris claro, no marrón.
- **Alrededor:** árboles pelados y la hierba quemada a manchas.
