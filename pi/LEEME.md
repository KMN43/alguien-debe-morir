# Servidor de salas en kosmodrom

Los comandos marcados **PC** van en PowerShell, desde la carpeta `alguien-debe-morir`; los marcados **Pi**, dentro de `ssh jorge@kosmodrom.local`.

1. **PC**: `ssh jorge@kosmodrom.local "mkdir -p servicios/alguien-debe-morir"` crea la carpeta.
2. **PC**: `scp -r juego pi/Dockerfile pi/compose.yml jorge@kosmodrom.local:servicios/alguien-debe-morir/` copia el juego (con los mapas, que no están en git).
3. **Pi**: `cd ~/servicios/alguien-debe-morir` y `echo "URL_PUBLICA=http://kosmodrom.local:8841/" > .env` elige la dirección del QR.
4. **Pi**: `docker compose up -d --build` construye y arranca.
5. **Pi**: `curl -s localhost:8841/salud` tiene que decir `"ok":true`, y cuánta memoria usa.

Para jugar, abre `http://kosmodrom.local:8841/`. Si algún móvil no entiende los nombres `.local`, pon en `.env` la IP de la Pi.

- **Cambiar la dirección**: edita `.env` y repite `docker compose up -d`. Va sin nada detrás del dominio (`https://juego.ejemplo/`, no `https://ejemplo/juego`).
- **Actualizar el juego**: doble clic en `Actualizar la Pi.cmd` (pasa las pruebas, pide confirmar, sube y comprueba; con `--ensayo` no toca nada). A mano, repite los pasos 2 y 4. Las partidas en marcha se pierden: las salas viven en memoria.
- **Uptime Kuma**: vigila `http://kosmodrom.local:8841/salud` (o la IP).
- **Límite de memoria**: si `docker compose up` avisa de que el kernel no admite límites de memoria, manda el de Node (128 MB), que va en el Dockerfile. No hace falta tocar nada.
- **Parar**: `docker compose down`.

## Panel de estadísticas

Dice cuánto se juega y desde qué ciudades se visita la web, nunca quién. Va en otro puerto (8843), que solo existe dentro de la Pi: ni el wifi de casa ni el túnel llegan. Tailscale lo enseña a tus aparatos.

1. **Pi**: `mkdir -p ~/servicios/alguien-debe-morir/datos` antes de arrancar por primera vez con esta versión. Si la crea Docker, será de root y no se podrá escribir (el panel lo avisa).
2. **Pi**: `sudo tailscale serve --bg --http=8843 8843` lo abre a tus aparatos con Tailscale. Se queda puesto al reiniciar.
3. Con Tailscale encendido, abre `http://kosmodrom:8843/`.
4. Comprueba desde un móvil sin wifi y con Tailscale apagado que `https://alguiendebemorir.com:8843/` no abre.

- **Ciudad de las visitas**: en Cloudflare, dominio `alguiendebemorir.com`, Rules > Settings > Managed Transforms, activa «Add visitor location headers». Sin eso se cuentan las visitas, pero el panel avisa de que no llega la ciudad. Es aproximada, y los nombres llegan en inglés (Seville).
- **Qué visitas cuentan**: las que entran por el dominio. Ni bots, ni las de casa por la IP, ni las que llevan `?prueba`. Quien vuelve otro día cuenta otra vez.
- **Datos**: dos archivos, `datos/partidas.jsonl` y `datos/visitas.jsonl` (este, al llegar a 8 MB, tira la mitad más vieja). No se tocan al actualizar el juego. Para las copias de seguridad, incluye esa carpeta.
- **Tus pruebas**: crea la sala en `/qr?prueba` y haz el tutorial en `/tutorial?prueba`. Las salas quedan aparte y el tutorial no cuenta.

## Abrirlo a internet: alguiendebemorir.com

1. **Cloudflare**: crea un túnel (tipo Cloudflared) llamado `kosmodrom` y copia solo la clave larga que empieza por `eyJ` del comando que enseña. No ejecutes ese comando.
2. **Cloudflare**, en el mismo túnel, nombre público: dominio `alguiendebemorir.com`, sin subdominio ni ruta; servicio `HTTP`, `juego:8841`.
3. **PC**: `scp pi/poner-clave.sh jorge@kosmodrom.local:servicios/alguien-debe-morir/`.
4. **PC**: copia en Cloudflare el comando de instalar (sin ejecutarlo) y lanza en PowerShell, que pasa la clave a la Pi sin enseñarla y enciende el túnel:

       Get-Clipboard -Raw | ssh jorge@kosmodrom.local "sh servicios/alguien-debe-morir/poner-clave.sh"

5. Prueba con un móvil sin wifi.

- **Cerrarlo**: `docker compose stop tunel`. En casa sigue funcionando por la IP.
- La clave es como una contraseña: ni en git ni en un chat. Si se escapa, se cambia en Cloudflare.
