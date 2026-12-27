# Prueba de la escena bélica en Godot (27-12-2026)

Trinchera, T-90 y explosión, para comparar con la escena web. No cambia nada de `juego/web/`: `exporta.mjs` saca de sus módulos los datos.

- **Abrir:** `Abrir prueba.cmd`. Rueda: acercar. Botón derecho o «Mirar»: mover. «Avanzar»: tocar el carro y luego el punto. Explosiones: elegir y tocar.
- **Comprobar:** `sh godot.sh --prueba` (marcha contra la web), `--manos` (botones y ratón), `--fotos` (imágenes en `ref/` y suelo contra la web), `--mide` (tiempos). `python lamina.py` monta `ref/comparado-*.png`: web a la izquierda, Godot a la derecha.
- **Fotos de la web:** `node web.mjs` la sirve en el 8858 y guarda lo que se le manda. Hay que parar antes el reloj de la página (`requestAnimationFrame = () => 0`), o el humo sale adelantado.
- **Si cambian los módulos web:** `node exporta.mjs` y repetir lo anterior.

## Cómo está hecho
- `suelo.gd`: capas en la gráfica, huellas → relieve → luz → color. Solo se recalculan cuando algo cambia.
- `carros.gd`: cada T-90 tiene su celda en una lámina 3D a 4 × la resolución, que se reduce a píxeles como en la web.
- `explosion.gd`: las recetas de la web con su semilla. `marcha.gd`: `escena-marcha.js` cuenta por cuenta.
- `sombreado/exacto.gdshaderinc`: Godot altera los colores oscuros de una lámina 3D; esto lo compensa. Si se cambia de versión o de motor gráfico, mirar primero aquí.

## Tiempos
Radeon RX 6650 XT, 1280 × 800, mapa entero a la vista. Milisegundos: mediana / percentil 97. Web, una pasada en el navegador integrado, solo su JavaScript y con el reloj propio de la página en marcha; Godot, el fotograma completo, la segunda de dos pasadas.

| | Web | Godot |
|---|---|---|
| 1 girando | 0,1 / 6,5 | 0,7 / 7,0 |
| 8 girando | 4,1 / 35,8 | 0,8 / 1,0 |
| 8 rectos y artillería | 10,9 / 41,8 | 3,0 / 4,6 |
| 30 girando | 10,5 / 126,1 | 2,3 / 2,7 |
| 30 rectos y artillería | 17,1 / 76,5 | 6,7 / 9,2 |
| Bomba aérea, primer 1,5 s | 19,9 / 39,1 | 2,2 / 2,5 |

## Falta o es distinto
- Solo el ambiente Normal de día, el T-90 intacto y explosiones sobre tierra. Sin disparos, daños al carro, giro de torreta ni otros vehículos.
- El carro no trae rodadas al colocarlo. Su sombra cae sobre suelo llano y no sube ni baja con el terreno.
- Las huellas se marcan cada 4 pasos. El borde de los cráteres usa otro sorteo. Se guardan 16 cráteres (la web, 60).
- Sin probar en móvil ni exportado a web o Android.

## Campo con hierba y viento (`campo.tscn`, aparte de la escena)
Jorge (27-12-2026): el juego será para PC; primero, un trozo de campo en Godot, sin probar en móvil.

- **Abrir:** `Abrir campo.cmd`. Rueda: acercar. Botón derecho: mover. Deslizadores de viento y «Parar».
- **Qué es:** `sombreado/campo.gdshader` es `F_CAMPO` de `../vegetacion/pintor.js`; `exporta-campo.mjs [val|yesos|soto] [semilla]` saca el suelo y la hierba ya sembrados (`datos/campo-*`), y la siembra sigue en la web. Las rampas de color (`datos/campo-rampas.json`) se copiaron una vez de `HIERBA`.
- **Contra la web:** val, semilla 7, a 0, 1,5 y 3 s: iguales todos los píxeles (`python compara-campo.py`, con `ref/web-campo-*.png` sin plantas, carro ni sombras). Las dos dibujadas con el procesador (SwiftShader, en Godot por Vulkan «mobile»).
- **En la Radeon RX 6650 XT** (27-12-2026, con permiso de Jorge): 1-2 píxeles distintos de la web por instante y sin cuelgues apuntados por Windows. Fotograma completo a 1280 × 800, mapa entero: 0,36 ms de mediana y 0,48 de percentil 97 (`-- --mide`, 600 fotogramas, dos pasadas). Sesiones cortas, de segundos. Un sombreador nuevo se mira antes con el procesador: `-- --solo-cpu` cierra si iba a dibujar una gráfica; ojo, Godot salta solo a ella si Vulkan falla, salvo con `rendering_device/fallback_to_*=false`.
- **Falta:** árboles y matas con sus sombras, vehículos destruidos (se dibujan en 3D en el navegador), rodadas, fuego, Ceniza, Óxido, noche, onda de las explosiones sobre la hierba y unirlo a los carros.
