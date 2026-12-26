FROM node:24-alpine AS pagina
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production DATOS=/datos
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force && mkdir /datos && chown node:node /datos
COPY nucleo nucleo
COPY servidor servidor
COPY --from=pagina /app/dist dist
USER node
VOLUME /datos
EXPOSE 3001
HEALTHCHECK --interval=10s --start-period=20s CMD wget -qO- http://127.0.0.1:3001/salud || exit 1
CMD ["node", "servidor/index.ts"]
