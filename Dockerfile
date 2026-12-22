FROM node:24-alpine AS build
WORKDIR /app
# npm ci runs after the copy: it replaces any node_modules that came along from another platform.
COPY . .
RUN npm ci --no-audit --no-fund && npm run build

FROM node:24-alpine
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --from=build /app/server ./server
COPY --from=build /app/node_modules/ws ./node_modules/ws
COPY --from=build /app/dist ./dist
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:$PORT/health" || exit 1
CMD ["node", "server/index.mjs"]
