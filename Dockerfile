# Сборка с node-адаптером для запуска вне Vercel.
#   docker build -t kinojaba .
#   docker run -e PANDASCORE_TOKEN=... -p 4321:4321 kinojaba
FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV DEPLOY_TARGET=node
RUN npm run build && npm prune --omit=dev

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./
USER node
EXPOSE 4321
CMD ["node", "dist/server/entry.mjs"]
