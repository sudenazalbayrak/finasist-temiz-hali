# syntax=docker/dockerfile:1

FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:26-alpine AS builder
WORKDIR /app
ENV NODE_ENV=production
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build"
ENV MIGRATION_DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build"
ENV APP_URL="https://build.local"
ENV SMTP_HOST="build.local"
ENV SMTP_PORT="1025"
ENV SMTP_FROM="FinAsist <build@localhost>"
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run db:generate && npm run build

FROM node:26-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S finasist && adduser -S finasist -G finasist
COPY --from=builder --chown=finasist:finasist /app/public ./public
COPY --from=builder --chown=finasist:finasist /app/.next/standalone ./
COPY --from=builder --chown=finasist:finasist /app/.next/static ./.next/static
USER finasist
EXPOSE 3000
CMD ["node", "server.js"]
