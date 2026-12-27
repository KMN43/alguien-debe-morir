# Territorio real en el campo (27-12-2026)

Jorge: primero solo el relieve. Lomas, fondo del val y cauces salen del IGN; árboles, matas, caminos, cráteres, quemados y trinchera siguen inventados. `../vegetacion/` no se toca.

- **Abrir:** servidor `alguien-debe-morir` (8840), `http://localhost:8840/prototipos/belico/real/index.html?sitio=val-torrecilla&paisaje=val&semilla=7`. Los mandos de lomas, barrancos y ancho del fondo no hacen nada aquí.
- **Otro sitio:** uno de `../referencias/zaragoza/baja.py`, y `python relieve.py <sitio>` (solo España).
- **Comprobar:** `python relieve.py` (fondo contra la foto) y `node prueba.mjs`.

## Cómo está hecho
- `relieve.py`: baja el MDT de 5 m en 4 × 4 km, lo alisa 4 m (trae escalones de curva de nivel), sigue el agua cada 2,5 m y guarda `datos/<sitio>.json`.
- **Fondo del val:** a menos de 3 m sobre un cauce de 3 ha o más, y con menos de un 18 % de pendiente. En Torrecilla coincide un 79 % con el campo labrado de la foto (superficie común entre superficie total). Los números se ajustaron con esa misma foto.
- **Cauces:** desde 400 m² de cuenca y solo en hondonadas.
- `relieve.js` se genera con `node adapta.mjs` a partir del de `../vegetacion/`; repetirlo si aquel cambia (la prueba avisa).
- `index.html` abre la página de `../vegetacion/` y cambia ese módulo con un importmap.

## Límites
- Los ribazos siguen las curvas de nivel, pero su número y su sitio son de la semilla.
- El MDT no ve ribazos ni zanjas de menos de unos 5-10 m de ancho.
- El relieve se ve por la luz; vehículos y disparos siguen en llano.
