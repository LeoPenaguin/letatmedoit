# Production image: `docker build -t letatmedoit .`, then run it with the variables of .env.example.

FROM node:26-alpine AS build
WORKDIR /app
RUN npm install --global pnpm@12.21.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# SvelteKit validates the variables while building too; the real value is read when the container starts.
RUN DATABASE_URL=postgres://build-placeholder ORIGIN=http://build-placeholder BETTER_AUTH_SECRET=build-placeholder-build-placeholder-0 \
  SMTP_URL=smtp://build-placeholder MAIL_FROM=build@placeholder S3_ENDPOINT=http://build-placeholder S3_REGION=build \
  S3_BUCKET=build S3_ACCESS_KEY_ID=build S3_SECRET_ACCESS_KEY=build GOOGLE_CLIENT_ID=build GOOGLE_CLIENT_SECRET=build pnpm build && pnpm prune --prod --ignore-scripts

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production
# Receipts travel whole (file included, encrypted) to /api/sync: adapter-node refuses bodies over 512 KB by default.
ENV BODY_SIZE_LIMIT=20M
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/build build
# Played by the server when it starts (src/hooks.server.ts).
COPY --from=build /app/drizzle drizzle
USER node
EXPOSE 3000
CMD ["node", "build"]
