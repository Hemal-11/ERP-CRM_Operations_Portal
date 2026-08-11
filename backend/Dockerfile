FROM node:20-alpine AS base
WORKDIR /app
# Prisma's query/schema engines need OpenSSL at runtime; the alpine base image
# doesn't ship it, which otherwise fails engine detection silently.
RUN apk add --no-cache openssl

COPY package*.json ./
COPY prisma ./prisma
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npx prisma generate
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production

COPY --from=base /app/package*.json ./
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/dist ./dist
COPY --from=base /app/prisma ./prisma

EXPOSE 4000
# Applies any committed migrations before starting the API, so a fresh
# database is brought up to date automatically on container start.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
