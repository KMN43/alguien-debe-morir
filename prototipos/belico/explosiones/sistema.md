# Explosiones: sistema

Propuesta para el juego bélico. Ver en `http://localhost:8840/prototipos/belico/explosiones/index.html`.
Comprobar: `node prueba.mjs`. Hoja de contacto por instantes: `hoja.html?sup=edificio&cae=1&estilo=altura&noche`.

## Cómo funciona
1. **Receta** (`recetas.js`): tipo + superficie + semilla → datos en metros y segundos. No dibuja.
2. **Pintor** (`pintor.js`): receta + tiempo → píxeles. No guarda estado: se puede parar, rebobinar o grabar en una tira.

La misma semilla da la misma explosión en todos los móviles. La semilla visual no debe ser la del motor. Si el motor ya ha decidido que un edificio cae o arde, se le pasa (`{ cae, arde }`) y el dibujo obedece.

## Tipos
| Tipo | Onda | Levanta | Humo | Incandescente | Marca |
|---|---|---|---|---|---|
| Mortero | a veces, leve | poca tierra | polvo; sin penacho | no | cráter pequeño |
| Dron FPV | no | poco, hacia un lado | poco y oscuro | chispas hacia delante | hoyo mínimo |
| Estallido en el aire | a veces | nada | bocanada oscura arriba | no | suelo picado |
| Artillería | sí | abanico de tierra | nube baja y penacho estrecho | no | cráter medio |
| Artillería pesada | sí, grande | mucha tierra | nube y penacho largo | bola breve | cráter grande |
| Bomba aérea | enorme, la protagonista | muchísima tierra | nube ancha | bola breve | el cráter mayor |
| Fósforo | no | nada | hilos blancos | lluvia de brasas que siguen ardiendo | puntos quemados |
| Munición que estalla | sí | poco | columna negra | bola de fuego, chispas, regueros y estallidos secundarios | quemadura |

De Jorge: mortero sin humo, tres calibres, onda suave, penacho en cono estrecho desde el origen, fósforo. Añadidos como propuesta: dron, estallido en el aire, bomba aérea.

## Superficie
| Cae en | Vuela | Queda |
|---|---|---|
| Tierra | tierra en chorros, del color del subsuelo | cráter con rayos, donde cayeron los chorros |
| Calle | trozos de asfalto | cráter más pequeño y roto |
| Edificio que aguanta | pocos cascotes | tejado chamuscado, **sin cráter** |
| Edificio que cae | cascotes y polvo claro que rueda por la calle | tejado hundido y escombro alrededor |
| Agua | surtidor blanco | nada |

Derrumbe: artillería 35 %, pesada 75 % (los de trincheras), munición 50 % y bomba 95 % (propuestos). Mortero, dron, aire y fósforo, nunca.
El color del subsuelo es del mapa: caliza, arcilla o tierra negra.

## Variación
- **Molde:** 6 formas base por tipo y superficie. Fija chorros, nube y tamaños.
- **Rasgo** del molde: enterrada (más tierra, menos destello), ladeada, humo sucio o normal.
- **Semilla:** tamaño ±12 %, giro, espejo y ritmo ±10 %. También decide si el edificio cae, si el motor no lo ha dicho.

## Tres maneras de dibujarlo
**Elegida por Jorge: C, con altura** (2026-12-24). A y B se quedan solo en el visor.

- **A · Cenital:** todo por código. La altura solo se nota en la sombra.
- **B · PixelLab:** sus dos tiras hacen el núcleo (destello y nube) hasta 1–2,4 s; onda, tierra, penacho y marca, del sistema. Sus tiras llevan la luz pintada desde el noroeste: no se pueden girar, solo trasponer. Fósforo y agua no tienen tira y salen como en A.
- **C · Con altura:** lo que sube, sube en pantalla. El fósforo llueve y las columnas se levantan.

## En la vista de trincheras
`trincheras/index.html` (Animación) usa estas recetas con el estilo C; un cambio aquí se ve allí.
- Caen solos mortero (50 %), artillería (33 %), pesada (9 %) y fósforo (8 %). Los demás, con el selector y tocando el mapa. «Estalla un blindado» lanza munición.
- El incendio lo lleva esa vista (tamaño variable, llamas a ratos), no la receta: se le pasa `arde: false`.
- Tiene su propia noche, así que llama por separado a `pintaCuerpo` y `pintaBrillo` y suma las luces a las suyas.

## En la web, sobre Las Fuentes
`/proyectos/explosiones` (botón «Otros proyectos» de la portada): las explosiones sobre el mapa animado del juego, con sus cuatro estilos, día y noche. La sirve `juego/servidor.js`.
- La página, `explosiones-recetas.js` y `explosiones-pintor.js` están en `juego/web/`. Los `recetas.js` y `pintor.js` de esta carpeta solo los reexportan.
- El mapa es una versión propia de Las Fuentes, sin los cráteres de serie (el del juego no cambia). Se rehace con `python exporta.py` (instrucciones dentro) y `python para-web.py`; los `mapa-*` no van en git.
- **Derrumbe**: si el impacto derriba, el edificio entero pasa a su dibujo en ruinas, pierde la sombra y deja de tapar la luz. Probabilidad (`cae` en las recetas): artillería 35 %, munición 50 %, pesada 75 %, bomba 95 %.
- **Incendio**: arde entre 50 y 130 segundos, con humo, brasas y luz del propio mapa (`Mapa.prende`), sin llamas; al apagarse queda quemado. Probabilidad (`arde`): mortero 8 %, dron 12 %, artillería 30 %, bomba 40 %, pesada 45 %, fósforo 65 %, munición 70 %. Un edificio ya en ruinas arde menos. Como mucho, 14 a la vez.
- `capa()` se cuela justo antes de que `juego/mapa.js` pinte su fotograma. Pinta en `Mapa.imagenDia` e `imagenNoche` y avisa con `Mapa.refresca()`.
- Los colores pasan por el etalonaje del estilo (`o.tono`); el fuego no. En Ceniza el subsuelo es tierra negra.
- Un píxel son 3,9 m: a tamaño real casi no se ven, por eso arranca en ×2.
- Los tejados están dibujados 2 píxeles más arriba que su planta: tocar la fachada cuenta como dar en el edificio.

## Pintar el ataque
Botón «Pintar» de `/proyectos/explosiones`. El cálculo está en `juego/web/explosiones-patron.js` (sin pantalla): trazo + tipo + semilla → disparos con sitio y momento. Comprobar: `node prueba-patron.mjs`.
- **Cerco** (las puntas quedan cerca o el trazo se cruza): bate el área, repartido y sin orden. La puntería puede sacar algún disparo fuera.
- **Línea abierta**: los disparos la recorren en el sentido en que se pintó, con separación de 0,35 a 1,65 veces la media.
- El trazo se limpia mientras se pinta (`limpia`): un cerco casi redondo pasa a círculo perfecto, y lo demás se suaviza. Los disparos siguen la forma limpia. Se ve con línea discontinua.
- Separación, error de puntería y cadencia van por tipo, en metros y segundos (`TIRO`); los números son propuesta. El error es gaussiano, cortado a 2,5 veces su desvío.
- Como mucho 60 disparos por ataque: un trazo enorme los separa más. Lo que cae fuera del mapa se pierde.
- Pintando, un toque lanza una sola explosión; dos dedos mueven el mapa y hacen zoom, y el botón derecho lo mueve. Al soltar la pinza, el zoom encaja en píxeles enteros.

## Normas del mapa que respeta
- De noche la luz se corta en los edificios y desde la calle no alumbra tejados.
- El fuego solo dura lo que la explosión; un incendio se cuenta con humo y resplandor.

## Lo que falta decidir o hacer
- Tipos definitivos: dron, estallido en el aire y bomba aérea son propuesta.
- Tiras nuevas de PixelLab (fósforo, surtidor de tierra, derrumbe, estallido en el aire): no se han generado.
- La onda no choca con los edificios, y el escombro cae sin rebotar.
- Sin medir en un móvil real.
