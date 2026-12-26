FROM node:22-alpine
WORKDIR /app

# dumb-init reenvía las señales de parada; Prisma necesita openssl
RUN apk add --no-cache dumb-init openssl

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .
# En local se usa SQLite; el contenedor usa el mismo esquema sobre PostgreSQL
RUN sed -i 's/provider = "sqlite"/provider = "postgresql"/' prisma/schema.prisma \
  && npx prisma generate \
  && mkdir -p logs public/uploads \
  && chown -R node:node /app

USER node
EXPOSE 5000

HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --retries=5 \
  CMD node -e "fetch('http://localhost:5000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

ENTRYPOINT ["dumb-init", "--"]
CMD ["sh", "-c", "npx prisma db push --skip-generate && exec node src/server.js"]
