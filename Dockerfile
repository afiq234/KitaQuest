# ---- build ----
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY web/package.json web/package-lock.json ./web/
RUN npm --prefix web ci
COPY . .
RUN npm run build && npm prune --omit=dev

# ---- run ----
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 KQ_DATA_DIR=/data KQ_CLIENT_DIR=/app/web/dist
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/web/dist ./web/dist
VOLUME ["/data"]
EXPOSE 3000
CMD ["node", "dist/server/server.js"]
