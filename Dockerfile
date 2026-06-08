FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY server ./server
COPY docs ./docs

ENV CLOUD_PROVIDER=memory
ENV CLOUD_API_PORT=8787
ENV CORS_ORIGIN=http://localhost:3000

EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8787/health || exit 1

CMD ["npx", "tsx", "server/index.ts"]
