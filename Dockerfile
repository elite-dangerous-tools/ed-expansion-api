FROM node:24-alpine

# pnpm vía corepack; la versión la fija package.json (packageManager)
RUN corepack enable

WORKDIR /usr/src/app

# package.json primero para cachear la capa de dependencias
COPY package.json ./

RUN pnpm install --prod && pnpm store prune

# Copiar el resto del codigo fuente
COPY . .

# Heap 128MB: medido pico ~32MB de heap y ~156MB de RSS en estaciones 40 ly
# antes del GC forzado. El límite duro es el mem_limit: 192M del compose;
# el OOM de JS salta antes que el SIGKILL del kernel.
# --expose-gc permite liberar los Buffers de undici entre páginas.
ENV NODE_OPTIONS="--max-old-space-size=128 --max-semi-space-size=4 --expose-gc"
ENV NODE_ENV=production

EXPOSE 5000

USER node
CMD [ "node", "server.js" ]
