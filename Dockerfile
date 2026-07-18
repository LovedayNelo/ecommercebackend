FROM node:22-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM base AS production
COPY --from=base /app/node_modules ./node_modules
COPY src ./src
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "src/index.js"]

FROM node:22-alpine AS development
RUN npm install
COPY . .
COPY docker-entrypoint.dev.sh /docker-entrypoint.dev.sh
RUN chmod +x /docker-entrypoint.dev.sh
ENV NODE_ENV=development
EXPOSE 3000
ENTRYPOINT ["/docker-entrypoint.dev.sh"]
