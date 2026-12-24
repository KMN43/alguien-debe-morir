# Servidor de salas de «Alguien debe morir». El contexto es la carpeta que contiene juego/
FROM node:24-alpine
WORKDIR /juego
COPY juego/index.html juego/estadisticas.html juego/*.js ./
COPY juego/web ./web
ENV NODE_ENV=production PUERTO=8841
USER node
EXPOSE 8841 8843
HEALTHCHECK --interval=60s --timeout=5s --start-period=30s CMD wget -qO /dev/null http://127.0.0.1:8841/salud || exit 1
# el límite de memoria de Node se cumple aunque la Pi no tenga activado el de Docker
CMD ["node", "--max-old-space-size=128", "servidor.js"]
