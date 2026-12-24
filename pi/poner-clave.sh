#!/bin/sh
# Recibe la clave del túnel por la entrada, la guarda en .env sin enseñarla y enciende el túnel.
cd "$(dirname "$0")" || exit 1
T=$(grep -o 'eyJ[A-Za-z0-9_=+/-]*' | head -n 1)
[ ${#T} -gt 100 ] || { echo 'No encuentro la clave: copia otra vez el comando en Cloudflare y repite.'; exit 1; }
umask 077
{ [ -f .env ] && grep -vE '^(URL_PUBLICA|COMPOSE_PROFILES|TUNNEL_TOKEN)=' .env
  printf 'URL_PUBLICA=https://alguiendebemorir.com/\nCOMPOSE_PROFILES=tunel\nTUNNEL_TOKEN=%s\n' "$T"; } > .env.nuevo
mv .env.nuevo .env && echo 'Clave guardada.'
docker compose up -d 2>&1 | tail -n 4
sleep 8
docker logs alguien-debe-morir-tunel 2>&1 | grep -q 'Registered tunnel connection' && echo 'TÚNEL CONECTADO' || echo 'El túnel aún no conecta: espera un minuto y avisa a Claude.'
