# Imagem única com a API (NestJS) servindo também o frontend (React) já compilado.
# Build em etapas: as ferramentas de build ficam para trás e a imagem final leva só o necessário.

# 1) Frontend: gera frontend/dist
FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) Backend: compila o TypeScript e depois remove as dependências de desenvolvimento
FROM node:22-bookworm-slim AS backend
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build && npm prune --omit=dev

# 3) Imagem final
FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app/backend
COPY --from=backend /app/backend/package.json ./
COPY --from=backend /app/backend/node_modules ./node_modules
COPY --from=backend /app/backend/dist ./dist
COPY --from=frontend /app/frontend/dist /app/frontend/dist
USER node
EXPOSE 3000
# As migrations rodam sozinhas quando a API sobe (migrationsRun no database.config.ts).
CMD ["node", "dist/main"]
