# Parcelas realistas: lo aprendido y las reglas

Objetivo: que el campo parezca una foto de satélite (valle del Ebro) en pixel art, con la paleta del mapa.

## Lo que hace watabou (Village Generator, `Farmland` + `Bisector`, leído de su Village.js)
1. **Fincas**: semillas repartidas a lo largo de carreteras, agua y un anillo alrededor del pueblo, separadas `fieldSize` (120) y más juntas cerca de las casas (`croftSize` 50). Voronoi de esas semillas, recortado por las carreteras. Se tiran las de menos de `croftSize²`.
2. **Bisector** (corte recursivo) de cada finca:
   - Área mínima de cada trozo: `tamaño² · 2^(media de 3 azares · 2 − 1)` (entre la mitad y el doble).
   - Caja orientada mínima (OBB). Un punto del eje largo, a medio camino entre el centroide y un punto al azar.
   - La línea por ese punto corta el lado del polígono **más paralelo al eje largo**: ahí empieza el corte, **perpendicular a ese lado** (no a la caja). Por eso las lindes llegan en ángulo recto al camino.
   - Si el lado opuesto es casi paralelo, el corte es recto. Si no, el corte **se dobla**: avanza un trecho y gira para llegar perpendicular a otro lado; la esquina se redondea en arco (`semiSmooth`). Así las parcelas siguen las curvas.
   - Si las dos mitades son muy desiguales (más de 6 a 1), prueba otras direcciones (10 intentos).
3. **Filtro**: fuera las parcelas que llenan menos del 55 % de su caja o con lados de proporción menor de 0,4.
4. **Hueco** entre parcelas: se encoge cada una medio ancho de camino.
5. **Dibujo**: borde ondulado un poco; color base × `2^(variación·azar)`; surcos paralelos al eje largo de la caja, a trazos con un patrón al azar, a veces algo curvados; frutales en hileras si la parcela es casi rectangular, si no, al azar.

## Lo que se ve en el satélite (y hay que imitar)
- Las parcelas dan **frente al camino o a la acequia** y se alargan hacia dentro: el lado corto mira al camino.
- Dentro de un mismo bloque, casi todas tienen **la misma orientación**.
- **Regadío (huerta)**: tiras estrechas y largas, muchas pequeñas, acequias con filas de árboles, frutales, casetas.
- **Secano**: parcelas grandes e irregulares que siguen el terreno y los caminos, ribazos con matorral, pocos árboles.
- **Cabeceras**: en los extremos de cada campo, una franja donde los surcos van de través (donde gira el tractor).
- Cada campo tiene **un color propio** y dentro, manchas suaves de humedad; nunca un color plano ni una baldosa repetida a la vista.
- Caminos de tierra claros; carreteras grises; agua oscura con árboles en la orilla; árboles con **sombra** hacia el mismo lado.
- Mundo abandonado: parte de los campos sin cultivar, con maleza invadiendo desde los bordes.

## Reglas para nuestro generador
1. Red de caminos primero (carreteras, caminos agrícolas perpendiculares, acequias). Los bloques salen de cortar el mapa por ella.
2. Fincas por Voronoi con semillas a lo largo de la red; recortadas por cada bloque.
3. Cada finca, partida con el bisector de watabou (corte perpendicular al lado largo, doblado si hace falta).
4. Nada de triángulos: el filtro de forma los pasa a ribazo o maleza, no los une a otra parcela.
5. Pintar por píxel con la paleta y tramado ordenado: color propio, surcos orientados, cabeceras, manchas, lindes.
6. Objetos (árboles, casetas, balas de paja) encima, con sombra a la misma mano.
