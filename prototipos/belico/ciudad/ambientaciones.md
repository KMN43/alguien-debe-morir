# Ambientaciones: propuestas (31-12-2026)

Propuesta de Claude para que Jorge elija. Techo de humo, Apagón y Escarcha ya están hechos (valores buenos en `ambiente.js`, distintos de los de aquí); el resto no está programado: los valores son un punto de partida, calculados leyendo `ambiente.js` y `miniatura.js`.

Marcas: **[F]** leído en la fuente · **[B]** solo visto en el extracto del buscador · **[E]** estimación o conocimiento mío, sin fuente. Los números remiten al apartado 5.

## 1. La sensación que buscamos

Mirar desde un dron una ciudad donde hace un momento vivía gente, y no saber quién sigue ahí. La imagen no avisa ni adorna: enseña poco, y lo que tapa importa tanto como lo que enseña.

| Qué | De dónde sale |
|---|---|
| Miedo a no saber si te han visto; al morir se pierde todo; en pantalla no sale nada que lo avise | `../edificio/plan.md` (sensación y pérdida total son de Jorge; S4 es propuesta) |
| Duro, poca saturación, bordes cerrados por bruma | `../campo-escena/ambientes-variantes/LEEME.md`, Ceniza |
| «El color no es un filtro: es un reparto»: arde lo que toca la luz, lo demás queda frío | El mismo, Óxido |
| Escarcha gris pálida con manchas negras, cielo de amanecer, humo a ras de suelo, sombra de la columna de humo | `../referencias/avdiivka.md` |
| El sol bajo es lo que más ayuda a leer el relieve | `../referencias/otras.md` |
| Crudo, sucio, contenido; nada que parezca pegatina; el fuego no alumbra azoteas que no ve; sin tirones | Jorge |

**Regla para todas las propuestas:** una sola luz manda, un solo color se sale de la gama, y todo efecto nuevo toca la escena (suelo, bruma o sombra) antes que la pantalla.

### Qué hacen otros para lograrlo

| Obra | Recurso concreto | Qué copiar |
|---|---|---|
| *1917*, escena nocturna | La iglesia en llamas es casi la única luz; las bengalas pasan y las sombras de las ruinas cruzan el plano; tono cálido, no azul [F 1, 2] | La sombra que se mueve, no la bengala |
| *Call of Duty 4*, «Death From Above» | Imagen térmica granulada y sin pulir, pausa entre disparo e impacto, voces frías [F 3] | Que la imagen sea pobre y tranquila |
| *Frostpunk* | Colores fríos y lavados, suciedad en edificios; la mañana es el único respiro [F 4] | Que el alivio exista, y sea breve |
| *Darkwood* | Notas que algo se mueve, sin ver qué lo mueve; lo que no miras se te oculta [F 5] | Tapar información con luz y humo |
| *Teardown* | Charcos por ruido en lo que mira arriba; humo con transparencia tramada; niebla barata al final [F 6] | Casi todo encaja con lo que ya hay |
| *Return of the Obra Dinn* | Trama fijada a la escena para que no parpadee al girar [F 7] | No pegar la trama a la pantalla en cosas grandes |

## 2. Ambientaciones propuestas

Las líneas de código siguen el formato de `AMBIENTES`. Los campos que hoy no existen (`mojado`, `techo`, `bengala`, `polvo`) van aparte y serían opcionales, para no cambiar los cuatro ambientes ya elegidos. El `coste` es una estimación; no hay medidas en la gráfica de Jorge.

| | Nombre | Hora y tiempo | Coste | Riesgo «cartoon» |
|---|---|---|---|---|
| 1 | Techo de humo | Mediodía, sol tapado | Bajo | Bajo |
| 2 | Apagón | Noche, sin luz eléctrica | Bajo | Bajo |
| 3 | Escarcha | Alba helada | Bajo | Medio, si el cielo sale rosa |
| 4 | Lluvia parada | Tarde gris, suelo mojado | Medio | Medio, si el charco es un espejo |
| 5 | Polvo de derrumbe | Día, minutos después del golpe | Medio | Bajo |
| 6 | Bengala | Noche, luz que cae | Alto | Medio, si es blanca y perfecta |
| 7 | Aguacero | Noche de lluvia | Medio, sobre la 4 | Alto, si se ven rayas |
| 8 | Térmica | Cualquier hora; es una vista, no un tiempo | Medio | Bajo, pero puede ser un tópico |

### 1. Techo de humo
**Se siente:** es mediodía y parece que anochece. Arde algo grande que no se ve.

**Por qué funciona:** el humo filtra los azules y deja pasar naranjas y rojos [F 8]. En los incendios de pozos de 1991, un veterano contaba que el cielo estaba oscuro como de noche [F 9]. La hora no cuadra con la luz, y eso inquieta.

```js
'techo-dia': { nombre: 'Techo de humo', tema: 'ceniza', sol: [305, 52, '#b9713f', 1.1], cielo: ['#7a6552', '#3b332e', .95], relleno: ['#5d6066', .25], fondo: '#54463a', humo: [.55, .5, .46], lumbre: 3.5, alcance: 2, bruma: ['#5a4a3d', .3, .8, 26], manto: ['#4a433e', .45], tinte: [1.03, .98, .92], viveza: .55, contraste: 1.12, borde: ['#17110e', .75] },
```

- **Nuevo:** `techo`, manchas grandes de sombra que cruzan la ciudad despacio. En `AIRE`, el ruido `ru` que ya existe, a unos 150-300 m por mancha y desplazado con el viento, multiplica el color entre 0,65 y 1. No obliga a repintar la ciudad, solo a repetir la pasada final.
- **Cómo no pasarse:** marrón sucio, nunca naranja. Es lo que lo separa de Óxido día: aquí el sol casi no hace sombra.
- **Coste:** bajo. **Riesgo:** bajo.

### 2. Apagón
**Se siente:** la ciudad está, pero no se ve. Una ventana encendida es peor que ninguna.

**Por qué funciona:** en un reportaje de los apagones de Kiev solo quedan unas pocas ventanas, velas, faros de coche, linternas y el zumbido de los generadores [F 10]. La luz deja de ser decorado: significa que hay alguien.

```js
'apagon-noche': { nombre: 'Apagón', tema: 'ceniza', noche: true, sol: [320, 48, '#7d8796', .38], cielo: ['#262b33', '#121214', .5], relleno: ['#2b2f36', .12], fondo: '#0b0c0f', humo: [.2, .21, .24], lumbre: 13, alcance: 2.6, bruma: ['#101216', .22, .92, 14], manto: ['#33363c', .2], tinte: [.99, 1, 1.03], viveza: .6, contraste: 1.06, borde: ['#030304', .95] },
```

- **Se distingue de Ceniza noche** en que casi no hay azul ni luna: el cielo gris da la silueta y el fuego hace el resto.
- **Nuevo:** de 3 a 8 ventanas tenues en toda la zona, elegidas por semilla en ventanas sanas. Color de vela o de linterna (`#c98a4a`, `#b9b7a6`), sin halo. Se pintarían en la capa de la fachada, con el mapa del muro que ya sabe qué ventana está rota. No deben gastar una de las ocho `LUCES`.
- **Opcional, después:** una ventana que se apaga al caer cerca un disparo.
- **Coste:** bajo. **Riesgo:** bajo. El peligro es otro: que no se vea nada. El suelo y la fachada tienen que separarse siempre un poco.

### 3. Escarcha
**Se siente:** frío, silencio y luz limpia que delata cada pisada, rodada e impacto.

**Por qué funciona:** es la paleta de `avdiivka.md`: superficie gris azulada pálida, manchas negras donde el impacto vuelca la tierra y cielo de amanecer. El daño se lee sin subir el contraste.

```js
'escarcha-alba': { nombre: 'Escarcha, alba', tema: 'ceniza', sol: [112, 9, '#e0a987', 2.1], cielo: ['#a3afbd', '#58575c', 1.2], relleno: ['#8695a8', .4], fondo: '#a39c99', humo: [.82, .8, .82], lumbre: 1.8, alcance: 1.6, bruma: ['#a09da0', .42, .6, 9], manto: ['#b9c0c8', .55], tinte: [.99, .99, 1.02], viveza: .5, contraste: 1.12, borde: ['#24262b', .5] },
```

- **Sirve el manto de Ceniza,** cambiado de color. Falta que la escarcha no cuaje donde hubo fuego, tierra removida, humo cerca o paso de gente. En lo que ya guarda `marcas.js` hay parte de ese dato; en cráteres y trincheras saldría de su propia malla.
- **Mejor aún:** escarcha solo en la sombra. Donde ya ha dado el sol, el suelo está oscuro y húmedo. Exige pasar a `AIRE` el mapa de sombras del sol: una lectura más por píxel.
- **Partículas:** casi nada. Con `tema: 'ceniza'` caerían copos; convendría un tercer tema con un 10 % de motas.
- **Coste:** bajo sin la sombra, medio con ella. **Riesgo:** medio. Sol salmón apagado; el rosa, solo en el horizonte.

### 4. Lluvia parada
**Se siente:** ha llovido, ya no, y todo pesa. Es la más triste y la menos dramática.

**Por qué funciona:** lo mojado se oscurece en difuso y brilla en especular; el agua se junta primero en huecos y grietas; con cielo cubierto refleja un blanco suave; de noche las luces se alargan en estelas [F 11]. Un cráter con agua cuenta que lleva ahí tiempo.

```js
'lluvia-dia': { nombre: 'Lluvia parada', tema: 'ceniza', sol: [310, 50, '#c3c8cc', .7], cielo: ['#a4abb1', '#4a4b4c', 1.45], relleno: ['#8d959d', .3], fondo: '#80868a', humo: [.7, .72, .74], lumbre: 2.4, alcance: 1.7, bruma: ['#7d8488', .34, .74, 24], manto: ['#7d8488', 0], tinte: [.97, 1, 1.01], viveza: .5, contraste: 1.14, borde: ['#17191b', .6] },
// nuevo: mojado: [.62, .35, '#8b9297'] -> cuánto oscurece el suelo, cuánta calle es charco, color de cielo que refleja
```

- **Mojado,** en `AIRE`, donde ahora va el manto y con su misma normal: lo que mira arriba se multiplica por 0,6-0,7. Los muros, solo un chorreo leve bajo aleros y ventanas; las paredes paralelas a la lluvia apenas se mojan [F 11].
- **Charcos:** solo en superficies casi horizontales. La teja tiene un 30 % de pendiente, o sea `n.y` ≈ 0,958: con el umbral en 0,985 queda fuera. Manchas por ruido, como en *Teardown* [F 6], y mejor sobre rodera, bordillo y fondo de cráter.
- **Reflejo:** color de cielo más oscuro, y la estela de los fuegos (las `LUCES` que ya llegan a `FONDO`), siempre con `seVe`: si el charco no ve el fuego, no brilla. Bordes a la rejilla de 25 cm. **Sin reflejar los edificios:** cuesta mucho y es donde más canta.
- **Partículas:** ninguna. Hay que poder apagarlas.
- **Coste:** medio. **Riesgo:** medio. Charco mate y sucio, nunca azul ni con brillo blanco.

### 5. Polvo de derrumbe
**Se siente:** el edificio ya ha caído y no ves la calle. Lo peor es esperar a que se aclare.

**Por qué funciona:** quienes fotografiaron el 11-S hablan de una calle entera cubierta de polvo gris claro, como nevada, y muy silenciosa, y de oscuridad a pie de calle [B 12]; otra fotógrafa cuenta que el humo tapó el sol y que a ratos la luz atravesaba la ceniza [F 13].

```js
'polvo-dia': { nombre: 'Polvo de derrumbe', tema: 'oxido', sol: [300, 24, '#d9b78f', 1.7], cielo: ['#a39d92', '#6d655b', 1.3], relleno: ['#8f8b84', .4], fondo: '#958b7e', humo: [.95, .9, .83], lumbre: 1.6, alcance: 1.3, bruma: ['#9a8f80', .72, .55, 8], manto: ['#a59b8c', .6], tinte: [1.01, .99, .95], viveza: .42, contraste: 1.08, borde: ['#2a2520', .5] },
```

- **Lo distinto:** bruma baja (8 m) y muy densa. La calle desaparece y los tejados quedan fuera, al revés que en Ceniza.
- **Mejor como suceso que como ambiente:** `polvo: [x, y, radio, momento]`. Tras un derrumbe, la bruma crece alrededor en unos 10 s, llena la calle y tarda de 1 a 3 minutos en posarse; al irse deja manto. En `AIRE` basta con sumar a `baja` hasta cuatro focos. `derribo.js` ya sabe dónde y cuánto cae.
- **Cuidado:** un círculo de niebla que atraviesa edificios se verá como una pegatina. El borde tiene que romperse con ruido y respetar los muros; `seVe`, desde el derrumbe, puede valer.
- **Coste:** bajo como ambiente, medio como suceso. **Riesgo:** bajo.

### 6. Bengala
**Se siente:** durante medio minuto te ven. Las sombras de los edificios giran y cualquiera puede ser alguien.

**Por qué funciona:** es la noche de *1917*: estructuras altas cuya sombra cruza el plano, con tono cálido a propósito [F 1]. Datos reales: una bengala de 40 mm arde unos 40 s y baja a 2,1 m/s [F 14]; una de artillería, unos 2 minutos [B 15].

```js
'bengala-noche': { nombre: 'Bengala', tema: 'ceniza', noche: true, sol: [318, 58, '#e6cfa4', 2.4], cielo: ['#2a2d33', '#141416', .42], relleno: ['#2c3036', .1], fondo: '#0c0d10', humo: [.5, .48, .44], lumbre: 9, alcance: 2.6, bruma: ['#1d1d1e', .3, .9, 18], manto: ['#5b5a57', .25], tinte: [1.01, 1, .97], viveza: .5, contraste: 1.16, borde: ['#030304', .95] },
// nuevo: bengala: [altura al abrir, m/s de caída, segundos, metros de alcance] = [140, 2.1, 40, 260]
```

- **Tres momentos:** destello corto al abrir; caída con temblor, a la deriva con el viento elegido; se apaga y vuelve el Apagón, que parecerá más negro.
- **Prueba barata:** mover `sol` a saltos, 8-10 por segundo. Las sombras giran, pero salen paralelas, y eso falla en una luz que cuelga a 140 m.
- **Versión buena:** un foco de Three.js (`SpotLight`) hacia abajo, con un solo mapa de sombras. Como añadir luces obliga a recompilar materiales, habría que prepararlo antes de lanzarla (`compileAsync` está en la copia que usamos) [E].
- **Por qué es cara:** hoy la ciudad se pinta una vez y se guarda. Una sombra que se mueve obliga a repintarla entera en cada salto, dos veces: sombra e imagen. En la parcela son unos 73.000 triángulos por vez; en la zona entera, 1.146.000. **Solo en la parcela hasta medirlo.**
- **Coste:** alto. **Riesgo:** medio. Nada de estrella dibujada: un punto pequeño, su humo y las sombras.

### 7. Aguacero
**Se siente:** no se oye ni se ve a quien se acerca.

**Por qué funciona:** la lluvia fuerte hace de niebla y pone un halo difuso en las luces; salpicaduras y ondas se ven sobre todo a contraluz [F 11].

```js
'aguacero-noche': { nombre: 'Aguacero, noche', tema: 'ceniza', noche: true, sol: [318, 44, '#8a97a3', .5], cielo: ['#333b43', '#17191b', .6], relleno: ['#353c43', .15], fondo: '#14181b', humo: [.24, .26, .28], lumbre: 9, alcance: 2.2, bruma: ['#1b2024', .4, .95, 30], manto: ['#1b2024', 0], tinte: [.96, 1, 1.03], viveza: .55, contraste: 1.1, borde: ['#050607', .9] },
// nuevo: mojado: [.5, .5, '#2a3136'] y lluvia: [cuánta, segundos entre rachas]
```

- **Necesita antes la 4.** Sin suelo mojado, la lluvia es una pegatina.
- **La lluvia se nota por lo que hace:** menos fondo, ondas en los charcos junto a los fuegos y, al final, rayas. Estas, en la hoja de `cielos`, de un píxel, muy tenues, inclinadas con el viento y a rachas. Mirando en picado, casi puntos.
- **Coherencia:** si llueve fuerte, los incendios al aire deberían humear más blanco y durar menos.
- **Coste:** medio, con las ondas a 12 pasos por segundo. **Riesgo:** alto. Es la que más fácil cae en efecto de catálogo.

### 8. Térmica
**Se siente:** ves mejor que nunca y entiendes menos. Una persona es una mancha clara.

**Por qué funciona:** el artículo sobre «Death From Above» lo atribuye a la imagen granulada, la distancia y las voces frías [F 3].

```js
'termica': { nombre: 'Térmica', tema: 'ceniza', noche: true, sol: [318, 60, '#ffffff', .35], cielo: ['#8c8c8c', '#6e6e6e', 1.1], relleno: ['#808080', .2], fondo: '#1c1c1c', humo: [.5, .5, .5], lumbre: 1, alcance: 1, bruma: ['#4a4a4a', .15, .55, 30], manto: ['#3a3a3a', 0], tinte: [1, 1, 1], viveza: 0, contraste: 1.2, borde: ['#0a0a0a', .4] },
```

- **Con `viveza: 0` no basta:** sería una foto gris, no una térmica. Hace falta un valor de calor: fuego y cañón, al máximo; lo quemado hace poco, tibio y enfriándose; tejados que miran al cielo, fríos; cristales, lisos, porque el vidrio refleja el infrarrojo y no deja ver detrás [B 16].
- **Humo casi transparente,** salvo el muy denso o caliente [B 16]. La niebla y la lluvia sí acortan el alcance [F 17]. En el juego sería una ventaja con límites.
- **Ojo:** la pasada usa «lo naranja» como señal de fuego, y aquí dejaría pasar color. Con esta vista hay que saltarse esa excepción.
- **Interfaz:** sin cruz, marcos ni REC. Los datos del dron, si los hay, van en la interfaz y no en la imagen.
- **Coste:** medio. **Riesgo:** bajo de dibujo animado, alto de tópico.

**Descartadas:** nieve intensa y niebla blanca cerrada (Jorge ya dejó C3 fuera), tormenta con rayos (espectáculo), atardecer dorado (D2, también fuera) y noche verde (tópico, y rompe la gama).

## 3. Compositing común

Ordenado por lo que aporta frente a lo que cuesta.

| | Efecto | Cómo, con lo que hay | Aporta | Cuesta |
|---|---|---|---|---|
| 1 | **Miniatura según el ambiente** | Hoy `FOCO` sube el color (× 1,12 en Suave) y `COLOR` tiñe los rincones de violeta, también en Ceniza. Que cada ambiente diga su `rincon` y su `color` | Mucho: ahora mismo lucha contra lo apagado | Casi nada |
| 2 | **Bruma encendida por el fuego** | En `AIRE`, sumar luz a la bruma cerca de cada una de las 8 `LUCES`, con `seVe` y en 4-6 escalones tramados | Mucho: une fuego, humo y calle | Bajo |
| 3 | **Sombra de nubes o humo** | El `techo` de la propuesta 1 | Mucho: da escala y vida a la ciudad quieta | Bajo |
| 4 | **Bruma con color según el sol** | Dos tonos: hacia el sol, más cálido; de espaldas, frío. Es la receta de Quilez [F 18] | Medio, sobre todo al alba | Casi nada |
| 5 | **Gradación por sombras, medios y luces** | Tres colores por ambiente, al final de `FOCO` y de `LISO`. Hace casi todo lo de una LUT y se escribe en la misma tabla | Medio | Casi nada |
| 6 | **Halo contenido** | Solo donde ya hay máscara de fuego, a un cuarto de tamaño, fuerza 0,08-0,15 y radio corto. Más con lluvia o polvo; cero en día limpio | Medio | Bajo |
| 7 | **Grano de cámara** | Solo en las sombras y de noche, 1-2 %, a 12 pasos por segundo y solo si algo ya se mueve | Poco; mucho en Térmica | Bajo |
| 8 | **Exposición que tarda** | Tras un fogonazo de noche, la imagen se oscurece un 15-25 % y vuelve en 1-2 s. Sin medir la pantalla: la explosión ya se conoce | Medio, muy del dron | Casi nada |
| 9 | **LUT de verdad** | Three.js trae `LUTPass`, con textura 3D [F 19], pero pide su propia cadena de pasadas: mejor leer la textura en `FOCO`. Merece la pena si Jorge quiere ajustar en un editor de imagen | Medio | Bajo |
| 10 | **Reducir la paleta con trama** | 24-32 tonos por ambiente | Dudoso: las texturas ya son de píxel y el humo ya va tramado | Bajo, con riesgo de hervor |
| 11 | **Rayos de luz volumétricos** | Marchar por el mapa de sombras a media resolución | Poco desde arriba | Alto |

- **Trama:** Pope avisa de que en movimiento molesta, y la fijó a la escena [F 7]. La de bruma y charcos, por posición del mundo; la de pantalla, solo para matices pequeños.
- **Viñeta:** ya está dos veces, en `borde` y en `vela`. No añadir otra.
- **Fuera:** aberración cromática, gotas en la lente, destellos, suciedad de objetivo, interferencias continuas y líneas de monitor. Son justo la «pegatina».

### Dos cosas del código que conviene saber
1. **Lo muy naranja cuenta como fuego.** `AIRE` lo reconoce por el color (rojo menos azul), y ahí no aplica ni manto ni tinte. Según mis cuentas, en Óxido día eso también atrapa muros claros al sol. Puede ser parte de lo que gusta: no tocarlo ahí. En los ambientes nuevos dejo soles flojos o poco saturados para no activarlo.
2. **Lo que se mueve sale barato o caro según dónde esté.** En la pasada final, barato. Si cambia sol o sombras, se repinta la ciudad entera.

### Cambiar de ambiente sin tirones
- Colores y fuerzas se pueden mezclar en 2-4 s, porque casi todo son números de la misma pasada. Los de las luces exigen repintar: hacerlo a pocos pasos o con un fundido corto.
- La dirección del sol no se mezcla: se cambia de golpe bajo el fundido, y la sombra se calcula una vez.
- Lo que no use un ambiente, con un `#define` o un `if` por número común, para que no lo paguen los demás.

## 4. Recomendación: tres primero

1. **Techo de humo.** Casi solo son valores, estrena la sombra que se mueve (efecto 3) y da un día propio, que no es Óxido ni Ceniza.
2. **Apagón, con la bruma encendida por el fuego.** Aprovecha lo mejor que ya hay, la luz con línea de visión, y es lo más cercano al miedo de `edificio/plan.md`. Además deja puesta la noche que necesita la Bengala.
3. **Lluvia parada.** Es la que más cambia la ciudad sin partículas y abre la puerta al Aguacero. Es también la que hay que juzgar en un prototipo antes de darla por buena.

**Antes de las tres:** el efecto 1 (miniatura según el ambiente). Sin él, cualquier gama apagada sale más viva y violeta de lo que dice su tabla.

**Después:** Escarcha, que es la más fiel a la referencia de Avdiivka y cuesta poco, y Polvo como suceso tras un derrumbe. **Bengala** es la más impactante, pero solo después de medir la gráfica con la parcela.

**Cómo elegir:** una lámina con la misma vista de la parcela en las tres, junto a Ceniza día y Ceniza noche, con fuego y sin él. Si dos se confunden a tamaño de sello, sobra una.

## 5. Fuentes

| | Fuente | Qué he leído |
|---|---|---|
| 1 | [No Film School: Deakins y *1917*](https://nofilmschool.com/roger-deakins-1917-one-shot) | La página |
| 2 | [American Cinematographer: *1917*](https://theasc.com/articles/lives-under-siege-the-goldfinch-and-1917) | La página |
| 3 | [VideoGamer: «Death From Above»](https://www.videogamer.com/?p=121773) | La página. «Pausa» y «distancia» son lectura del artículo, no palabras suyas |
| 4 | [PlayStation Blog: *Frostpunk*](https://blog.playstation.com/?p=350772) | La página, escrita por el estudio |
| 5 | [Game Developer: visibilidad en *Darkwood*](https://www.gamedeveloper.com/design/how-i-darkwood-i-s-visibility-mechanics-create-a-new-kind-of-horror) | La página |
| 6 | [Acko.net: un fotograma de *Teardown*](https://acko.net/blog/teardown-frame-teardown/) | La página. Análisis ajeno al estudio |
| 7 | [Game Developer: Lucas Pope](https://www.gamedeveloper.com/design/for-lucas-pope-i-return-of-the-obra-dinn-i-was-a-bunch-of-appealing-design-problems) y [runevision: trama estable](https://runevision.com/tech/dither3d) | Las páginas; no el diario original de Pope |
| 8 | [Berkeley: química del cielo naranja](https://chemistry.berkeley.edu/node/1866) | La página |
| 9 | [GulfLINK: incendios de pozos](https://gulflink.health.mil/oil_well_fires/oil_well_fires_sec03.htm) | La página |
| 10 | [UNITED24: Kiev durante los apagones](https://united24media.com/photoreports/kyiv-streets-after-dark-as-russian-strikes-cause-nationwide-blackouts-in-photos-13593) | El texto, no las fotos. Medio del Gobierno ucraniano [E] |
| 11 | [Sébastien Lagarde: observar un mundo lluvioso](https://seblagarde.wordpress.com/2012/12/10/observe-rainy-world/) | La página |
| 12 | [Al Jazeera: fotografiar el 11-S](https://www.aljazeera.com/features/2021/9/9/behind-the-lens-photographing-the-chaos-and-confusion-of-9-11) y otras crónicas | Solo el extracto: la página no respondió |
| 13 | [Literary Hub: ciudad de ceniza](https://lithub.com/city-of-ash-photographing-new-york-city-on-the-morning-of-9-11) | La página |
| 14 | [FAS: M583A1, bengala de 40 mm](https://man.fas.org/dod-101/sys/land/m583a1.htm) | La página |
| 15 | [EPA: M485A2, artillería](https://gaftp.epa.gov/ap42/ch15/s04/draft/d15s04.pdf) | Solo el extracto |
| 16 | [FLIR: preguntas frecuentes](https://www.flir.com/discover/home-outdoor/can-thermal-imaging-see-through-walls/) y otras | Solo el extracto |
| 17 | [FLIR: niebla y lluvia](https://www.flir.com/discover/rd-science/can-thermal-imaging-see-through-fog-and-rain/) | La página |
| 18 | [Inigo Quilez: niebla](https://iquilezles.org/articles/fog/) | La página |
| 19 | [Three.js: `LUTPass`](https://threejs.org/docs/pages/LUTPass.html) | La página |

Las páginas las he leído a través de una herramienta que las resume: antes de citar una frase literal, abrir el enlace.

**Es estimación mía:**
- Todos los valores de las tablas, los costes y el riesgo de «cartoon». Las medidas en la gráfica de Jorge que he visto son del sandbox plano, no de esta ciudad.
- Tiempos del polvo, altura y alcance de la bengala, número de ventanas, fuerza del halo y del grano.
- El porqué emocional de cada recurso, salvo donde lo dice la fuente.

**Sin confirmar:**
- Cómo se ven estos valores en pantalla: no se ha abierto la escena.
- El coste en la gráfica de Jorge.
- La luz que da una bengala: para el proyectil de 81 mm encontré 525.000 y 600.000 candelas, según la fuente [B].
- La estética de *This War of Mine* (la entrevista rechazó la lectura) y la charla técnica de *INSIDE* sobre niebla y trama. No las uso como apoyo.

Hechas el 31-12-2026: lluvia de día (`lluvia-dia`) y de noche (`lluvia-noche`), a partir de «Lluvia parada» y «Aguacero», con los valores corregidos a ojo.
