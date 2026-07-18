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

FROM base AS development
RUN npm install
COPY . .
ENV NODE_ENV=development
EXPOSE 3000
CMD ["node", "--watch", "src/index.js"]
